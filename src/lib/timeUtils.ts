/**
 * Time utility functions for converting and displaying match times
 */

/**
 * Convert IST time to user's local time zone
 * @param istTime - Time in IST format (HH:MM, 24-hour)
 * @param date - Date string (YYYY-MM-DD)
 * @returns Object with IST and local time strings
 */
export function convertISTToLocalTime(istTime: string, date: string): {
  ist: string;
  local: string;
  localTimeZone: string;
} {
  try {
    const safeTime = String(istTime || '').trim();
    const safeDate = String(date || '').trim();
    if (!safeTime || !safeDate) {
      throw new Error('Missing time or date');
    }

    // Parse IST time (supports "19:30", "7:30 PM", "7:30 PM IST", etc.)
    const timeMatch = safeTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!timeMatch) {
      throw new Error('Invalid time');
    }
    let hours = Number(timeMatch[1]);
    const minutes = Number(timeMatch[2]);
    const period = (timeMatch[3] || '').toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      throw new Error('Invalid time');
    }
    
    // Format IST time for display
    const istHour = hours % 12 || 12;
    const istAMPM = hours >= 12 ? 'PM' : 'AM';
    const istFormatted = `${istHour}:${String(minutes).padStart(2, '0')} ${istAMPM} IST`;
    
    // Create date string in UTC format (treating the input as IST)
    // IST is UTC+5:30, so we need to subtract 5:30 to get UTC
    const [year, month, day] = safeDate.split('-').map(Number);
    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
      throw new Error('Invalid date');
    }
    
    // Create a date object representing the IST time
    // We'll create it as if it's UTC, then adjust
    const utcDate = new Date(Date.UTC(year, month - 1, day, hours, minutes, 0));
    
    // Convert IST to UTC: subtract 5 hours 30 minutes (5.5 hours)
    const utcTimestamp = utcDate.getTime() - (5.5 * 60 * 60 * 1000);
    
    // Create a date from the UTC timestamp - JavaScript will display it in user's local timezone
    const localDate = new Date(utcTimestamp);
    
    // Format local time
    const localHours = localDate.getHours();
    const localMinutes = localDate.getMinutes();
    const localHour = localHours % 12 || 12;
    const localAMPM = localHours >= 12 ? 'PM' : 'AM';
    const localFormatted = `${localHour}:${String(localMinutes).padStart(2, '0')} ${localAMPM}`;
    
    // Get timezone abbreviation
    const timeZoneName = Intl.DateTimeFormat('en', { 
      timeZoneName: 'short'
    }).formatToParts(localDate)
      .find(part => part.type === 'timeZoneName')?.value || 'Local';
    
    return {
      ist: istFormatted,
      local: `${localFormatted} (${timeZoneName})`,
      localTimeZone: timeZoneName
    };
  } catch (error) {
    console.error('Error converting time:', error);
    // Fallback to just showing IST
    const fallbackTime = String(istTime || '').trim();
    const [hoursRaw, minutesRaw] = fallbackTime.split(':');
    const hours = Number(hoursRaw);
    const minutes = Number(minutesRaw ?? 0);
    const isNumeric = Number.isFinite(hours) && Number.isFinite(minutes);
    const hour = isNumeric ? (hours % 12 || 12) : 12;
    const ampm = isNumeric ? (hours >= 12 ? 'PM' : 'AM') : 'PM';
    return {
      ist: fallbackTime ? `${hour}:${String(minutes).padStart(2, '0')} ${ampm} IST` : 'TBD',
      local: fallbackTime ? `${hour}:${String(minutes).padStart(2, '0')} ${ampm}` : 'TBD',
      localTimeZone: 'Local'
    };
  }
}

/**
 * Format time for display with timezone conversion
 * @param time - Time string (HH:MM format)
 * @param date - Date string (YYYY-MM-DD)
 * @param showLocal - Whether to show local time (default: true)
 * @returns Formatted time string
 */
export function formatMatchTime(time?: string | null, date?: string | null, showLocal: boolean = true): string {
  const safeTime = typeof time === 'string' ? time.trim() : '';
  const safeDate = typeof date === 'string' ? date.trim() : '';
  if (!safeTime || !safeDate) {
    return 'TBD';
  }

  const timeLooksValid = /^\d{1,2}:\d{2}/.test(safeTime);
  const dateLooksValid = /^\d{4}-\d{2}-\d{2}$/.test(safeDate);
  if (!timeLooksValid || !dateLooksValid) {
    return safeTime || 'TBD';
  }

  if (!showLocal) {
    // Just format IST time
    const [hoursRaw, minutesRaw] = safeTime.split(':');
    const hours = Number(hoursRaw);
    const minutes = Number(minutesRaw ?? 0);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
      return safeTime;
    }
    const hour = hours % 12 || 12;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    return `${hour}:${String(minutes).padStart(2, '0')} ${ampm} IST`;
  }
  
  const converted = convertISTToLocalTime(safeTime, safeDate);
  return `${converted.ist} / ${converted.local}`;
}
