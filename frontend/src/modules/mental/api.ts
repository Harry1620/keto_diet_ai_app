/**
 * ==============================================================================
 * MENTAL WELLNESS API
 * ==============================================================================
 * 
 * Frontend API service for mental wellness check-in functionality.
 * 
 * ==============================================================================
 */

import type { WellnessCheckIn, WellnessInsights } from './types';
import { API_BASE } from '../../lib/apiClient';

interface CheckInResponse {
  success: boolean;
  insights?: WellnessInsights;
  message?: string;
  errors?: string[];
}

interface StatusResponse {
  status: string;
  features: string[];
  disclaimer: string;
}

/**
 * Submit a wellness check-in and get insights
 */
export async function submitCheckIn(checkIn: WellnessCheckIn): Promise<CheckInResponse> {
  try {
    const response = await fetch(`${API_BASE}/api/mental/checkin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(checkIn),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return {
        success: false,
        errors: errorData.errors || ['Failed to submit check-in'],
      };
    }

    return await response.json();
  } catch (error) {
    console.error('Error submitting check-in:', error);
    return {
      success: false,
      errors: ['Network error. Please try again.'],
    };
  }
}

/**
 * Get insights for check-in data (preview without storing)
 */
export async function getInsights(checkIn: WellnessCheckIn): Promise<CheckInResponse> {
  try {
    const response = await fetch(`${API_BASE}/api/mental/insights`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(checkIn),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return {
        success: false,
        errors: errorData.errors || ['Failed to get insights'],
      };
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting insights:', error);
    return {
      success: false,
      errors: ['Network error. Please try again.'],
    };
  }
}

/**
 * Check the status of the mental wellness API
 */
export async function getStatus(): Promise<StatusResponse | null> {
  try {
    const response = await fetch(`${API_BASE}/api/mental/status`);
    
    if (!response.ok) {
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error('Error checking mental wellness API status:', error);
    return null;
  }
}
