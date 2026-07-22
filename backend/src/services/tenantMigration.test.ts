import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const migration = fs.readFileSync(
  path.resolve(
    __dirname,
    '..',
    '..',
    '..',
    'supabase',
    'migrations',
    '202606250001_harden_plan_access_and_ingestion_metadata.sql',
  ),
  'utf8',
);

const dualPlanMigration = fs.readFileSync(
  path.resolve(
    __dirname,
    '..',
    '..',
    '..',
    'supabase',
    'migrations',
    '202607160001_dual_editable_meal_plan_pipeline.sql',
  ),
  'utf8',
);

const coverageJobMigration = fs.readFileSync(
  path.resolve(
    __dirname,
    '..',
    '..',
    '..',
    'supabase',
    'migrations',
    '202607200001_vault_only_ai_recipe_coverage.sql',
  ),
  'utf8',
);

const patientCareMigration = fs.readFileSync(
  path.resolve(
    __dirname,
    '..',
    '..',
    '..',
    'supabase',
    'migrations',
    '202607220001_github_style_tenancy_and_patient_care.sql',
  ),
  'utf8',
);

describe('tenant migration security contracts', () => {
  it('uses client-scoped access for plans, markers, exports and events', () => {
    expect(migration).toContain('public.can_access_client');
    expect(migration).toContain('status = \'released\'');
    expect(migration).toContain(
      'clients.assigned_practitioner_id = auth.uid()',
    );
  });

  it('keeps durable ingestion metadata for usage and review candidates', () => {
    expect(migration).toContain('usage_metadata jsonb');
    expect(migration).toContain('candidate jsonb');
  });
});

describe('dual plan migration contracts', () => {
  it('enforces one version of each plan variant per generation group', () => {
    expect(dualPlanMigration).toContain('generation_group_id');
    expect(dualPlanMigration).toContain('plan_variant');
    expect(dualPlanMigration).toContain(
      'generated_plans_group_variant_version_key',
    );
  });

  it('creates private report and managed organization-vault storage', () => {
    expect(dualPlanMigration).toContain(
      "('blood-reports', 'blood-reports', false)",
    );
    expect(dualPlanMigration).toContain(
      "('organization-vaults', 'organization-vaults', false)",
    );
    expect(dualPlanMigration).toContain('organization_vault_files');
  });
});

describe('AI recipe coverage job migration contracts', () => {
  it('creates tenant-scoped jobs and an atomic worker claim function', () => {
    expect(coverageJobMigration).toContain('ai_recipe_generation_jobs');
    expect(coverageJobMigration.toLowerCase()).toContain('for update skip locked');
    expect(coverageJobMigration).toContain("array['owner', 'admin', 'practitioner']");
    expect(coverageJobMigration).toContain('to service_role');
  });
});

describe('patient care assignment migration contracts', () => {
  it('uses assignment windows and active practitioner memberships for clinical access', () => {
    expect(patientCareMigration).toContain('client_practitioner_assignments');
    expect(patientCareMigration).toContain("membership.role = 'practitioner'");
    expect(patientCareMigration).toContain("membership.status = 'active'");
    expect(patientCareMigration).toContain('assignment.starts_at <= now()');
    expect(patientCareMigration).toContain('assignment.ends_at > now()');
    expect(patientCareMigration).not.toMatch(/workspace_memberships[\s\S]{0,300}can_access_clinical_client/);
  });

  it('keeps raw clinical tables staff-only and adds report release metadata for safe APIs', () => {
    expect(patientCareMigration).toContain('released_to_patient_at timestamptz');
    const generatedPlanPolicy = patientCareMigration.match(
      /create policy "Users can read authorized generated plans"[\s\S]*?\n\);/,
    )?.[0];
    const reportPolicy = patientCareMigration.match(
      /create policy "Authorized users read blood reports"[\s\S]*?\n\);/,
    )?.[0];
    expect(generatedPlanPolicy).not.toContain('can_access_own_client');
    expect(reportPolicy).not.toContain('can_access_own_client');
  });

  it('prevents direct primary assignment and removes admin patient policies', () => {
    expect(patientCareMigration).toContain("assignment_type = 'covering'");
    expect(patientCareMigration).toContain("array['owner']::public.organization_role[]");
    const clinicalFunction = patientCareMigration.match(
      /create or replace function public\.can_access_clinical_client[\s\S]*?\$\$;/,
    )?.[0];
    expect(clinicalFunction).not.toContain("'admin'");
  });
});
