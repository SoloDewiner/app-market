import React from 'react';
import { FiUpload, FiX } from 'react-icons/fi';

const ImageUploadSection = ({ 
  formData, 
  previewImage, 
  isUploading, 
  uploadProgress, 
  fileInputRef, 
  handleIconClick, 
  handleImageChange, 
  handleRemoveImage 
}) => {
  return (
    <div className="form-section">
      <h3>Product Icon</h3>
      <div className="form-group">
        <label>Icon/Logo</label>
        <div className="image-upload-container">
          <div 
            className="image-upload-box"
            onClick={handleIconClick}
          >
            {(formData.icon || previewImage) ? (
              <div className="image-preview">
                <img 
                  src={previewImage || formData.icon} 
                  alt="Product icon" 
                />
                {!isUploading && (
                  <button
                    type="button"
                    className="remove-image-btn"
                    onClick={handleRemoveImage}
                  >
                    <FiX />
                  </button>
                )}
              </div>
            ) : (
              <div className="upload-placeholder">
                <FiUpload size={24} />
                <span>Click to upload icon</span>
                <small>PNG, JPG, GIF up to 5MB</small>
              </div>
            )}
          </div>
          
          {isUploading && (
            <div className="upload-progress">
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <span>{uploadProgress}% uploaded</span>
            </div>
          )}
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            style={{ display: 'none' }}
          />
        </div>
      </div>
    </div>
  );
};

export default ImageUploadSection;
