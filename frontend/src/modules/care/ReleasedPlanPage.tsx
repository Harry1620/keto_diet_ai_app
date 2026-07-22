import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../../lib/apiClient';
import './my-care.css';

interface PatientPlan { id: string; goal: string; diet_type: string; plan: Array<{ day: string; meals: Record<string, { title: string }> }>; recommendations: string[] }
export default function ReleasedPlanPage() {
  const { clientId = '', planId = '' } = useParams();
  const [plan, setPlan] = useState<PatientPlan | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { void apiRequest<PatientPlan>(`/api/me/care/${clientId}/plans/${planId}`).then(setPlan).catch((caught) => setError(caught.message)); }, [clientId, planId]);
  return <main className="my-care-page"><Link className="my-care-back" to={`/care/${clientId}`}>← My care</Link>{error && <p className="my-care-error">{error}</p>}{plan && <><span className="my-care-kicker">Released meal plan</span><h1>{plan.goal.replaceAll('_',' ')}</h1><p>{plan.diet_type.replaceAll('_',' ')}</p><div className="released-plan-days">{plan.plan.map((day) => <section key={day.day}><h2>{day.day}</h2>{Object.entries(day.meals).map(([meal, value]) => <div key={meal}><small>{meal}</small><strong>{value.title}</strong></div>)}</section>)}</div></>}</main>;
}
