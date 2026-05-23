# Retell AI Clinic Backend Integration

## Project Structure
```
retell_clinic/
├── main.py                  # FastAPI app entry point
├── config.py                # Settings / env vars
├── database.py              # PostgreSQL async connection (asyncpg)
├── models.py                # DB schema + Pydantic models
├── routers/
│   ├── retell_functions.py  # Custom function handler (Retell calls this mid-call)
│   └── retell_webhooks.py   # Webhook event handler (call_ended, transcript)
├── services/
│   ├── appointment.py       # Book, check slots logic
│   ├── patient.py           # Patient summary logic
│   └── transcript.py        # Save + summarise transcripts
├── retell_agent_setup.py    # One-time script: creates Retell agent via API
├── .env.example
└── requirements.txt
```

## Setup
1. Copy `.env.example` → `.env` and fill in values
2. `pip install -r requirements.txt`
3. Create DB tables: `python models.py`
4. Create Retell agent: `python retell_agent_setup.py`
5. Run server: `uvicorn main:app --reload`
6. Expose publicly (ngrok for dev): `ngrok http 8000`
7. Paste the ngrok URL into `.env` as `BASE_URL`
