// Automatic Time of Day (Barangay Day: 06:00-17:59, Fiesta Night: 18:00-05:59)
// Supports hidden QA override ?time=day or ?time=night. Never reads any saved timeOfDay setting.

export function resolveAutoTimeOfDay(date = new Date(), search = typeof window !== 'undefined' ? window.location.search : '') {
  if (typeof search === 'string' && search.length > 0) {
    const match = search.match(/(?:^|[?&])time=(day|night)(?:&|$)/i);
    if (match) {
      return match[1].toLowerCase() === 'night' ? 'evening' : 'afternoon';
    }
  }
  const hour = date instanceof Date ? date.getHours() : 12;
  return hour >= 6 && hour < 18 ? 'afternoon' : 'evening';
}

export function getAutoTimeLabel(mode) {
  return mode === 'evening' ? 'Auto: Night' : 'Auto: Day';
}

export function getAutoTimeIconSvg(mode) {
  if (mode === 'evening') {
    return '<svg class="auto-time-ico" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="#fde68a" d="M11.8 10.6A5.2 5.2 0 0 1 6.4 2.3a.4.4 0 0 0-.5-.5A6 6 0 1 0 13.2 11a.4.4 0 0 0-.5-.5c-.3.1-.6.1-.9.1z"/></svg>';
  }
  return '<svg class="auto-time-ico" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="3.4" fill="#fbbf24"/><g stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round"><line x1="8" y1="1.3" x2="8" y2="3"/><line x1="8" y1="13" x2="8" y2="14.7"/><line x1="1.3" y1="8" x2="3" y2="8"/><line x1="13" y1="8" x2="14.7" y2="8"/><line x1="3.3" y1="3.3" x2="4.5" y2="4.5"/><line x1="11.5" y1="11.5" x2="12.7" y2="12.7"/><line x1="12.7" y1="3.3" x2="11.5" y2="4.5"/><line x1="4.5" y1="11.5" x2="3.3" y2="12.7"/></g></svg>';
}
