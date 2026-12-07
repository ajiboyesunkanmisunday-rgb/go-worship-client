# Known Limitations

The following features are not yet available because the corresponding backend endpoints do not exist in the current backend version. Each function throws an `Error` at call time so callers receive a clear message rather than silent failure.

| Reference | Function | Endpoint | Notes |
|-----------|----------|----------|-------|
| — | `updateSystemTenant` (`lib/api/system.ts`) | `PUT /system/tenants/:id` | Tenant editing not supported by backend |
| — | `createTenantGroup` (`lib/api/tenant.ts`) | `POST /tenant/admin/groups` | Group creation not yet exposed |
| — | `updateTenantGroup` (`lib/api/tenant.ts`) | `PUT /tenant/admin/groups/:id` | Group editing not yet exposed |
| TN-006 | `provisionTenantUser` (`lib/api/tenant.ts`) | `POST /tenant/admin/users/provision` | Admin user provisioning pending |
| — | `createTenantEvent` (`lib/api/tenant.ts`) | `POST /tenant/events` | Backend requires MFA step-up but has no executor registered for `TENANT_EVENT_CREATE` — creation is blocked until backend wires the action executor |
| — | `upgradeGuestToCustomer` (`lib/api/auth.ts`) | `POST /tenant/admin/users/guests/upgrade-to-customer` | Guest upgrade flow pending |

## UI placeholders pending backend support

| Area | Status |
|------|--------|
| Sermon audio upload (`components/sermon-admin/sermon-form.tsx`) | Drop zone renders but file is not sent — no audio upload endpoint in current API |
| Sermon cover image upload (`components/sermon-admin/sermon-form.tsx`) | Drop zone renders but file is not sent — no image upload endpoint in current API |
| System tenant detail — Members tab (`components/system/tenant-detail.tsx`) | Table renders but no data: backend has no `GET /system/tenants/:id/members` endpoint |
| System tenant detail — Giving tab (`components/system/tenant-detail.tsx`) | Table renders but no data: backend has no `GET /system/tenants/:id/transactions` endpoint |
| System tenant detail — Groups tab (`components/system/tenant-detail.tsx`) | Table renders but no data: backend has no `GET /system/tenants/:id/groups` endpoint |
| System tenant detail — Events tab (`components/system/tenant-detail.tsx`) | Table renders but no data: backend has no `GET /system/tenants/:id/events` endpoint |
| System tenant detail — Billing tab (`components/system/tenant-detail.tsx`) | Table renders but no data: backend has no `GET /system/tenants/:id/billing/invoices` endpoint |
| System tenant detail — Media tab (`components/system/tenant-detail.tsx`) | Static empty-state renders; no media API endpoint exists for tenant-scoped media in the current backend |
| Sermon tag create/edit (`components/sermon-admin/tag-form.tsx`) | Form renders but submit shows error: no tag management endpoint exists in the current backend |
| System MFA enrollment page | Page not yet created: no backend endpoints for system-level MFA enrollment methods (email, authenticator app, push) exist in current API |
| System password and risk policy page | Page not yet created: no backend endpoints for platform-level password policy or risk policy management exist in current API |
| System settlements page (`app/system/(portal)/settlements/page.tsx`) | No settlement management endpoint exists in the current backend API — static empty-state renders |
| System branding page (`app/system/(portal)/branding/page.tsx`) | `GET /system/branding` returns 403 for the `support@go-worship.com` account — branding API unavailable banner shown |
| Template library (`app/system/(portal)/template-library/page.tsx`) | `GET /system/templates/library` returns 404 — backend template library API not active |
