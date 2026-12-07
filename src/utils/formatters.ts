import type {ReportMetrics, ShiftMemberSummary} from '../types';

const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReportDateDisplay(yyyyMmDd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(yyyyMmDd);
  if (!match) return yyyyMmDd;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTHS_LONG[monthIdx] ?? match[2];
  return `${day} ${monthName} ${year}`;
}

export function formatReportDatePadded(yyyyMmDd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(yyyyMmDd);
  if (!match) return yyyyMmDd;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = match[3];
  const monthName = MONTHS_LONG[monthIdx] ?? match[2];
  return `${day} ${monthName} ${year}`;
}

export function formatTimestampShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const day = date.getDate();
  const month = MONTHS_SHORT[date.getMonth()] ?? '';
  return `${hours}:${minutes} ${ampm} (${day} ${month})`;
}

export function formatWhatsAppText(
  name: string,
  reportDate: string,
  metrics: ReportMetrics,
  note?: string,
): string {
  const idCreatedStr = String(metrics.idCreated ?? 0).padStart(2, '0');
  const lines = [
    `Date: ${formatReportDateDisplay(reportDate)}`,
    `Name: ${name.trim() || 'Anonymous'}`,
    `1. Total ID: ${metrics.totalId}`,
    `2. USA ID: ${metrics.usaId}`,
    `3. BD ID: ${metrics.bdId}`,
    `4. Warmup ID: ${metrics.warmupId}`,
    `5. DL Submitted: ${metrics.dlSubmitted}`,
    `6. DL Successful: ${metrics.dlSuccessful}`,
    `7. Live ID: ${metrics.liveId}`,
    `8. Marketplace Posts: ${metrics.posts}`,
    `9. Leads Generated: ${metrics.totalLead}`,
    `10. Id Created: ${idCreatedStr}`,
  ];
  if (note && note.trim()) {
    lines.push(`Note: ${note.trim()}`);
  }
  return lines.join('\n');
}

function formatShiftNum(n: number): string {
  return n === 0 ? '00' : String(n);
}

export function formatDayShiftReportText(
  reportDate: string,
  rows: ShiftMemberSummary[],
): string {
  const totalIds = rows.reduce((sum, r) => sum + r.totalId, 0);
  const totalDlVerification = rows.reduce((sum, r) => sum + r.dlSubmitted, 0);
  const totalLive = rows.reduce((sum, r) => sum + r.liveId, 0);

  const memberLines = rows.map(
    (r) =>
      `👤 ${r.name}: Nursing ${formatShiftNum(r.warmupId)} | Live ${formatShiftNum(r.liveId)} | Total ${formatShiftNum(r.totalId)}`,
  );

  return [
    '📊 Day Shift ID Report',
    `📅 Date: ${formatReportDatePadded(reportDate)}`,
    '',
    ...memberLines,
    '━━━━━━━━━━━━',
    `Total ID: ${totalIds}    DL Verification ID: ${totalDlVerification}`,
    `Total Live ID : ${totalLive}`,
    '━━━━━━━━━━━━',
  ].join('\n');
}
