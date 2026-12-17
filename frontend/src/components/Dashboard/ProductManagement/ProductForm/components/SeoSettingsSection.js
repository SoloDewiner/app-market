import React from 'react';
import { FiX, FiPlus } from 'react-icons/fi';

const SeoSettingsSection = ({ 
  formData, 
  newKeyword, 
  setNewKeyword,
  handleSeoChange, 
  handleAddKeyword, 
  handleRemoveKeyword 
}) => {
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddKeyword();
    }
  };

  return (
    <div className="form-section">
      <h3>SEO Settings</h3>
      
      <div className="form-group">
        <label>Meta Title</label>
        <input
          type="text"
          value={formData.seoSettings.metaTitle}
          onChange={(e) => handleSeoChange('metaTitle', e.target.value)}
          placeholder="SEO optimized title"
          maxLength="60"
        />
        <small>{formData.seoSettings.metaTitle.length}/60 characters</small>
      </div>

      <div className="form-group">
        <label>Meta Description</label>
        <textarea
          value={formData.seoSettings.metaDescription}
          onChange={(e) => handleSeoChange('metaDescription', e.target.value)}
          placeholder="Brief description for search engines"
          rows="3"
          maxLength="160"
        />
        <small>{formData.seoSettings.metaDescription.length}/160 characters</small>
      </div>

      <div className="form-group">
        <label>Keywords</label>
        <div className="keywords-container">
          <div className="keywords-list">
            {formData.seoSettings.keywords.map((keyword, index) => (
              <span key={index} className="keyword">
                {keyword}
                <button
                  type="button"
                  onClick={() => handleRemoveKeyword(index)}
                  className="keyword-remove"
                >
                  <FiX />
                </button>
              </span>
            ))}
          </div>
          <div className="keyword-input">
            <input
              type="text"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Add a keyword"
            />
            <button
              type="button"
              onClick={handleAddKeyword}
              className="add-btn"
            >
              <FiPlus />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeoSettingsSection;
