import asyncio
import datetime
from database import engine, AsyncSessionLocal
from models import Slot, Doctor, DoctorAvailability, Patient, Base
from sqlalchemy import select, text


async def generate_future_slots(days_ahead: int = 30) -> None:
    """
    Generate 30-min slots for the next `days_ahead` days from doctor_availability.
    - Only uses existing active doctors -- never creates new ones
    - Idempotent: skips doctor+date combos that already have slots
    """
    async with AsyncSessionLocal() as db:
        # Fix: reset the slots PK sequence to max(id)+1 to avoid conflicts
        try:
            await db.execute(
                text("SELECT setval('slots_id_seq', COALESCE((SELECT MAX(id) FROM slots), 0) + 1, false)")
            )
            await db.commit()
        except Exception:
            await db.rollback()  # ignore if not PostgreSQL

        doc_result = await db.execute(select(Doctor).where(Doctor.is_active == True))
        doctors = doc_result.scalars().all()

        if not doctors:
            print("[!] No active doctors found -- skipping slot generation")
            return

        today = datetime.date.today()
        total_created = 0

        for doctor in doctors:
            avail_result = await db.execute(
                select(DoctorAvailability).where(
                    DoctorAvailability.doctor_id == doctor.id,
                    DoctorAvailability.is_active == True,
                )
            )
            schedules = avail_result.scalars().all()

            # Build weekday -> [(start_time, end_time)] map
            schedule_map: dict[int, list[tuple[datetime.time, datetime.time]]] = {}
            for s in schedules:
                schedule_map.setdefault(s.weekday, []).append((s.start_time, s.end_time))

            if not schedule_map:
                # Fallback: Mon-Fri 09:00-17:00 if no availability rows
                print(f"   [!] No availability for {doctor.name} -- using default Mon-Fri 09:00-17:00")
                for weekday in range(5):
                    schedule_map[weekday] = [
                        (datetime.time(9, 0), datetime.time(17, 0))
                    ]

            for offset in range(1, days_ahead + 1):
                day = today + datetime.timedelta(days=offset)
                weekday = day.weekday()

                if weekday not in schedule_map:
                    continue

                # Idempotency check -- skip if any slot exists for this doctor+date
                existing = await db.execute(
                    select(Slot.id).where(
                        Slot.doctor_id == doctor.id,
                        Slot.slot_date == day,
                    ).limit(1)
                )
                if existing.scalar_one_or_none() is not None:
                    continue

                slots_to_add = []
                for start_time, end_time in schedule_map[weekday]:
                    current = datetime.datetime.combine(day, start_time)
                    end_dt = datetime.datetime.combine(day, end_time)
                    while current + datetime.timedelta(minutes=30) <= end_dt:
                        slots_to_add.append(Slot(
                            doctor_id=doctor.id,
                            slot_date=day,
                            slot_time=current.time(),
                            is_booked=False,
                        ))
                        current += datetime.timedelta(minutes=30)

                # Flush each date batch immediately so pending inserts
                # don't pile up and conflict with the next idempotency query
                for s in slots_to_add:
                    db.add(s)
                await db.flush()
                total_created += len(slots_to_add)

            # Commit per doctor
            await db.commit()

        print(f"[OK] Slot generation done -- {total_created} new slots for {len(doctors)} doctor(s)")


async def seed_data():
    """One-time seed: tables + sample doctor + 7 days of slots + test patient."""
    print("Creating tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    print("Seeding initial data...")
    async with AsyncSessionLocal() as db:
        dr = Doctor(name="Dr. Smith", specialization="General Practice", email="smith@clinic.com")
        db.add(dr)
        await db.flush()

        today = datetime.date.today()
        for i in range(1, 8):
            day = today + datetime.timedelta(days=i)
            for hour in [9, 10, 11, 14, 15]:
                db.add(Slot(doctor_id=dr.id, slot_date=day, slot_time=datetime.time(hour, 0), is_booked=False))
                db.add(Slot(doctor_id=dr.id, slot_date=day, slot_time=datetime.time(hour, 30), is_booked=False))

        patient = Patient(name="Test Patient", phone="+919999999999", notes="Prefers early morning slots.")
        db.add(patient)
        await db.commit()

    print("[OK] Seed complete -- doctor + slots for next 7 days + test patient created.")


if __name__ == "__main__":
    asyncio.run(seed_data())