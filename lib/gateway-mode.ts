import type { GatewayAccountMode } from './api/tenant';

const ACCOUNT: Record<string, string> = { ACTIVE: 'Active', INACTIVE: 'Inactive' };
const TEST_MODE: Record<string, string> = { ACTIVE: 'On', INACTIVE: 'Off' };

/**
 * What the payment gateway itself reports. Only an answer read from the
 * gateway's query service, for the same payment environment, counts as verified.
 */
export function gatewayModeSummary(mode: GatewayAccountMode | undefined, environment?: string) {
  const sameEnvironment = !environment || mode?.environment === environment;
  const verified = mode?.source === 'QUERY_API' && sameEnvironment ? mode : undefined;
  const testMode = TEST_MODE[verified?.testMode ?? ''];

  return {
    account: ACCOUNT[verified?.accountStatus ?? ''] ?? 'Not verified',
    testMode: testMode ?? 'Not verified',
    mismatch: Boolean(testMode) && verified?.environmentConsistent === false,
    checkedAt: verified?.checkedAt,
  };
}
