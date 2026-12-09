import { DataRow, Dataset, InspectorFilters } from '../types/cleaning';

/**
 * Filters dataset rows according to search query, issue type, severity,
 * review status, and flagged-only toggle.
 */
export function filterDatasetRows(
  dataset: Dataset,
  filters: InspectorFilters
): DataRow[] {
  const query = filters.search.trim().toLowerCase();

  return dataset.rows.filter((row) => {
    const rowIssues = dataset.issues.filter((i) => i.rowId === row.id);

    const matchingIssues = rowIssues.filter((issue) => {
      if (filters.issueType !== 'all' && issue.issueType !== filters.issueType) {
        return false;
      }
      if (filters.severity !== 'all' && issue.severity !== filters.severity) {
        return false;
      }
      if (filters.status !== 'all' && issue.status !== filters.status) {
        return false;
      }
      return true;
    });

    const hasActiveIssueFilter =
      filters.issueType !== 'all' ||
      filters.severity !== 'all' ||
      filters.status !== 'all' ||
      filters.onlyFlaggedRows;

    if (hasActiveIssueFilter && matchingIssues.length === 0) {
      return false;
    }

    if (query.length > 0) {
      const cellMatch = dataset.columns.some((col) =>
        (row.cells[col] ?? '').toLowerCase().includes(query)
      );
      const suggestionMatch = rowIssues.some(
        (i) =>
          i.suggestedValue.toLowerCase().includes(query) ||
          i.aiReasoning.toLowerCase().includes(query)
      );
      if (!cellMatch && !suggestionMatch) return false;
    }

    return true;
  });
}
