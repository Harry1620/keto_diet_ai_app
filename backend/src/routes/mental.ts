/**
 * ==============================================================================
 * MENTAL WELLNESS ROUTES
 * ==============================================================================
 * 
 * API endpoints for mental wellness check-in functionality.
 * 
 * ENDPOINTS:
 * - POST /api/mental/checkin - Submit a wellness check-in
 * - GET /api/mental/insights - Get insights for a check-in (without storing)
 * 
 * DISCLAIMER: These endpoints support self-awareness and wellness insights.
 * They do not diagnose or treat mental health conditions.
 * 
 * ==============================================================================
 */

import { Router, Request, Response } from 'express';
import type { WellnessCheckIn } from '../types';
import { generateInsights, validateCheckIn } from '../services/mentalWellnessService';

const router: Router = Router();

/**
 * POST /api/mental/checkin
 * Submit a wellness check-in and get insights
 */
router.post('/checkin', async (req: Request, res: Response) => {
  try {
    const checkIn: WellnessCheckIn = req.body;
    
    // Validate the check-in data
    const validation = validateCheckIn(checkIn);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        errors: validation.errors,
      });
    }
    
    // Generate insights
    const insights = generateInsights(checkIn);
    
    // In the future, we could store the check-in here for tracking
    // For now, we just return the insights
    
    return res.json({
      success: true,
      insights,
      message: 'Check-in processed successfully',
    });
  } catch (error) {
    console.error('Error processing wellness check-in:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process wellness check-in',
    });
  }
});

/**
 * POST /api/mental/insights
 * Get insights for check-in data without storing
 * Useful for preview/testing
 */
router.post('/insights', async (req: Request, res: Response) => {
  try {
    const checkIn: WellnessCheckIn = req.body;
    
    // Validate the check-in data
    const validation = validateCheckIn(checkIn);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        errors: validation.errors,
      });
    }
    
    // Generate insights
    const insights = generateInsights(checkIn);
    
    return res.json({
      success: true,
      insights,
    });
  } catch (error) {
    console.error('Error generating wellness insights:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to generate wellness insights',
    });
  }
});

/**
 * GET /api/mental/status
 * Check the status of the mental wellness API
 */
router.get('/status', (_req: Request, res: Response) => {
  res.json({
    status: 'active',
    features: [
      'Weekly wellness check-in',
      'Core mental state assessment',
      'Body & energy evaluation',
      'Cognitive performance tracking',
      'Optional health inputs analysis',
      'Personalized insights generation',
    ],
    disclaimer: 'This service supports self-awareness and wellness insights. It does not diagnose or treat mental health conditions.',
  });
});

export default router;
