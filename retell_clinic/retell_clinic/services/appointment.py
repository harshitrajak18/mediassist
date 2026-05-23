import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models import Slot, Appointment, Patient, Doctor
from .whatsapp import send_whatsapp_confirmation, send_whatsapp_cancellation
from slot_cache import slot_cache


async def get_available_slots(date_str: str, db: AsyncSession) -> list[str]:
    """
    Get all unbooked slots for a specific date across all active doctors.
    Reads from in-memory cache first (~0 ms); falls back to DB on miss.
    """
    try:
        query_date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        return []

    # ── Cache-first lookup ────────────────────────────────────────────────
    cached = slot_cache.get_available(date_str)
    if cached is not None:
        print(f"   [CACHE HIT] Available slots on {date_str} ({len(cached)}): {cached[:5]}")
        return cached

    # ── Cache miss — query DB ─────────────────────────────────────────────
    print(f"   [CACHE MISS] Querying DB for {date_str}...")
    stmt = (
        select(Slot)
        .join(Doctor)
        .where(
            Slot.slot_date == query_date,
            Slot.is_booked == False,
            Doctor.is_active == True,
        )
        .order_by(Slot.slot_time)
    )
    result = await db.execute(stmt)
    slots = result.scalars().all()

    available_times = [s.slot_time.strftime("%I:%M %p") for s in slots]
    print(f"   Available slots on {date_str} ({len(available_times)}): {available_times}")
    return available_times


def _parse_time(time_str: str) -> datetime.time:
    """
    Try 12-hour ("02:00 PM") then 24-hour ("14:00").
    Raises ValueError with a clear message if both fail.
    """
    for fmt in ("%I:%M %p", "%H:%M"):
        try:
            return datetime.datetime.strptime(time_str.strip(), fmt).time()
        except ValueError:
            continue
    raise ValueError(
        f"Could not parse time '{time_str}'. "
        f"Accepted formats: '02:00 PM' (12hr) or '14:00' (24hr)."
    )


async def book_appointment(
    patient_name: str,
    patient_phone: str,
    date_str: str,
    time_str: str,
    reason: str | None,
    db: AsyncSession,
) -> dict:
    """Book a specific slot — marks it booked and sends WhatsApp confirmation."""
    try:
        appt_date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise ValueError(f"Could not parse date: '{date_str}'. Expected format: YYYY-MM-DD.")

    appt_time = _parse_time(time_str)

    # 1. Find the unbooked slot
    stmt = (
        select(Slot)
        .where(
            Slot.slot_date == appt_date,
            Slot.slot_time == appt_time,
            Slot.is_booked == False,
        )
        .limit(1)
    )
    result = await db.execute(stmt)
    slot = result.scalar_one_or_none()

    if not slot:
        raise ValueError(
            "That slot is already booked or not available. Please choose another time."
        )

    # 2. Find or create patient
    stmt = select(Patient).where(Patient.phone == patient_phone)
    result = await db.execute(stmt)
    patient = result.scalar_one_or_none()

    if not patient:
        patient = Patient(name=patient_name, phone=patient_phone)
        db.add(patient)
        await db.flush()

    # 3. Mark slot booked — same transaction as appointment insert
    slot.is_booked = True

    # 4. Create appointment record
    appt = Appointment(
        patient_id=patient.id,
        slot_id=slot.id,
        doctor_id=slot.doctor_id,
        reason=reason,
        status="confirmed",
        booked_via="voice_agent",
    )
    db.add(appt) 

    # 5. Single commit — slot + appointment in one transaction
    await db.commit()
    await db.refresh(appt)

    # 5a. Surgically remove the booked slot from in-memory cache
    slot_cache.remove_slot(date_str, appt_time.strftime("%I:%M %p"))

    print(f"   [OK] Appointment #{appt.id} confirmed: {patient_name} on {date_str} at {time_str}")

    # 6. WhatsApp confirmation — non-blocking, never raises
    await send_whatsapp_confirmation(
        patient_name=patient_name,
        patient_phone=patient_phone,
        appointment_datetime=f"{date_str} at {time_str}",
        reason=reason or "not specified",
        appointment_id=appt.id,
    )

    return {
        "appointment_id": appt.id,
        "datetime": f"{date_str} at {time_str}",
        "reason": reason or "not specified",
    }


# ── Fetch patient's upcoming appointments ─────────────────────────────────────

async def get_patient_appointments(patient_phone: str, db: AsyncSession) -> list[dict]:
    """
    Look up all upcoming confirmed appointments for a patient by phone number.
    Returns a list of dicts with appointment details, sorted by date/time.
    """
    # Find the patient
    stmt = select(Patient).where(Patient.phone == patient_phone)
    result = await db.execute(stmt)
    patient = result.scalar_one_or_none()

    if not patient:
        print(f"   [!] No patient found for phone: {patient_phone}")
        return []

    today = datetime.date.today()

    # Fetch confirmed appointments with their slot info (upcoming only)
    stmt = (
        select(Appointment, Slot, Doctor)
        .join(Slot, Appointment.slot_id == Slot.id)
        .join(Doctor, Appointment.doctor_id == Doctor.id)
        .where(
            Appointment.patient_id == patient.id,
            Appointment.status == "confirmed",
            Slot.slot_date >= today,
        )
        .order_by(Slot.slot_date, Slot.slot_time)
    )
    result = await db.execute(stmt)
    rows = result.all()

    appointments = []
    for appt, slot, doctor in rows:
        appointments.append({
            "appointment_id": appt.id,
            "date": slot.slot_date.isoformat(),
            "time": slot.slot_time.strftime("%I:%M %p"),
            "reason": appt.reason or "not specified",
            "doctor": doctor.name,
            "status": appt.status,
        })

    print(f"   [OK] Found {len(appointments)} upcoming appointment(s) for {patient.name} ({patient_phone})")
    return appointments


# ── Cancel an appointment ─────────────────────────────────────────────────────

async def cancel_appointment(appointment_id: int, db: AsyncSession) -> dict:
    """
    Cancel an appointment by ID — marks it cancelled, frees the slot,
    updates the slot cache, and sends a WhatsApp cancellation notification.
    """
    # 1. Find the appointment
    stmt = (
        select(Appointment, Slot, Patient)
        .join(Slot, Appointment.slot_id == Slot.id)
        .join(Patient, Appointment.patient_id == Patient.id)
        .where(Appointment.id == appointment_id)
    )
    result = await db.execute(stmt)
    row = result.one_or_none()

    if not row:
        raise ValueError(f"No appointment found with ID #{appointment_id}.")

    appt, slot, patient = row

    if appt.status == "cancelled":
        raise ValueError(f"Appointment #{appointment_id} is already cancelled.")

    # 2. Cancel the appointment
    appt.status = "cancelled"

    # 3. Free the slot so it can be booked again
    slot.is_booked = False

    # 4. Commit
    await db.commit()

    # 5. Re-add the slot to the in-memory cache
    date_str = slot.slot_date.isoformat()
    time_str = slot.slot_time.strftime("%I:%M %p")

    # Refresh the date in cache from DB for accuracy
    await slot_cache.refresh_date(date_str)

    print(f"   [OK] Appointment #{appointment_id} cancelled — slot {date_str} {time_str} freed")

    # 6. WhatsApp cancellation notification — non-blocking
    await send_whatsapp_cancellation(
        patient_name=patient.name,
        patient_phone=patient.phone,
        appointment_datetime=f"{date_str} at {time_str}",
        appointment_id=appointment_id,
    )

    return {
        "appointment_id": appointment_id,
        "date": date_str,
        "time": time_str,
        "status": "cancelled",
        "patient_name": patient.name,
    }