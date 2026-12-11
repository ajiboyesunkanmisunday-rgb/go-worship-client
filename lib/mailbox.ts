import type { InAppConversation } from './api/auth';

export type Mailbox = 'inbox' | 'sent';

/**
 * The conversations in one mailbox, optionally with one kind of contact. A
 * conversation can be in both mailboxes; one the API does not mark is received.
 */
export function inMailbox(conversations: InAppConversation[], mailbox: Mailbox, audience = ''): InAppConversation[] {
  return conversations.filter(
    (c) =>
      (mailbox === 'sent' ? c.sent === true : c.received !== false) &&
      (!audience || c.contacts?.some((contact) => contact.category === audience))
  );
}
