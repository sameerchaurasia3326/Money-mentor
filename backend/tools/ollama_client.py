import httpx
import json
import logging
from config import settings

logger = logging.getLogger("OllamaClient")

OLLAMA_URL = "http://localhost:11434/api/generate"

async def generate_local_response(prompt: str, model: str = None) -> str:
    """
    Calls the local Ollama HTTP API to generate text.
    Handles response parsing from JSON chunks.
    """
    if model is None:
        model = settings.OLLAMA_MODEL
    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False # Getting the full response at once for simpler helper logic
    }
    
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(OLLAMA_URL, json=payload)
            response.raise_for_status()
            
            data = response.json()
            return data.get("response", "")
            
    except Exception as e:
        logger.error(f"❌ [Ollama] Direct API call failed: {str(e)}")
        return f"Error: Failed to connect to local Ollama. Ensure 'ollama run {model}' is active."

if __name__ == "__main__":
    # Quick test harness (would require 'ollama' running)
    import asyncio
    async def test():
        ans = await generate_local_response("Why is compounding interest powerful?")
        print(f"Ollama Says: {ans}")
    
    # asyncio.run(test())
