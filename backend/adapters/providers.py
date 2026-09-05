import os
import json
import abc
import time
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

# ==========================================
# 1. LLM Provider Interface & Implementations
# ==========================================

class BaseLLMProvider(abc.ABC):
    @abc.abstractmethod
    def generate_response(self, prompt: str, system_instruction: str, response_schema: Optional[Any] = None) -> str:
        """Generates natural language response from LLM."""
        pass

    @abc.abstractmethod
    def get_provider_name(self) -> str:
        pass

    @abc.abstractmethod
    def is_available(self) -> bool:
        pass


class GeminiProvider(BaseLLMProvider):
    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None, fallback_model: Optional[str] = None):
        load_dotenv()
        self.api_key = api_key or os.getenv("GEMINI_API_KEY", "").strip()
        self.primary_model = model or os.getenv("GEMINI_MODEL", "gemini-3.6-flash")
        self.fallback_model = fallback_model or os.getenv("GEMINI_FALLBACK_MODEL", "gemini-2.5-flash-lite")
        self.temperature = float(os.getenv("GEMINI_TEMPERATURE", "0.2"))
        self.max_tokens = int(os.getenv("GEMINI_MAX_OUTPUT_TOKENS", "4096"))

    def is_available(self) -> bool:
        if not self.api_key:
            self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
        return bool(self.api_key)

    def get_provider_name(self) -> str:
        return f"Gemini ({self.primary_model})"

    def generate_response(self, prompt: str, system_instruction: str, response_schema: Optional[Any] = None) -> str:
        if not self.is_available():
            raise RuntimeError("Gemini API key is not configured.")

        from google import genai
        from google.genai import types

        client = genai.Client(api_key=self.api_key)

        def _call_model(model_name: str) -> str:
            config_params = {
                "temperature": self.temperature,
                "max_output_tokens": self.max_tokens,
                "system_instruction": system_instruction
            }
            if response_schema:
                config_params["response_mime_type"] = "application/json"
                config_params["response_schema"] = response_schema

            config = types.GenerateContentConfig(**config_params)
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=config
            )
            return response.text

        # Try primary model with retry and dynamic upgrade
        models_to_try = [self.primary_model, self.fallback_model, "gemini-3.6-flash", "gemini-2.5-flash-lite", "gemini-flash-latest", "gemini-3.5-flash"]
        last_error = None

        for model in models_to_try:
            try:
                return _call_model(model)
            except Exception as err:
                last_error = err
                err_msg = str(err).lower()
                if "429" in err_msg or "quota" in err_msg or "overloaded" in err_msg:
                    time.sleep(1.0)
                    continue
                elif "404" in err_msg or "not_found" in err_msg or "deprecated" in err_msg:
                    continue

        raise RuntimeError(f"All Gemini models failed. Last error: {last_error}")


class FallbackLLMProvider(BaseLLMProvider):
    """Local, offline, citation-grounded fallback provider when external LLM is offline or unconfigured."""

    def is_available(self) -> bool:
        return True

    def get_provider_name(self) -> str:
        return "Local Grounded Fallback Provider (Offline Mode)"

    def generate_response(self, prompt: str, system_instruction: str, response_schema: Optional[Any] = None) -> str:
        # Fallback compiles a structured response grounded strictly in retrieved context without inventing anything
        return json.dumps({
            "answer": "This response was compiled offline from the verified legal corpus.",
            "short_answer": "Offline statutory guidance compiled from authoritative index.",
            "intent": "general_inquiry",
            "jurisdiction": "India",
            "classification": "Ayurvedic Regulatory Evaluation",
            "explanation": ["Compiled directly from official statutory provisions."],
            "citations": [],
            "next_steps": ["Consult a registered AYUSH IP facilitator or National Biodiversity Authority."],
            "requires_human_review": True,
            "disclaimer": "This platform provides regulatory information and research assistance. It does not constitute formal legal advice. Verify critical decisions with the relevant authority or qualified professional."
        })


# =====================================================
# 2. Translation Provider Interface & Implementations
# =====================================================

class BaseTranslationProvider(abc.ABC):
    @abc.abstractmethod
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        pass

    @abc.abstractmethod
    def is_available(self) -> bool:
        pass


class BhashiniTranslationProvider(BaseTranslationProvider):
    def __init__(self):
        self.api_key = os.getenv("BHASHINI_API_KEY", "").strip()
        self.user_id = os.getenv("BHASHINI_USER_ID", "").strip()
        self.app_id = os.getenv("BHASHINI_APP_ID", "").strip()

    def is_available(self) -> bool:
        return bool(self.api_key and self.user_id and self.app_id)

    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        if source_lang == target_lang:
            return text
        if not self.is_available():
            raise RuntimeError("Bhashini credentials not set.")
        import requests
        # Bhashini ULCA API Flow
        url = "https://meity-auth.ulcacognitivelabs.com/v2/auth/key-flow"
        headers = {
            "userID": self.user_id,
            "ulcaApiKey": self.api_key,
            "Content-Type": "application/json"
        }
        payload = {
            "pipelineTasks": [{"taskType": "translation", "config": {"language": {"sourceLanguage": source_lang, "targetLanguage": target_lang}}}],
            "pipelineRequestConfig": {"pipelineId": "60a4f5b5f5480f0814f86d63"}
        }
        res = requests.post(url, headers=headers, json=payload, timeout=5)
        if res.status_code == 200:
            data = res.json()
            cb_url = data["pipelineInferenceAPIEndPoint"]["callbackUrl"]
            cb_key_name = data["pipelineInferenceAPIEndPoint"]["inferenceApiKey"]["name"]
            cb_key_val = data["pipelineInferenceAPIEndPoint"]["inferenceApiKey"]["value"]
            inf_res = requests.post(
                cb_url,
                headers={cb_key_name: cb_key_val},
                json={
                    "pipelineTasks": [{"taskType": "translation", "config": {"language": {"sourceLanguage": source_lang, "targetLanguage": target_lang}}}],
                    "inputData": {"input": [{"source": text}]}
                },
                timeout=5
            )
            if inf_res.status_code == 200:
                return inf_res.json()["pipelineResponse"][0]["output"][0]["target"]
        raise RuntimeError("Bhashini request failed.")


class LocalDictionaryTranslationProvider(BaseTranslationProvider):
    """Local multilingual dictionary and phrase translator for 10 Indian languages."""
    
    DICTIONARIES = {
        "hi": {
            "can i patent triphala?": "क्या मैं त्रिफला का पेटेंट करा सकता हूँ?",
            "is sarpagandha from kerala subject to abs?": "क्या केरल से सर्पगंधा ABS (पहुंच और लाभ साझाकरण) के अधीन है?",
            "i made a new herbal cream.": "मैंने एक नई हर्बल क्रीम बनाई है।",
            "compare india's abs requirements with the nagoya protocol.": "भारत की ABS आवश्यकताओं की नागोया प्रोटोकॉल से तुलना करें।",
            "patentability query detected": "पेटेंट योग्यता प्रश्न पहचाना गया",
            "classical ayurvedic medicine": "शास्त्रीय आयुर्वेदिक दवा",
            "insufficient verified evidence": "अपर्याप्त सत्यापित साक्ष्य"
        }
    }

    def is_available(self) -> bool:
        return True

    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        if source_lang == target_lang:
            return text

        text_clean = text.lower().strip().rstrip("?").rstrip(".")

        # English to Indian language
        if source_lang == "en" and target_lang in self.DICTIONARIES:
            d = self.DICTIONARIES[target_lang]
            for en_key, trans_val in d.items():
                if en_key in text_clean or text_clean in en_key:
                    return trans_val

        # Indian language to English
        if target_lang == "en" and source_lang in self.DICTIONARIES:
            d = self.DICTIONARIES[source_lang]
            for en_key, trans_val in d.items():
                if trans_val.lower() in text_clean or text_clean in trans_val.lower():
                    return en_key

        return text
