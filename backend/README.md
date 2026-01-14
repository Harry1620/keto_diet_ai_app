# 🥗 Keto Diet AI - TypeScript Backend

A modern, type-safe backend for the Keto Diet AI wellness platform.

## 🏗️ Architecture

```
backend-ts/
├── src/
│   ├── index.ts              # Express server entry point
│   ├── types/
│   │   └── index.ts          # Shared TypeScript interfaces
│   ├── routes/
│   │   ├── index.ts          # Route exports
│   │   └── planner.ts        # Meal planner endpoints
│   └── services/
│       ├── index.ts          # Service exports
│       ├── aiService.ts      # 🔮 AI/ML PLACEHOLDER (future)
│       ├── recipeService.ts  # Recipe database
│       ├── pdfService.ts     # PDF parsing & generation
│       └── plannerService.ts # Meal plan generation logic
├── package.json
├── tsconfig.json
└── .env.example
```

## 🚀 Quick Start

```bash
# Install dependencies
cd backend-ts
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

Server runs at: `http://localhost:8000`

## 📡 API Endpoints

### `POST /analyze`
Upload blood report and get personalized meal plan.

**Request:** `multipart/form-data`
- `files` - PDF file(s)
- `goal` - "Lose weight" | "Gain weight" | "Maintain weight"
- `food_pref` - "Mostly vegetarian" | "Includes eggs / meat"
- `day_preferences` - JSON string of per-day preferences

**Response:**
```json
{
  "summary": ["Vitamin D could use gentle support"],
  "plan": [
    {
      "day": "Day 1",
      "breakfast": "Vegetable poha",
      "lunch": "Rajma chawal",
      "dinner": "Vegetable khichdi"
    }
  ]
}
```

### `POST /download-meal-plan`
Generate and download meal plan as PDF.

### `GET /ai-status`
Check AI feature availability.

### `GET /health`
Health check endpoint.

---

## 🔮 AI Integration (Placeholder Pattern)

This backend is designed with **future AI integration** in mind. The `aiService.ts` file contains placeholder functions that:

1. **Work now** - Return rule-based results
2. **Ready for AI** - Have documented integration points

### How the Placeholder Pattern Works

```typescript
// aiService.ts

export async function analyzeBloodReport(results: LabResults): Promise<string[]> {
  // ─────────────────────────────────────────────────────────────
  // FUTURE AI IMPLEMENTATION:
  // ─────────────────────────────────────────────────────────────
  // 
  // When AI is enabled:
  // 
  // if (AI_CONFIG.features.useAIForAnalysis) {
  //   const response = await openai.chat.completions.create({
  //     model: 'gpt-4',
  //     messages: [{ role: 'user', content: `Analyze: ${JSON.stringify(results)}` }]
  //   });
  //   return parseAIResponse(response);
  // }
  // ─────────────────────────────────────────────────────────────

  // CURRENT: Simple rule-based analysis
  const summary: string[] = [];
  if (results.vitaminD !== null && results.vitaminD < 30) {
    summary.push('Vitamin D could use gentle support');
  }
  return summary;
}
```

### AI Integration Options

When you're ready to add AI, you have three paths:

#### 1. OpenAI / Anthropic / Gemini (Recommended)
```bash
npm install openai
# or
npm install @anthropic-ai/sdk
```

Then uncomment the AI code in `aiService.ts`.

#### 2. Custom Python ML Model (Microservice)
Keep this TypeScript backend and create a separate Python service:

```
┌──────────────────┐     HTTP      ┌──────────────────┐
│   TS Backend     │ ──────────►  │  Python ML API   │
│  (Express)       │              │  (FastAPI)       │
└──────────────────┘              └──────────────────┘
```

Use the `callCustomMLModel()` function in `aiService.ts`.

#### 3. TensorFlow.js (In-Process)
Convert your Python model to TensorFlow.js and run it directly in Node.js.

---

## 🛠️ Development

### Scripts
- `npm run dev` - Start with hot reload
- `npm run build` - Compile TypeScript
- `npm start` - Run compiled code

### Environment Variables
```env
PORT=8000
FRONTEND_URL=http://localhost:5173

# Future AI Keys
# OPENAI_API_KEY=sk-...
# ANTHROPIC_API_KEY=sk-ant-...
```

---

## 📦 Deployment

### Vercel (Recommended)
This backend can be deployed as Vercel Serverless Functions.

### Railway / Render
Standard Node.js deployment.

### Docker
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
CMD ["node", "dist/index.js"]
```

---

## 🔗 Frontend Connection

The frontend at `frontend/` is configured to call this backend at `http://127.0.0.1:8000`.

Update `frontend/src/modules/planner/api.ts` for production:
```typescript
const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
```

---

*Built for the future, works today* 🌿
