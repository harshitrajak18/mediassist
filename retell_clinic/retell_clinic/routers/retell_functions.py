"""
Retell calls this endpoint mid-conversation whenever the agent
needs to perform an action (book appointment, check slots, get summary).
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from services.appointment import book_appointment, get_available_slots
from services.patient import get_patient_summary
import json

router = APIRouter(prefix="/retell", tags=["Retell Functions"])

SEP = "─" * 60


@router.post("/functions")
async def handle_function(body: dict, db: AsyncSession = Depends(get_db)):
    fn_name: str = body.get("name", "")
    args: dict = body.get("arguments", {})
    call_info: dict = body.get("call", {})
    caller_phone: str = call_info.get("from_number", "")

    print(f"\n{SEP}")
    print(f"⚙️  FUNCTION CALLED: {fn_name}")
    print(f"   call_id      : {call_info.get('call_id', 'N/A')}")
    print(f"   caller_phone : {caller_phone}")
    print(f"   arguments    : {json.dumps(args, indent=2)}")
    print(SEP)

    # ── book_appointment ──────────────────────────────────────────────────────
    if fn_name == "book_appointment":
        patient_name = args.get("patient_name", "Unknown")
        patient_phone = args.get("patient_phone") or caller_phone
        date_str = args.get("date", "")
        time_str = args.get("time", "")
        reason = args.get("reason")

        print(f"   patient_name  : {patient_name}")
        print(f"   patient_phone : {patient_phone}")
        print(f"   date          : {date_str}")
        print(f"   time          : {time_str}")
        print(f"   reason        : {reason}")

        if not date_str or not time_str:
            result = "I need both a date and time to book the appointment."
            print(f"   ⚠️  Missing date/time → returning: {result}")
            return {"result": result}

        try:
            appt = await book_appointment(
                patient_name=patient_name,
                patient_phone=patient_phone,
                date_str=date_str,
                time_str=time_str,
                reason=reason,
                db=db,
            )
            result = (
                f"Your appointment has been booked for {appt['datetime']}. "
                f"Reason: {appt['reason']}. Appointment ID is {appt['appointment_id']}."
            )
            print(f"   ✅ Booked → appointment_id={appt['appointment_id']}  datetime={appt['datetime']}")
            return {"result": result}
        except ValueError as e:
            print(f"   ❌ Booking error: {e}")
            return {"result": str(e)}

    # ── check_available_slots ─────────────────────────────────────────────────
    elif fn_name == "check_available_slots":
        date_str = args.get("date", "")
        print(f"   date: {date_str}")

        if not date_str:
            result = "Please provide a date to check available slots."
            print(f"   ⚠️  No date provided → {result}")
            return {"result": result}

        slots = await get_available_slots(date_str, db)
        print(f"   All available slots ({len(slots)}): {slots}")

        if not slots:
            result = f"No available slots on {date_str}."
            print(f"   ℹ️  No slots → {result}")
            return {"result": result}

        slots_preview = slots[:5]
        extra = "And more available too. " if len(slots) > 5 else ""
        result = f"Available slots on {date_str}: {', '.join(slots_preview)}. {extra}"
        print(f"   ✅ Returning slots: {slots_preview}")
        return {"result": result}

    # ── get_patient_summary ───────────────────────────────────────────────────
    elif fn_name == "get_patient_summary":
        phone = args.get("patient_phone") or caller_phone
        print(f"   phone: {phone}")

        if not phone:
            result = "I don't have a phone number to look up patient records."
            print(f"   ⚠️  No phone → {result}")
            return {"result": result}

        summary = await get_patient_summary(phone, db)
        print(f"   ✅ Summary returned:\n{summary}")
        return {"result": summary}

    # ── unknown function ──────────────────────────────────────────────────────
    else:
        print(f"   ❌ Unknown function: {fn_name}")
        raise HTTPException(status_code=400, detail=f"Unknown function: {fn_name}")
