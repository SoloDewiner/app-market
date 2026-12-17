import React from 'react';
import { FiAlertCircle } from 'react-icons/fi';

const BasicInfoSection = ({ formData, errors, handleInputChange }) => {
  return (
    <div className="form-section">
      <h3>Basic Information</h3>
      
      <div className="form-group">
        <label>
          Product Name <span className="required">*</span>
        </label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleInputChange}
          placeholder="Enter product name"
          className={errors.name ? 'error' : ''}
        />
        {errors.name && (
          <span className="error-message">
            <FiAlertCircle /> {errors.name}
          </span>
        )}
      </div>

      <div className="form-group">
        <label>
          Username <span className="required">*</span>
        </label>
        <input
          type="text"
          name="username"
          value={formData.username}
          onChange={handleInputChange}
          placeholder="Unique identifier (e.g., my-product)"
          className={errors.username ? 'error' : ''}
        />
        {errors.username && (
          <span className="error-message">
            <FiAlertCircle /> {errors.username}
          </span>
        )}
      </div>

      <div className="form-group">
        <label>Description</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          placeholder="Describe your product"
          rows="4"
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Product Type</label>
          <select
            name="productType"
            value={formData.productType}
            onChange={handleInputChange}
          >
            <option value="application">Application</option>
            <option value="service">Service</option>
            <option value="physical">Physical Product</option>
            <option value="digital_content">Digital Content</option>
            <option value="api_access">API Access</option>
          </select>
        </div>

        <div className="form-group">
          <label>Status</label>
          <select
            name="status"
            value={formData.status}
            onChange={handleInputChange}
          >
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Category</label>
          <input
            type="text"
            name="category"
            value={formData.category}
            onChange={handleInputChange}
            placeholder="e.g., Productivity, Entertainment"
          />
        </div>

        <div className="form-group">
          <label>Pricing Model</label>
          <select
            name="pricingModel"
            value={formData.pricingModel}
            onChange={handleInputChange}
          >
            <option value="subscription">Subscription</option>
            <option value="one_time">One-time Purchase</option>
            <option value="usage_based">Usage Based</option>
            <option value="freemium">Freemium</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default BasicInfoSection;
