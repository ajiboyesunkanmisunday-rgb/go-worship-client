import { Bell, CalendarDays, HeartHandshake, Inbox, LayoutGrid, UserRound } from 'lucide-react';

type StaffItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Shown on the staff overview; the overview itself has none. */
  summary?: string;
};

export const STAFF_ITEMS: StaffItem[] = [
  { href: '/ministry/dashboard', label: 'Overview', icon: LayoutGrid },
  { href: '/ministry/event-sign-ups', label: 'Event sign-ups', icon: CalendarDays, summary: 'See who has signed up for an event.' },
  { href: '/ministry/visitor-follow-ups', label: 'Follow-ups', icon: HeartHandshake, summary: 'Plan and track visits and calls.' },
  { href: '/ministry/messages', label: 'Messages', icon: Inbox, summary: 'Write to members and the platform team.' },
  { href: '/ministry/notifications', label: 'Notifications', icon: Bell, summary: 'Updates and announcements sent to you.' },
  { href: '/ministry/my-account', label: 'My account', icon: UserRound, summary: 'Your details, password and sign-in security.' },
];
