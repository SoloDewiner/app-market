import React, { useState, useEffect, useRef } from 'react';
import { FiSave, FiX } from 'react-icons/fi';
import { apiCall, uploadImage } from '../../../../utils/api';
import './ProductForm.css';

// Import modular components
import BasicInfoSection from './components/BasicInfoSection';
import ImageUploadSection from './components/ImageUploadSection';
import DeliveryConfigSection from './components/DeliveryConfigSection';
import UsageLimitsSection from './components/UsageLimitsSection';
import TagsSection from './components/TagsSection';
import SeoSettingsSection from './components/SeoSettingsSection';
import Checkbox from '../../../common/Checkbox/Checkbox';

const ProductFormRefactored = ({ product, onSave, onCancel, isEditing }) => {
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
      
      if (product.icon) {
        setPreviewImage(product.icon);
      }
    }
  }, [product, isEditing]);

  // Form handlers
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when user types
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleDeliveryConfigChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      deliveryConfig: {
        ...prev.deliveryConfig,
        [field]: value
      }
    }));
  };

  const handleUsageLimitChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      usageLimits: {
        ...prev.usageLimits,
        [field]: value
      }
    }));
  };

  const handleSeoChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      seoSettings: {
        ...prev.seoSettings,
        [field]: value
      }
    }));
  };

  // Image handling
  const handleIconClick = (e) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file size
    if (file.size > 5 * 1024 * 1024) {
      setErrors({ icon: 'File size must be less than 5MB' });
      return;
    }

    setImageFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewImage(reader.result);
    };
    reader.readAsDataURL(file);

    // Upload image
    try {
      setIsUploading(true);
      setUploadProgress(0);
      
      const uploadedUrl = await uploadImage(file, (progress) => {
        setUploadProgress(progress);
      });
      
      setFormData(prev => ({ ...prev, icon: uploadedUrl }));
      setIsUploading(false);
    } catch (error) {
      console.error('Upload error:', error);
      setErrors({ icon: 'Failed to upload image' });
      setIsUploading(false);
    }
  };

  const handleRemoveImage = (e) => {
    e.stopPropagation();
    setFormData(prev => ({ ...prev, icon: '' }));
    setPreviewImage('');
    setImageFile(null);
  };

  // Tags handling
  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (index) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter((_, i) => i !== index)
    }));
  };

  // Keywords handling
  const handleAddKeyword = () => {
    if (newKeyword.trim() && !formData.seoSettings.keywords.includes(newKeyword.trim())) {
      setFormData(prev => ({
        ...prev,
        seoSettings: {
          ...prev.seoSettings,
          keywords: [...prev.seoSettings.keywords, newKeyword.trim()]
        }
      }));
      setNewKeyword('');
    }
  };

  const handleRemoveKeyword = (index) => {
    setFormData(prev => ({
      ...prev,
      seoSettings: {
        ...prev.seoSettings,
        keywords: prev.seoSettings.keywords.filter((_, i) => i !== index)
      }
    }));
  };

  // Platform handling
  const handleAddPlatform = (platform) => {
    if (!formData.deliveryConfig.platform.includes(platform)) {
      setFormData(prev => ({
        ...prev,
        deliveryConfig: {
          ...prev.deliveryConfig,
          platform: [...prev.deliveryConfig.platform, platform]
        }
      }));
    }
  };

  const handleRemovePlatform = (index) => {
    setFormData(prev => ({
      ...prev,
      deliveryConfig: {
        ...prev.deliveryConfig,
        platform: prev.deliveryConfig.platform.filter((_, i) => i !== index)
      }
    }));
  };

  // Custom fields handling
  const handleAddCustomField = () => {
    setFormData(prev => ({
      ...prev,
      deliveryConfig: {
        ...prev.deliveryConfig,
        customFields: [...prev.deliveryConfig.customFields, { key: '', value: '' }]
      }
    }));
  };

  const handleRemoveCustomField = (index) => {
    setFormData(prev => ({
      ...prev,
      deliveryConfig: {
        ...prev.deliveryConfig,
        customFields: prev.deliveryConfig.customFields.filter((_, i) => i !== index)
      }
    }));
  };

  const handleCustomFieldChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      deliveryConfig: {
        ...prev.deliveryConfig,
        customFields: prev.deliveryConfig.customFields.map((item, i) =>
          i === index ? { ...item, [field]: value } : item
        )
      }
    }));
  };

  // Usage limits handling
  const handleAddLimit = () => {
    setFormData(prev => ({
      ...prev,
      usageLimits: {
        ...prev.usageLimits,
        limits: [...prev.usageLimits.limits, { name: '', value: '', unit: 'count' }]
      }
    }));
  };

  const handleRemoveLimit = (index) => {
    setFormData(prev => ({
      ...prev,
      usageLimits: {
        ...prev.usageLimits,
        limits: prev.usageLimits.limits.filter((_, i) => i !== index)
      }
    }));
  };

  const handleLimitChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      usageLimits: {
        ...prev.usageLimits,
        limits: prev.usageLimits.limits.map((item, i) =>
          i === index ? { ...item, [field]: value } : item
        )
      }
    }));
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required';
    }
    
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (!/^[a-z0-9-]+$/.test(formData.username)) {
      newErrors.username = 'Username can only contain lowercase letters, numbers, and hyphens';
    }
    
    // Product type specific validation
    if (formData.productType === 'application' && formData.deliveryConfig.downloadUrl) {
      if (!/^https?:\/\/.+/.test(formData.deliveryConfig.downloadUrl)) {
        newErrors.downloadUrl = 'Please enter a valid URL';
      }
    }
    
    if (formData.productType === 'physical' && formData.deliveryConfig.shippingRequired) {
      if (!formData.deliveryConfig.weight) {
        newErrors.weight = 'Weight is required for physical products';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      await onSave(formData);
    } catch (error) {
      console.error('Save error:', error);
      setErrors({ submit: error.message || 'Failed to save product' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="product-form">
      <div className="form-header">
        <h2>{isEditing ? 'Edit Product' : 'Create New Product'}</h2>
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
            <FiSave /> {loading ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </div>

      <div className="form-content">
        <BasicInfoSection 
          formData={formData}
          errors={errors}
          handleInputChange={handleInputChange}
        />

        <ImageUploadSection
          formData={formData}
          previewImage={previewImage}
          isUploading={isUploading}
          uploadProgress={uploadProgress}
          fileInputRef={fileInputRef}
          handleIconClick={handleIconClick}
          handleImageChange={handleImageChange}
          handleRemoveImage={handleRemoveImage}
        />

        <TagsSection
          formData={formData}
          newTag={newTag}
          setNewTag={setNewTag}
          handleAddTag={handleAddTag}
          handleRemoveTag={handleRemoveTag}
        />

        <DeliveryConfigSection
          formData={formData}
          errors={errors}
          handleInputChange={handleInputChange}
          handleDeliveryConfigChange={handleDeliveryConfigChange}
          handleAddPlatform={handleAddPlatform}
          handleRemovePlatform={handleRemovePlatform}
          handleAddCustomField={handleAddCustomField}
          handleRemoveCustomField={handleRemoveCustomField}
          handleCustomFieldChange={handleCustomFieldChange}
        />

        <UsageLimitsSection
          formData={formData}
          handleUsageLimitChange={handleUsageLimitChange}
          handleAddLimit={handleAddLimit}
          handleRemoveLimit={handleRemoveLimit}
          handleLimitChange={handleLimitChange}
        />

        <SeoSettingsSection
          formData={formData}
          newKeyword={newKeyword}
          setNewKeyword={setNewKeyword}
          handleSeoChange={handleSeoChange}
          handleAddKeyword={handleAddKeyword}
          handleRemoveKeyword={handleRemoveKeyword}
        />

        <div className="form-section">
          <h3>Visibility Settings</h3>
          <div className="form-group">
            <Checkbox
              checked={formData.isPublic}
              onChange={(checked) => setFormData(prev => ({ ...prev, isPublic: checked }))}
              label="Make this product publicly visible"
            />
          </div>
        </div>

        {errors.submit && (
          <div className="error-message">
            {errors.submit}
          </div>
        )}
      </div>
    </form>
  );
};

export default ProductFormRefactored;
