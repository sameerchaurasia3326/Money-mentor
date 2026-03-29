import logging
from langchain_openai import ChatOpenAI
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_community.chat_models import ChatOllama
from config import settings

# Configure logging to match guide specs
logging.basicConfig(level=logging.INFO, format='%(message)s')
logger = logging.getLogger("LLM")

def get_llm():
    """
    Returns a BaseChatModel based on LLM_PROVIDER setting, with cloud fallback.
    """
    provider = settings.LLM_PROVIDER.lower()

    # If explicitly set to ollama, use it directly
    if provider == "ollama":
        logger.info(f"🤖 Using Ollama ({settings.OLLAMA_MODEL}) as primary LLM.")
        return ChatOllama(model=settings.OLLAMA_MODEL, temperature=0)

    # Otherwise try cloud providers
    if provider in ("openai", "cloud", "auto"):
        try:
            logger.info(f"☁️ Using OpenAI ({settings.OPENAI_MODEL}).")
            return ChatOpenAI(model=settings.OPENAI_MODEL, openai_api_key=settings.OPENAI_API_KEY, temperature=0)
        except:
            pass

    try:
        logger.info(f"☁️ Falling back to Gemini ({settings.GEMINI_MODEL}).")
        return ChatGoogleGenerativeAI(model=settings.GEMINI_MODEL, google_api_key=settings.GOOGLE_API_KEY, temperature=0)
    except:
        pass

    try:
        logger.info(f"☁️ Falling back to OpenRouter ({settings.OPENROUTER_MODEL}).")
        return ChatOpenAI(
            model=settings.OPENROUTER_MODEL,
            openai_api_key=settings.OPENROUTER_API_KEY,
            openai_api_base="https://openrouter.ai/api/v1",
            default_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "AI-Money-Mentor"
            },
            temperature=0
        )
    except:
        pass

    # Final fallback
    logger.info("🤖 Final fallback to Ollama.")
    return ChatOllama(model=settings.OLLAMA_MODEL, temperature=0)

async def get_llm_response(prompt: str) -> str:
    """
    Unified LLM response generator with 4-level fallback logic.
    Returns a string. Used for conversational chat.
    """
    # level 1: OpenAI
    try:
        logger.info(f"Trying OpenAI ({settings.OPENAI_MODEL})...")
        llm = ChatOpenAI(model=settings.OPENAI_MODEL, openai_api_key=settings.OPENAI_API_KEY, temperature=0)
        resp = await llm.ainvoke(prompt)
        return resp.content
    except Exception as e:
        logger.error(f"❌ OpenAI failed: {str(e)}")

    # level 2: Gemini
    try:
        logger.info(f"Falling back to Gemini ({settings.GEMINI_MODEL})...")
        llm = ChatGoogleGenerativeAI(model=settings.GEMINI_MODEL, google_api_key=settings.GOOGLE_API_KEY, temperature=0)
        resp = await llm.ainvoke(prompt)
        return resp.content
    except Exception as e:
        logger.error(f"❌ Gemini failed: {str(e)}")

    # level 3: OpenRouter
    try:
        logger.info(f"Falling back to OpenRouter ({settings.OPENROUTER_MODEL})...")
        llm = ChatOpenAI(
            model=settings.OPENROUTER_MODEL,
            openai_api_key=settings.OPENROUTER_API_KEY,
            openai_api_base="https://openrouter.ai/api/v1",
            default_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "AI-Money-Mentor"
            },
            temperature=0
        )
        resp = await llm.ainvoke(prompt)
        return resp.content
    except Exception as e:
        logger.error(f"❌ OpenRouter failed: {str(e)}")

    # level 4: Ollama
    try:
        logger.info("Using Ollama as fallback...")
        from tools.ollama_client import generate_local_response
        ans = await generate_local_response(prompt)
        return ans
    except Exception as e:
        logger.error(f"❌ Ollama failed: {str(e)}")
        return "Critical Error: All LLM providers failed. Please check network and local Ollama status."
