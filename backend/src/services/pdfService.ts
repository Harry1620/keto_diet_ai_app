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
 * Improved to handle newlines between label and value.
 */
function extractValue(text: string, pattern: RegExp): number | null {
  // Use [\s\S]*? to match across newlines inside the group search
  const match = text.match(pattern);
  if (match && match[1]) {
    // Remove any commas or extra whitespace before parsing
    const cleanNum = match[1].replace(/,/g, '').trim();
    const num = parseFloat(cleanNum);
    return isNaN(num) ? null : num;
  }
  return null;
}

/**
 * Parse a blood report PDF and extract lab values.
 */
export async function parseBloodReport(buffer: Buffer): Promise<LabResults> {
  try {
    const data = await pdf(buffer);
    const text = data.text;
    
    console.log('[DEBUG] PDF Extracted Text Length:', text.length);
    // Log more text context for troubleshooting if parsing fails
    if (text.length < 50) {
      console.warn('[WARN] PDF text extraction yielded very little content. PDF might be an image/scan.');
    }

    return {
      vitaminD: extractValue(text, /(?:Vitamin\s*D|25-OH\s*Vit.*?D|Vit.*?D|VitD)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{1,3}(?:\.\d+)?)/i),
      vitaminB12: extractValue(text, /(?:Vitamin\s*B12|B12|Cobalamin|Serum\s*B12|Vit\s*B12)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,4}(?:\.\d+)?)/i),
      glucose: extractValue(text, /(?:Glucose|Blood\s*Sugar|FBS|PPBS|FASTING\s*SUGAR|POST\s*PRANDIAL\s*SUGAR|Random\s*Sugar)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,3}(?:\.\d+)?)/i),
      cholesterol: extractValue(text, /(?:Total\s*Cholesterol|Cholesterol|Lipid\s*Total|CHOL\s*Serum)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,3}(?:\.\d+)?)/i),
      protein: extractValue(text, /(?:Total\s*Protein|Albumin|Serum\s*Protein|PROT\s*Serum)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{1,2}(?:\.\d+)?)/i),
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    return {
      vitaminD: null,
      vitaminB12: null,
      glucose: null,
      cholesterol: null,
      protein: null,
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
      // Sized to fit all 7 days within A4 margins
      let y = 130;
      const boxHeight = 80;
      const boxWidth = 320;
      const gap = 6;
      const textWidth = boxWidth - 52;

      plan.forEach((day) => {
        // Box border
        doc.strokeColor(green)
          .rect(40, y, boxWidth, boxHeight)
          .stroke();

        // Day name
        doc.fillColor(textColor)
          .fontSize(11)
          .font('Helvetica-Bold')
          .text(day.day.toLowerCase(), 50, y + 10, { width: textWidth });

        // Meals
        doc.fontSize(9.1)
          .font('Helvetica')
          .text(
            `Breakfast: ${day.breakfast.name} (P:${day.breakfast.protein}g C:${day.breakfast.carbs}g F:${day.breakfast.fat}g)`,
            55,
            y + 20,
            { width: textWidth, lineGap: 1 }
          )
          .text(
            `Lunch: ${day.lunch.name} (P:${day.lunch.protein}g C:${day.lunch.carbs}g F:${day.lunch.fat}g)`,
            55,
            y + 33,
            { width: textWidth, lineGap: 1 }
          )
          .text(
            `Dinner: ${day.dinner.name} (P:${day.dinner.protein}g C:${day.dinner.carbs}g F:${day.dinner.fat}g)`,
            55,
            y + 46,
            { width: textWidth, lineGap: 1 }
          );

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
