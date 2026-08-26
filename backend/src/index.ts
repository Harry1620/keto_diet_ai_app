import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import { isAllowedOrigin } from './config/cors';
import { mentalRoutes, plannerRoutes, sportsRoutes } from './routes';

dotenv.config();

const app: express.Express = express();
const PORT = process.env.PORT || 8000;

app.use(cors({
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

app.use('/api/planner', plannerRoutes);
app.use('/api/mental', mentalRoutes);
app.use('/api/sports', sportsRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    const fileTooLarge = err.code === 'LIMIT_FILE_SIZE';
    res.status(fileTooLarge ? 413 : 400).json({
      error: fileTooLarge
        ? 'Blood report PDF must be 10 MB or smaller.'
        : 'Unable to process the uploaded PDF.',
      code: err.code,
    });
    return;
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Keto Diet AI Backend listening at http://localhost:${PORT}`);
    console.log('Endpoints: /health, /api/planner/*, /api/mental/*, /api/sports/*');
  });
}

export default app;
