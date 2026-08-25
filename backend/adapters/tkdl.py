import os

# TKDL Ayurvedic Herbs & Formulation Database mapping
TKDL_DATABASE = {
    "triphala": {
        "tkdl_id": "AY/1503",
        "book_reference": "Charaka Samhita, Chikitsa Sthana, Chapter 1-1, Verse 76-80",
        "language_of_entry": "Sanskrit",
        "ipc_class": "A61K 36/185",
        "status": "Prior Art Confirmed",
        "description": "Combination formulation of Amalaki, Haritaki, and Bibhitaki. Described for Rasayana (rejuvenation), digestive disorders, and vision enhancement."
    },
    "ashwagandha": {
        "tkdl_id": "AY/904",
        "book_reference": "Ashtanga Hridayam, Sutra Sthana, Chapter 15, Verse 12",
        "language_of_entry": "Sanskrit",
        "ipc_class": "A61K 36/81",
        "status": "Prior Art Confirmed",
        "description": "Withania somnifera. Described for Balya (strength promoter), Rasayana, and treatment of Vata disorders."
    },
    "sarpagandha": {
        "tkdl_id": "AY/324",
        "book_reference": "Sushruta Samhita, Kalpa Sthana, Chapter 8, Verse 45",
        "language_of_entry": "Sanskrit",
        "ipc_class": "A61K 36/72",
        "status": "Prior Art Confirmed",
        "description": "Rauvolfia serpentina. Described as an antidote for snake bites and for calming the mind (insomnia and hypertension applications)."
    },
    "turmeric": {
        "tkdl_id": "AY/45",
        "book_reference": "Charaka Samhita, Sutra Sthana, Chapter 4, Verse 11",
        "language_of_entry": "Sanskrit",
        "ipc_class": "A61K 36/9066",
        "status": "Prior Art Confirmed",
        "description": "Curcuma longa (Haridra). Described for wound healing, skin diseases (Kustha), and blood purification."
    },
    "neem": {
        "tkdl_id": "AY/108",
        "book_reference": "Sushruta Samhita, Sutra Sthana, Chapter 46, Verse 252",
        "language_of_entry": "Sanskrit",
        "ipc_class": "A61K 36/58",
        "status": "Prior Art Confirmed",
        "description": "Azadirachta indica (Nimba). Described for its antimicrobial properties, fever reducer, and pest management."
    }
}

def check_tkdl(query: str):
    """
    Checks if query contains known traditional Ayurvedic ingredients.
    Returns TKDL reference details if matched.
    """
    query_lower = query.lower()
    matches = []
    
    for herb, details in TKDL_DATABASE.items():
        if herb in query_lower:
            matches.append({
                "herb": herb.capitalize(),
                **details
            })
            
    return matches
