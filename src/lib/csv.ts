import { Session } from '../types';
import { fmtTimeOfDay, isoDate } from './time';

/**
 * Escapes a cell value for CSV formatting according to RFC 4180.
 * Wraps values with double quotes if they contain commas, double quotes, or newlines.
 * Double quotes within values are escaped as double-double quotes ("").
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates a RFC 4180 compliant CSV string from headers and 2D row array.
 */
export function generateCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const rowLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...rowLines].join('\r\n');
}

/**
 * Triggers a client-side browser download of a CSV file.
 * Prefixes UTF-8 BOM (\uFEFF) for optimal compatibility with spreadsheet software (Excel, Sheets, Numbers).
 */
export function downloadCsv(filename: string, csvContent: string): void {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Converts a list of work sessions to a formatted CSV and triggers download.
 */
export function exportSessionsToCsv(sessions: Session[], filename?: string): void {
  const headers = [
    'Date',
    'Status',
    'Area',
    'Project',
    'Main Task',
    'Sub Task',
    'Estimated (min)',
    'Actual (min)',
    'Diff (min)',
    'Started At',
    'Finished At',
    'Notes'
  ];

  const rows = sessions.map((s) => {
    const diff = s.actualMin - s.estimateMin;
    const status = s.status || 'Completed';
    return [
      s.date,
      status,
      s.areaName,
      s.projectName,
      s.mainTaskName,
      s.subtaskName,
      s.estimateMin,
      s.actualMin,
      diff,
      s.startedAt ? fmtTimeOfDay(s.startedAt) : '',
      s.finishedAt ? fmtTimeOfDay(s.finishedAt) : '',
      s.notes || ''
    ];
  });

  const csv = generateCsv(headers, rows);
  const downloadName = filename || `work-sessions-${isoDate(new Date())}.csv`;
  downloadCsv(downloadName, csv);
}
