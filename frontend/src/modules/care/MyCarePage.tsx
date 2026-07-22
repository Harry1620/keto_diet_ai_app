import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../../lib/apiClient';
import type { CareConnection } from '../../context/account-context';
import './my-care.css';

interface CareDetail {
  client: { id: string; fullName: string; email: string; phone: string | null; healthGoal: string | null; status: string };
  organization: { id: string; name: string };
  office: { id: string; name: string };
  careTeam: Array<{ assignmentType: string; practitioner: { id: string; full_name: string; practitioner_type: string | null } | null }>;
}
interface ReleasedPlan { id: string; goal: string; diet_type: string; released_at: string }
interface ReleasedReport { id: string; filename: string; releasedAt: string }

export default function MyCarePage() {
  const { clientId } = useParams();
  const [connections, setConnections] = useState<CareConnection[]>([]);
  const [detail, setDetail] = useState<CareDetail | null>(null);
  const [plans, setPlans] = useState<ReleasedPlan[]>([]);
  const [reports, setReports] = useState<ReleasedReport[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!clientId) {
      void apiRequest<CareConnection[]>('/api/me/care-connections').then((data) => { setError(''); setConnections(data); }).catch((error) => setError(error.message));
      return;
    }
    void Promise.all([
      apiRequest<CareDetail>(`/api/me/care/${clientId}`),
      apiRequest<ReleasedPlan[]>(`/api/me/care/${clientId}/plans`),
      apiRequest<ReleasedReport[]>(`/api/me/care/${clientId}/reports`),
    ]).then(([nextDetail, nextPlans, nextReports]) => {
      setError(''); setDetail(nextDetail); setPlans(nextPlans); setReports(nextReports);
    }).catch((error) => setError(error.message));
  }, [clientId]);

  if (!clientId) return (
    <main className="my-care-page"><span className="my-care-kicker">Personal · Private</span><h1>My care teams</h1><p>Clinics you are connected to appear here. This is not an organization membership.</p>
      {error && <p className="my-care-error">{error}</p>}
      <div className="my-care-grid">{connections.map((item) => <Link to={`/care/${item.clientId}`} key={item.clientId}><small>{item.office?.name || 'Care office'}</small><h2>{item.organization?.name || 'Care team'}</h2><span>View released care →</span></Link>)}</div>
      {!error && connections.length === 0 && <div className="my-care-empty">No care-team connections yet. Accept a clinic invitation to see released plans and reports here.</div>}
    </main>
  );

  return <main className="my-care-page"><Link className="my-care-back" to="/care">← All care teams</Link>{error && <p className="my-care-error">{error}</p>}{detail && <>
    <span className="my-care-kicker">{detail.office.name}</span><h1>{detail.organization.name}</h1><p>Your safe patient view. Draft plans and internal clinical notes are never included here.</p>
    <section className="my-care-section"><h2>Your care team</h2><div className="my-care-people">{detail.careTeam.map((item, index) => <article key={index}><strong>{item.practitioner?.full_name || 'Care practitioner'}</strong><span>{item.assignmentType}{item.practitioner?.practitioner_type ? ` · ${item.practitioner.practitioner_type}` : ''}</span></article>)}</div></section>
    <section className="my-care-section"><h2>Released meal plans</h2>{plans.length ? plans.map((plan) => <Link className="my-care-row" key={plan.id} to={`/care/${clientId}/plans/${plan.id}`}><strong>{plan.goal?.replaceAll('_',' ') || 'Meal plan'}</strong><span>{plan.diet_type?.replaceAll('_',' ')} →</span></Link>) : <p>No meal plans have been released to you.</p>}</section>
    <section className="my-care-section"><h2>Released reports</h2>{reports.length ? reports.map((report) => <button className="my-care-row" key={report.id} onClick={async () => { const opened = await apiRequest<{signedUrl:string}>(`/api/me/care/${clientId}/reports/${report.id}`); window.open(opened.signedUrl, '_blank', 'noopener'); }}><strong>{report.filename}</strong><span>Open securely ↗</span></button>) : <p>No reports have been released to you.</p>}</section>
  </>}</main>;
}
