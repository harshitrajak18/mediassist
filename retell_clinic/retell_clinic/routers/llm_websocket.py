"""
Retell Custom LLM WebSocket endpoint — LangGraph + Groq backend.

What changed vs the old version:
  OLD: manual while-loop, accumulated tool_calls from streaming chunks,
       HTTP POST to /retell/functions, manually built message history.

  NEW: LangGraph handles the loop, tool execution, and message history.
       Tools call DB services directly. State persists via MemorySaver.
       astream_events() lets us stream tokens AND send filler phrases
       mid-tool-execution simultaneously.

WebSocket route: /llm-websocket/{call_id}
  Retell sends: call_details | ping_pong | update_only | response_required | reminder_required
  We send back: { response_id, content, content_complete, end_call }
"""

import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from langchain_core.messages import HumanMessage

from graph.builder import clinic_graph
from graph.tools import TOOL_FILLERS

router = APIRouter(tags=["LangGraph WebSocket"])

BEGIN_MESSAGE = (
    "Hi there! Thank you for calling the clinic, this is Maya. "
    "How can I help you today? Would you like to book a new appointment, "
    "cancel or reschedule an existing one, or something else?"
)
SEP = "─" * 60


@router.websocket("/llm-websocket/{call_id}")
async def llm_websocket(websocket: WebSocket, call_id: str):
    await websocket.accept()
    print(f"\n{SEP}")
    print(f"📞 WEBSOCKET CONNECTED  call_id={call_id}")
    print(SEP)

    from_number = ""

    try:
        while True:
            raw = await websocket.receive_text()
            print("___recieved Text___")
            print(raw)
            request = json.loads(raw)
            interaction_type = request.get("interaction_type", "")

            print(f"\n📨 RETELL → SERVER  [{interaction_type}]  call_id={call_id}")

            # ── call_details ──────────────────────────────────────────────────
            # First message Retell sends. Initialise graph state and greet.
            if interaction_type == "call_details":
                from_number = request.get("call", {}).get("from_number", "")
                print(f"   from_number : {from_number}")

                # Seed MemorySaver state for this call WITHOUT running any node.
                # (ainvoke would fire the agent node on empty messages — wasteful.)
                await clinic_graph.aupdate_state(
                    config={"configurable": {
                        "thread_id":   call_id,
                        "from_number": from_number,
                    }},
                    values={
                        "messages":    [],
                        "call_id":     call_id,
                        "from_number": from_number,
                    },
                )

                print(f"📤 SERVER → RETELL  [greeting]")
                await websocket.send_text(json.dumps({
                    "response_id":      0,
                    "content":          BEGIN_MESSAGE,
                    "content_complete": True,
                    "end_call":         False,
                }))
                continue

            # ── ping_pong ─────────────────────────────────────────────────────
            if interaction_type == "ping_pong":
                await websocket.send_text(json.dumps({
                    "response_type": "ping_pong",
                    "timestamp":     request.get("timestamp"),
                }))
                continue

            # ── update_only ───────────────────────────────────────────────────
            # Retell sends transcript updates mid-speech — no reply needed.
            if interaction_type == "update_only":
                continue

            if interaction_type not in ("response_required", "reminder_required"):
                print(f"   (unknown type — skipping)")
                continue

            # ── response_required / reminder_required ─────────────────────────
            response_id: int = request.get("response_id", 0)

            # Extract the latest patient utterance from Retell's transcript
            transcript = request.get("transcript", [])
            last_user_msg = ""
            for turn in reversed(transcript):
                if turn.get("role") == "user":
                    last_user_msg = turn.get("content", "").strip()
                    break

            print(f"   response_id : {response_id}")
            print(f"   patient said: {last_user_msg[:120]}")

            # LangGraph config — thread_id resumes existing MemorySaver state
            lg_config = {
                "configurable": {
                    "thread_id":   call_id,
                    "from_number": from_number,
                }
            }

            # ── Stream events from LangGraph ──────────────────────────────────
            # astream_events v2 gives us fine-grained events:
            #   on_tool_start        → filler phrase (tool is executing)
            #   on_chat_model_stream → stream tokens back to Retell
            #   on_tool_end          → tool result fed back to LLM (internal)
            #
            # We track `in_tool` so we don't stream tool_calls deltas as speech.

            in_tool = False
            filler_sent_for: set[str] = set()   # avoid duplicate fillers per tool

            async for event in clinic_graph.astream_events(
                {"messages": [HumanMessage(content=last_user_msg)]},
                config=lg_config,
                version="v2",
            ):
                kind = event["event"]
                name = event.get("name", "")

                # Tool is starting — send filler phrase once per tool
                if kind == "on_tool_start":
                    in_tool = True
                    if name not in filler_sent_for:
                        filler = TOOL_FILLERS.get(name, "One moment please.")
                        print(f"🔧 TOOL START: {name}  → filler: {filler}")
                        await websocket.send_text(json.dumps({
                            "response_id":      response_id,
                            "content":          filler,
                            "content_complete": False,
                            "end_call":         False,
                        }))
                        filler_sent_for.add(name)

                # Tool finished — back to LLM
                elif kind == "on_tool_end":
                    in_tool = False
                    result_preview = str(event.get("data", {}).get("output", ""))[:120]
                    print(f"✅ TOOL END: {name}  result: {result_preview}")

                # LLM is streaming a token
                elif kind == "on_chat_model_stream" and not in_tool:
                    chunk = event["data"].get("chunk")
                    if chunk and chunk.content:
                        # Only stream text content — skip tool_calls deltas
                        if isinstance(chunk.content, str):
                            await websocket.send_text(json.dumps({
                                "response_id":      response_id,
                                "content":          chunk.content,
                                "content_complete": False,
                                "end_call":         False,
                            }))

            # Signal that Maya's response is complete
            print(f"📤 SERVER → RETELL  [content_complete=True]")
            await websocket.send_text(json.dumps({
                "response_id":      response_id,
                "content":          "",
                "content_complete": True,
                "end_call":         False,
            }))

    except WebSocketDisconnect:
        print(f"\n{SEP}")
        print(f"📴 WEBSOCKET DISCONNECTED  call_id={call_id}")
        print(SEP)

    except Exception as exc:
        import traceback
        print(f"\n❌ WEBSOCKET ERROR  call_id={call_id}: {exc}")
        traceback.print_exc()
        try:
            await websocket.close()
        except Exception:
            pass
