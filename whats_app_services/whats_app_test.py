"""
Quick test script for the WhatsApp confirmation sender.
Usage:
    python test_whatsapp.py
    python test_whatsapp.py --phone 919000000001   # override phone
    python test_whatsapp.py --all                  # run all test cases
"""

import asyncio
import argparse
import httpx
from datetime import datetime, timedelta

# ── Config ────────────────────────────────────────────────────────
WHATSAPP_SERVICE_URL = "http://localhost:3001"

# !! Change this to your actual WhatsApp number (with country code, no + or dashes)
# e.g. India: 919876543210  |  US: 12025551234
DEFAULT_TEST_PHONE = "917875117402"


# ── Core sender (mirrors your production function) ────────────────
async def send_whatsapp_confirmation(
    patient_name: str,
    patient_phone: str,
    appointment_datetime: str,
    reason: str,
    appointment_id: int,
) -> bool:
    normalized_phone = patient_phone.replace("-", "").replace(" ", "").replace("+", "")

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
                f"{WHATSAPP_SERVICE_URL}/send",
                json={"phone": normalized_phone, "message": message},
            )
            resp.raise_for_status()
            print(f"   ✅ Sent successfully → {normalized_phone}")
            return True
    except httpx.ConnectError:
        print(f"   ❌ WhatsApp service not running at {WHATSAPP_SERVICE_URL}")
        print(f"      → Make sure `npm start` is running in your whatsapp_services folder")
        return False
    except httpx.HTTPStatusError as e:
        print(f"   ❌ HTTP error {e.response.status_code}: {e.response.text}")
        return False
    except Exception as e:
        print(f"   ❌ Unexpected error: {e}")
        return False


# ── Health check ──────────────────────────────────────────────────
async def check_health() -> bool:
    print("🔍 Checking WhatsApp service health...")
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            resp = await client.get(f"{WHATSAPP_SERVICE_URL}/health")
            data = resp.json()
            connected = data.get("whatsapp_connected", False)
            uptime = round(data.get("uptime", 0), 1)
            print(f"   Service:   ✅ Running (uptime: {uptime}s)")
            print(f"   WhatsApp:  {'✅ Connected' if connected else '❌ Not connected (scan QR first)'}")
            return connected
    except httpx.ConnectError:
        print(f"   ❌ Service not reachable at {WHATSAPP_SERVICE_URL}")
        print(f"      → Run `npm start` in your whatsapp_services folder first")
        return False


# ── Test cases ────────────────────────────────────────────────────
def build_test_cases(phone: str) -> list[dict]:
    now = datetime.now()
    tomorrow = (now + timedelta(days=1)).strftime("%A, %d %b %Y at %I:%M %p")
    next_week = (now + timedelta(days=7)).strftime("%A, %d %b %Y at %I:%M %p")

    return [
        {
            "label": "Standard booking",
            "patient_name": "Ravi Kumar",
            "patient_phone": phone,
            "appointment_datetime": tomorrow,
            "reason": "Fever and cold",
            "appointment_id": 1001,
        },
        {
            "label": "No reason given",
            "patient_name": "Priya Sharma",
            "patient_phone": phone,
            "appointment_datetime": next_week,
            "reason": "",               # should show "Not specified"
            "appointment_id": 1002,
        },
        {
            "label": "Phone with dashes/spaces (normalization test)",
            "patient_name": "Amit Patel",
            "patient_phone": phone[:2] + "-" + phone[2:7] + " " + phone[7:],
            "appointment_datetime": tomorrow,
            "reason": "Routine check-up",
            "appointment_id": 1003,
        },
        {
            "label": "Phone with leading +",
            "patient_name": "Sunita Rao",
            "patient_phone": "+" + phone,
            "appointment_datetime": tomorrow,
            "reason": "Back pain",
            "appointment_id": 1004,
        },
    ]


# ── Runners ───────────────────────────────────────────────────────
async def run_single(phone: str):
    print(f"\n📤 Sending single test message to {phone}...\n")
    now = datetime.now()
    tomorrow = (now + timedelta(days=1)).strftime("%A, %d %b %Y at %I:%M %p")
    await send_whatsapp_confirmation(
        patient_name="Test Patient",
        patient_phone=phone,
        appointment_datetime=tomorrow,
        reason="General check-up",
        appointment_id=9999,
    )


async def run_all(phone: str):
    cases = build_test_cases(phone)
    print(f"\n🧪 Running {len(cases)} test cases...\n")
    passed = 0
    for i, case in enumerate(cases, 1):
        print(f"[{i}/{len(cases)}] {case['label']}")
        success = await send_whatsapp_confirmation(
            patient_name=case["patient_name"],
            patient_phone=case["patient_phone"],
            appointment_datetime=case["appointment_datetime"],
            reason=case["reason"],
            appointment_id=case["appointment_id"],
        )
        if success:
            passed += 1
        await asyncio.sleep(2)   # small delay between messages

    print(f"\n{'='*40}")
    print(f"Results: {passed}/{len(cases)} passed")
    print(f"{'='*40}\n")


# ── Entry point ───────────────────────────────────────────────────
async def main():
    parser = argparse.ArgumentParser(description="Test WhatsApp confirmation sender")
    parser.add_argument("--phone", default=DEFAULT_TEST_PHONE, help="Target phone number (digits only, with country code)")
    parser.add_argument("--all", action="store_true", help="Run all test cases")
    parser.add_argument("--skip-health", action="store_true", help="Skip health check")
    args = parser.parse_args()

    print("=" * 45)
    print("  WhatsApp Confirmation — Test Runner")
    print("=" * 45)

    if not args.skip_health:
        healthy = await check_health()
        print()
        if not healthy:
            print("⚠️  WhatsApp not connected. Messages will fail.")
            print("   Scan the QR in your terminal, then retry.\n")
            return

    if args.all:
        await run_all(args.phone)
    else:
        await run_single(args.phone)


if __name__ == "__main__":
    asyncio.run(main())