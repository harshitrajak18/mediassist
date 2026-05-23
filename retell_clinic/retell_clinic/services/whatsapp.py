import httpx
from config import settings


async def send_whatsapp_confirmation(
    patient_name: str,
    patient_phone: str,
    appointment_datetime: str,
    reason: str,
    appointment_id: int,
) -> None:
    """
    Send WhatsApp confirmation via Baileys microservice (localhost:3001).
    Never raises — a WhatsApp failure must never fail the booking.
    """
    if not patient_phone or not patient_phone.strip():
        print(f"   [!] WhatsApp skipped — no phone number provided")
        return

    # Normalize phone: strip non-digits, ensure country code for India
    # e.g. "+91-9000000001" → "919000000001"
    #       "9000000001"     → "919000000001"
    #       "7440253115"     → "917440253115"
    normalized_phone = patient_phone.replace("-", "").replace(" ", "").replace("+", "")
    normalized_phone = "".join(c for c in normalized_phone if c.isdigit())

    # If it's a 10-digit Indian mobile number (starts with 6-9), prepend 91
    if len(normalized_phone) == 10 and normalized_phone[0] in "6789":
        normalized_phone = f"91{normalized_phone}"
        print(f"   [i] Phone normalized: {patient_phone} → {normalized_phone} (added 91 country code)")

    if len(normalized_phone) < 10:
        print(f"   [!] WhatsApp skipped — phone too short after normalization: '{normalized_phone}'")
        return

    print(f"   [i] WhatsApp target: {normalized_phone} (original: {patient_phone})")

    message = (
        f"✅ *Appointment Confirmed!*\n\n"
        f"Hi {patient_name}, your appointment has been booked.\n\n"
        f"📅 *Date & Time:* {appointment_datetime}\n"
        f"🩺 *Reason:* {reason or 'Not specified'}\n"
        f"🔖 *Appointment ID:* #{appointment_id}\n\n"
        f"Please arrive 10 minutes early.\n"
        f"To cancel or reschedule, please call us directly."
    )

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                f"{settings.whatsapp_service_url}/send",
                json={"phone": normalized_phone, "message": message},
            )
            resp.raise_for_status()
            print(f"   [OK] WhatsApp confirmation sent -> {normalized_phone}")
    except httpx.ConnectError:
        print(f"   [!] WhatsApp service not running at {settings.whatsapp_service_url} -- skipping")
    except Exception as e:
        print(f"   [!] WhatsApp send failed (non-blocking) -> {e}")


def _normalize_phone(phone: str) -> str | None:
    """Normalize phone number: strip non-digits, ensure Indian country code."""
    if not phone or not phone.strip():
        return None

    normalized = phone.replace("-", "").replace(" ", "").replace("+", "")
    normalized = "".join(c for c in normalized if c.isdigit())

    # If it's a 10-digit Indian mobile number (starts with 6-9), prepend 91
    if len(normalized) == 10 and normalized[0] in "6789":
        normalized = f"91{normalized}"

    if len(normalized) < 10:
        return None

    return normalized


async def send_whatsapp_cancellation(
    patient_name: str,
    patient_phone: str,
    appointment_datetime: str,
    appointment_id: int,
) -> None:
    """
    Send WhatsApp cancellation notification via Baileys microservice.
    Never raises — a WhatsApp failure must never fail the cancellation.
    """
    normalized_phone = _normalize_phone(patient_phone)
    if not normalized_phone:
        print(f"   [!] WhatsApp cancellation skipped — invalid phone: {patient_phone}")
        return

    print(f"   [i] WhatsApp cancellation target: {normalized_phone}")

    message = (
        f"❌ *Appointment Cancelled*\n\n"
        f"Hi {patient_name}, your appointment has been cancelled.\n\n"
        f"📅 *Was scheduled for:* {appointment_datetime}\n"
        f"🔖 *Appointment ID:* #{appointment_id}\n\n"
        f"If you'd like to rebook, please call us anytime.\n"
        f"We're happy to help!"
    )

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                f"{settings.whatsapp_service_url}/send",
                json={"phone": normalized_phone, "message": message},
            )
            resp.raise_for_status()
            print(f"   [OK] WhatsApp cancellation sent -> {normalized_phone}")
    except httpx.ConnectError:
        print(f"   [!] WhatsApp service not running at {settings.whatsapp_service_url} -- skipping")
    except Exception as e:
        print(f"   [!] WhatsApp cancellation send failed (non-blocking) -> {e}")