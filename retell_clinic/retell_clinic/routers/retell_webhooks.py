"""
Retell fires async webhook events to this endpoint.
We verify the signature, then handle call_ended to save transcripts.
"""

import hmac
import hashlib
import json
from fastapi import APIRouter, Depends, Request, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from services.transcript import save_transcript
from config import settings

router = APIRouter(prefix="/retell", tags=["Retell Webhooks"])

SEP = "-" * 60


def _verify_signature(raw_body: bytes, signature_header: str | None) -> bool:
    if not settings.retell_webhook_secret:
        return True
    if not signature_header:
        return False
    expected = hmac.new(
        settings.retell_webhook_secret.encode(),
        raw_body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature_header)


@router.post("/webhook")
async def retell_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    raw_body = await request.body()
    signature = request.headers.get("Retell-Signature")

    if not _verify_signature(raw_body, signature):
        print(f"\n[ERROR] WEBHOOK: Invalid signature -- rejecting request")
        raise HTTPException(status_code=401, detail="Invalid signature")

    body = json.loads(raw_body)
    event: str = body.get("event", "")
    data: dict = body.get("data", {})

    # Retell puts call_id at the root body level in some events,
    # and inside data in others — check both to be safe.
    def _get(key: str) -> str | None:
        return data.get(key) or body.get(key)

    print(f"\n{SEP}")
    print(f"[WEBHOOK] EVENT: {event}")
    print(f"   call_id : {_get('call_id') or 'N/A'}")

    # ── call_started ──────────────────────────────────────────────────────────
    if event == "call_started":
        call_id = _get("call_id") or "unknown"
        from_number = _get("from_number") or "unknown"
        to_number = _get("to_number") or "unknown"
        print(f"   from    : {from_number}")
        print(f"   to      : {to_number}")
        print(f"   [OK] Call started: {call_id}")

    # ── call_ended ────────────────────────────────────────────────────────────
    elif event == "call_ended":
        call_id = _get("call_id")
        raw_transcript = data.get("transcript") or body.get("transcript", "")
        from_number = _get("from_number")
        duration = data.get("duration_ms") or body.get("duration_ms")
        duration_seconds = int(duration / 1000) if duration else None
        disconnect_reason = _get("disconnection_reason") or "N/A"

        # Retell may send transcript as a list of objects — convert to string
        if isinstance(raw_transcript, list):
            transcript_str = json.dumps(raw_transcript)
        else:
            transcript_str = str(raw_transcript) if raw_transcript else ""

        print(f"   from_number      : {from_number}")
        print(f"   duration         : {duration_seconds}s")
        print(f"   disconnect_reason: {disconnect_reason}")
        print(f"   transcript length: {len(transcript_str)} chars")
        if transcript_str:
            print(f"   transcript preview:\n{transcript_str[:400]}")

        if call_id and transcript_str:
            record = await save_transcript(
                call_id=call_id,
                transcript=transcript_str,
                patient_phone=from_number,
                duration_seconds=duration_seconds,
                db=db,
            )
            print(f"   [OK] Transcript saved  id={record.id}  summary_len={len(record.ai_summary or '')}")
        else:
            print(f"   [!] No transcript to save (call_id={call_id}  transcript_len={len(transcript_str)})")

    # ── call_analyzed ─────────────────────────────────────────────────────────
    elif event == "call_analyzed":
        call_id = _get("call_id") or "unknown"
        print(f"   call_successful : {data.get('call_successful') or body.get('call_successful', 'N/A')}")
        print(f"   sentiment       : {data.get('user_sentiment') or body.get('user_sentiment', 'N/A')}")
        print(f"   [INFO] call_analyzed received for {call_id}")

    else:
        print(f"   [!] Unhandled event type: {event}")
        print(f"   data: {json.dumps(data, indent=2)[:300]}")

    print(SEP)
    return {"status": "ok"}
    