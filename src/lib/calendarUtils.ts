import type { Match } from '@/types';

function toGoogleCalendarUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Builds a 1-click Google Calendar event link for a cricket match.
 * Google Calendar handles free mobile/email reminders for the user at zero cost.
 */
export function buildGoogleCalendarMatchUrl(match: Match): string | null {
  if (!match?.date) return null;
  const rawTime = (match.time || '19:30').trim();
  const normalizedTime = /^\d{1,2}:\d{2}$/.test(rawTime)
    ? rawTime.padStart(5, '0')
    : '19:30';

  const start = new Date(`${match.date}T${normalizedTime}:00+05:30`);
  if (Number.isNaN(start.getTime())) return null;

  const end = new Date(start.getTime() + 3.5 * 60 * 60 * 1000);
  const t1 = match.team1?.shortName || match.team1?.name || 'TBA';
  const t2 = match.team2?.shortName || match.team2?.name || 'TBA';
  const league = (match.league || 'ipl').toUpperCase();
  const season = match.season || 2027;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${t1} vs ${t2} — ${league} ${season} | CricDeck18`,
    dates: `${toGoogleCalendarUtc(start)}/${toGoogleCalendarUtc(end)}`,
    location: match.venue || 'India',
    details: `Follow live ball-by-ball score, scorecard & stats on CricDeck18: https://cricdeck18.pages.dev/live-score`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
