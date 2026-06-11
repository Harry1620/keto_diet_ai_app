export type ClientStatus = 'invited' | 'active' | 'inactive';
export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked';

export interface RelatedName {
  id: string;
  name?: string;
  full_name?: string;
}

export interface ClientRecord {
  id: string;
  organization_id: string;
  workspace_id: string;
  user_id: string | null;
  assigned_practitioner_id: string | null;
  email: string;
  full_name: string;
  phone: string | null;
  health_goal: string | null;
  diet_preference: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  medical_notes: string | null;
  status: ClientStatus;
  created_at: string;
  workspaces: RelatedName | null;
  assigned_practitioner: RelatedName | null;
}

export interface InvitationRecord {
  id: string;
  organization_id: string;
  workspace_id: string;
  email: string;
  full_name: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
  status: InvitationStatus;
  workspaces: RelatedName | null;
}

export interface PractitionerRecord {
  user_id: string;
  profiles: {
    id: string;
    full_name: string;
  } | null;
}
