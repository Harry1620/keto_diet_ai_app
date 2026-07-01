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

import pdf from 'pdf-parse';
import PDFDocument from 'pdfkit';
import {
  BloodReportValidation,
  DayMeal,
  LabResults,
  ParsedBloodReport,
} from '../types';
import type { CanonicalBloodMarkers } from '../types/ketoPlanning';
import type { StoredGeneratedPlan } from './plannerPersistenceService';
import { extractPdfTextWithGoogleDocumentAi } from './bloodMarkerService';

// ============================================
// PDF PARSING - BLOOD REPORTS
// ============================================

const NOT_BLOOD_REPORT_MESSAGE =
  'This is not a blood report. Please upload a blood report PDF to generate your meal plan.';

const REPORT_TEXT_NOT_READABLE_MESSAGE =
  'We could not read this PDF as a blood report. Scanned PDFs are supported when OCR is configured; upload a clearer PDF or configure Document AI OCR.';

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
  extractionMethod: BloodReportValidation['extractionMethod'] = 'digital_pdf',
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
      extractionMethod,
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
      extractionMethod,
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
      extractionMethod,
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
      extractionMethod,
      message: NO_SUPPORTED_BLOOD_MARKERS_MESSAGE,
    };
  }

  return {
    isBloodReport: true,
    detectedBloodSignals,
    detectedSupportedMarkers,
    detectedExcludedReportTypes,
    extractionMethod,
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

function extractLabResultsFromText(text: string): LabResults {
  return {
    vitaminD: extractValue(text, /(?:Vitamin\s*D|25-OH\s*Vit.*?D|Vit.*?D|VitD)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{1,3}(?:\.\d+)?)/i),
    vitaminB12: extractValue(text, /(?:Vitamin\s*B12|B12|Cobalamin|Serum\s*B12|Vit\s*B12)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,4}(?:\.\d+)?)/i),
    glucose: extractValue(text, /(?:Glucose|Blood\s*Sugar|FBS|PPBS|FASTING\s*SUGAR|POST\s*PRANDIAL\s*SUGAR|Random\s*Sugar)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,3}(?:\.\d+)?)/i),
    cholesterol: extractValue(text, /(?:Total\s*Cholesterol|Cholesterol|Lipid\s*Total|CHOL\s*Serum)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{2,3}(?:\.\d+)?)/i),
    protein: extractValue(text, /(?:Total\s*Protein|Albumin|Serum\s*Protein|PROT\s*Serum)[\s\S]*?(?:Result|Value|:)?[\s\S]*?(\d{1,2}(?:\.\d+)?)/i),
  };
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

    const labResults = extractLabResultsFromText(text);
    const validation = validateBloodReportText(text, labResults);

    if (!validation.isBloodReport && validation.code === 'REPORT_TEXT_NOT_READABLE') {
      const ocrText = await extractPdfTextWithGoogleDocumentAi(buffer);
      if (ocrText) {
        const ocrLabResults = extractLabResultsFromText(ocrText);
        return {
          labResults: ocrLabResults,
          validation: validateBloodReportText(
            ocrText,
            ocrLabResults,
            'google_document_ai',
          ),
        };
      }
    }

    return {
      labResults,
      validation,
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
        extractionMethod: 'digital_pdf',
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

interface KetoPlanPDFOptions {
  storedPlan: StoredGeneratedPlan;
  markers: CanonicalBloodMarkers | null;
}

function formatMarkerValue(value: number | null): string {
  return value === null ? 'Not available' : String(value);
}

function writeKeyValue(
  doc: PDFKit.PDFDocument,
  label: string,
  value: string,
  x: number,
  y: number,
  width: number,
): number {
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#374151').text(label, x, y, {
    width,
    continued: true,
  });
  doc.font('Helvetica').fillColor('#111827').text(` ${value}`, {
    width,
  });
  return doc.y + 4;
}

export async function generateKetoPlanReportPDF(
  options: KetoPlanPDFOptions,
): Promise<Buffer> {
  const { storedPlan, markers } = options;

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 42 });
      const chunks: Buffer[] = [];
      const green = '#2f7d57';
      const text = '#111827';
      const muted = '#6b7280';
      const pageWidth = doc.page.width - 84;

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fillColor(green).font('Helvetica-Bold').fontSize(26).text(
        'Personalized Keto Nutrition Report',
        42,
        42,
        { width: pageWidth },
      );
      doc
        .fillColor(muted)
        .font('Helvetica')
        .fontSize(10)
        .text(`Generated: ${new Date(storedPlan.created_at).toDateString()}`, {
          width: pageWidth,
        });

      let y = 105;
      doc.fillColor(green).font('Helvetica-Bold').fontSize(14).text('Profile', 42, y);
      y += 22;
      y = writeKeyValue(doc, 'Goal:', storedPlan.goal, 42, y, pageWidth);
      y = writeKeyValue(doc, 'Diet:', storedPlan.diet_type, 42, y, pageWidth);
      y = writeKeyValue(
        doc,
        'Plan:',
        `${storedPlan.status}, version ${storedPlan.version}`,
        42,
        y,
        pageWidth,
      );
      y = writeKeyValue(
        doc,
        'Profile:',
        `${storedPlan.profile.age} yrs, ${storedPlan.profile.gender}, ${storedPlan.profile.heightCm} cm, ${storedPlan.profile.weightKg} kg`,
        42,
        y,
        pageWidth,
      );

      y += 12;
      doc
        .fillColor(green)
        .font('Helvetica-Bold')
        .fontSize(14)
        .text('Blood Marker Summary', 42, y);
      y += 22;
      const markerRows: Array<[string, string]> = [
        ['Vitamin D', formatMarkerValue(markers?.vitamin_d ?? null)],
        ['Vitamin B12', formatMarkerValue(markers?.vitamin_b12 ?? null)],
        ['HbA1c', formatMarkerValue(markers?.hba1c ?? null)],
        ['Fasting Glucose', formatMarkerValue(markers?.fasting_glucose ?? null)],
        ['HDL', formatMarkerValue(markers?.hdl ?? null)],
        ['LDL', formatMarkerValue(markers?.ldl ?? null)],
        ['Triglycerides', formatMarkerValue(markers?.triglycerides ?? null)],
        ['Hemoglobin', formatMarkerValue(markers?.hemoglobin ?? null)],
        ['Ferritin', formatMarkerValue(markers?.ferritin ?? null)],
        ['CRP', formatMarkerValue(markers?.crp ?? null)],
      ];
      markerRows.forEach(([label, value], index) => {
        const columnX = index % 2 === 0 ? 42 : 300;
        const rowY = y + Math.floor(index / 2) * 18;
        writeKeyValue(doc, `${label}:`, value, columnX, rowY, 230);
      });
      y += 98;

      doc.fillColor(green).font('Helvetica-Bold').fontSize(14).text('Detected Conditions', 42, y);
      y += 20;
      doc
        .fillColor(text)
        .font('Helvetica')
        .fontSize(10)
        .text(
          storedPlan.conditions.length
            ? storedPlan.conditions.join(', ')
            : 'No supported deficiency conditions detected.',
          42,
          y,
          { width: pageWidth },
        );
      y = doc.y + 14;

      doc.fillColor(green).font('Helvetica-Bold').fontSize(14).text('Keto Targets', 42, y);
      y += 22;
      y = writeKeyValue(doc, 'Calories:', String(storedPlan.targets.calories), 42, y, pageWidth);
      y = writeKeyValue(
        doc,
        'Protein:',
        `${storedPlan.targets.proteinGrams}g`,
        42,
        y,
        pageWidth,
      );
      y = writeKeyValue(
        doc,
        'Net carbs:',
        `${storedPlan.targets.netCarbsRange[0]}-${storedPlan.targets.netCarbsRange[1]}g/day`,
        42,
        y,
        pageWidth,
      );
      y = writeKeyValue(doc, 'Fat:', `${storedPlan.targets.fatGrams}g`, 42, y, pageWidth);

      doc.addPage();
      y = 42;
      doc.fillColor(green).font('Helvetica-Bold').fontSize(18).text('7-Day Keto Meal Plan', 42, y);
      y += 32;

      storedPlan.plan.forEach((day) => {
        const requiredHeight = 104;
        if (y + requiredHeight > doc.page.height - 70) {
          doc.addPage();
          y = 42;
        }

        doc
          .strokeColor('#d1d5db')
          .rect(42, y, pageWidth, requiredHeight)
          .stroke();
        doc
          .fillColor(green)
          .font('Helvetica-Bold')
          .fontSize(12)
          .text(day.day.toUpperCase(), 54, y + 10, { width: pageWidth - 24 });

        let mealY = y + 30;
        for (const [mealType, meal] of Object.entries(day.meals)) {
          doc
            .fillColor(text)
            .font('Helvetica-Bold')
            .fontSize(9)
            .text(`${mealType}:`, 54, mealY, { continued: true });
          doc.font('Helvetica').text(` ${meal.title}`, {
            width: pageWidth - 24,
          });
          mealY = doc.y + 3;
        }

        doc
          .fillColor(muted)
          .fontSize(8)
          .text(
            `Totals: ${day.totals.calories} kcal, Protein ${day.totals.protein}g, Fat ${day.totals.fat}g, Net carbs ${day.totals.netCarbs}g`,
            54,
            y + requiredHeight - 18,
            { width: pageWidth - 24 },
          );
        y += requiredHeight + 12;
      });

      doc.addPage();
      y = 42;
      doc.fillColor(green).font('Helvetica-Bold').fontSize(18).text('Keto Compliance Summary', 42, y);
      y += 30;
      y = writeKeyValue(
        doc,
        'Keto compliant:',
        storedPlan.validation.keto_compliant ? 'Yes' : 'No',
        42,
        y,
        pageWidth,
      );
      y = writeKeyValue(
        doc,
        'Net carb range:',
        `${storedPlan.validation.daily_net_carbs_range_g[0]}-${storedPlan.validation.daily_net_carbs_range_g[1]}g/day`,
        42,
        y,
        pageWidth,
      );
      y += 8;
      doc.fillColor(green).font('Helvetica-Bold').fontSize(14).text('Recommended Foods', 42, y);
      y += 20;
      doc
        .fillColor(text)
        .font('Helvetica')
        .fontSize(10)
        .text(
          storedPlan.recommended_foods.length
            ? storedPlan.recommended_foods.join(', ')
            : 'Leafy vegetables, paneer or tofu, mushrooms, nuts, seeds, avocado, coconut, olive oil, ghee, eggs or seafood only when compatible with the selected diet.',
          42,
          y,
          { width: pageWidth },
        );
      y = doc.y + 18;
      doc.fillColor(green).font('Helvetica-Bold').fontSize(14).text('Foods to Avoid', 42, y);
      y += 20;
      doc
        .fillColor(text)
        .font('Helvetica')
        .fontSize(10)
        .text(
          storedPlan.foods_to_avoid.length
            ? storedPlan.foods_to_avoid.join(', ')
            : 'Rice, wheat, sugar, jaggery, maida, potato, banana, mango, grapes, high-carb flour, and processed foods.',
          42,
          y,
          { width: pageWidth },
        );

      if (storedPlan.recommendations.trim()) {
        y = doc.y + 18;
        doc
          .fillColor(green)
          .font('Helvetica-Bold')
          .fontSize(14)
          .text('Dietitian Recommendations', 42, y);
        doc
          .fillColor(text)
          .font('Helvetica')
          .fontSize(10)
          .text(storedPlan.recommendations, 42, doc.y + 6, {
            width: pageWidth,
          });
      }

      if (storedPlan.override_reason) {
        y = doc.y + 18;
        doc
          .fillColor('#8a5a18')
          .font('Helvetica-Bold')
          .fontSize(11)
          .text('Clinical override recorded', 42, y);
        doc
          .fillColor(text)
          .font('Helvetica')
          .fontSize(9)
          .text(storedPlan.override_reason, 42, doc.y + 4, {
            width: pageWidth,
          });
      }

      doc
        .fillColor(muted)
        .font('Helvetica')
        .fontSize(8)
        .text(
          'This report supports general wellness and nutrition planning. It is not a medical prescription. Review abnormal biomarkers with a qualified clinician.',
          42,
          doc.page.height - 70,
          { width: pageWidth, align: 'center' },
        );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
