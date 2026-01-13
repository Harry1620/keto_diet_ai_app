# ==============================================================================
# PLANNER MODULE - RECIPE DATABASE
# ==============================================================================
#
# Simple recipe database for meal plan generation.
# 
# ARCHITECTURE NOTES:
# - This is a simple in-memory database for MVP
# - Future: Move to actual database (Firebase/Supabase)
# - Future: Connect to Recipe Book module
#
# HOW RECIPES ARE USED:
# - generate_plan() picks random meals from these lists
# - Selection is based on food preference (veg/non-veg)
# - Goal (lose/gain/maintain) doesn't affect recipes yet
#
# TODO: Add calorie/macro information to recipes
# TODO: Connect to Recipe Book module when implemented
# TODO: Add more variety to meal options
#
# ==============================================================================

from typing import Dict, List

# Recipe categories organized by diet type and meal type
RECIPES: Dict[str, Dict[str, List[str]]] = {
    # Vegetarian meals
    "VEG": {
        "BREAKFAST": [
            "Vegetable poha",
            "Oats upma",
            "Idli with sambar",
            "Paneer bhurji with roti",
            "Vegetable dalia",
            "Moong dal chilla",
        ],
        "LUNCH": [
            "Rajma chawal",
            "Paneer sabzi with roti",
            "Curd rice with vegetables",
            "Dal tadka with rice",
            "Mixed veg curry with chapati",
            "Chole with rice",
        ],
        "DINNER": [
            "Vegetable khichdi",
            "Mixed veg sabzi with roti",
            "Lentil soup with toast",
            "Palak paneer with roti",
            "Vegetable daliya",
            "Moong dal with rice",
        ],
    },
    
    # Non-vegetarian meals
    "NON_VEG": {
        "BREAKFAST": [
            "Egg bhurji with toast",
            "Boiled eggs & fruit",
            "Omelette with vegetables",
            "Egg paratha",
        ],
        "LUNCH": [
            "Chicken curry with rice",
            "Egg curry with roti",
            "Grilled chicken salad",
            "Fish curry with rice",
        ],
        "DINNER": [
            "Grilled chicken with veggies",
            "Light fish curry",
            "Chicken soup with bread",
            "Tandoori chicken with salad",
        ],
    },
}


def get_recipes_for_diet(diet_type: str) -> Dict[str, List[str]]:
    """
    Get recipes for a specific diet type.
    
    Args:
        diet_type: Either "VEG" or "NON_VEG"
    
    Returns:
        Dictionary of meal types to recipe lists
    """
    return RECIPES.get(diet_type, RECIPES["VEG"])
