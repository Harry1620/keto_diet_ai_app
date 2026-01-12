from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from typing import List, Optional, Dict
from io import BytesIO
import re, io, random, json
from dataclasses import dataclass

from PyPDF2 import PdfReader
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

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

def parse_pdf_bytes(file_bytes: bytes) -> LabResults:
    try:
        reader = PdfReader(BytesIO(file_bytes))
        text = ""
        for page in reader.pages[:2]:
            if page.extract_text():
                text += page.extract_text()[:1500]

        return LabResults(
            vitamin_d=extract_value(text, r"Vitamin D.*?(\d{1,3})"),
            vitamin_b12=extract_value(text, r"Vitamin B12.*?(\d{2,4})"),
        )
    except:
        return LabResults()

# ======================================================
# RECIPE DATABASE
# ======================================================

RECIPES = {
    "VEG": {
        "BREAKFAST": ["Vegetable poha", "Oats upma", "Idli with sambar", "Paneer bhurji with roti"],
        "LUNCH": ["Rajma chawal", "Paneer sabzi with roti", "Curd rice with vegetables"],
        "DINNER": ["Vegetable khichdi", "Mixed veg sabzi with roti", "Lentil soup with toast"],
    },
    "NON_VEG": {
        "BREAKFAST": ["Egg bhurji with toast", "Boiled eggs & fruit"],
        "LUNCH": ["Chicken curry with rice", "Egg curry with roti"],
        "DINNER": ["Grilled chicken with veggies", "Light fish curry"],
    },
}

# ======================================================
# BUSINESS LOGIC
# ======================================================

def summarize(results: LabResults):
    summary = []
    if results.vitamin_d and results.vitamin_d < 30:
        summary.append("Vitamin D could use gentle support")
    if results.vitamin_b12 and results.vitamin_b12 < 300:
        summary.append("Vitamin B12 looks slightly low")
    if not summary:
        summary.append("Your markers look balanced")
    return summary

def generate_plan(food_pref: str, day_preferences: Dict[str, str]):
    plan = []
    days = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"]

    for i, day in enumerate(days):
        pref = day_preferences.get(day, "veg")

        if food_pref == "Mostly vegetarian":
            diet = "VEG"
        elif pref == "nonveg":
            diet = "NON_VEG"
        else:
            diet = "VEG"

        meals = RECIPES[diet]

        plan.append({
            "day": f"Day {i+1}",
            "breakfast": random.choice(meals["BREAKFAST"]),
            "lunch": random.choice(meals["LUNCH"]),
            "dinner": random.choice(meals["DINNER"]),
        })

    return plan

# ======================================================
# PDF GENERATOR — EXACT DESIGN (UNCHANGED)
# ======================================================

def generate_plan_pdf(plan, goal, food_pref):
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)

    width, height = A4
    margin = 40

    green = HexColor("#4f8f6a")
    text = HexColor("#1f2937")
    muted = HexColor("#6b7280")

    # Title
    c.setFillColor(green)
    c.setFont("Helvetica-Bold", 34)
    c.drawString(margin, height - 60, "weekly")
    c.drawString(margin, height - 100, "meal plan")

    c.setFont("Helvetica", 11)
    c.setFillColor(muted)
    c.drawString(margin, height - 125, f"Goal: {goal} • Preference: {food_pref}")

    # LEFT COLUMN
    y = height - 170
    box_h = 70
    gap = 14

    for day in plan:
        c.setStrokeColor(green)
        c.rect(margin, y - box_h, 300, box_h)

        c.setFont("Helvetica-Bold", 11)
        c.setFillColor(text)
        c.drawString(margin + 8, y - 16, day["day"].lower())

        c.setFont("Helvetica", 10)
        c.drawString(margin + 12, y - 34, f"Breakfast: {day['breakfast']}")
        c.drawString(margin + 12, y - 50, f"Lunch: {day['lunch']}")
        c.drawString(margin + 12, y - 66, f"Dinner: {day['dinner']}")

        y -= box_h + gap

    # RIGHT COLUMN
    gx = margin + 340
    c.setFont("Helvetica-Bold", 14)
    c.setFillColor(green)
    c.drawString(gx, height - 170, "grocery list")

    items = [
        "Paneer / Tofu", "Leafy vegetables", "Seasonal vegetables",
        "Cooking oil / Ghee", "Eggs / Lentils", "Curd / Yogurt",
        "Basic spices", "Fruits (2–3 types)"
    ]

    c.setFont("Helvetica", 10)
    gy = height - 195
    for item in items:
        c.rect(gx, gy - 2, 10, 10)
        c.drawString(gx + 16, gy, item)
        gy -= 18

    c.showPage()

    # NOTES PAGE
    c.setFont("Helvetica-Bold", 26)
    c.setFillColor(green)
    c.drawString(margin, height - 60, "notes")

    c.setStrokeColor(green)
    c.rect(margin, height - 420, width - 2*margin, 330)

    c.setFont("Helvetica", 8)
    c.setFillColor(muted)
    c.drawCentredString(width/2, 30, "This plan supports general wellness and is not a medical prescription.")

    c.save()
    buffer.seek(0)
    return buffer

# ======================================================
# API ENDPOINTS
# ======================================================

@app.post("/analyze")
async def analyze(
    files: List[UploadFile] = File(...),
    goal: str = Form("Lose weight"),
    food_pref: str = Form("Mostly vegetarian"),
    day_preferences: str = Form("{}"),
):
    results = parse_pdf_bytes(await files[0].read())
    day_preferences_dict = json.loads(day_preferences)
    plan = generate_plan(food_pref, day_preferences_dict)

    return {"summary": summarize(results), "plan": plan}

@app.post("/download-meal-plan")
async def download_meal_plan(
    goal: str = Form("Lose weight"),
    food_pref: str = Form("Mostly vegetarian"),
    day_preferences: str = Form("{}"),
):
    day_preferences_dict = json.loads(day_preferences)
    plan = generate_plan(food_pref, day_preferences_dict)
    pdf = generate_plan_pdf(plan, goal, food_pref)

    return StreamingResponse(
        pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=weekly_meal_plan.pdf"},
    )