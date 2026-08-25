import os
import requests

BHASHINI_API_KEY = os.getenv("BHASHINI_API_KEY", "")
BHASHINI_USER_ID = os.getenv("BHASHINI_USER_ID", "")
BHASHINI_APP_ID = os.getenv("BHASHINI_APP_ID", "")

# Local translation dictionaries for demonstration mode
HI_DICTIONARY = {
    "can i patent triphala?": "क्या मैं त्रिफला का पेटेंट करा सकता हूँ?",
    "i made a new herbal cream.": "मैंने एक नई हर्बल क्रीम बनाई है।",
    "is sarpagandha from kerala subject to abs?": "क्या केरल से सर्पगंधा ABS (पहुंच और लाभ साझाकरण) के अधीन है?",
    "patentability query detected": "पेटेंट क्षमता प्रश्न का पता चला",
    "classical ayurvedic formulation": "शास्त्रीय आयुर्वेदिक योग",
    "section 3(p) & section 3(e)": "धारा 3(p) और धारा 3(e)",
    "india code (patents act)": "इंडिया कोड (पेटेंट अधिनियम)",
    "classical ayurvedic medicine": "शास्त्रीय आयुर्वेदिक दवा",
    "patent-proprietary medicine": "पेटेंट-मालिकाना दवा",
    "ayurveda-aahar": "आयुर्वेद-आहार",
    "cosmetic": "कॉस्मेटिक",
    "traditional knowledge patentability check.": "पारंपरिक ज्ञान पेटेंट योग्यता जांच।",
    "no official citations were found in the current legal corpus for this query. the platform cannot generate a verified response.": "इस प्रश्न के लिए वर्तमान कानूनी संग्रह में कोई आधिकारिक उद्धरण नहीं मिले। प्लेटफॉर्म सत्यापित प्रतिक्रिया उत्पन्न नहीं कर सकता है।"
}

REVERSE_HI_DICTIONARY = {v.lower(): k for k, v in HI_DICTIONARY.items()}

SUPPORTED_LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "bn": "Bengali",
    "ta": "Tamil",
    "te": "Telugu",
    "mr": "Marathi",
    "gu": "Gujarati",
    "kn": "Kannada",
    "ml": "Malayalam",
    "pa": "Punjabi"
}

def translate_text(text: str, source_lang: str, target_lang: str) -> str:
    """
    Translates text between English and target Indian languages.
    Uses Bhashini API if keys exist; otherwise falls back to static dictionary (demo mode).
    """
    if source_lang == target_lang:
        return text

    # Check if Bhashini credentials are set
    if BHASHINI_API_KEY and BHASHINI_USER_ID and BHASHINI_APP_ID:
        try:
            # Official Bhashini ULCA API Endpoint
            url = "https://meity-auth.ulcacognitivelabs.com/v2/auth/key-flow"
            headers = {
                "userID": BHASHINI_USER_ID,
                "ulcaApiKey": BHASHINI_API_KEY,
                "Content-Type": "application/json"
            }
            # Step 1: Get compute config
            payload = {
                "pipelineTasks": [
                    {
                        "taskType": "translation",
                        "config": {
                            "language": {
                                "sourceLanguage": source_lang,
                                "targetLanguage": target_lang
                            }
                        }
                    }
                ],
                "pipelineRequestConfig": {
                    "pipelineId": "60a4f5b5f5480f0814f86d63"
                }
            }
            response = requests.post(url, headers=headers, json=payload, timeout=5)
            if response.status_code == 200:
                res_data = response.json()
                compute_url = res_data["pipelineInferenceAPIEndPoint"]["callbackUrl"]
                compute_headers = {
                    res_data["pipelineInferenceAPIEndPoint"]["inferenceApiKey"]["name"]: res_data["pipelineInferenceAPIEndPoint"]["inferenceApiKey"]["value"]
                }
                
                # Step 2: Call translation inference
                compute_payload = {
                    "pipelineTasks": [
                        {
                            "taskType": "translation",
                            "config": {
                                "language": {
                                    "sourceLanguage": source_lang,
                                    "targetLanguage": target_lang
                                }
                            }
                        }
                    ],
                    "inputData": {
                        "input": [
                            {
                                "source": text
                            }
                        ]
                    }
                }
                inf_res = requests.post(compute_url, headers=compute_headers, json=compute_payload, timeout=5)
                if inf_res.status_code == 200:
                    return inf_res.json()["pipelineResponse"][0]["output"][0]["target"]
        except Exception as e:
            # Fallback to local dictionary on API exception
            pass

    # Demonstration Mode fallback
    text_lower = text.lower().strip().rstrip("?").rstrip(".")
    
    # Try translation mapping
    if source_lang == "en" and target_lang == "hi":
        for key, val in HI_DICTIONARY.items():
            key_clean = key.lower().strip().rstrip("?").rstrip(".")
            if key_clean in text_lower or text_lower in key_clean:
                return val
        return f"[अनुवादित: {text}]"
    
    elif source_lang == "hi" and target_lang == "en":
        for val, key in REVERSE_HI_DICTIONARY.items():
            val_clean = val.lower().strip().rstrip("?").rstrip(".")
            if val_clean in text_lower or text_lower in val_clean:
                return key
        return text

    # Fallback indicator
    return f"[{SUPPORTED_LANGUAGES.get(target_lang, target_lang)} translation of: {text}]"
