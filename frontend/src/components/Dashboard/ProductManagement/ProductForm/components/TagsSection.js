import React from 'react';
import { FiX, FiPlus } from 'react-icons/fi';

const TagsSection = ({ 
  formData, 
  newTag, 
  setNewTag, 
  handleAddTag, 
  handleRemoveTag 
}) => {
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  return (
    <div className="form-section">
      <h3>Tags</h3>
      
      <div className="form-group">
        <label>Product Tags</label>
        <div className="tags-container">
          <div className="tags-list">
            {formData.tags.map((tag, index) => (
              <span key={index} className="tag">
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(index)}
                  className="tag-remove"
                >
                  <FiX />
                </button>
              </span>
            ))}
          </div>
          <div className="tag-input">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Add a tag"
            />
            <button
              type="button"
              onClick={handleAddTag}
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

export default TagsSection;
