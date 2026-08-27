import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// Route tests exercise multipart handling and the public response contract. The
// PDF parser itself is kept behind this boundary and marker extraction from text
// is covered independently in bloodMarkerService.test.ts.
vi.mock('pdf-parse', () => ({
  PDFParse: class {
    private readonly data: Uint8Array;

    constructor({ data }: { data: Uint8Array }) {
      this.data = data;
    }

    async getText() {
      return { text: Buffer.from(this.data).toString('utf8') };
    }

    async destroy() {}
  },
}));

import app from './index';

let server: Server;
let baseUrl: string;

function createTextPdf(lines: string[]): Buffer {
  const escapedLines = lines.map((line) =>
    line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'),
  );
  const content = [
    'BT',
    '/F1 12 Tf',
    '72 720 Td',
    ...escapedLines.flatMap((line, index) => [
      ...(index > 0 ? ['0 -20 Td'] : []),
      `(${line}) Tj`,
    ]),
    'ET',
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
  ];

  let source = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(source));
    source += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(source);
  source += `xref\n0 ${objects.length + 1}\n`;
  source += '0000000000 65535 f \n';
  source += offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('');
  source += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(source);
}

function plannerForm(
  pdf: Buffer,
  markersConfirmed = false,
  fileOptions: { type?: string; name?: string } = {},
): FormData {
  const data = new FormData();
  data.set(
    'file',
    new Blob([pdf], { type: fileOptions.type ?? 'application/pdf' }),
    fileOptions.name ?? 'report.pdf',
  );
  data.set('profile', JSON.stringify({
    age: 35,
    gender: 'female',
    heightCm: 165,
    weightKg: 70,
  }));
  data.set('goal', 'weight_loss');
  data.set('diet_type', 'keto_vegetarian');
  data.set('non_veg_days', '[]');
  data.set('markers_confirmed', String(markersConfirmed));
  return data;
}

beforeAll(async () => {
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe('public API surface', () => {
  it('serves health without authentication', async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: 'ok' });
  });

  it('reaches the planner contract without an authorization header', async () => {
    const response = await fetch(`${baseUrl}/api/planner/analyze-keto`, {
      method: 'POST',
      body: new FormData(),
    });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: 'A blood report PDF is required.',
    });
  });

  it('returns a generated seven-day plan inline from a readable report', async () => {
    const pdf = createTextPdf([
      'Blood chemistry report for wellness planning',
      'HbA1c 5.9 percent',
      'Vitamin D 24 ng per mL',
      'Vitamin B12 410 pg per mL',
    ]);
    const response = await fetch(`${baseUrl}/api/planner/analyze-keto`, {
      method: 'POST',
      body: plannerForm(pdf),
    });

    expect(response.status).toBe(200);
    const body = await response.json() as {
      plan: { plan: unknown[] };
      generated_plan_id?: string;
    };
    expect(body.plan.plan).toHaveLength(7);
    expect(body).not.toHaveProperty('generated_plan_id');
  });

  it.each([
    {
      label: 'non-PDF content',
      file: Buffer.from('plain text'),
      options: {},
    },
    {
      label: 'non-PDF extension',
      file: createTextPdf(['HbA1c 5.9 percent']),
      options: { name: 'report.txt' },
    },
    {
      label: 'non-PDF media type',
      file: createTextPdf(['HbA1c 5.9 percent']),
      options: { type: 'text/plain' },
    },
  ])('rejects $label', async ({ file, options }) => {
    const response = await fetch(`${baseUrl}/api/planner/analyze-keto`, {
      method: 'POST',
      body: plannerForm(file, false, options),
    });

    expect(response.status).toBe(415);
    await expect(response.json()).resolves.toEqual({
      error: 'Blood report must be a valid PDF.',
    });
  });

  it('supports one marker-confirmation retry with the same report', async () => {
    const pdf = createTextPdf([
      'Blood chemistry report with a single supported marker',
      'HbA1c 5.9 percent',
    ]);
    const first = await fetch(`${baseUrl}/api/planner/analyze-keto`, {
      method: 'POST',
      body: plannerForm(pdf),
    });
    expect(first.status).toBe(409);
    await expect(first.json()).resolves.toMatchObject({
      code: 'MARKER_CONFIRMATION_REQUIRED',
      requires_confirmation: true,
    });

    const confirmed = await fetch(`${baseUrl}/api/planner/analyze-keto`, {
      method: 'POST',
      body: plannerForm(pdf, true),
    });
    expect(confirmed.status).toBe(200);
  });

  it.each([
    '/api/account',
    '/api/organizations/example',
    '/api/knowledge',
    '/api/planner/plans/example',
  ])('returns 404 for removed route %s', async (path) => {
    const response = await fetch(`${baseUrl}${path}`);
    expect(response.status).toBe(404);
  });
});
