/**
 * What happened to the administrator of a newly provisioned church, in words.
 * Says nothing about anything the provisioning response leaves out.
 */
export function provisionOutcome(response: unknown, adminEmail: string): string[] {
  const data = (response as { data?: { inviteSent?: unknown; firstLoginRequired?: unknown } } | null | undefined)?.data;
  const lines: string[] = [];
  if (data?.inviteSent === true) lines.push(`An invitation was sent to ${adminEmail}.`);
  if (data?.inviteSent === false) {
    lines.push(`An existing administrator account was used for ${adminEmail}. No invitation was sent.`);
  }
  if (data?.firstLoginRequired === true) lines.push('The administrator must complete first sign-in.');
  if (data?.firstLoginRequired === false) lines.push('The administrator does not need to complete first sign-in.');
  return lines;
}
