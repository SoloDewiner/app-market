import React from 'react';
import { FiPlus, FiTrash2, FiAlertCircle } from 'react-icons/fi';
import Checkbox from '../../../../common/Checkbox/Checkbox';

const DeliveryConfigSection = ({ 
  formData, 
  errors, 
  handleInputChange, 
  handleDeliveryConfigChange,
  handleAddPlatform,
  handleRemovePlatform,
  handleAddCustomField,
  handleRemoveCustomField,
  handleCustomFieldChange
}) => {
  const renderApplicationFields = () => (
    <>
      <div className="form-group">
        <label>Download URL</label>
        <input
          type="url"
          value={formData.deliveryConfig.downloadUrl}
          onChange={(e) => handleDeliveryConfigChange('downloadUrl', e.target.value)}
          placeholder="https://example.com/download"
          className={errors.downloadUrl ? 'error' : ''}
        />
        {errors.downloadUrl && (
          <span className="error-message">
            <FiAlertCircle /> {errors.downloadUrl}
          </span>
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Version</label>
          <input
            type="text"
            value={formData.deliveryConfig.version}
            onChange={(e) => handleDeliveryConfigChange('version', e.target.value)}
            placeholder="1.0.0"
          />
        </div>

        <div className="form-group">
          <label>Platforms</label>
          <div className="platform-list">
            {formData.deliveryConfig.platform.map((platform, index) => (
              <div key={index} className="platform-item">
                <span>{platform}</span>
                <button
                  type="button"
                  onClick={() => handleRemovePlatform(index)}
                  className="remove-btn"
                >
                  <FiTrash2 />
                </button>
              </div>
            ))}
            <select
              onChange={(e) => {
                if (e.target.value) {
                  handleAddPlatform(e.target.value);
                  e.target.value = '';
                }
              }}
            >
              <option value="">Add platform...</option>
              <option value="Windows">Windows</option>
              <option value="macOS">macOS</option>
              <option value="Linux">Linux</option>
              <option value="iOS">iOS</option>
              <option value="Android">Android</option>
              <option value="Web">Web</option>
            </select>
          </div>
        </div>
      </div>
    </>
  );

  const renderServiceFields = () => (
    <>
      <div className="form-group">
        <label>API Endpoint</label>
        <input
          type="url"
          value={formData.deliveryConfig.apiEndpoint}
          onChange={(e) => handleDeliveryConfigChange('apiEndpoint', e.target.value)}
          placeholder="https://api.example.com/v1"
          className={errors.apiEndpoint ? 'error' : ''}
        />
        {errors.apiEndpoint && (
          <span className="error-message">
            <FiAlertCircle /> {errors.apiEndpoint}
          </span>
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Webhook URL</label>
          <input
            type="url"
            value={formData.deliveryConfig.webhookUrl}
            onChange={(e) => handleDeliveryConfigChange('webhookUrl', e.target.value)}
            placeholder="https://example.com/webhook"
          />
        </div>

        <div className="form-group">
          <label>Redirect URL</label>
          <input
            type="url"
            value={formData.deliveryConfig.redirectUrl}
            onChange={(e) => handleDeliveryConfigChange('redirectUrl', e.target.value)}
            placeholder="https://example.com/success"
          />
        </div>
      </div>
    </>
  );

  const renderPhysicalFields = () => (
    <>
      <div className="form-group">
        <Checkbox
          checked={formData.deliveryConfig.shippingRequired}
          onChange={(checked) => handleDeliveryConfigChange('shippingRequired', checked)}
          label="Shipping Required"
        />
      </div>

      {formData.deliveryConfig.shippingRequired && (
        <>
          <div className="form-group">
            <label>Weight (kg)</label>
            <input
              type="number"
              value={formData.deliveryConfig.weight}
              onChange={(e) => handleDeliveryConfigChange('weight', e.target.value)}
              placeholder="0.5"
              step="0.1"
              className={errors.weight ? 'error' : ''}
            />
            {errors.weight && (
              <span className="error-message">
                <FiAlertCircle /> {errors.weight}
              </span>
            )}
          </div>

          <div className="form-group">
            <label>Dimensions (cm)</label>
            <div className="dimensions-input">
              <input
                type="number"
                value={formData.deliveryConfig.dimensions.length}
                onChange={(e) => handleDeliveryConfigChange('dimensions', {
                  ...formData.deliveryConfig.dimensions,
                  length: e.target.value
                })}
                placeholder="Length"
                className={errors['dimensions.length'] ? 'error' : ''}
              />
              <span>×</span>
              <input
                type="number"
                value={formData.deliveryConfig.dimensions.width}
                onChange={(e) => handleDeliveryConfigChange('dimensions', {
                  ...formData.deliveryConfig.dimensions,
                  width: e.target.value
                })}
                placeholder="Width"
                className={errors['dimensions.width'] ? 'error' : ''}
              />
              <span>×</span>
              <input
                type="number"
                value={formData.deliveryConfig.dimensions.height}
                onChange={(e) => handleDeliveryConfigChange('dimensions', {
                  ...formData.deliveryConfig.dimensions,
                  height: e.target.value
                })}
                placeholder="Height"
                className={errors['dimensions.height'] ? 'error' : ''}
              />
            </div>
          </div>
        </>
      )}
    </>
  );

  const renderDigitalContentFields = () => (
    <>
      <div className="form-group">
        <label>Content URL</label>
        <input
          type="url"
          value={formData.deliveryConfig.contentUrl}
          onChange={(e) => handleDeliveryConfigChange('contentUrl', e.target.value)}
          placeholder="https://example.com/content"
          className={errors.contentUrl ? 'error' : ''}
        />
        {errors.contentUrl && (
          <span className="error-message">
            <FiAlertCircle /> {errors.contentUrl}
          </span>
        )}
      </div>

      <div className="form-group">
        <label>Content Type</label>
        <select
          value={formData.deliveryConfig.contentType}
          onChange={(e) => handleDeliveryConfigChange('contentType', e.target.value)}
        >
          <option value="">Select type...</option>
          <option value="ebook">E-book</option>
          <option value="video">Video</option>
          <option value="audio">Audio</option>
          <option value="course">Course</option>
          <option value="template">Template</option>
          <option value="other">Other</option>
        </select>
      </div>
    </>
  );

  const renderApiAccessFields = () => (
    <>
      <div className="form-group">
        <label>API Endpoint</label>
        <input
          type="url"
          value={formData.deliveryConfig.apiEndpoint}
          onChange={(e) => handleDeliveryConfigChange('apiEndpoint', e.target.value)}
          placeholder="https://api.example.com/v1"
          className={errors.apiEndpoint ? 'error' : ''}
        />
        {errors.apiEndpoint && (
          <span className="error-message">
            <FiAlertCircle /> {errors.apiEndpoint}
          </span>
        )}
      </div>

      <div className="form-group">
        <label>Custom Fields</label>
        <div className="custom-fields-list">
          {formData.deliveryConfig.customFields.map((field, index) => (
            <div key={index} className="custom-field-item">
              <input
                type="text"
                value={field.key}
                onChange={(e) => handleCustomFieldChange(index, 'key', e.target.value)}
                placeholder="Field name"
              />
              <input
                type="text"
                value={field.value}
                onChange={(e) => handleCustomFieldChange(index, 'value', e.target.value)}
                placeholder="Field value"
              />
              <button
                type="button"
                onClick={() => handleRemoveCustomField(index)}
                className="remove-btn"
              >
                <FiTrash2 />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={handleAddCustomField}
            className="add-btn"
          >
            <FiPlus /> Add Custom Field
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="form-section">
      <h3>Delivery Configuration</h3>
      
      {formData.productType === 'application' && renderApplicationFields()}
      {formData.productType === 'service' && renderServiceFields()}
      {formData.productType === 'physical' && renderPhysicalFields()}
      {formData.productType === 'digital_content' && renderDigitalContentFields()}
      {formData.productType === 'api_access' && renderApiAccessFields()}
    </div>
  );
};

export default DeliveryConfigSection;
