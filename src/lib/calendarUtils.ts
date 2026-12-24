import type { Match } from '@/types';

function toGoogleCalendarUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function getMatchStartEnd(match: Match): { start: Date; end: Date } | null {
  if (!match?.date) return null;
  const rawTime = (match.time || '19:30').trim();
  const normalizedTime = /^\d{1,2}:\d{2}$/.test(rawTime)
    ? rawTime.padStart(5, '0')
    : '19:30';

  const start = new Date(`${match.date}T${normalizedTime}:00+05:30`);
  if (Number.isNaN(start.getTime())) return null;

  const end = new Date(start.getTime() + 3.5 * 60 * 60 * 1000);
  return { start, end };
}

/**
 * Builds a 1-click Google Calendar event link for a cricket match.
 * Google Calendar handles free mobile/email reminders for the user at zero cost.
 */
export function buildGoogleCalendarMatchUrl(match: Match): string | null {
  const times = getMatchStartEnd(match);
  if (!times) return null;

  const t1 = match.team1?.shortName || match.team1?.name || 'TBA';
  const t2 = match.team2?.shortName || match.team2?.name || 'TBA';
  const league = (match.league || 'ipl').toUpperCase();
  const season = match.season || 2027;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${t1} vs ${t2} — ${league} ${season} | CricDeck18`,
    dates: `${toGoogleCalendarUtc(times.start)}/${toGoogleCalendarUtc(times.end)}`,
    location: match.venue || 'India',
    details: `Follow live ball-by-ball score, scorecard & stats on CricDeck18: https://cricdeck18.pages.dev/live-score`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(value: string): string {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Downloads a full-season .ics calendar file for a user's favorite team(s)
 * with built-in 30-minute VALARM reminders.
 */
export function downloadTeamSeasonIcs(teamLabel: string, matches: Match[]): number {
  const events: string[] = [];

  for (const match of matches) {
    const times = getMatchStartEnd(match);
    if (!times) continue;
    const t1 = match.team1?.shortName || match.team1?.name || 'TBA';
    const t2 = match.team2?.shortName || match.team2?.name || 'TBA';
    const league = (match.league || 'ipl').toUpperCase();
    const season = match.season || 2027;

    events.push(
      [
        'BEGIN:VEVENT',
        `UID:${match.id}@cricdeck18.pages.dev`,
        `DTSTAMP:${toGoogleCalendarUtc(new Date())}`,
        `DTSTART:${toGoogleCalendarUtc(times.start)}`,
        `DTEND:${toGoogleCalendarUtc(times.end)}`,
        `SUMMARY:${escapeIcsText(`${t1} vs ${t2} — ${league} ${season} | CricDeck18`)}`,
        `LOCATION:${escapeIcsText(match.venue || 'India')}`,
        `DESCRIPTION:${escapeIcsText('Watch live score & scorecard on CricDeck18: https://cricdeck18.pages.dev/live-score')}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT30M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Match starts in 30 minutes!',
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n')
    );
  }

  if (events.length === 0) return 0;

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CricDeck18//IPL & WPL 2027//EN',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${teamLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-2027-cricdeck18.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return events.length;
}
