import './ConfigurationRequired.css';

export default function ConfigurationRequired() {
  return (
    <main className="configuration-page">
      <section className="configuration-card">
        <span className="configuration-label">Deployment setup required</span>
        <h1>Connect this preview to Supabase.</h1>
        <p>
          The application built successfully, but its public Supabase
          configuration is missing from this deployment.
        </p>

        <div className="configuration-variables">
          <code>VITE_SUPABASE_URL</code>
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>
        </div>

        <p className="configuration-note">
          Add both variables to the Vercel Preview environment, then redeploy
          this branch. Never add the Supabase secret key to Vercel frontend
          variables.
        </p>
      </section>
    </main>
  );
}
