import React from 'react';
import './Table.css';

/**
 * Reusable Table Component with horizontal scrolling
 * 
 * @param {Array} columns - Array of column definitions: [{ key, label, sortable, render }]
 * @param {Array} data - Array of data objects
 * @param {function} onSort - Sort handler function
 * @param {object} sortConfig - Current sort configuration: { key, direction }
 * @param {boolean} loading - Whether table is loading
 * @param {React.ReactNode} emptyState - Content to show when no data
 * @param {string} className - Additional CSS classes
 * @param {boolean} hoverable - Whether rows have hover effect
 * @param {function} onRowClick - Row click handler
 */
const Table = ({
  columns = [],
  data = [],
  onSort,
  sortConfig = null,
  loading = false,
  emptyState = null,
  className = '',
  hoverable = true,
  onRowClick,
  ...rest
}) => {
  const handleSort = (columnKey) => {
    if (onSort) {
      onSort(columnKey);
    }
  };

  const getSortIcon = (columnKey) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return null;
    }
    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  const handleRowClick = (row, index) => {
    if (onRowClick) {
      onRowClick(row, index);
    }
  };

  if (loading) {
    return (
      <div className="table-loading">
        <div className="table-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  if (data.length === 0 && emptyState) {
    return <div className="table-empty">{emptyState}</div>;
  }

  return (
    <div className={`table-container ${className}`} {...rest}>
      <div className="table-wrapper">
        <table className="table">
          <thead className="table-header">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`table-header-cell ${column.sortable ? 'sortable' : ''}`}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  <div className="header-cell-content">
                    <span>{column.label}</span>
                    {column.sortable && (
                      <span className="sort-icon">{getSortIcon(column.key)}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="table-body">
            {data.map((row, rowIndex) => (
              <tr
                key={row.id || rowIndex}
                className={`table-row ${hoverable ? 'hoverable' : ''} ${onRowClick ? 'clickable' : ''}`}
                onClick={() => handleRowClick(row, rowIndex)}
              >
                {columns.map((column) => (
                  <td key={`${row.id || rowIndex}-${column.key}`} className="table-cell">
                    {column.render ? column.render(row[column.key], row, rowIndex) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Table;
