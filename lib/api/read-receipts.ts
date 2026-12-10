type Message = { receiptId?: string; read: boolean };

/**
 * Marks the messages of an opened conversation that the reader received and has
 * not read. Resolves to true when at least one was marked, so unread counts need
 * loading again. One that fails stays unread and is retried on the next opening.
 */
export async function markReceivedRead(
  messages: Message[],
  markRead: (receiptId: string) => Promise<unknown>
): Promise<boolean> {
  const unread = messages.flatMap((m) => (m.receiptId && !m.read ? [m.receiptId] : []));
  const results = await Promise.allSettled(unread.map((receiptId) => markRead(receiptId)));
  for (const result of results) {
    if (result.status === 'rejected') console.error('Could not mark a message as read', result.reason);
  }
  return results.some((result) => result.status === 'fulfilled');
}
