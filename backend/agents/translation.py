from backend.adapters.bhashini import translate_text

class TranslationAgent:
    def __init__(self):
        pass

    def translate_input(self, state: dict) -> dict:
        """
        Translates user input to English for standard processing.
        """
        lang = state.get("language", "en")
        query = state.get("query", "")
        
        if lang != "en":
            translated_query = translate_text(query, source_lang=lang, target_lang="en")
            state["query_english"] = translated_query
            state["timeline"].append(f"Input translated from {lang.upper()} to EN")
        else:
            state["query_english"] = query
            
        return state

    def translate_output(self, state: dict) -> dict:
        """
        Translates the final response back to the user's language.
        Citations are kept unchanged to preserve official references.
        """
        lang = state.get("language", "en")
        answer = state.get("answer", "")
        
        if lang != "en" and answer:
            translated_answer = translate_text(answer, source_lang="en", target_lang=lang)
            state["answer"] = translated_answer
            state["timeline"].append(f"Response translated from EN to {lang.upper()}")
            
        return state

translation_agent = TranslationAgent()
