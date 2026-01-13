# ==============================================================================
# PLANNER MODULE - API ROUTES
# ==============================================================================
#
# FastAPI routes for the Meal Planner feature.
#
# ENDPOINTS:
# - POST /analyze: Upload blood report and get meal plan
# - POST /download-meal-plan: Generate and download PDF
#
# ==============================================================================

import json
from typing import List

from fastapi import APIRouter, UploadFile, File, Form
from fastapi.responses import StreamingResponse

from .pdf_parser import parse_pdf_bytes
from .pdf_generator import generate_plan_pdf
from .logic import summarize_health, generate_meal_plan


# Create router with prefix
router = APIRouter(prefix="/planner", tags=["Meal Planner"])


@router.post("/analyze")
async def analyze_report(
    files: List[UploadFile] = File(...),
    goal: str = Form("Lose weight"),
    food_pref: str = Form("Mostly vegetarian"),
    day_preferences: str = Form("{}"),
):
    """
    Analyze blood report and generate meal plan.
    
    Request:
    - files: PDF blood report(s)
    - goal: Health goal (lose/gain/maintain)
    - food_pref: Food preference
    - day_preferences: JSON string of per-day preferences
    
    Response:
    - summary: Health insights from blood report
    - plan: 7-day meal plan
    """
    # Parse the first uploaded file
    # TODO: Support multiple file analysis
    file_bytes = await files[0].read()
    lab_results = parse_pdf_bytes(file_bytes)
    
    # Parse day preferences from JSON string
    day_prefs = json.loads(day_preferences)
    
    # Generate health summary and meal plan
    summary = summarize_health(lab_results)
    plan = generate_meal_plan(food_pref, day_prefs)
    
    return {
        "summary": summary,
        "plan": plan,
    }


@router.post("/download-meal-plan")
async def download_meal_plan(
    goal: str = Form("Lose weight"),
    food_pref: str = Form("Mostly vegetarian"),
    day_preferences: str = Form("{}"),
):
    """
    Generate and download meal plan PDF.
    
    Request:
    - goal: Health goal (for PDF display)
    - food_pref: Food preference
    - day_preferences: JSON string of per-day preferences
    
    Response:
    - PDF file download
    """
    # Parse day preferences
    day_prefs = json.loads(day_preferences)
    
    # Generate meal plan
    plan = generate_meal_plan(food_pref, day_prefs)
    
    # Generate PDF
    pdf_buffer = generate_plan_pdf(plan, goal, food_pref)
    
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": "attachment; filename=weekly_meal_plan.pdf"
        },
    )
