# Wellness Planner Platform

A mobile-first wellness planning application built with React + TypeScript (frontend) and FastAPI + Python (backend).

## 🎯 Project Vision

This is a **planner platform** with the Meal Planner as its core engine. Other wellness features are designed as modular extensions that can be developed and enabled independently.

**Target users:** Health-conscious individuals looking for personalized meal planning and wellness guidance.

---

## 📦 Current Status

### ✅ Implemented Features

| Feature | Status | Description |
|---------|--------|-------------|
| **Meal Planner** | ✅ Active | Upload blood reports, generate 7-day meal plans, download as PDF |
| Dashboard | ✅ Active | Navigation hub with feature cards |
| Feature Flags | ✅ Active | Internal system to enable/disable features |

### 🚧 Placeholder Features (Structure Only)

| Feature | Status | Description |
|---------|--------|-------------|
| Recipe Book | 📋 Placeholder | Dietician-approved recipes (PAID feature) |
| Athlete Mode | 📋 Placeholder | Progress tracking and improvement guidance |
| Mental Wellness | 📋 Placeholder | Situation → Action guided wellness |

---

## 🏗️ Architecture Overview

### Design Principles

1. **Separation of Concerns**: UI components are separate from business logic
2. **Feature Modules**: Each feature is self-contained with its own types, logic, and UI
3. **Feature Flags**: Internal system to enable/disable features without code changes
4. **Mobile-First**: Designed for mobile, scales gracefully to desktop
5. **React Native Ready**: Logic layer can be reused in React Native

### Tech Stack

**Frontend:**
- React 18+
- TypeScript
- Vite (build tool)
- React Router (navigation)
- Plain CSS (no UI framework dependency)

**Backend:**
- Python 3.10+
- FastAPI
- PyPDF2 (PDF parsing)
- ReportLab (PDF generation)

---

## 📁 Project Structure

```
├── frontend/
│   ├── src/
│   │   ├── config/           # App configuration
│   │   │   ├── features.ts   # Feature flag definitions
│   │   │   └── index.ts
│   │   │
│   │   ├── components/       # Shared UI components
│   │   │   ├── Dashboard.tsx # Main navigation hub
│   │   │   ├── BottomNav.tsx # Mobile navigation bar
│   │   │   └── index.ts
│   │   │
│   │   ├── modules/          # Feature modules
│   │   │   ├── planner/      # Meal Planner (ACTIVE)
│   │   │   │   ├── types.ts
│   │   │   │   ├── api.ts
│   │   │   │   ├── PlannerPage.tsx
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── recipes/      # Recipe Book (PLACEHOLDER)
│   │   │   ├── athlete/      # Athlete Mode (PLACEHOLDER)
│   │   │   ├── mental/       # Mental Wellness (PLACEHOLDER)
│   │   │   └── index.ts
│   │   │
│   │   ├── pages/            # Legacy pages (to be removed)
│   │   │   └── App.tsx       # Root component with routing
│   │   │
│   │   ├── App.css           # Global styles
│   │   ├── index.css         # Base styles
│   │   └── main.tsx          # App entry point
│   │
│   └── package.json
│
├── backend/
│   ├── config/               # Backend configuration
│   │   ├── features.py       # Feature flags (mirrors frontend)
│   │   └── __init__.py
│   │
│   ├── modules/              # Feature modules
│   │   ├── planner/          # Meal Planner module
│   │   │   ├── types.py      # Data structures
│   │   │   ├── logic.py      # Business logic
│   │   │   ├── routes.py     # API endpoints
│   │   │   ├── pdf_parser.py # Blood report parsing
│   │   │   ├── pdf_generator.py # PDF creation
│   │   │   ├── recipes.py    # Recipe database
│   │   │   └── __init__.py
│   │   │
│   │   └── __init__.py
│   │
│   ├── main.py               # FastAPI entry point
│   └── requirement.txt       # Python dependencies
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+
- npm or yarn

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`

### Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirement.txt
uvicorn main:app --reload
```

The API will be available at `http://localhost:8000`

---

## 🔧 Feature Flags

Features can be enabled/disabled in `frontend/src/config/features.ts`:

```typescript
export const FEATURES = {
  mealPlanner: {
    isEnabled: true,   // Active
    isPremium: false,
  },
  recipeBook: {
    isEnabled: false,  // Disabled (placeholder)
    isPremium: true,
  },
  // ...
};
```

**Important:**
- Users NEVER see disabled features
- Disabled features don't render any UI
- Routes to disabled features redirect to home

---

## 📱 For New Developers

### Understanding the Codebase

1. **Start with `features.ts`** - Understand what features exist and their status
2. **Look at `modules/planner/`** - This is the fully implemented example
3. **Check placeholder modules** - See the structure for future features

### Adding a New Feature

1. Create a new folder in `modules/`
2. Add `types.ts`, `api.ts` (if needed), `[Feature]Page.tsx`, `index.ts`
3. Add feature config to `config/features.ts`
4. Add route in `pages/App.tsx`
5. Feature will automatically appear in Dashboard and BottomNav when enabled

### Code Style

- **Comments**: Explain WHY, not just WHAT
- **Types**: Use TypeScript strictly
- **Modules**: Keep features self-contained
- **No magic**: Explicit is better than implicit

---

## 🔮 Future Roadmap

### Phase 1: Core Improvements
- [ ] Better PDF text extraction (OCR support)
- [ ] More health markers (blood sugar, cholesterol)
- [ ] Meal variety algorithm (avoid repetition)

### Phase 2: Platform Features
- [ ] User accounts (Firebase/Supabase auth)
- [ ] Data persistence (save meal plans)
- [ ] Recipe Book implementation (paid feature)

### Phase 3: Mobile App
- [ ] React Native migration
- [ ] Share logic layer between web and mobile
- [ ] Push notifications for meal reminders

### Phase 4: Intelligence
- [ ] AI-powered meal suggestions
- [ ] GPT integration for personalized advice
- [ ] Health trend analysis

---

## 🔒 Important Notes

### What This App Is NOT

- **Not medical advice**: This app provides general wellness guidance only
- **Not a diagnostic tool**: Blood report analysis is for informational purposes
- **Not therapy**: Mental wellness features are guided actions, not treatment

### Data Privacy

- Currently no data is stored (stateless)
- Future versions with persistence will need privacy policy
- Blood reports are processed in-memory only

---

## 📄 API Reference

### Meal Planner Endpoints

#### `POST /analyze`

Upload blood report and get meal plan.

**Request:**
- `files`: PDF file(s)
- `goal`: "Lose weight" | "Gain weight" | "Maintain weight"
- `food_pref`: "Mostly vegetarian" | "Includes eggs / meat"
- `day_preferences`: JSON string of per-day preferences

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

#### `POST /download-meal-plan`

Generate and download meal plan as PDF.

---

## 🤝 Contributing

1. Check existing TODOs in the codebase
2. Follow the module structure
3. Add comprehensive comments
4. Test on mobile viewport first

---

## 📝 License

[Add your license here]

---

*Built with care for wellness-conscious individuals* 🌿
