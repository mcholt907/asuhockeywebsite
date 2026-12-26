// src/components/SortableTable.jsx
import React, { useState } from 'react';
import TableScroll from './TableScroll';

/**
 * Reusable sortable data table.
 * Props:
 *   label           - Name of the table for assistive technology
 *   data            - Array of row objects
 *   headers         - Array of string keys (same order as columns)
 *   defaultSortKey  - Column key to sort by on mount (must exist in headers)
 *   defaultSortDir  - 'asc' | 'desc' (default: 'desc')
 */
function SortableTable({ label, data = [], headers = [], defaultSortKey, defaultSortDir = 'desc' }) {
  const [sortKey, setSortKey] = useState(defaultSortKey || headers[0] || '');
  const [sortDir, setSortDir] = useState(defaultSortDir);

  // Detect if a column should sort numerically.
  // Checks the first non-empty value in the column.
  const isNumericColumn = (key) => {
    for (const row of data) {
      const val = row[key];
      if (val !== undefined && val !== null && val !== '') {
        const parsed = parseFloat(val);
        return !isNaN(parsed) && Number.isFinite(parsed);
      }
    }
    return false;
  };

  // Compute once before sort — avoids O(n² log n) by not calling isNumericColumn
  // inside every comparator invocation.
  const isNumeric = isNumericColumn(sortKey);

  // Sort a copy of data — never mutate props
  const sortedData = [...data].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];

    // Treat missing/empty as lowest value
    if (aVal === undefined || aVal === null || aVal === '') return 1;
    if (bVal === undefined || bVal === null || bVal === '') return -1;

    let comparison;
    if (isNumeric) {
      comparison = parseFloat(aVal) - parseFloat(bVal);
    } else {
      comparison = String(aVal).localeCompare(String(bVal));
    }

    return sortDir === 'desc' ? -comparison : comparison;
  });

  const handleHeaderClick = (header) => {
    if (header === sortKey) {
      // Toggle direction on same column
      setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    } else {
      // New column: default to descending for numeric, ascending for text
      setSortKey(header);
      setSortDir(isNumericColumn(header) ? 'desc' : 'asc');
    }
  };

  const numericColumns = new Set(headers.filter(isNumericColumn));

  // The first column names the row; numbers align on their trailing edge.
  const columnClass = (header) => {
    if (header === headers[0]) return 'row-header';
    return numericColumns.has(header) ? 'numeric' : undefined;
  };

  return (
    <TableScroll label={label}>
      <table className="data-table" aria-label={label}>
        <thead>
          <tr>
            {headers.map(h => {
              const sorted = h === sortKey;
              const direction = sortDir === 'desc' ? 'descending' : 'ascending';
              return (
                <th
                  key={h}
                  scope="col"
                  className={columnClass(h)}
                  aria-sort={sorted ? direction : 'none'}
                >
                  <button type="button" className="sort-button" onClick={() => handleHeaderClick(h)}>
                    {h}
                    <span aria-hidden="true">{sorted ? (sortDir === 'desc' ? '↓' : '↑') : '↕'}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row, idx) => {
            // First column is conventionally the player name — stable across sorts.
            // Falls back to idx when missing so React still has a unique key.
            const rowKey = headers[0] && row[headers[0]] != null ? row[headers[0]] : idx;
            return (
              <tr key={rowKey}>
                {headers.map(h => {
                  const Cell = h === headers[0] ? 'th' : 'td';
                  return (
                    <Cell
                      key={`${h}-${rowKey}`}
                      scope={h === headers[0] ? 'row' : undefined}
                      className={columnClass(h)}
                    >
                      {row[h]}
                    </Cell>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableScroll>
  );
}

export default SortableTable;
