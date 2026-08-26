# Privacy and health-data notes

Nourish processes health-adjacent inputs and must clearly remain a wellness-support product rather than a diagnostic service.

## Current data flow

- A planner request uploads one blood report into backend memory.
- The backend extracts supported markers, generates a plan from bundled recipes, returns the response, and does not persist either the report or the plan.
- Mental wellness answers are scored per request and are not persisted by the backend.
- Sports uses process-local MVP state and browser local storage. It may reset and is not suitable for sensitive records.

## Launch checks

- Use HTTPS for the frontend and API.
- Restrict `FRONTEND_URLS` to intended origins.
- Do not log uploaded report contents, extracted markers, profiles, or full planner responses.
- Set conservative request-size and rate limits at the hosting edge.
- Publish clear retention language stating that planner uploads are request-local.
- Provide accessible wellness and crisis disclaimers where appropriate.
- Have product claims and privacy language reviewed by qualified legal and clinical advisers before public use.
