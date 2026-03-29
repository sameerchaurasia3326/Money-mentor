import asyncio
import httpx

async def test_ollama():
    url = "http://localhost:11434/api/generate"
    payload = {
        "model": "llama3.2",
        "prompt": "Say hello in one word.",
        "stream": False
    }
    print("Testing Ollama connectivity...")
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post(url, json=payload)
            r.raise_for_status()
            print(f"Ollama Response: {r.json().get('response')}")
    except Exception as e:
        print(f"❌ Ollama Failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_ollama())
