import { Dataset } from '../types/cleaning';

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportDatasetAsCsv(dataset: Dataset): void {
  const headerLine = dataset.columns.map(escapeCsvCell).join(',');
  const bodyLines = dataset.rows.map((row) =>
    dataset.columns.map((col) => escapeCsvCell(row.cells[col] ?? '')).join(',')
  );
  const csvContent = [headerLine, ...bodyLines].join('\r\n');
  triggerBrowserDownload(csvContent, `${dataset.id}-cleaned.csv`, 'text/csv;charset=utf-8;');
}

export function exportDatasetAsJson(dataset: Dataset): void {
  const records = dataset.rows.map((row) => {
    const obj: Record<string, string> = {};
    for (const col of dataset.columns) {
      obj[col] = row.cells[col] ?? '';
    }
    return obj;
  });
  const jsonContent = JSON.stringify(records, null, 2);
  triggerBrowserDownload(jsonContent, `${dataset.id}-cleaned.json`, 'application/json;charset=utf-8;');
}

function triggerBrowserDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
