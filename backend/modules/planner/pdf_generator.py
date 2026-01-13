# ==============================================================================
# PLANNER MODULE - PDF GENERATOR
# ==============================================================================
#
# Creates beautifully formatted meal plan PDFs.
#
# DESIGN:
# - Clean, minimal aesthetic
# - Green accent color (wellness theme)
# - Two pages: Meal plan + Grocery list, Notes
#
# IMPLEMENTATION NOTES:
# - Uses ReportLab for PDF generation
# - Design is hardcoded - consider making it configurable
# - Font sizes and positions are in points (72 points = 1 inch)
#
# ==============================================================================

from io import BytesIO
from typing import List, Dict

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor


def generate_plan_pdf(
    plan: List[Dict[str, str]], 
    goal: str, 
    food_pref: str
) -> BytesIO:
    """
    Generate a PDF meal plan document.
    
    Args:
        plan: List of daily meal plans (7 days)
        goal: User's health goal (for display)
        food_pref: Food preference (for display)
    
    Returns:
        BytesIO buffer containing the PDF
    
    PDF Structure:
    - Page 1: Weekly meal plan + grocery checklist
    - Page 2: Notes section + disclaimer
    """
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    
    width, height = A4
    margin = 40
    
    # Color scheme
    green = HexColor("#4f8f6a")   # Primary accent
    text_color = HexColor("#1f2937")   # Main text
    muted = HexColor("#6b7280")   # Secondary text
    
    # ==========================================
    # PAGE 1: MEAL PLAN + GROCERY LIST
    # ==========================================
    
    # Title
    c.setFillColor(green)
    c.setFont("Helvetica-Bold", 34)
    c.drawString(margin, height - 60, "weekly")
    c.drawString(margin, height - 100, "meal plan")
    
    # Subtitle with user preferences
    c.setFont("Helvetica", 11)
    c.setFillColor(muted)
    c.drawString(margin, height - 125, f"Goal: {goal} • Preference: {food_pref}")
    
    # LEFT COLUMN: Daily meal cards
    y = height - 170
    box_height = 70
    gap = 14
    
    for day in plan:
        # Card border
        c.setStrokeColor(green)
        c.rect(margin, y - box_height, 300, box_height)
        
        # Day label
        c.setFont("Helvetica-Bold", 11)
        c.setFillColor(text_color)
        c.drawString(margin + 8, y - 16, day["day"].lower())
        
        # Meals
        c.setFont("Helvetica", 10)
        c.drawString(margin + 12, y - 34, f"Breakfast: {day['breakfast']}")
        c.drawString(margin + 12, y - 50, f"Lunch: {day['lunch']}")
        c.drawString(margin + 12, y - 66, f"Dinner: {day['dinner']}")
        
        y -= box_height + gap
    
    # RIGHT COLUMN: Grocery checklist
    grocery_x = margin + 340
    
    c.setFont("Helvetica-Bold", 14)
    c.setFillColor(green)
    c.drawString(grocery_x, height - 170, "grocery list")
    
    # Common grocery items
    # TODO: Generate this dynamically based on meal plan
    items = [
        "Paneer / Tofu",
        "Leafy vegetables",
        "Seasonal vegetables",
        "Cooking oil / Ghee",
        "Eggs / Lentils",
        "Curd / Yogurt",
        "Basic spices",
        "Fruits (2–3 types)",
    ]
    
    c.setFont("Helvetica", 10)
    grocery_y = height - 195
    
    for item in items:
        # Checkbox
        c.rect(grocery_x, grocery_y - 2, 10, 10)
        c.drawString(grocery_x + 16, grocery_y, item)
        grocery_y -= 18
    
    c.showPage()
    
    # ==========================================
    # PAGE 2: NOTES
    # ==========================================
    
    # Title
    c.setFont("Helvetica-Bold", 26)
    c.setFillColor(green)
    c.drawString(margin, height - 60, "notes")
    
    # Notes box
    c.setStrokeColor(green)
    c.rect(margin, height - 420, width - 2 * margin, 330)
    
    # Disclaimer footer
    c.setFont("Helvetica", 8)
    c.setFillColor(muted)
    c.drawCentredString(
        width / 2, 
        30, 
        "This plan supports general wellness and is not a medical prescription."
    )
    
    c.save()
    buffer.seek(0)
    
    return buffer
