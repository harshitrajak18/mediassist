import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models import Patient

async def get_patient_summary(phone: str, db: AsyncSession) -> str:
    """Lookup patient profile by phone"""
    stmt = select(Patient).where(Patient.phone == phone)
    result = await db.execute(stmt)
    patient = result.scalar_one_or_none()

    if not patient:
        return "No patient found with this phone number."

    summary = f"Patient Profile: {patient.name}\n"
    if patient.date_of_birth:
        age_days = (datetime.date.today() - patient.date_of_birth).days
        summary += f"- Age: {age_days // 365} years\n"
    if patient.allergies:
        summary += f"- Allergies: {patient.allergies}\n"
    if patient.notes:
        summary += f"- Notes: {patient.notes}\n"

    return summary
