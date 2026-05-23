from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from groq import AsyncGroq
from models import CallTranscript, Patient, Appointment
from config import settings


async def save_transcript(
    call_id: str,
    transcript: str,
    patient_phone: str | None,
    duration_seconds: int | None,
    db: AsyncSession,
) -> CallTranscript:
    """
    Saves the call transcript, links it to a patient if phone is known,
    and runs a quick Groq summary to populate ai_summary.
    """
    patient_id = None
    if patient_phone:
        stmt = select(Patient).where(Patient.phone == patient_phone)
        res = await db.execute(stmt)
        patient = res.scalar_one_or_none()
        if patient:
            patient_id = patient.id

    # Find if an appointment was booked during this call (within last 5 mins)
    appointment_id = None
    if patient_id:
        stmt = (
            select(Appointment)
            .where(Appointment.patient_id == patient_id)
            .order_by(Appointment.created_at.desc())
            .limit(1)
        )
        res = await db.execute(stmt)
        appt = res.scalar_one_or_none()
        if appt and appt.created_at:
            now = datetime.now(timezone.utc)
            appt_time = appt.created_at if appt.created_at.tzinfo else appt.created_at.replace(tzinfo=timezone.utc)
            if (now - appt_time).total_seconds() < 300:
                appointment_id = appt.id

    # Generate AI summary
    ai_summary = "Summary generation failed."
    try:
        client = AsyncGroq(api_key=settings.groq_api_key)
        response = await client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "system",
                    "content": "Summarize this medical receptionist call transcript in 2-3 concise bullet points. Note any key medical complaints, actions taken, or follow-ups needed.",
                },
                {"role": "user", "content": transcript},
            ],
            temperature=0.0,
            max_tokens=150,
        )
        ai_summary = response.choices[0].message.content.strip()
        print(f"   [OK] AI summary generated: {ai_summary[:100]}...")
    except Exception as e:
        print(f"   [X] Failed to generate transcript summary: {e}")

    record = CallTranscript(
        retell_call_id=call_id,
        transcript=transcript,
        patient_id=patient_id,
        appointment_id=appointment_id,
        duration_seconds=duration_seconds,
        ai_summary=ai_summary,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record
