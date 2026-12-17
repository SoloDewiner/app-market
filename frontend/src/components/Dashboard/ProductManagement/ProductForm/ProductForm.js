import React, { useState, useEffect, useRef } from 'react';
import { FiUpload, FiX, FiSave, FiEye, FiEyeOff, FiPlus, FiMinus, FiCheck, FiAlertCircle, FiTrash2 } from 'react-icons/fi';
import ImageCropper from './ImageCropper';
import { apiCall, uploadImage } from '../../../../utils/api';
import './ProductForm.css';
import Checkbox from '../../../common/Checkbox/Checkbox';

const ProductForm = ({ product, onSave, onCancel, isEditing }) => {
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    description: '',
    icon: '',
    productType: 'application',
    status: 'draft',
    isPublic: false,
    category: '',
    tags: [],
    pricingModel: 'subscription',
    deliveryConfig: {
      downloadUrl: '',
      version: '',
      platform: [],
      apiEndpoint: '',
      webhookUrl: '',
      redirectUrl: '',
      shippingRequired: false,
      weight: '',
      dimensions: { length: '', width: '', height: '' },
      contentUrl: '',
      contentType: '',
      customFields: []
    },
    usageLimits: {
      enabled: false,
      resetPeriod: 'monthly',
      limits: []
    },
    integrationSettings: {
      authenticationMethod: 'token',
      tokenExpirationDays: 30,
      allowMultipleSessions: true,
      ipWhitelist: [],
      webhooks: []
    },
    seoSettings: {
      metaTitle: '',
      metaDescription: '',
      keywords: []
    }
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [newTag, setNewTag] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [iconInputType, setIconInputType] = useState('upload'); // 'upload' or 'url'

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (product && isEditing) {
      setFormData({
        name: product.name || '',
        username: product.username || '',
        description: product.description || '',
        icon: product.icon || '',
        productType: product.productType || 'application',
        status: product.status || 'draft',
        isPublic: product.isPublic || false,
        category: product.category || '',
        tags: product.tags || [],
        pricingModel: product.pricingModel || 'subscription',
        deliveryConfig: {
          downloadUrl: product.deliveryConfig?.downloadUrl || '',
          version: product.deliveryConfig?.version || '',
          platform: product.deliveryConfig?.platform || [],
          apiEndpoint: product.deliveryConfig?.apiEndpoint || '',
          webhookUrl: product.deliveryConfig?.webhookUrl || '',
          redirectUrl: product.deliveryConfig?.redirectUrl || '',
          shippingRequired: product.deliveryConfig?.shippingRequired || false,
          weight: product.deliveryConfig?.weight || '',
          dimensions: product.deliveryConfig?.dimensions || { length: '', width: '', height: '' },
          contentUrl: product.deliveryConfig?.contentUrl || '',
          contentType: product.deliveryConfig?.contentType || '',
          customFields: product.deliveryConfig?.customFields || []
        },
        usageLimits: {
          enabled: product.usageLimits?.enabled || false,
          resetPeriod: product.usageLimits?.resetPeriod || 'monthly',
          limits: product.usageLimits?.limits || []
        },
        integrationSettings: {
          authenticationMethod: product.integrationSettings?.authenticationMethod || 'token',
          tokenExpirationDays: product.integrationSettings?.tokenExpirationDays || 30,
          allowMultipleSessions: product.integrationSettings?.allowMultipleSessions || true,
          ipWhitelist: product.integrationSettings?.ipWhitelist || [],
          webhooks: product.integrationSettings?.webhooks || []
        },
        seoSettings: {
          metaTitle: product.seoSettings?.metaTitle || '',
          metaDescription: product.seoSettings?.metaDescription || '',
          keywords: product.seoSettings?.keywords || []
        }
      });
      
      // Set preview image if icon exists
      if (product.icon) {
        setPreviewImage(product.icon);
      }
    }
  }, [product, isEditing]);

  const handleImageUploadClick = () => {
    fileInputRef.current.click();
  };

  
  
  
  
  
  const handleImageCropped = (imageBlob) => {
    // Store the image blob for later upload when form is submitted
    const imageFile = new File([imageBlob], 'product-icon.jpg', { type: 'image/jpeg' });
    setImageFile(imageFile);
    // Set preview image
    const previewUrl = URL.createObjectURL(imageBlob);
    setPreviewImage(previewUrl);
    // Set icon to preview URL for immediate visual feedback
    handleInputChange('icon', previewUrl);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleInputChange = (field, value, nested = null) => {
    if (nested) {
      setFormData(prev => ({
        ...prev,
        [nested]: {
          ...prev[nested],
          [field]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
      
      // Update preview image when icon URL changes
      if (field === 'icon') {
        setPreviewImage(value);
      }
    }
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const handleArrayChange = (field, value, nested = null) => {
    const array = value.split(',').map(item => item.trim()).filter(item => item);
    handleInputChange(field, array, nested);
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const addKeyword = () => {
    if (newKeyword.trim() && !formData.seoSettings.keywords.includes(newKeyword.trim())) {
      handleInputChange('keywords', [...formData.seoSettings.keywords, newKeyword.trim()], 'seoSettings');
      setNewKeyword('');
    }
  };

  const removeKeyword = (keywordToRemove) => {
    handleInputChange(
      'keywords', 
      formData.seoSettings.keywords.filter(keyword => keyword !== keywordToRemove), 
      'seoSettings'
    );
  };

  const addUsageLimit = () => {
    const newLimit = {
      name: '',
      value: 0,
      unit: 'requests'
    };
    handleInputChange('limits', [...formData.usageLimits.limits, newLimit], 'usageLimits');
  };

  const updateUsageLimit = (index, field, value) => {
    const updatedLimits = [...formData.usageLimits.limits];
    updatedLimits[index] = { ...updatedLimits[index], [field]: value };
    handleInputChange('limits', updatedLimits, 'usageLimits');
  };

  const removeUsageLimit = (index) => {
    const updatedLimits = formData.usageLimits.limits.filter((_, i) => i !== index);
    handleInputChange('limits', updatedLimits, 'usageLimits');
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'Product name is required';
    if (!formData.username.trim()) newErrors.username = 'Username is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    
    // Username validation
    if (formData.username && !/^[a-z0-9_-]+$/.test(formData.username)) {
      newErrors.username = 'Username can only contain lowercase letters, numbers, hyphens, and underscores';
    }


    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      
      // Upload image if we have one
      let imageUrl = formData.icon;
      if (imageFile) {
        try {
          const uploadResult = await uploadImage(imageFile);
          imageUrl = uploadResult.imageUrl;
        } catch (uploadError) {
          console.error('Error uploading image:', uploadError);
          setErrors({ general: 'Failed to upload image' });
          setLoading(false);
          return;
        }
      }

      const endpoint = isEditing ? `/products/${product._id}` : '/products';
      const method = isEditing ? 'PUT' : 'POST';

      // Use the uploaded image URL or the existing one
      const finalFormData = { ...formData, icon: imageUrl };
      if (finalFormData.deliveryConfig && finalFormData.deliveryConfig.contentType === '') {
        delete finalFormData.deliveryConfig.contentType;
      }

      const response = await apiCall(endpoint, {
        method,
        body: JSON.stringify(finalFormData)
      });

      if (response.ok) {
        const savedProduct = await response.json();
        onSave(savedProduct);
      } else {
        const error = await response.json();
        if (error.details) {
          // Handle validation errors
          const fieldErrors = {};
          error.details.forEach(detail => {
            const field = detail.toLowerCase().includes('username') ? 'username' : 
                          detail.toLowerCase().includes('name') ? 'name' : 'general';
            fieldErrors[field] = detail;
          });
          setErrors(fieldErrors);
        } else {
          setErrors({ general: error.error || 'Failed to save product' });
        }
      }
    } catch (error) {
      console.error('Error saving product:', error);
      setErrors({ general: 'Failed to save product' });
    } finally {
      setLoading(false);
    }
  };

  const renderDeliveryConfig = () => {
    switch (formData.productType) {
      case 'application':
        return (
          <div className="delivery-config">
            <h4>Application Configuration</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Download URL</label>
                <input
                  type="url"
                  value={formData.deliveryConfig.downloadUrl}
                  onChange={(e) => handleInputChange('downloadUrl', e.target.value, 'deliveryConfig')}
                  placeholder="https://example.com/download"
                />
              </div>
              <div className="form-group">
                <label>Version</label>
                <input
                  type="text"
                  value={formData.deliveryConfig.version}
                  onChange={(e) => handleInputChange('version', e.target.value, 'deliveryConfig')}
                  placeholder="1.0.0"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Supported Platforms</label>
              <div className="checkbox-group">
                {['windows', 'mac', 'linux', 'ios', 'android', 'web'].map(platform => (
                  <div key={platform} style={{ marginBottom: 8 }}>
                    <Checkbox
                      checked={formData.deliveryConfig.platform.includes(platform)}
                      onChange={(v) => {
                        const platforms = v
                          ? [...formData.deliveryConfig.platform, platform]
                          : formData.deliveryConfig.platform.filter(p => p !== platform);
                        handleInputChange('platform', platforms, 'deliveryConfig');
                      }}
                      label={platform.charAt(0).toUpperCase() + platform.slice(1)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'service':
      case 'api_access':
        return (
          <div className="delivery-config">
            <h4>Service Configuration</h4>
            <div className="form-row">
              <div className="form-group">
                <label>API Endpoint</label>
                <input
                  type="url"
                  value={formData.deliveryConfig.apiEndpoint}
                  onChange={(e) => handleInputChange('apiEndpoint', e.target.value, 'deliveryConfig')}
                  placeholder="https://api.example.com"
                />
              </div>
              <div className="form-group">
                <label>Webhook URL</label>
                <input
                  type="url"
                  value={formData.deliveryConfig.webhookUrl}
                  onChange={(e) => handleInputChange('webhookUrl', e.target.value, 'deliveryConfig')}
                  placeholder="https://example.com/webhook"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Redirect URL (after subscription)</label>
              <input
                type="url"
                value={formData.deliveryConfig.redirectUrl}
                onChange={(e) => handleInputChange('redirectUrl', e.target.value, 'deliveryConfig')}
                placeholder="https://example.com/welcome"
              />
            </div>
          </div>
        );

      case 'physical':
        return (
          <div className="delivery-config">
            <h4>Physical Product Configuration</h4>
            <div className="form-group">
              <Checkbox
                checked={formData.deliveryConfig.shippingRequired}
                onChange={(v) => handleInputChange('shippingRequired', v, 'deliveryConfig')}
                label={<>Requires Shipping</>}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Weight (grams)</label>
                <input
                  type="number"
                  value={formData.deliveryConfig.weight}
                  onChange={(e) => handleInputChange('weight', parseInt(e.target.value) || '', 'deliveryConfig')}
                  placeholder="500"
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Length (cm)</label>
                <input
                  type="number"
                  value={formData.deliveryConfig.dimensions.length}
                  onChange={(e) => {
                    const dimensions = { ...formData.deliveryConfig.dimensions, length: parseFloat(e.target.value) || '' };
                    handleInputChange('dimensions', dimensions, 'deliveryConfig');
                  }}
                />
              </div>
              <div className="form-group">
                <label>Width (cm)</label>
                <input
                  type="number"
                  value={formData.deliveryConfig.dimensions.width}
                  onChange={(e) => {
                    const dimensions = { ...formData.deliveryConfig.dimensions, width: parseFloat(e.target.value) || '' };
                    handleInputChange('dimensions', dimensions, 'deliveryConfig');
                  }}
                />
              </div>
              <div className="form-group">
                <label>Height (cm)</label>
                <input
                  type="number"
                  value={formData.deliveryConfig.dimensions.height}
                  onChange={(e) => {
                    const dimensions = { ...formData.deliveryConfig.dimensions, height: parseFloat(e.target.value) || '' };
                    handleInputChange('dimensions', dimensions, 'deliveryConfig');
                  }}
                />
              </div>
            </div>
          </div>
        );

      case 'digital_content':
        return (
          <div className="delivery-config">
            <h4>Digital Content Configuration</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Content URL</label>
                <input
                  type="url"
                  value={formData.deliveryConfig.contentUrl}
                  onChange={(e) => handleInputChange('contentUrl', e.target.value, 'deliveryConfig')}
                  placeholder="https://example.com/content"
                />
              </div>
              <div className="form-group">
                <label>Content Type</label>
                <select
                  value={formData.deliveryConfig.contentType || ''}
                  onChange={(e) => handleInputChange('contentType', e.target.value || undefined, 'deliveryConfig')}
                >
                  <option value="">Select type</option>
                  <option value="video">Video</option>
                  <option value="audio">Audio</option>
                  <option value="document">Document</option>
                  <option value="software">Software</option>
                  <option value="course">Course</option>
                </select>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isValidUrl = (string) => {
    // Allow blob URLs and regular URLs
    if (string.startsWith('blob:')) {
      return true;
    }
    
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  // Function to get placeholder image based on product type
  const getPlaceholderImage = (productType) => {
    const placeholders = {
      application: 'https://placehold.co/400x400/3b82f6/white?text=App',
      service: 'https://placehold.co/400x400/10b981/white?text=Service',
      physical: 'https://placehold.co/400x400/f59e0b/white?text=Physical',
      digital_content: 'https://placehold.co/400x400/8b5cf6/white?text=Digital',
      api_access: 'https://placehold.co/400x400/ec4899/white?text=API',
      website_subscription: 'https://placehold.co/400x400/06b6d4/white?text=Web'
    };
    return placeholders[productType] || 'https://placehold.co/400x400/64748b/white?text=Product';
  };

  return (
    <div className="product-form">
      <form onSubmit={handleSubmit}>
        {errors.general && (
          <div className="error-message general-error">
            {errors.general}
          </div>
        )}

        {/* Basic Information */}
        <div className="form-section">
          <h3>Basic Information</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="product-name">Product Name *</label>
              <input
                id="product-name"
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className={errors.name ? 'error' : ''}
                placeholder="My Awesome Product"
              />
              {errors.name && <span className="error-text">{errors.name}</span>}
            </div>
            
            <div className="form-group">
              <label htmlFor="product-username">Username *</label>
              <input
                id="product-username"
                type="text"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value.toLowerCase())}
                className={errors.username ? 'error' : ''}
                placeholder="my-awesome-product"
              />
              {errors.username && <span className="error-text">{errors.username}</span>}
              <small>Only lowercase letters, numbers, hyphens, and underscores allowed</small>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="product-description">Description *</label>
            <textarea
              id="product-description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              className={errors.description ? 'error' : ''}
              placeholder="Describe your product..."
              rows="4"
            />
            {errors.description && <span className="error-text">{errors.description}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Product Type</label>
              <select
                value={formData.productType}
                onChange={(e) => handleInputChange('productType', e.target.value)}
              >
                <option value="application">Application</option>
                <option value="service">Service</option>
                <option value="physical">Physical Product</option>
                <option value="digital_content">Digital Content</option>
                <option value="api_access">API Access</option>
                <option value="website_subscription">Website Subscription</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Category (Optional)</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
                placeholder="e.g., Productivity, Entertainment"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Status</label>
              <select
                value={formData.status}
                onChange={(e) => handleInputChange('status', e.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Pricing Model</label>
              <select
                value={formData.pricingModel}
                onChange={(e) => handleInputChange('pricingModel', e.target.value)}
              >
                <option value="subscription">Subscription</option>
                <option value="one_time">One-time Payment</option>
                <option value="usage_based">Usage-based</option>
                <option value="freemium">Freemium</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <Checkbox
              checked={formData.isPublic}
              onChange={(v) => handleInputChange('isPublic', v)}
              label={<>Make product publicly visible</>}
            />
          </div>

          <div className="form-group">
            <label>Product Icon</label>
            <div className="icon-input-section">
              <div className="icon-type-selector">
                <label className="radio-option">
                  <input
                    type="radio"
                    name="iconType"
                    value="upload"
                    checked={iconInputType === 'upload'}
                    onChange={() => setIconInputType('upload')}
                  />
                  <span>Upload Image</span>
                </label>
                <label className="radio-option">
                  <input
                    type="radio"
                    name="iconType"
                    value="url"
                    checked={iconInputType === 'url'}
                    onChange={() => setIconInputType('url')}
                  />
                  <span>Use URL</span>
                </label>
              </div>
              
              {iconInputType === 'upload' ? (
                <ImageCropper
                  initialImage={formData.icon}
                  onImageCropped={handleImageCropped}
                  onImageRemoved={() => {
                    handleInputChange('icon', '');
                    setImageFile(null);
                    setPreviewImage('');
                  }}
                  aspectRatio={1}
                />
              ) : (
                <div className="icon-url-input">
                  <input
                    type="url"
                    value={formData.icon}
                    onChange={(e) => handleInputChange('icon', e.target.value)}
                    placeholder="https://example.com/icon.png"
                  />
                  <small>Enter a direct URL to an image</small>
                </div>
              )}
            </div>
            {errors.icon && <span className="error-text">{errors.icon}</span>}
          </div>
        </div>

        {/* Tags */}
        <div className="form-section">
          <h3>Tags</h3>
          <div className="tags-input">
            <div className="tag-list">
              {formData.tags.map((tag, index) => (
                <span key={index} className="tag">
                  {tag}
                  <button type="button" onClick={() => removeTag(tag)} className="tag-remove">
                    <FiX />
                  </button>
                </span>
              ))}
            </div>
            <div className="add-tag">
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="Add a tag"
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
              />
              <button type="button" onClick={addTag} className="btn-add">
                <FiPlus />
              </button>
            </div>
          </div>
        </div>

        {/* Delivery Configuration */}
        {renderDeliveryConfig()}

        {/* Usage Limits */}
        <div className="form-section">
          <h3>Usage Limits</h3>
          <div className="form-group">
            <Checkbox
              checked={formData.usageLimits.enabled}
              onChange={(v) => handleInputChange('enabled', v, 'usageLimits')}
              label={<>Enable usage tracking and limits</>}
            />
          </div>

          {formData.usageLimits.enabled && (
            <>
              <div className="form-group">
                <label>Reset Period</label>
                <select
                  value={formData.usageLimits.resetPeriod}
                  onChange={(e) => handleInputChange('resetPeriod', e.target.value, 'usageLimits')}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              <div className="usage-limits">
                <div className="limits-header">
                  <h4>Usage Limits</h4>
                  <button type="button" onClick={addUsageLimit} className="btn btn-secondary">
                    <FiPlus /> Add Limit
                  </button>
                </div>
                
                {formData.usageLimits.limits.map((limit, index) => (
                  <div key={index} className="limit-row">
                    <input
                      type="text"
                      placeholder="Limit name (e.g., api_calls)"
                      value={limit.name}
                      onChange={(e) => updateUsageLimit(index, 'name', e.target.value)}
                    />
                    <input
                      type="number"
                      placeholder="Value"
                      value={limit.value}
                      onChange={(e) => updateUsageLimit(index, 'value', parseInt(e.target.value) || 0)}
                    />
                    <input
                      type="text"
                      placeholder="Unit (e.g., requests)"
                      value={limit.unit}
                      onChange={(e) => updateUsageLimit(index, 'unit', e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => removeUsageLimit(index)}
                      className="btn-remove"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Integration Settings */}
        <div className="form-section">
          <h3>Integration Settings</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Authentication Method</label>
              <select
                value={formData.integrationSettings.authenticationMethod}
                onChange={(e) => handleInputChange('authenticationMethod', e.target.value, 'integrationSettings')}
              >
                <option value="token">Token</option>
                <option value="oauth">OAuth</option>
                <option value="api_key">API Key</option>
                <option value="webhook">Webhook</option>
                <option value="redirect">Redirect</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Token Expiration (days)</label>
              <input
                type="number"
                value={formData.integrationSettings.tokenExpirationDays}
                onChange={(e) => handleInputChange('tokenExpirationDays', parseInt(e.target.value) || 30, 'integrationSettings')}
                min="1"
                max="365"
              />
            </div>
          </div>

          <div className="form-group">
            <Checkbox
              checked={formData.integrationSettings.allowMultipleSessions}
              onChange={(v) => handleInputChange('allowMultipleSessions', v, 'integrationSettings')}
              label={<>Allow multiple concurrent sessions</>}
            />
          </div>
        </div>

        {/* SEO Settings */}
        <div className="form-section">
          <h3>SEO Settings</h3>
          <div className="form-group">
            <label>Meta Title</label>
            <input
              type="text"
              value={formData.seoSettings.metaTitle}
              onChange={(e) => handleInputChange('metaTitle', e.target.value, 'seoSettings')}
              placeholder="SEO-friendly title"
              maxLength="60"
            />
            <small>{formData.seoSettings.metaTitle.length}/60 characters</small>
          </div>

          <div className="form-group">
            <label>Meta Description</label>
            <textarea
              value={formData.seoSettings.metaDescription}
              onChange={(e) => handleInputChange('metaDescription', e.target.value, 'seoSettings')}
              placeholder="SEO-friendly description"
              maxLength="160"
              rows="3"
            />
            <small>{formData.seoSettings.metaDescription.length}/160 characters</small>
          </div>

          <div className="form-group">
            <label>SEO Keywords</label>
            <div className="keywords-input">
              <div className="keyword-list">
                {formData.seoSettings.keywords.map((keyword, index) => (
                  <span key={index} className="keyword">
                    {keyword}
                    <button type="button" onClick={() => removeKeyword(keyword)} className="keyword-remove">
                      <FiX />
                    </button>
                  </span>
                ))}
              </div>
              <div className="add-keyword">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="Add a keyword"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                />
                <button type="button" onClick={addKeyword} className="btn-add">
                  <FiPlus />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="button"
            onClick={onCancel}
            className="btn btn-secondary"
            disabled={loading}
          >
            <FiX /> Cancel
          </button>
          
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            <FiSave /> {loading ? 'Saving...' : (isEditing ? 'Update Product' : 'Save Product')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProductForm;
