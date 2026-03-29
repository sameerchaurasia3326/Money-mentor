import os
from dotenv import load_dotenv

load_dotenv()

import logging

# Setup configuration logging
logging.basicConfig(level=logging.INFO, format='%(message)s')
logger = logging.getLogger("Config")

load_dotenv()

# LLM Configuration
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "openai")
PRIORITIZE_LOCAL = os.getenv("PRIORITIZE_LOCAL", "False").lower() == "true"

# Provider-Specific Models
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-1.5-pro")
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "anthropic/claude-3.5-sonnet")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")

# API Keys (should be in .env)
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

# Startup Check
def validate_config():
    missing = []
    if not OPENAI_API_KEY: missing.append("OPENAI_API_KEY")
    if not GOOGLE_API_KEY: missing.append("GOOGLE_API_KEY")
    if not OPENROUTER_API_KEY: missing.append("OPENROUTER_API_KEY")
    
    if missing:
        logger.warning(f"⚠️  [Config] Missing Cloud Providers: {', '.join(missing)}")
        logger.info("ℹ️  [Config] System will fall back to available providers or local Ollama.")
    else:
        logger.info("✅ [Config] All cloud LLM providers verified.")

validate_config()
