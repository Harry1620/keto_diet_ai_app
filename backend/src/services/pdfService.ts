/**
 * ==============================================================================
 * PDF SERVICE - DOCUMENT PARSING & GENERATION
 * ==============================================================================
 * 
 * Handles:
 * 1. Parsing blood report PDFs to extract lab values
 * 2. Generating meal plan PDFs for download
 * 
 * ==============================================================================
 */

// @ts-ignore - pdf-parse doesn't have proper type definitions
import pdf from 'pdf-parse';
import PDFDocument from 'pdfkit';
import { LabResults, DayMeal } from '../types';

// ============================================
// PDF PARSING - BLOOD REPORTS
// ============================================

/**
 * Extract a numeric value from text using regex.
 */
function extractValue(text: string, pattern: RegExp): number | null {
  const match = text.match(pattern);
  if (match && match[1]) {
    const num = parseFloat(match[1]);
    return isNaN(num) ? null : num;
  }
  return null;
}

/**
 * Parse a blood report PDF and extract lab values.
 * 
 * @param buffer - PDF file as Buffer
 * @returns Extracted lab results
 * 
 * FUTURE: Add more markers (iron, hemoglobin, cholesterol, etc.)
 * FUTURE: Use OCR for scanned PDFs
 * FUTURE: Use AI to understand different report formats
 */
export async function parseBloodReport(buffer: Buffer): Promise<LabResults> {
  try {
    const data = await pdf(buffer);
    const text = data.text.substring(0, 3000); // First 3000 chars

    return {
      vitaminD: extractValue(text, /Vitamin\s*D.*?(\d{1,3}(?:\.\d+)?)/i),
      vitaminB12: extractValue(text, /Vitamin\s*B12.*?(\d{2,4}(?:\.\d+)?)/i),
      
      // FUTURE: Add more extractions
      // hemoglobin: extractValue(text, /Hemoglobin.*?(\d{1,2}(?:\.\d+)?)/i),
      // bloodSugar: extractValue(text, /Glucose.*?(\d{2,3}(?:\.\d+)?)/i),
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    return {
      vitaminD: null,
      vitaminB12: null,
    };
  }
}

// ============================================
// PDF GENERATION - MEAL PLANS
// ============================================

interface PDFGenerationOptions {
  plan: DayMeal[];
  goal: string;
  foodPref: string;
}

/**
 * Generate a beautiful meal plan PDF.
 * 
 * @param options - Plan data and user preferences
 * @returns PDF as Buffer
 */
export async function generateMealPlanPDF(options: PDFGenerationOptions): Promise<Buffer> {
  const { plan, goal, foodPref } = options;

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const green = '#4f8f6a';
      const textColor = '#1f2937';
      const mutedColor = '#6b7280';

      // ─────────────────────────────────────────────────────────
      // PAGE 1: MEAL PLAN
      // ─────────────────────────────────────────────────────────

      // Title
      doc.fillColor(green)
        .fontSize(34)
        .font('Helvetica-Bold')
        .text('weekly', 40, 40)
        .text('meal plan', 40, 80);

      // Subtitle
      doc.fillColor(mutedColor)
        .fontSize(11)
        .font('Helvetica')
        .text(`Goal: ${goal} • Preference: ${foodPref}`, 40, 125);

      // Meal boxes
      let y = 160;
      const boxHeight = 75;
      const boxWidth = 300;
      const gap = 12;

      plan.forEach((day) => {
        // Box border
        doc.strokeColor(green)
          .rect(40, y, boxWidth, boxHeight)
          .stroke();

        // Day name
        doc.fillColor(textColor)
          .fontSize(11)
          .font('Helvetica-Bold')
          .text(day.day.toLowerCase(), 50, y + 10);

        // Meals
        doc.fontSize(10)
          .font('Helvetica')
          .text(`Breakfast: ${day.breakfast}`, 55, y + 28)
          .text(`Lunch: ${day.lunch}`, 55, y + 44)
          .text(`Dinner: ${day.dinner}`, 55, y + 60);

        y += boxHeight + gap;
      });

      // Grocery list (right column)
      const gx = 380;
      doc.fillColor(green)
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('grocery list', gx, 160);

      const groceryItems = [
        'Paneer / Tofu',
        'Leafy vegetables',
        'Seasonal vegetables',
        'Cooking oil / Ghee',
        'Eggs / Lentils',
        'Curd / Yogurt',
        'Basic spices',
        'Fruits (2–3 types)'
      ];

      let gy = 185;
      doc.fontSize(10).font('Helvetica').fillColor(textColor);
      groceryItems.forEach((item) => {
        doc.rect(gx, gy, 10, 10).stroke();
        doc.text(item, gx + 16, gy);
        gy += 20;
      });

      // ─────────────────────────────────────────────────────────
      // PAGE 2: NOTES
      // ─────────────────────────────────────────────────────────

      doc.addPage();

      doc.fillColor(green)
        .fontSize(26)
        .font('Helvetica-Bold')
        .text('notes', 40, 40);

      // Notes box
      doc.strokeColor(green)
        .rect(40, 80, 515, 650)
        .stroke();

      // Disclaimer
      doc.fillColor(mutedColor)
        .fontSize(8)
        .font('Helvetica')
        .text(
          'This plan supports general wellness and is not a medical prescription.',
          0, 780,
          { align: 'center', width: 595 }
        );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
