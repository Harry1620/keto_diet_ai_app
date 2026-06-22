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

// @ts-expect-error - pdf-parse doesn't have proper type definitions
import pdf from 'pdf-parse';
import PDFDocument from 'pdfkit';
import {
  BloodReportValidation,
  DayMeal,
  LabResults,
  ParsedBloodReport,
} from '../types';

// ============================================
// PDF PARSING - BLOOD REPORTS
// ============================================

const NOT_BLOOD_REPORT_MESSAGE =
  'This is not a blood report. Please upload a blood report PDF to generate your meal plan.';

const REPORT_TEXT_NOT_READABLE_MESSAGE =
  'We could not read this PDF as a blood report. Please upload a clear digital blood report PDF.';

const NO_SUPPORTED_BLOOD_MARKERS_MESSAGE =
  'This blood report does not include supported readable markers. Please upload a blood report with Vitamin D, B12, blood sugar, cholesterol, or protein values.';

const BLOOD_SIGNAL_TERMS = [
  'blood report',
  'blood test',
  'complete blood count',
  'cbc',
  'hemogram',
  'hematology',
  'haematology',
  'biochemistry',
  'serum',
  'plasma',
  'fasting blood sugar',
  'post prandial blood sugar',
  'random blood sugar',
  'lipid profile',
  'liver function test',
  'kidney function test',
  'thyroid profile',
  'pathology report',
];

const SUPPORTED_BLOOD_MARKER_TERMS = [
  'Vitamin D',
  '25-OH Vitamin D',
  'Vitamin B12',
  'B12',
  'Cobalamin',
  'Glucose',
  'Blood Sugar',
  'FBS',
  'PPBS',
  'Random Sugar',
  'Total Cholesterol',
  'Cholesterol',
  'Lipid Profile',
  'Total Protein',
  'Albumin',
  'Serum Protein',
];

const EXCLUDED_REPORT_TERMS = [
  'prescription',
  'discharge summary',
  'consultation',
  'clinical notes',
  'x-ray',
  'xray',
  'mri',
  'ct scan',
  'ultrasound',
  'sonography',
  'radiology',
  'ecg',
  'ekg',
  'urine report',
  'urinalysis',
  'stool report',
  'semen analysis',
];

function emptyLabResults(): LabResults {
  return {
    vitaminD: null,
    vitaminB12: null,
    glucose: null,
    cholesterol: null,
    protein: null,
  };
}

function hasAnyExtractedLabValue(results: LabResults): boolean {
  return Object.values(results).some((value) => value !== null);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTerm(text: string, term: string): boolean {
  const pattern = term.split(/\s+/).map(escapeRegExp).join('\\s+');
  const startsWithWord = /^[a-z0-9]/i.test(term) ? '\\b' : '';
  const endsWithWord = /[a-z0-9]$/i.test(term) ? '\\b' : '';
  return new RegExp(`${startsWithWord}${pattern}${endsWithWord}`, 'i').test(text);
}

function detectTerms(text: string, terms: string[]): string[] {
  return terms.filter((term) => matchesTerm(text, term));
}

function detectBloodSignals(text: string): string[] {
  return detectTerms(text, BLOOD_SIGNAL_TERMS);
}

function detectSupportedBloodMarkers(text: string): string[] {
  return detectTerms(text, SUPPORTED_BLOOD_MARKER_TERMS);
}

function detectExcludedReportTypes(text: string): string[] {
  return detectTerms(text, EXCLUDED_REPORT_TERMS);
}

function validateBloodReportText(
  text: string,
  labResults: LabResults,
): BloodReportValidation {
  const trimmedText = text.trim();
  const detectedBloodSignals = detectBloodSignals(trimmedText);
  const detectedSupportedMarkers = detectSupportedBloodMarkers(trimmedText);
  const detectedExcludedReportTypes = detectExcludedReportTypes(trimmedText);

  if (trimmedText.length < 50) {
    return {
      isBloodReport: false,
      code: 'REPORT_TEXT_NOT_READABLE',
      detectedBloodSignals,
      detectedSupportedMarkers,
      detectedExcludedReportTypes,
      message: REPORT_TEXT_NOT_READABLE_MESSAGE,
    };
  }

  if (detectedBloodSignals.length === 0) {
    return {
      isBloodReport: false,
      code: 'NOT_BLOOD_REPORT',
      detectedBloodSignals,
      detectedSupportedMarkers,
      detectedExcludedReportTypes,
      message: NOT_BLOOD_REPORT_MESSAGE,
    };
  }

  if (
    detectedExcludedReportTypes.length > 0 &&
    detectedSupportedMarkers.length === 0
  ) {
    return {
      isBloodReport: false,
      code: 'NOT_BLOOD_REPORT',
      detectedBloodSignals,
      detectedSupportedMarkers,
      detectedExcludedReportTypes,
      message: NOT_BLOOD_REPORT_MESSAGE,
    };
  }

  if (
    detectedSupportedMarkers.length === 0 ||
    !hasAnyExtractedLabValue(labResults)
  ) {
    return {
      isBloodReport: false,
      code: 'NO_SUPPORTED_BLOOD_MARKERS',
      detectedBloodSignals,
      detectedSupportedMarkers,
      detectedExcludedReportTypes,
      message: NO_SUPPORTED_BLOOD_MARKERS_MESSAGE,
    };
  }

  return {
    isBloodReport: true,
    detectedBloodSignals,
    detectedSupportedMarkers,
    detectedExcludedReportTypes,
  };
}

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
export async function parseBloodReport(buffer: Buffer): Promise<ParsedBloodReport> {
  try {
    const data = await pdf(buffer);
    const text = data.text || '';
    
    console.log('[DEBUG] PDF Extracted Text Length:', text.length);
    // Log more text context for troubleshooting if parsing fails
    if (text.length < 50) {
      console.warn('[WARN] PDF text extraction yielded very little content. PDF might be an image/scan.');
    }

    const labResults: LabResults = {
      vitaminD: extractValue(text, /(?:Vitamin\s*D|25-OH\s*Vit.*?D|Vit.*?D|VitD)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{1,3}(?:\.\d+)?)/i),
      vitaminB12: extractValue(text, /(?:Vitamin\s*B12|B12|Cobalamin|Serum\s*B12|Vit\s*B12)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,4}(?:\.\d+)?)/i),
      glucose: extractValue(text, /(?:Glucose|Blood\s*Sugar|FBS|PPBS|FASTING\s*SUGAR|POST\s*PRANDIAL\s*SUGAR|Random\s*Sugar)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,3}(?:\.\d+)?)/i),
      cholesterol: extractValue(text, /(?:Total\s*Cholesterol|Cholesterol|Lipid\s*Total|CHOL\s*Serum)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,3}(?:\.\d+)?)/i),
      protein: extractValue(text, /(?:Total\s*Protein|Albumin|Serum\s*Protein|PROT\s*Serum)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{1,2}(?:\.\d+)?)/i),
    };

    return {
      labResults,
      validation: validateBloodReportText(text, labResults),
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    const labResults = emptyLabResults();
    return {
      labResults,
      validation: {
        isBloodReport: false,
        code: 'REPORT_TEXT_NOT_READABLE',
        detectedBloodSignals: [],
        detectedSupportedMarkers: [],
        detectedExcludedReportTypes: [],
        message: REPORT_TEXT_NOT_READABLE_MESSAGE,
      },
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

      // Meal boxes with dynamic height; grocery list moved below
      let y = 150;
      const boxWidth = doc.page.width - 80; // respect 40pt margins
      const textWidth = boxWidth - 30; // padding inside box
      const gap = 12;
      const pageLimit = doc.page.height - 140;

      plan.forEach((day) => {
        doc.fontSize(9).font('Helvetica');
        const breakfastLine = `Breakfast: ${day.breakfast.name}`;
        const lunchLine = `Lunch: ${day.lunch.name}`;
        const dinnerLine = `Dinner: ${day.dinner.name}`;

        const bHeight = doc.heightOfString(breakfastLine, { width: textWidth, lineGap: 2 });
        const lHeight = doc.heightOfString(lunchLine, { width: textWidth, lineGap: 2 });
        const dHeight = doc.heightOfString(dinnerLine, { width: textWidth, lineGap: 2 });
        const boxHeight = 16 + bHeight + lHeight + dHeight + 18; // title + meals + padding

        // Add page break if needed
        if (y + boxHeight > pageLimit) {
          doc.addPage();
          doc.fillColor(green)
            .fontSize(22)
            .font('Helvetica-Bold')
            .text('meal plan (cont.)', 40, 40);
          doc.fillColor(mutedColor)
            .fontSize(10)
            .font('Helvetica')
            .text(`Goal: ${goal} • Preference: ${foodPref}`, 40, 65);
          y = 110;
        }

        // Box border
        doc.strokeColor(green)
          .rect(40, y, boxWidth, boxHeight)
          .stroke();

        // Day name
        doc.fillColor(textColor)
          .fontSize(11)
          .font('Helvetica-Bold')
          .text(day.day.toLowerCase(), 50, y + 12, { width: textWidth });

        // Meals (names only)
        let lineY = y + 30;
        doc.fontSize(9).font('Helvetica');
        doc.text(breakfastLine, 55, lineY, { width: textWidth, lineGap: 2 });
        lineY = doc.y + 2;
        doc.text(lunchLine, 55, lineY, { width: textWidth, lineGap: 2 });
        lineY = doc.y + 2;
        doc.text(dinnerLine, 55, lineY, { width: textWidth, lineGap: 2 });

        // Advance y
        y = lineY + gap;
      });

      // Grocery list on its own block
      if (y + 140 > pageLimit) {
        doc.addPage();
        doc.fillColor(green)
          .fontSize(22)
          .font('Helvetica-Bold')
          .text('meal plan (cont.)', 40, 40);
        doc.fillColor(mutedColor)
          .fontSize(10)
          .font('Helvetica')
          .text(`Goal: ${goal} • Preference: ${foodPref}`, 40, 65);
        y = 110;
      }

      doc.fillColor(green)
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('grocery list', 40, y + 10);

      const groceryItemsBlock = [
        'Paneer / Tofu',
        'Leafy vegetables',
        'Seasonal vegetables',
        'Cooking oil / Ghee',
        'Eggs / Lentils',
        'Curd / Yogurt',
        'Basic spices',
        'Fruits (2–3 types)'
      ];

      doc.fontSize(10).font('Helvetica').fillColor(textColor);
      let gyBlock = y + 30;
      groceryItemsBlock.forEach((item) => {
        doc.rect(40, gyBlock, 10, 10).stroke();
        doc.text(item, 56, gyBlock);
        gyBlock += 18;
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
