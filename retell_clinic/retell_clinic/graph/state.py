"""
CallState — the single source of truth for everything that happens during a call.

MemorySaver checkpoints this after every node, keyed by call_id (thread_id).
The `messages` field uses add_messages reducer so each turn appends cleanly.
"""

from typing import TypedDict, Annotated
from langgraph.graph.message import add_messages


class CallState(TypedDict):
    # ── Core conversation ─────────────────────────────────────────────────────
    messages: Annotated[list, add_messages]   # full LLM conversation history

    # ── Call metadata (set once on call_details, never changes) ───────────────
    call_id: str
    from_number: str                          # caller's phone — used as patient_phone fallback
