from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional, Dict
from io import BytesIO
import re, random, json
from dataclasses import dataclass

from PyPDF2 import PdfReader

# ======================================================
# APP SETUP
# ======================================================

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ======================================================
# MODELS
# ======================================================

@dataclass
class LabResults:
    vitamin_d: Optional[float] = None
    vitamin_b12: Optional[float] = None

# ======================================================
# UTILS
# ======================================================

def safe_float(val):
    try:
        return float(val)
    except:
        m = re.search(r"(\d{1,3}\.?\d*)", str(val))
        return float(m.group(1)) if m else None

def extract_value(text, pattern):
    m = re.search(pattern, text, re.IGNORECASE)
    return safe_float(m.group(1)) if m else None

# ⚡ Optimized PDF parsing (FAST)
def parse_pdf_bytes(file_bytes: bytes) -> LabResults:
    reader = PdfReader(BytesIO(file_bytes))

    # Only first 2–3 pages + limited text
    text = " ".join(
        (page.extract_text() or "")[:2000]
        for page in reader.pages[:3]
    )

    return LabResults(
        vitamin_d=extract_value(text, r"Vitamin D.*?(\d{1,3})"),
        vitamin_b12=extract_value(text, r"Vitamin B12.*?(\d{2,4})"),
    )

# ======================================================
# RECIPE DATABASE (INDIA FIRST)
# ======================================================

RECIPES = {
    "VEG": {
        "BREAKFAST": [
            "Vegetable poha",
            "Oats upma",
            "Idli with sambar",
            "Paneer bhurji with roti",
        ],
        "LUNCH": [
            "Rajma chawal",
            "Paneer sabzi with roti",
            "Curd rice with vegetables",
        ],
        "DINNER": [
            "Vegetable khichdi",
            "Mixed veg sabzi with roti",
            "Lentil soup with toast",
        ],
    },
    "NON_VEG": {
        "BREAKFAST": [
            "Egg bhurji with toast",
            "Boiled eggs & fruit",
        ],
        "LUNCH": [
            "Chicken curry with rice",
            "Egg curry with roti",
        ],
        "DINNER": [
            "Grilled chicken with veggies",
            "Light fish curry",
        ],
    },
}

# ======================================================
# BUSINESS LOGIC
# ======================================================

def summarize(results: LabResults):
    summary = []

    if results.vitamin_d is not None and results.vitamin_d < 30:
        summary.append("Vitamin D could use gentle support")

    if results.vitamin_b12 is not None and results.vitamin_b12 < 300:
        summary.append("Vitamin B12 looks slightly low")

    if not summary:
        summary.append("Your markers look balanced")

    return summary

def generate_plan(
    food_pref: str,
    day_preferences: Dict[str, str],
):
    plan = []
    days = [
        "monday", "tuesday", "wednesday",
        "thursday", "friday", "saturday", "sunday"
    ]

    for i, day in enumerate(days):
        pref = day_preferences.get(day, "veg")

        # Decide diet type
        if food_pref == "Mostly vegetarian":
            diet = "VEG"
        elif pref == "veg":
            diet = "VEG"
        elif pref == "nonveg":
            diet = "NON_VEG"
        else:  # mixed
            diet = random.choice(["VEG", "NON_VEG"])

        meals = RECIPES[diet]

        plan.append({
            "day": f"Day {i + 1}",
            "breakfast": random.choice(meals["BREAKFAST"]),
            "lunch": random.choice(meals["LUNCH"]),
            "dinner": random.choice(meals["DINNER"]),
        })

    return plan

# ======================================================
# API ENDPOINT
# ======================================================

@app.post("/analyze")
async def analyze(
    files: List[UploadFile] = File(...),
    goal: str = Form("Lose weight"),
    food_pref: str = Form("Mostly vegetarian"),
    day_preferences: str = Form("{}"),
):
    # Read PDF
    file_bytes = await files[0].read()
    results = parse_pdf_bytes(file_bytes)

    # Parse day preferences safely
    try:
        day_preferences_dict = json.loads(day_preferences)
    except:
        day_preferences_dict = {}

    plan = generate_plan(
        food_pref=food_pref,
        day_preferences=day_preferences_dict,
    )

    return {
        "summary": summarize(results),
        "plan": plan,
    }
