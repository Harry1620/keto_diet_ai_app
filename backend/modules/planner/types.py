# ==============================================================================
# PLANNER MODULE - TYPE DEFINITIONS
# ==============================================================================
#
# Shared types for the Meal Planner feature.
# Used by both business logic and API endpoints.
#
# ==============================================================================

from dataclasses import dataclass
from typing import Optional, Dict, List


@dataclass
class LabResults:
    """
    Extracted values from blood report analysis.
    
    Currently supports:
    - Vitamin D levels
    - Vitamin B12 levels
    
    TODO: Add more markers as needed:
    - Blood sugar (fasting/PP)
    - Hemoglobin
    - Cholesterol
    """
    vitamin_d: Optional[float] = None
    vitamin_b12: Optional[float] = None


@dataclass
class DayMealPlan:
    """A single day's meal suggestions"""
    day: str
    breakfast: str
    lunch: str
    dinner: str


# Type alias for weekly plan
WeeklyMealPlan = List[DayMealPlan]

# Type alias for day preferences
DayPreferences = Dict[str, str]  # e.g., {"monday": "veg", "tuesday": "nonveg"}
