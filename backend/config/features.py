# ==============================================================================
# FEATURE FLAGS - BACKEND
# ==============================================================================
#
# Backend feature flags for internal developer use.
# Mirrors frontend feature flags for consistency.
#
# USAGE:
#   from config.features import is_feature_enabled
#   if is_feature_enabled('meal_planner'):
#       # do something
#
# ==============================================================================

from dataclasses import dataclass
from typing import Dict


@dataclass
class FeatureConfig:
    """Configuration for a single feature"""
    id: str
    name: str
    is_enabled: bool
    is_premium: bool


# All features in the system
# Matches frontend feature flags
FEATURES: Dict[str, FeatureConfig] = {
    "meal_planner": FeatureConfig(
        id="meal_planner",
        name="Meal Planner",
        is_enabled=True,
        is_premium=False,
    ),
    "recipe_book": FeatureConfig(
        id="recipe_book",
        name="Recipe Book",
        is_enabled=False,  # Placeholder - not implemented
        is_premium=True,
    ),
    "athlete_module": FeatureConfig(
        id="athlete_module",
        name="Athlete Mode",
        is_enabled=False,  # Placeholder - not implemented
        is_premium=True,
    ),
    "mental_health": FeatureConfig(
        id="mental_health",
        name="Mental Wellness",
        is_enabled=False,  # Placeholder - not implemented
        is_premium=False,
    ),
}


def is_feature_enabled(feature_id: str) -> bool:
    """Check if a feature is enabled"""
    feature = FEATURES.get(feature_id)
    return feature.is_enabled if feature else False


def get_enabled_features() -> list[FeatureConfig]:
    """Get list of all enabled features"""
    return [f for f in FEATURES.values() if f.is_enabled]
