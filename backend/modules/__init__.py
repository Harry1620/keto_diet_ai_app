# ==============================================================================
# MODULES INDEX
# ==============================================================================
#
# Central export for all backend modules.
#
# ARCHITECTURE:
# Each module contains:
# - types.py: Data structures
# - logic.py: Business logic
# - routes.py: API endpoints
# - __init__.py: Public exports
#
# ==============================================================================

from .planner import router as planner_router
