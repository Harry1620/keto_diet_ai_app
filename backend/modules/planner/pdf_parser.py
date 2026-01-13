# ==============================================================================
# PLANNER MODULE - PDF PARSER
# ==============================================================================
#
# Extracts health markers from uploaded blood report PDFs.
#
# HOW IT WORKS:
# 1. Read PDF bytes
# 2. Extract text from first 2 pages
# 3. Use regex to find known health markers
# 4. Return structured LabResults
#
# LIMITATIONS:
# - Only works with text-based PDFs (not scanned images)
# - Regex patterns may not match all report formats
# - Currently only extracts Vitamin D and B12
#
# FUTURE IMPROVEMENTS:
# - Use OCR for scanned documents
# - Use AI/ML for better extraction
# - Support more health markers
# - Validate extracted values against normal ranges
#
# ==============================================================================

import re
from io import BytesIO
from typing import Optional

from PyPDF2 import PdfReader

from .types import LabResults


def safe_float(val: any) -> Optional[float]:
    """
    Safely convert a value to float.
    
    Handles cases like:
    - "25.5" -> 25.5
    - "25" -> 25.0
    - "< 30" -> 30.0 (extracts the number)
    - Invalid -> None
    """
    try:
        return float(val)
    except (ValueError, TypeError):
        # Try to extract a number from the string
        match = re.search(r"(\d{1,3}\.?\d*)", str(val))
        return float(match.group(1)) if match else None


def extract_value(text: str, pattern: str) -> Optional[float]:
    """
    Extract a numeric value using a regex pattern.
    
    Args:
        text: The text to search in
        pattern: Regex pattern with a capture group for the number
    
    Returns:
        Extracted float value or None
    """
    match = re.search(pattern, text, re.IGNORECASE)
    return safe_float(match.group(1)) if match else None


def parse_pdf_bytes(file_bytes: bytes) -> LabResults:
    """
    Parse a PDF blood report and extract health markers.
    
    Args:
        file_bytes: Raw bytes of the uploaded PDF
    
    Returns:
        LabResults with extracted values (None for missing values)
    
    NOTE: This is a simple implementation that may not work
    with all report formats. Consider it a starting point.
    """
    try:
        reader = PdfReader(BytesIO(file_bytes))
        
        # Extract text from first 2 pages only
        # (most reports have key values on first pages)
        text = ""
        for page in reader.pages[:2]:
            page_text = page.extract_text()
            if page_text:
                # Limit text to prevent memory issues
                text += page_text[:1500]
        
        # Extract known markers using regex
        # These patterns are examples - adjust based on actual report formats
        return LabResults(
            vitamin_d=extract_value(text, r"Vitamin D.*?(\d{1,3})"),
            vitamin_b12=extract_value(text, r"Vitamin B12.*?(\d{2,4})"),
        )
    except Exception as e:
        # Log error in production
        print(f"PDF parsing error: {e}")
        return LabResults()
