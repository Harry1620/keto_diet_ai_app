/**
 * ==============================================================================
 * KETO DIET AI - TYPESCRIPT BACKEND
 * ==============================================================================
 * 
 * Main entry point for the Express server.
 * 
 * ARCHITECTURE:
 * - /api/planner/* - Meal planning endpoints
 * - /api/ai/* - Future AI-specific endpoints
 * 
 * ENVIRONMENT VARIABLES:
 * - PORT: Server port (default: 8000)
 * - FRONTEND_URL: Frontend URL for CORS (default: *)
 * - OPENAI_API_KEY: (Future) OpenAI API key
 * - ANTHROPIC_API_KEY: (Future) Anthropic API key
 * 
 * ==============================================================================
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { plannerRoutes, mentalRoutes, sportsRoutes, accountRoutes, knowledgeRoutes } from './routes';
import { isAllowedOrigin } from './config/cors';

// Load environment variables
dotenv.config();

// ============================================
// APP SETUP
// ============================================

const app = express();
const PORT = process.env.PORT || 8000;

// ============================================
// MIDDLEWARE
// ============================================

// CORS - Allow frontend to connect
app.use(cors({
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Parse JSON bodies
app.use(express.json());

// Parse URL-encoded bodies (for form data)
app.use(express.urlencoded({ extended: true }));

// ============================================
// ROUTES
// ============================================

// Health check
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Planner routes (new API structure)
app.use('/api/planner', plannerRoutes);

// Mental wellness routes
app.use('/api/mental', mentalRoutes);

// Sports routes
app.use('/api/sports', sportsRoutes);

// Knowledge graph routes
app.use('/api/knowledge', knowledgeRoutes);

// Authenticated account and tenant context
app.use('/api', accountRoutes);

// Legacy routes (for backwards compatibility with Python backend)
// The frontend calls /analyze directly, not /api/planner/analyze
app.use('/', plannerRoutes);

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════════════════════╗
  ║                                                           ║
  ║   🥗 Keto Diet AI Backend (TypeScript)                    ║
  ║                                                           ║
  ║   Server running at: http://localhost:${PORT}               ║
  ║                                                           ║
  ║   Endpoints:                                              ║
  ║   • POST /api/planner/analyze                             ║
  ║   • POST /api/planner/download-meal-plan                  ║
  ║   • GET  /api/planner/ai-status                           ║
  ║   • POST /api/mental/checkin                              ║
  ║   • POST /api/mental/insights                             ║
  ║   • GET  /api/mental/status                               ║
  ║   • GET  /health                                          ║
  ║                                                           ║
  ╚═══════════════════════════════════════════════════════════╝
  `);
});

export default app;
