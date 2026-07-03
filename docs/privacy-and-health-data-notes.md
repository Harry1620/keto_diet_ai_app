# Privacy and Health Data Notes

## Purpose

This document records MVP handling expectations for health-adjacent data in Nourish / Keto Diet AI. It is not a formal privacy policy, terms of service, or legal review.

Before a public launch, have production privacy, security, and medical disclaimer language reviewed by qualified counsel.

## Product Boundary

The app provides wellness planning support. It does not provide medical diagnosis, medical treatment, emergency care, or professional clinical judgment.

Users and practitioners should treat generated plans and insights as support material that must be reviewed against the client context and applicable professional standards.

## Sensitive Data In Scope

The app can process or store health-adjacent data, including:

- Client profiles and contact details.
- Organization, workspace, membership, and invitation records.
- Blood report uploads while being processed by the API.
- Extracted blood markers.
- Generated keto plans, validation results, recommendations, and release status.
- PDF export metadata and generated PDF files where storage is configured.
- Knowledge Base sources, extracted notes, recipes, validation failures, and ingestion job events.

## MVP Handling Requirements

- Do not upload real patient data to local, demo, or disposable environments unless the user has explicitly approved that environment for real data.
- Keep `SUPABASE_SECRET_KEY` and any service-role keys backend-only.
- Never commit `.env`, `.env.local`, service account JSON, API keys, or real credentials.
- Verify Supabase RLS and backend role checks before pilot usage.
- Restrict Supabase dashboard access to the smallest necessary team.
- Set production Supabase Site URL and redirect URLs before sending invitations.
- Set `FRONTEND_URL` and `FRONTEND_URLS` correctly before sending invitation links.
- Document deletion/export expectations before public launch.
- Use test clients and synthetic blood reports for demos whenever possible.

## Optional Integrations

- OpenAI/OpenRouter can be enabled for knowledge extraction and embeddings. Confirm provider data-use settings before processing real client data.
- Google Document AI can be enabled for scanned blood report OCR. Confirm project access, region, and retention settings before production use.
- Resend can be enabled for invitation email delivery. Confirm sender domain ownership and email content before production use.

## Disclaimer Copy

Suggested short product copy:

> Nourish supports wellness planning and practitioner workflows. It is not medical advice, diagnosis, treatment, or emergency care. Review generated plans before use with real clients.

Use this as a product placeholder only. Replace it with reviewed legal and clinical language before public launch.
