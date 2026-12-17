import React from 'react';
import './Pagination.css';

// Cookie utility functions
const setCookie = (name, value, days = 30) => {
  const expires = new Date();
  expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000));
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
};

const getCookie = (name) => {
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
};

const Pagination = ({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  itemsPerPageOptions = [10, 30, 50, 75, 100],
  cookieKey = 'itemsPerPage'
}) => {
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Get saved items per page from cookie
  const savedItemsPerPage = getCookie(cookieKey);
  const currentItemsPerPage = savedItemsPerPage ? parseInt(savedItemsPerPage) : itemsPerPage;

  const getVisiblePages = () => {
    if (totalPages <= 1) {
      return [1];
    }

    const windowSize = 2; // show two pages on each side of current
    const firstPage = 1;
    const lastPage = totalPages;
    const rangeStart = Math.max(firstPage + 1, currentPage - windowSize);
    const rangeEnd = Math.min(lastPage - 1, currentPage + windowSize);
    const pages = [firstPage];

    if (rangeStart > firstPage + 1) {
      pages.push('start-ellipsis');
    }

    for (let page = rangeStart; page <= rangeEnd; page++) {
      pages.push(page);
    }

    if (rangeEnd < lastPage - 1) {
      pages.push('end-ellipsis');
    }

    pages.push(lastPage);

    // Remove duplicates while preserving order
    return pages.filter((page, index, arr) => arr.indexOf(page) === index);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setCookie(cookieKey, newItemsPerPage.toString());
    onItemsPerPageChange(newItemsPerPage);
  };

  return (
    <div className="pagination-container">
      {/* Left: Info */}
      <div className="pagination-info">
        Showing {startItem}-{endItem} of {totalItems} items
      </div>

      {/* Center: Page Navigation */}
      <div className="pagination-controls">
        <div className="page-navigation">
          <button
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            className="pagination-btn light"
            title="Go to first page"
          >
            First
          </button>

          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="pagination-btn"
            title="Previous page"
          >
            Previous
          </button>

          <div className="page-numbers">
            {getVisiblePages().map((page) => {
              if (page === 'start-ellipsis' || page === 'end-ellipsis') {
                return <span key={page + Math.random()} className="pagination-dots">...</span>;
              }

              return (
                <button
                  key={page}
                  onClick={() => onPageChange(page)}
                  className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                  title={`Go to page ${page}`}
                  aria-current={currentPage === page ? 'page' : undefined}
                >
                  {page}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="pagination-btn"
            title="Next page"
          >
            Next
          </button>

          <button
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            className="pagination-btn light"
            title="Go to last page"
          >
            Last
          </button>
        </div>
      </div>

      {/* Right: Items per page */}
      <div className="items-per-page">
        <label>Show:</label>
        <select
          value={currentItemsPerPage}
          onChange={(e) => handleItemsPerPageChange(parseInt(e.target.value))}
          className="items-per-page-select"
          title="Items per page"
        >
          {itemsPerPageOptions.map(option => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default Pagination;
