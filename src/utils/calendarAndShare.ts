import { RsvpEntry, WeddingConfig } from '../types/wedding';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toIcsUtc(date: Date): string {
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

export function downloadCalendarIcs(config: WeddingConfig): void {
  const start = new Date(config.eventDateIso);
  if (Number.isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);

  const summary = `حفل زفاف ${config.groomName} و${config.brideName}`;
  const description = `${config.invitationLead} — ${config.venueName}`;
  const location = `${config.venueName}، ${config.venueAddress}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Digital Wedding Invitation//AR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:wedding-${Date.now()}@invitation`,
    `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description.replace(/\n/g, ' ')}`,
    `LOCATION:${location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wedding-${config.groomName}-${config.brideName}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildPersonalizedInviteUrl(guestName: string): string {
  const url = new URL(window.location.href);
  url.searchParams.delete('admin');
  url.searchParams.delete('host');
  url.searchParams.delete('verify');
  url.searchParams.delete('pass');
  const trimmed = guestName.trim();
  if (trimmed) {
    url.searchParams.set('guest', trimmed);
  } else {
    url.searchParams.delete('guest');
  }
  return url.toString();
}

export function buildWhatsappRsvpUrl(
  config: WeddingConfig,
  entry: RsvpEntry
): string {
  const cleanPhone = config.whatsappPhone.replace(/[^\d]/g, '');
  const statusText =
    entry.attending === 'yes'
      ? `يسرني تأكيد الحضور (${entry.guestsCount} ${entry.guestsCount === 1 ? 'شخص' : 'أشخاص'})`
      : 'أعتذر عن الحضور مع خالص التهاني';
  const lines = [
    `السلام عليكم،`,
    `بخصوص دعوة زفاف ${config.groomName} و${config.brideName}:`,
    `الاسم: ${entry.guestName}`,
    `الحالة: ${statusText}`,
    `رمز البطاقة: ${entry.passCode}`,
  ];
  if (entry.wish.trim()) {
    lines.push(`التهنئة: ${entry.wish.trim()}`);
  }
  const text = encodeURIComponent(lines.join('\n'));
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export function exportRsvpsCsv(entries: RsvpEntry[]): void {
  const headers = [
    'الاسم',
    'الحضور',
    'عدد الأشخاص',
    'رمز التذكرة',
    'التهنئة',
    'التاريخ',
  ];
  const escape = (val: string | number) =>
    `"${String(val).replace(/"/g, '""')}"`;

  const rows = entries.map((e) =>
    [
      escape(e.guestName),
      escape(e.attending === 'yes' ? 'حاضر' : 'معتذر'),
      escape(e.attending === 'yes' ? e.guestsCount : 0),
      escape(e.passCode),
      escape(e.wish),
      escape(new Date(e.createdAt).toLocaleDateString('ar-SA')),
    ].join(',')
  );

  const bom = '\uFEFF';
  const csvContent = bom + [headers.map(escape).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'wedding-rsvp-guests.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportConfigJson(config: WeddingConfig): void {
  const blob = new Blob([JSON.stringify(config, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'wedding-config.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
