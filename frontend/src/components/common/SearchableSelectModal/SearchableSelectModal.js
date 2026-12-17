import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSearch, FiX, FiCheck, FiLoader, FiAlertCircle } from 'react-icons/fi';
import PropTypes from 'prop-types';
import './SearchableSelectModal.css';

/**
 * SearchableSelectModal - A highly modular and reusable modal for searching and selecting items
 * 
 * Features:
 * - Live search after 2+ characters with 2-second debounce
 * - Single or multiple selection modes
 * - Dark/light theme support
 * - Beautiful animations
 * - Customizable rendering for different data types (users, invoices, subscriptions, products, etc.)
 * - Keyboard navigation support
 */
const SearchableSelectModal = ({
  isOpen,
  onClose,
  onSelect,
  title = 'Select Item',
  subtitle = '',
  placeholder = 'Search...',
  searchEndpoint,
  fetchFunction,
  initialItems = null, // For local filtering without API calls
  token,
  multiple = false,
  selectedItems = [],
  renderItem,
  renderSelectedItem,
  getItemId,
  getItemLabel,
  parseResponse, // Custom response parser: (data) => items array
  minSearchLength = 2,
  debounceMs = 800,
  emptyMessage = 'No items found',
  loadingMessage = 'Searching...',
  initialMessage = 'Type to search...',
  maxHeight = '400px',
  showSelectedInList = true,
  filterSelected = true,
  excludeIds = [],
  itemType = 'item',
  className = '',
  searchParamName = 'search' // Query parameter name for API search (e.g., 'search', 'q', 'query')
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [localSelected, setLocalSelected] = useState(selectedItems);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  
  // For local filtering mode - show all items initially
  const isLocalMode = initialItems !== null && !searchEndpoint && !fetchFunction;
  
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const debounceRef = useRef(null);
  const lastSearchTermRef = useRef(''); // Track last searched term to avoid duplicate searches

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Sync local selected with prop
  useEffect(() => {
    setLocalSelected(selectedItems);
  }, [selectedItems]);

  // Reset state when modal closes or initialize local mode
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
      setResults([]);
      setHasSearched(false);
      setError(null);
      setFocusedIndex(-1);
      lastSearchTermRef.current = ''; // Reset last search term
    } else if (isLocalMode && initialItems) {
      // In local mode, show all items initially
      const filtered = filterLocalItems(initialItems, '', []);
      setResults(filtered);
      setHasSearched(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isLocalMode]);

  // Filter local items helper
  const filterLocalItems = useCallback((items, query, excludeList) => {
    if (!items) return [];
    let filtered = items;
    
    // Exclude specified IDs
    if (excludeList && excludeList.length > 0) {
      filtered = filtered.filter(item => !excludeList.includes(getItemId(item)));
    }
    
    // Filter by search query
    if (query && query.length > 0) {
      const lowerQuery = query.toLowerCase();
      filtered = filtered.filter(item => {
        const label = getItemLabel(item);
        return label && label.toLowerCase().includes(lowerQuery);
      });
    }
    
    return filtered;
  }, [getItemId, getItemLabel]);

  // Debounced search (for API mode) or instant filter (for local mode)
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Local mode - filter immediately
    if (isLocalMode) {
      const filtered = filterLocalItems(initialItems, searchTerm, []);
      setResults(filtered);
      setHasSearched(true);
      return;
    }

    // API mode - require min search length
    if (searchTerm.length < minSearchLength) {
      setResults([]);
      setHasSearched(false);
      lastSearchTermRef.current = '';
      return;
    }

    // Skip if same search term was already searched
    if (searchTerm === lastSearchTermRef.current) {
      return;
    }

    debounceRef.current = setTimeout(async () => {
      lastSearchTermRef.current = searchTerm;
      await performSearch(searchTerm);
    }, debounceMs);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, minSearchLength, debounceMs, isLocalMode]);

  const performSearch = async (query) => {
    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      let data;
      
      if (fetchFunction) {
        // Use custom fetch function
        data = await fetchFunction(query, token);
      } else if (searchEndpoint) {
        // Use endpoint URL with configurable query parameter name
        const response = await fetch(`${searchEndpoint}?${searchParamName}=${encodeURIComponent(query)}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          throw new Error('Search failed');
        }
        
        data = await response.json();
      } else {
        throw new Error('No search method provided');
      }

      // Handle different response formats
      // Use custom parser if provided, otherwise try common response formats
      let items;
      if (parseResponse) {
        items = parseResponse(data);
      } else if (Array.isArray(data)) {
        items = data;
      } else {
        // Try common response format keys
        items = data.users || data.items || data.results || data.data || 
                data.invoices || data.subscriptions || data.products || [];
      }
      
      // Filter out already selected items if needed
      let filteredItems = items;
      if (filterSelected && localSelected.length > 0) {
        const selectedIds = localSelected.map(item => getItemId(item));
        filteredItems = items.filter(item => !selectedIds.includes(getItemId(item)));
      }
      
      setResults(filteredItems);
    } catch (err) {
      console.error('Search error:', err);
      setError(err.message || 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = useCallback((item) => {
    if (multiple) {
      const itemId = getItemId(item);
      const isSelected = localSelected.some(s => getItemId(s) === itemId);
      
      let newSelected;
      if (isSelected) {
        newSelected = localSelected.filter(s => getItemId(s) !== itemId);
      } else {
        newSelected = [...localSelected, item];
      }
      
      setLocalSelected(newSelected);
      // Don't call onSelect here - only call it when Confirm is clicked
      
      // Remove from results if filtering selected
      if (filterSelected && !isSelected) {
        setResults(prev => prev.filter(r => getItemId(r) !== itemId));
      }
    } else {
      onSelect(item);
      onClose();
    }
  }, [multiple, localSelected, getItemId, onClose, filterSelected]);

  const handleRemoveSelected = useCallback((item) => {
    const itemId = getItemId(item);
    const newSelected = localSelected.filter(s => getItemId(s) !== itemId);
    setLocalSelected(newSelected);
    // Don't call onSelect here - only call it when Confirm is clicked
    
    // If filterSelected is true, add the item back to results
    if (filterSelected) {
      setResults(prev => {
        // Check if item is already in results
        if (prev.some(r => getItemId(r) === itemId)) {
          return prev;
        }
        return [item, ...prev];
      });
    }
  }, [localSelected, getItemId, filterSelected]);

  const handleKeyDown = useCallback((e) => {
    if (!results.length) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex(prev => Math.min(prev + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex(prev => Math.max(prev - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < results.length) {
          handleSelect(results[focusedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        onClose();
        break;
      default:
        break;
    }
  }, [results, focusedIndex, handleSelect, onClose]);

  // Scroll focused item into view
  useEffect(() => {
    if (focusedIndex >= 0 && listRef.current) {
      const focusedElement = listRef.current.children[focusedIndex];
      if (focusedElement) {
        focusedElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [focusedIndex]);

  const handleConfirm = () => {
    if (multiple) {
      onSelect(localSelected);
    }
    onClose();
  };

  const isItemSelected = (item) => {
    return localSelected.some(s => getItemId(s) === getItemId(item));
  };

  // Default render functions
  const defaultRenderItem = (item) => (
    <div className="ssm-item-default">
      <span className="ssm-item-label">{getItemLabel(item)}</span>
    </div>
  );

  const defaultRenderSelectedItem = (item) => (
    <span className="ssm-selected-label">{getItemLabel(item)}</span>
  );

  const itemRenderer = renderItem || defaultRenderItem;
  const selectedItemRenderer = renderSelectedItem || defaultRenderSelectedItem;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="ssm-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className={`ssm-modal ${className}`}
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="ssm-header">
            <div className="ssm-header-text">
              <h3 className="ssm-title">{title}</h3>
              {subtitle && <p className="ssm-subtitle">{subtitle}</p>}
            </div>
            <button className="ssm-close-btn" onClick={onClose} aria-label="Close">
              <FiX size={20} />
            </button>
          </div>

          {/* Search Input */}
          <div className="ssm-search-container">
            <FiSearch className="ssm-search-icon" size={18} />
            <input
              ref={inputRef}
              type="text"
              className="ssm-search-input"
              placeholder={placeholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />
            {searchTerm && (
              <button 
                className="ssm-clear-btn"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
              >
                <FiX size={16} />
              </button>
            )}
          </div>

          {/* Selected Items (for multiple mode) */}
          {multiple && localSelected.length > 0 && (
            <div className="ssm-selected-container">
              <div className="ssm-selected-header">
                <span className="ssm-selected-count">
                  {localSelected.length} selected
                </span>
              </div>
              <div className="ssm-selected-chips">
                {localSelected.map((item) => (
                  <motion.div
                    key={getItemId(item)}
                    className="ssm-selected-chip"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    layout
                  >
                    {selectedItemRenderer(item)}
                    <button
                      className="ssm-chip-remove"
                      onClick={() => handleRemoveSelected(item)}
                      aria-label="Remove"
                    >
                      <FiX size={14} />
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Results List */}
          <div className="ssm-results-container" style={{ maxHeight }}>
            {loading ? (
              <div className="ssm-status ssm-loading">
                <FiLoader className="ssm-spinner" size={24} />
                <span>{loadingMessage}</span>
              </div>
            ) : error ? (
              <div className="ssm-status ssm-error">
                <FiAlertCircle size={24} />
                <span>{error}</span>
              </div>
            ) : !hasSearched ? (
              <div className="ssm-status ssm-initial">
                <FiSearch size={24} />
                <span>{initialMessage}</span>
                {minSearchLength > 1 && (
                  <span className="ssm-hint">Enter at least {minSearchLength} characters</span>
                )}
              </div>
            ) : results.length === 0 ? (
              <div className="ssm-status ssm-empty">
                <span>{emptyMessage}</span>
              </div>
            ) : (
              <ul className="ssm-results-list" ref={listRef}>
                {results.map((item, index) => {
                  const selected = isItemSelected(item);
                  return (
                    <motion.li
                      key={getItemId(item)}
                      className={`ssm-result-item ${selected ? 'ssm-result-selected' : ''} ${focusedIndex === index ? 'ssm-result-focused' : ''}`}
                      onClick={() => handleSelect(item)}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                    >
                      <div className="ssm-item-content">
                        {itemRenderer(item, selected)}
                      </div>
                      {multiple && selected && (
                        <FiCheck className="ssm-check-icon" size={18} />
                      )}
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          {multiple && (
            <div className="ssm-footer">
              <button className="ssm-btn ssm-btn-cancel" onClick={onClose}>
                Cancel
              </button>
              <button 
                className="ssm-btn ssm-btn-confirm"
                onClick={handleConfirm}
                disabled={localSelected.length === 0}
              >
                Confirm ({localSelected.length})
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

SearchableSelectModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  placeholder: PropTypes.string,
  searchEndpoint: PropTypes.string,
  fetchFunction: PropTypes.func,
  initialItems: PropTypes.array,
  token: PropTypes.string,
  multiple: PropTypes.bool,
  selectedItems: PropTypes.array,
  renderItem: PropTypes.func,
  renderSelectedItem: PropTypes.func,
  getItemId: PropTypes.func.isRequired,
  getItemLabel: PropTypes.func.isRequired,
  parseResponse: PropTypes.func, // Custom parser: (responseData) => itemsArray
  minSearchLength: PropTypes.number,
  debounceMs: PropTypes.number,
  emptyMessage: PropTypes.string,
  loadingMessage: PropTypes.string,
  initialMessage: PropTypes.string,
  maxHeight: PropTypes.string,
  showSelectedInList: PropTypes.bool,
  filterSelected: PropTypes.bool,
  excludeIds: PropTypes.array,
  itemType: PropTypes.string,
  className: PropTypes.string,
  searchParamName: PropTypes.string // Query parameter name for API search
};

export default SearchableSelectModal;
