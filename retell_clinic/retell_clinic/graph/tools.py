"""
LangChain tools that call our services DIRECTLY — no HTTP to /retell/functions.

Key improvement over the old arch:
  Old: Groq → WebSocket handler → HTTP POST → /retell/functions → FastAPI → DB
  New: Groq → ToolNode → service function → DB

Each tool receives `from_number` via RunnableConfig so it can fall back to
the caller's phone if the LLM doesn't extract the patient's phone number.
"""

from langchain_core.tools import tool
from langchain_core.runnables import RunnableConfig
from database import AsyncSessionLocal


# ── check_available_slots ─────────────────────────────────────────────────────

@tool
async def check_available_slots(date: str) -> str:
    """
    Returns available appointment slots for a given date.
    ALWAYS call this before booking — never guess slots.
    date format: YYYY-MM-DD (e.g. '2025-04-18')
    """
    from services.appointment import get_available_slots
    async with AsyncSessionLocal() as db:
        slots = await get_available_slots(date, db)

    if not slots:
        return f"No available slots on {date}. Please ask the patient for another date."

    preview = slots[:5]
    extra = "And more slots are available too." if len(slots) > 5 else ""
    return f"Available slots on {date}: {', '.join(preview)}. {extra}"


# ── book_appointment ──────────────────────────────────────────────────────────

@tool
async def book_appointment(
    patient_name: str,
    date: str,
    time: str,
    patient_phone: str,
    reason: str,
    config: RunnableConfig,
) -> str:
    """
    Books a clinic appointment and sends a WhatsApp confirmation.
    ALL parameters are REQUIRED — do NOT call this without every single one.
    Always call check_available_slots first and wait for the patient to choose a time.
    patient_name: full name of the patient (REQUIRED)
    date: YYYY-MM-DD (REQUIRED)
    time: '10:30 AM' or '14:00' (REQUIRED)
    patient_phone: patient's phone number — must be confirmed by the patient (REQUIRED)
    reason: reason for the visit (REQUIRED)
    """
    from services.appointment import book_appointment as _book

    phone = patient_phone
    if not phone:
        return "ERROR: patient_phone is required. Please ask the patient for their phone number, repeat it back to them for confirmation, and try again."

    if not reason:
        return "ERROR: reason is required. Please ask the patient for the reason of their visit."

    async with AsyncSessionLocal() as db:
        try:
            result = await _book(
                patient_name=patient_name,
                patient_phone=phone,
                date_str=date,
                time_str=time,
                reason=reason or None,
                db=db,
            )
            return (
                f"Appointment confirmed for {result['datetime']}. "
                f"Reason: {result['reason']}. "
                f"Appointment ID: #{result['appointment_id']}."
            )
        except ValueError as e:
            return str(e)


# ── get_my_appointments ───────────────────────────────────────────────────────

@tool
async def get_my_appointments(
    patient_phone: str,
    config: RunnableConfig,
) -> str:
    """
    Retrieves a patient's upcoming confirmed appointments by phone number.
    Call this when a patient wants to cancel or reschedule — it shows them
    their booked appointments so they can choose which one to cancel.
    patient_phone: patient's phone number (REQUIRED)
    """
    from services.appointment import get_patient_appointments

    phone = patient_phone
    if not phone:
        return "ERROR: patient_phone is required to look up appointments."

    async with AsyncSessionLocal() as db:
        appointments = await get_patient_appointments(phone, db)

    if not appointments:
        return f"No upcoming appointments found for phone number {phone}. The patient may not have any booked appointments, or they might be registered with a different number."

    lines = []
    for appt in appointments:
        lines.append(
            f"• Appointment #{appt['appointment_id']}: "
            f"{appt['date']} at {appt['time']} — "
            f"Reason: {appt['reason']} — "
            f"Doctor: {appt['doctor']}"
        )

    return (
        f"Found {len(appointments)} upcoming appointment(s):\n"
        + "\n".join(lines)
        + "\n\nAsk the patient which appointment they want to cancel (by appointment number)."
    )


# ── cancel_appointment ────────────────────────────────────────────────────────

@tool
async def cancel_appointment(
    appointment_id: int,
    config: RunnableConfig,
) -> str:
    """
    Cancels a specific appointment by its ID.
    Frees the slot so it can be rebooked, and sends a WhatsApp cancellation notification.
    ONLY call this after the patient has confirmed which appointment they want to cancel.
    appointment_id: the numeric appointment ID (e.g. 5) (REQUIRED)
    """
    from services.appointment import cancel_appointment as _cancel

    async with AsyncSessionLocal() as db:
        try:
            result = await _cancel(appointment_id=appointment_id, db=db)
            return (
                f"Appointment #{result['appointment_id']} has been cancelled. "
                f"It was scheduled for {result['date']} at {result['time']}. "
                f"The slot is now available for other patients. "
                f"A WhatsApp cancellation confirmation has been sent to {result['patient_name']}."
            )
        except ValueError as e:
            return str(e)


# ── get_patient_summary ───────────────────────────────────────────────────────

@tool
async def get_patient_summary(
    patient_phone: str,
    config: RunnableConfig,
) -> str:
    """
    Retrieves a patient's profile, past appointments, allergies, and medical notes.
    Call this when the patient asks about their history or when they identify themselves.
    patient_phone: patient's phone number
    """
    from services.patient import get_patient_summary as _summary

    phone = patient_phone or config.get("configurable", {}).get("from_number", "")
    if not phone:
        return "No phone number available to look up patient records."

    async with AsyncSessionLocal() as db:
        return await _summary(phone, db)


# ── exported list for ToolNode and LLM binding ───────────────────────────────

TOOLS = [
    check_available_slots,
    book_appointment,
    get_my_appointments,
    cancel_appointment,
    get_patient_summary,
]

TOOL_FILLERS = {
    "check_available_slots":  "Let me pull up the available times for you.",
    "book_appointment":       "One moment while I secure that slot for you.",
    "get_my_appointments":    "Let me look up your appointments.",
    "cancel_appointment":     "One moment while I cancel that appointment for you.",
    "get_patient_summary":    "Give me just a moment while I look that up.",
}
