from pathlib import Path
from pydantic_settings import BaseSettings

# Walk up until we find .env so the script works from any subdirectory
def _find_env() -> str:
    here = Path(__file__).resolve().parent
    for directory in [here, *here.parents]:
        candidate = directory / ".env"
        if candidate.exists():
            return str(candidate)
    return ".env"  # fallback — let pydantic raise a clear error

class Settings(BaseSettings):
    retell_api_key: str
    retell_agent_id: str = ""
    retell_webhook_secret: str = ""
    database_url: str = "sqlite+aiosqlite:///./clinic.db"
    base_url: str
    openai_api_key: str = ""
    groq_api_key: str = ""
    whatsapp_service_url: str = "http://localhost:3001"

    class Config:
        env_file = _find_env()

settings = Settings()
