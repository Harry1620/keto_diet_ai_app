# 🌿 Nourish - Wellness Planner Platform# Wellness Planner Platform



## Keto AI Setup

For Supabase connection, migrations, knowledge ingestion, worker setup, OpenAI configuration, and production deployment, use [docs/multi-tenant-knowledge-setup.md](docs/multi-tenant-knowledge-setup.md).

A modern, mobile-first wellness planning application built with React + TypeScript (frontend) and Node.js + Express + TypeScript (backend).



![Version](https://img.shields.io/badge/version-2.0.0-green)

## 🎯 Project Vision

This is a **planner platform** with the Meal Planner as its core engine. Other wellness features are designed as modular extensions that can be developed and enabled independently.

**Target users:** Health-conscious individuals looking for personalized meal planning and wellness guidance.

---

## 📦 Current Status

### ✅ Implemented Features

| Feature | Status | Description |
|---------|--------|-------------|
| **Meal Planner** | ✅ Active | Upload blood reports, generate 7-day meal plans, download as PDF |
| **Dashboard** | ✅ Active | Navigation hub with feature cards |
| **Feature Flags** | ✅ Active | Internal system to enable/disable features |

### 🥗 Meal Planner (Core Feature)

- Upload blood reports for personalized recommendations
- Generate 7-day meal plans based on health goals
- Download meal plans as PDF (FREE)
- Supports vegetarian/non-vegetarian preferences

### 🧘 Mental Wellness (Active)

- **Situation → Action guidance** (NOT surveys)
- Interactive breathing exercises with animated timer
- Grounding techniques (5-4-3-2-1 method)
- Journaling prompts for mental clarity
- Quick movement/stretch guides

### 🎨 Modern UI/UX

- **Theme Switcher:** Light / Dark / System (auto)
- **Fluid responsive design:** Looks great on any device
- **Gradient accents** for modern feel
- **Time-based greetings** (Good morning/afternoon/evening)

---

## 🏗️ Architecture Overview

### Tech Stack

**Frontend:**
- React 19+
- TypeScript
- Vite
- React Router 7
- Context API
- Plain CSS

**Backend:**
- Node.js + Express
- TypeScript
- Multer (Uploads)
- PDFKit / pdf-parse

---

## 🚀 Getting Started



### Prerequisites---

- Node.js 18+

- Python 3.10+## 🚀 Getting Started



### Frontend### Prerequisites



```bash- Node.js 18+

cd frontend- Python 3.10+

npm install- npm or yarn

npm run dev

```### Frontend Setup

→ Open http://localhost:5173

```bash

### Backendcd frontend

npm install

```bashnpm run dev

cd backend```

python -m venv venv

venv\Scripts\activate      # WindowsThe app will be available at `http://localhost:5173`

pip install -r requirement.txt

uvicorn main:app --reload### Backend Setup

```

→ API at http://localhost:8000```bash

cd backend

---python -m venv venv



## 🔧 How Feature Flags Work# Windows

venv\Scripts\activate

### Enabling a Feature

# macOS/Linux

Edit `frontend/src/config/features.ts`:source venv/bin/activate



```typescriptpip install -r requirement.txt

athleteModule: {uvicorn main:app --reload

  id: 'athleteModule',```

  name: 'Athlete Mode',

  isEnabled: true,       // ← Change false to trueThe API will be available at `http://localhost:8000`

  status: 'active',      // ← Change 'coming-soon' to 'active'

  // ...---

}

```## 🔧 Feature Flags



**What happens automatically:**Features can be enabled/disabled in `frontend/src/config/features.ts`:

1. ✅ Feature appears in Bottom Navigation

2. ✅ Feature card becomes clickable on Dashboard```typescript

3. ✅ Route becomes accessibleexport const FEATURES = {

  mealPlanner: {

### Feature Configuration Options    isEnabled: true,   // Active

    isPremium: false,

| Property | Description |  },

|----------|-------------|  recipeBook: {

| `isEnabled` | Show in navbar and allow access |    isEnabled: false,  // Disabled (placeholder)

| `status` | 'active' or 'coming-soon' |    isPremium: true,

| `showOnDashboard` | Show card on home page |  },

| `isPremium` | Show premium badge |  // ...

| `icon` | Emoji icon for the feature |};

```

---

**Important:**

## 🎨 Theme System- Users NEVER see disabled features

- Disabled features don't render any UI

The app supports three theme modes:- ☀️ **Light** - Clean, bright interface

- 🌙 **Dark** - Easy on the eyes at night---

- 💻 **Auto** - Follows your system preference

## 📱 For New Developers

Theme preference is saved in localStorage and persists across sessions.

### Understanding the Codebase

---

1. **Start with `features.ts`** - Understand what features exist and their status

## 📱 Responsive Design2. **Look at `modules/planner/`** - This is the fully implemented example

3. **Check placeholder modules** - See the structure for future features

The UI uses **fluid sizing** with CSS `clamp()` functions:

- Cards, fonts, and spacing scale smoothly### Adding a New Feature

- No breakpoint "jumps" - continuous scaling

- Works on phones, tablets, laptops, and desktops1. Create a new folder in `modules/`

- Safe area insets for notched devices (iPhone, etc.)2. Add `types.ts`, `api.ts` (if needed), `[Feature]Page.tsx`, `index.ts`

3. Add feature config to `config/features.ts`

---4. Add route in `pages/App.tsx`

5. Feature will automatically appear in Dashboard and BottomNav when enabled

## 🚀 Deployment

### Code Style

### Vercel (Frontend)

- **Comments**: Explain WHY, not just WHAT

1. Connect your GitHub repo to Vercel- **Types**: Use TypeScript strictly

2. Set **Root Directory** to `frontend`- **Modules**: Keep features self-contained

3. Vercel auto-detects Vite configuration- **No magic**: Explicit is better than implicit

4. Deploy!

---

### Backend Options

- **Railway** - Easy Python hosting## 🔮 Future Roadmap

- **Render** - Free tier available

- **AWS Lambda** - Serverless option### Phase 1: Core Improvements

- [ ] Better PDF text extraction (OCR support)

---- [ ] More health markers (blood sugar, cholesterol)

- [ ] Meal variety algorithm (avoid repetition)

## 📝 For Developers

### Phase 2: Platform Features

### Adding a New Feature- [ ] User accounts (Firebase/Supabase auth)

- [ ] Data persistence (save meal plans)

1. **Create module folder:**- [ ] Recipe Book implementation (paid feature)

   ```

   frontend/src/modules/[feature-name]/### Phase 3: Mobile App

   ├── types.ts- [ ] React Native migration

   ├── [Feature]Page.tsx- [ ] Share logic layer between web and mobile

   └── index.ts- [ ] Push notifications for meal reminders

   ```

### Phase 4: Intelligence

2. **Add to feature flags** in `config/features.ts`- [ ] AI-powered meal suggestions

- [ ] GPT integration for personalized advice

3. **Add route** in `pages/App.tsx`:- [ ] Health trend analysis

   ```tsx

   <Route---

     path={FEATURES.newFeature.path}

     element={## 🔒 Important Notes

       <ProtectedRoute featureId="newFeature">

         <NewFeaturePage />### What This App Is NOT

       </ProtectedRoute>

     }- **Not medical advice**: This app provides general wellness guidance only

   />- **Not a diagnostic tool**: Blood report analysis is for informational purposes

   ```- **Not therapy**: Mental wellness features are guided actions, not treatment



4. **Set `isEnabled: true`** - Navigation updates automatically!### Data Privacy



### Code Patterns- Currently no data is stored (stateless)

- Future versions with persistence will need privacy policy

- Use TypeScript interfaces for all data structures- Blood reports are processed in-memory only

- Keep components focused (single responsibility)

- Document complex logic with comments---

- Use CSS variables for theming

## 📄 API Reference

---

### Meal Planner Endpoints

## 📋 Changelog

#### `POST /analyze`

### v2.0.0 (January 2026)

- ✨ Theme Switcher (Light/Dark/System)Upload blood report and get meal plan.

- ✨ Fluid responsive design with clamp()

- ✨ Mental Wellness with interactive exercises**Request:**

- ✨ Modern gradient hero section- `files`: PDF file(s)

- ✨ Auto-expanding bottom navigation- `goal`: "Lose weight" | "Gain weight" | "Maintain weight"

- 🔧 Improved feature flag system- `food_pref`: "Mostly vegetarian" | "Includes eggs / meat"

- 📱 Better mobile support (safe areas)- `day_preferences`: JSON string of per-day preferences



### v1.0.0**Response:**

- Initial release with Meal Planner```json

{

---  "summary": ["Vitamin D could use gentle support"],

  "plan": [

## ⚠️ Disclaimer    {

      "day": "Day 1",

This app is for **general wellness support only** and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a healthcare professional for medical concerns.      "breakfast": "Vegetable poha",

      "lunch": "Rajma chawal",

---      "dinner": "Vegetable khichdi"

    }

## 📄 License  ]

}

MIT License - See LICENSE file for details.```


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
