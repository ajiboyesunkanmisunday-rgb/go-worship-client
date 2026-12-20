export type DomainTone = 'waiting' | 'working' | 'live' | 'problem';

export type DomainState = {
  label: string;
  detail: string;
  tone: DomainTone;
  expired: boolean;
  /** The records are waiting to be checked. */
  awaitingRecords: boolean;
  /** The server is working on the site without the administrator doing anything. */
  settingUp: boolean;
};

const AWAITING_RECORDS = ['PENDING_DNS_CONFIGURATION', 'DNS_VERIFICATION_PENDING', 'DNS_VERIFICATION_FAILED'];
const SETTING_UP = [
  'DNS_VERIFIED',
  'NGINX_CONFIGURATION_PENDING',
  'TLS_PROVISIONING_PENDING',
  'HTTPS_HEALTH_CHECK_PENDING',
];
const SETUP_FAILED = ['NGINX_CONFIGURATION_FAILED', 'TLS_PROVISIONING_FAILED', 'HTTPS_HEALTH_CHECK_FAILED'];

/** The API sends UTC times; one without a zone would otherwise be read as the viewer's local time. */
export function serverTime(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function domainState(status: string | undefined, expiresAt?: string, now = new Date()): DomainState | null {
  if (!status) return null;
  const expiry = serverTime(expiresAt);
  const awaiting = AWAITING_RECORDS.includes(status);
  const expired = status === 'EXPIRED' || (awaiting && expiry !== null && expiry <= now);
  const state = (label: string, detail: string, tone: DomainTone): DomainState => ({
    label,
    detail,
    tone,
    expired,
    awaitingRecords: awaiting && !expired,
    settingUp: SETTING_UP.includes(status),
  });

  if (expired) {
    return state('Request expired', 'The records were not confirmed in time. Prepare new records and add those.', 'problem');
  }
  if (status === 'PENDING_DNS_CONFIGURATION') {
    return state('Waiting for your records', 'Add the records below at your DNS provider, then check them.', 'waiting');
  }
  if (status === 'DNS_VERIFICATION_PENDING') {
    return state('Checking your records', 'This can take a few minutes.', 'waiting');
  }
  if (status === 'DNS_VERIFICATION_FAILED') {
    return state(
      'Records not found yet',
      'A new record can take a while to show up. Compare each one with what is listed, wait a few minutes and check again.',
      'problem'
    );
  }
  if (SETTING_UP.includes(status)) {
    return state('Records confirmed, setting up your site', 'Nothing more to do. This page updates by itself.', 'working');
  }
  if (SETUP_FAILED.includes(status)) {
    return state('Your records are right, but setting up the site failed', 'Contact support and quote your domain.', 'problem');
  }
  if (status === 'READY') return state('Live', 'Your domain is serving your public website.', 'live');
  if (status === 'DISABLED') return state('Switched off', 'Reactivate the domain to use it again.', 'problem');
  return state('Setup failed', 'Reactivate the domain or contact support.', 'problem');
}
