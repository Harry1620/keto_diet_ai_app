import type { NextFunction, Request, Response } from 'express';
import { requireAuth } from './auth';
import {
  getTenantContext,
  hasTenantPermission,
} from '../services/tenantAccessService';
import type { TenantPermission } from '../types/tenant';

type OrganizationIdSource = 'params' | 'query' | 'body' | 'header';

interface TenantGuardOptions {
  permission?: TenantPermission;
  sourceOrder?: OrganizationIdSource[];
}

const DEFAULT_SOURCE_ORDER: OrganizationIdSource[] = [
  'params',
  'query',
  'body',
  'header',
];

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function readOrganizationId(
  req: Request,
  source: OrganizationIdSource,
): string {
  if (source === 'params') {
    return firstText(req.params.organizationId, req.params.orgId);
  }
  if (source === 'query') {
    return firstText(req.query.organizationId, req.query.organization_id);
  }
  if (source === 'body') {
    return firstText(req.body?.organizationId, req.body?.organization_id);
  }
  return firstText(req.header('x-organization-id'));
}

export function resolveOrganizationId(
  req: Request,
  sourceOrder: OrganizationIdSource[] = DEFAULT_SOURCE_ORDER,
): string {
  for (const source of sourceOrder) {
    const organizationId = readOrganizationId(req, source);
    if (organizationId) return organizationId;
  }
  return '';
}

export function requireTenant(options: TenantGuardOptions = {}) {
  return [
    requireAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const organizationId = resolveOrganizationId(
          req,
          options.sourceOrder,
        );

        if (!organizationId) {
          res.status(400).json({ error: 'Active organization is required' });
          return;
        }

        const tenant = await getTenantContext(organizationId, req.user!.id);
        if (!tenant) {
          res.status(403).json({ error: 'Organization access required' });
          return;
        }

        if (
          options.permission &&
          !hasTenantPermission(tenant.role, options.permission)
        ) {
          res.status(403).json({ error: 'Permission denied' });
          return;
        }

        req.tenant = tenant;
        next();
      } catch (error) {
        console.error('Tenant authorization failed:', error);
        res.status(500).json({ error: 'Unable to validate organization access' });
      }
    },
  ];
}
