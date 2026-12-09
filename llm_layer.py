from config import Config


class OptionalLLMClient:
    """
    Optional LLM abstraction layer for future paid/open-source model upgrades.
    By default (LLM_PROVIDER='none' or missing API key), the application operates
    100% locally using rule-based NLP, PyMuPDF, and knowledge retrieval.
    """

    def __init__(self):
        self.provider = (Config.LLM_PROVIDER or "none").lower()
        self.api_key = Config.LLM_API_KEY or ""
        self.model = Config.LLM_MODEL or ""

    def is_enabled(self) -> bool:
        return self.provider not in ("", "none") and bool(self.api_key)

    def generate(self, prompt: str, context: str = "") -> str | None:
        if not self.is_enabled():
            return None
        # Hook point for future OpenAI / Gemini SDK integration using server-side env keys only.
        return None
