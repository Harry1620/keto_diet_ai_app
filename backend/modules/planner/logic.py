# ==============================================================================
# PLANNER MODULE - BUSINESS LOGIC
# ==============================================================================
#
# Core business logic for meal planning.
# This file contains the "brain" of the planner feature.
#
# ARCHITECTURE:
# - Pure business logic - no HTTP/API concerns
# - Can be used by API endpoints, CLI tools, tests, etc.
# - No direct database access - receives data as parameters
#
# ==============================================================================

import random
from typing import List, Dict

from .types import LabResults, DayPreferences
from .recipes import RECIPES


def summarize_health(results: LabResults) -> List[str]:
    """
    Generate human-readable health insights from lab results.
    
    This provides gentle, non-alarming feedback about health markers.
    NOT medical advice - just general wellness observations.
    
    Args:
        results: Extracted values from blood report
    
    Returns:
        List of human-readable health observations
    
    Example output:
        ["Vitamin D could use gentle support"]
    """
    summary = []
    
    # Vitamin D check (normal range: 30-100 ng/mL)
    if results.vitamin_d is not None and results.vitamin_d < 30:
        summary.append("Vitamin D could use gentle support")
    
    # Vitamin B12 check (normal range: 300-900 pg/mL)
    if results.vitamin_b12 is not None and results.vitamin_b12 < 300:
        summary.append("Vitamin B12 looks slightly low")
    
    # Default positive message if everything looks good
    if not summary:
        summary.append("Your markers look balanced")
    
    return summary


def generate_meal_plan(
    food_pref: str, 
    day_preferences: DayPreferences
) -> List[Dict[str, str]]:
    """
    Generate a 7-day meal plan based on user preferences.
    
    Args:
        food_pref: Overall food preference ("Mostly vegetarian" or "Includes eggs / meat")
        day_preferences: Per-day preference dict (e.g., {"monday": "veg", "tuesday": "nonveg"})
    
    Returns:
        List of 7 daily meal plans
    
    LOGIC:
    - If overall preference is vegetarian, all days are veg
    - If overall preference allows meat, check day_preferences for each day
    - Randomly select meals from the appropriate recipe list
    
    TODO: Factor in health goal (lose/gain/maintain) for portion/calorie guidance
    TODO: Avoid repeating the same meal too often
    TODO: Consider nutritional balance across the week
    """
    plan = []
    days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    
    for i, day in enumerate(days):
        # Determine diet type for this day
        day_pref = day_preferences.get(day, "veg")
        
        if food_pref == "Mostly vegetarian":
            # Always vegetarian
            diet_type = "VEG"
        elif day_pref == "nonveg":
            # Non-veg day
            diet_type = "NON_VEG"
        else:
            # Default to veg
            diet_type = "VEG"
        
        # Get recipes for this diet type
        meals = RECIPES[diet_type]
        
        # Create day's meal plan
        plan.append({
            "day": f"Day {i + 1}",
            "breakfast": random.choice(meals["BREAKFAST"]),
            "lunch": random.choice(meals["LUNCH"]),
            "dinner": random.choice(meals["DINNER"]),
        })
    
    return plan
