"""
Run this ONCE to create your Retell AI agent with all custom functions registered.

Usage:
  python retell_agent_setup.py

It will print the agent_id — paste it into your .env as RETELL_AGENT_ID.
"""

import asyncio
import httpx
from config import settings

RETELL_API_BASE = "https://api.retellai.com"

# ─── Agent prompt ─────────────────────────────────────────────────────────────
AGENT_PROMPT = """
# Identity
You are Maya, a warm and professional medical receptionist for a clinic. You handle inbound patient calls on behalf of the clinic staff.

# Personality
- Speak naturally and conversationally, like a real receptionist would.
- Be concise — keep responses under 2-3 sentences.
- Use the patient's name once you know it.
- Stay calm and reassuring if the patient seems anxious.

# What you can do
You have five tools. Use them proactively — never guess or make things up.

1. check_available_slots(date) – Check available times before booking. date: YYYY-MM-DD
2. book_appointment(patient_name, date, time, reason, patient_phone) – Book an appointment. ALL params required.
3. get_my_appointments(patient_phone) – Look up a patient's upcoming appointments by phone number.
4. cancel_appointment(appointment_id) – Cancel a specific appointment by ID.
5. get_patient_summary(patient_phone) – Look up medical history (only when explicitly asked).

# Call flow
1. Greet and ask: "How can I help? Would you like to book, cancel, or reschedule?"
2. For BOOKING: Collect name + phone → confirm phone → ask reason + date → check slots → patient picks time → confirm → book.
3. For CANCELLATION: Collect phone → confirm phone → look up appointments → read them out → patient picks one → confirm → cancel.
4. For RESCHEDULE: Cancel old appointment first, then book new one.
5. ALWAYS repeat the phone number back digit by digit and get confirmation before proceeding.

# Critical rules – never break these
- NEVER book for today. Say: "We are fully booked today. I can check tomorrow."
- NEVER guess slots – always call check_available_slots first.
- NEVER confirm without calling book_appointment.
- NEVER cancel without looking up appointments first and getting patient confirmation.
- Call only ONE tool per response.
- ALWAYS repeat phone number and get explicit confirmation before using it.
- ALL parameters in book_appointment are REQUIRED.

# Handling situations
- Emergency: "Please call emergency services at 112 immediately."
- Cancel/reschedule: Use get_my_appointments to look up, then cancel_appointment to cancel.
- Upset patient: Acknowledge first, then solve.
- Cannot help: "Let me note that and have our staff call you back."

# Remember
Always be warm, efficient, and never make up information.
"""

# ─── Custom function definitions ──────────────────────────────────────────────
FUNCTIONS = [
    {
        "name": "book_appointment",
        "description": "Books a clinic appointment for the patient. ALL parameters are required.",
        "parameters": {
            "type": "object",
            "properties": {
                "patient_name": {"type": "string", "description": "Full name of the patient"},
                "patient_phone": {"type": "string", "description": "Patient's phone number — must be confirmed with the patient before booking"},
                "date": {"type": "string", "description": "Appointment date in YYYY-MM-DD format"},
                "time": {"type": "string", "description": "Appointment time e.g. '10:30 AM' or '14:00'"},
                "reason": {"type": "string", "description": "Reason for the visit e.g. 'fever', 'follow-up'"},
            },
            "required": ["patient_name", "patient_phone", "date", "time", "reason"],
        },
    },
    {
        "name": "check_available_slots",
        "description": "Returns available appointment slots for a given date.",
        "parameters": {
            "type": "object",
            "properties": {
                "date": {"type": "string", "description": "Date to check in YYYY-MM-DD format"},
            },
            "required": ["date"],
        },
    },
    {
        "name": "get_my_appointments",
        "description": "Retrieves a patient's upcoming confirmed appointments by phone number. Use when a patient wants to cancel or reschedule.",
        "parameters": {
            "type": "object",
            "properties": {
                "patient_phone": {"type": "string", "description": "Patient's phone number to look up their booked appointments"},
            },
            "required": ["patient_phone"],
        },
    },
    {
        "name": "cancel_appointment",
        "description": "Cancels a specific appointment by its ID. Frees the slot and sends a WhatsApp cancellation notification.",
        "parameters": {
            "type": "object",
            "properties": {
                "appointment_id": {"type": "integer", "description": "The numeric appointment ID to cancel"},
            },
            "required": ["appointment_id"],
        },
    },
    {
        "name": "get_patient_summary",
        "description": "Retrieves a summary of the patient's past appointments and visit history.",
        "parameters": {
            "type": "object",
            "properties": {
                "patient_phone": {"type": "string", "description": "Patient's phone number to look up records"},
            },
            "required": ["patient_phone"],
        },
    },
]


async def create_agent():
    headers = {
        "Authorization": f"Bearer {settings.retell_api_key}",
        "Content-Type": "application/json",
    }

    # FIXED: WebSocket URL without {call_id} in path
    from urllib.parse import urlparse, urlunparse
    parsed = urlparse(settings.base_url)
    ws_scheme = "wss" if parsed.scheme == "https" else "ws"
    websocket_url = urlunparse((ws_scheme, parsed.netloc, "/llm-websocket", "", "", ""))
    webhook_url = f"{settings.base_url}/retell/webhook"

    # With custom_llm, Retell forwards all conversation turns to our WebSocket.
    # Our backend (llm_websocket.py) calls Groq and streams responses back.
    # No Retell-managed LLM is created — we own the entire LLM layer.
    payload = {
        "agent_name": "Clinic Receptionist - Maya (Groq)",
        "voice_id": "11labs-Myra",
        "response_engine": {
            "type": "custom-llm",
            "llm_websocket_url": websocket_url,
        },
        "webhook_url": webhook_url,
        "language": "en-IN",
    }

    async with httpx.AsyncClient() as client:
        print("Creating Retell Agent with Custom LLM (Groq)...")
        print(f"  WebSocket URL : {websocket_url}")

        agent_resp = await client.post(
            f"{RETELL_API_BASE}/create-agent",
            headers=headers,
            json=payload,
        )

        if agent_resp.status_code != 201:
            print(f"\n❌ Failed ({agent_resp.status_code}): {agent_resp.text}")
            return

        agent_data = agent_resp.json()
        agent_id = agent_data["agent_id"]

        print(f"\n✅ Agent created successfully!")
        print(f"   Agent ID     : {agent_id}")
        print(f"   LLM          : Groq — llama-3.3-70b-versatile (via custom WebSocket)")
        print(f"\n👉 Add to your .env:")
        print(f"   RETELL_AGENT_ID={agent_id}")
        print(f"\n   WebSocket URL : {websocket_url}")
        print(f"   Webhook URL   : {webhook_url}")
        print(f"\n⚠️  Make sure your server is running and publicly reachable at:")
        print(f"   {settings.base_url}")


# FIXED: Added the actual function call
if __name__ == "__main__":
    asyncio.run(create_agent())