import React, { useState } from 'react';
import { FiSearch, FiX } from 'react-icons/fi';
import './SearchBox.css';

const SearchBox = ({
  placeholder,
  value,
  onChange,
  onSearch,
  onClear,
  onKeyPress,
  disabled = false,
  searching = false,
  className = '',
  clearButton = true,
  size = 'medium' // small, medium, large
}) => {
  const [isFocused, setIsFocused] = useState(false);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && onSearch) {
      onSearch();
    }
    if (onKeyPress) {
      onKeyPress(e);
    }
  };

  const handleClear = () => {
    if (onClear) {
      onClear();
    }
  };

  const sizeClasses = {
    small: 'search-small',
    medium: 'search-medium',
    large: 'search-large'
  };

  return (
    <div className={`search-container ${sizeClasses[size]} ${isFocused ? 'search-focused' : ''} ${className}`}>
      <input
        type="text"
        placeholder={placeholder}
        value={value || ''}
        onChange={onChange}
        onKeyPress={handleKeyPress}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        disabled={disabled}
        className="search-input"
      />
      {clearButton && value && (
        <button
          className="search-clear-btn"
          onClick={handleClear}
          title="Clear search"
        >
          <FiX size={14} />
        </button>
      )}
      <button
        className="search-btn"
        onClick={onSearch}
        disabled={disabled || searching}
        title="Search"
      >
        {searching ? (
          <div className="search-spinner"></div>
        ) : (
          <FiSearch size={14} />
        )}
      </button>
    </div>
  );
};

export default SearchBox;
