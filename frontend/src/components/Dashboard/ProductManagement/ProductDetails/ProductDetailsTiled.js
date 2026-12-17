import React, { useState, useEffect } from 'react';
import { FiEdit, FiSettings, FiBarChart, FiUsers, FiDollarSign, FiActivity, FiEye, FiEyeOff, FiBox, FiFileText, FiTag, FiFolder, FiCalendar, FiClock, FiUser, FiDownload, FiServer, FiPackage, FiKey, FiSearch, FiHash, FiTruck, FiMonitor, FiLink, FiInfo, FiFile } from 'react-icons/fi';
import SubscriptionUsersPopup from '../../../common/SubscriptionUsersPopup/SubscriptionUsersPopup';
import './ProductDetailsTiled.css';

const ProductDetailsTiled = ({ product, onEdit, onManagePlans }) => {
  const [analytics, setAnalytics] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (product) {
      fetchAnalytics();
      fetchPlans();
    }
  }, [product]);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/products/${product._id}/analytics`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/products/${product._id}/plans`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPlans(data.plans || []);
      }
    } catch (error) {
      console.error('Error fetching plans:', error);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      active: '#22c55e',
      inactive: '#ef4444',
      draft: '#fbbf24',
      archived: '#6b7280'
    };
    return colors[status] || '#6b7280';
  };

  if (!product) {
    return <div>Product not found</div>;
  }

  return (
    <div className="product-details-tiled">
      {/* Header */}
      <div className="product-header-tiled">
        <div className="product-info-tiled">
          <div className="product-icon-tiled">
            {product.icon ? (
              <img 
                src={product.icon} 
                alt={product.name} 
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div className="icon-placeholder-tiled" style={{ display: product.icon ? 'none' : 'flex' }}>
              {product.name.charAt(0)}
            </div>
          </div>
          <div className="product-meta-tiled">
            <h1>{product.name}</h1>
            <p className="product-username-tiled">@{product.username}</p>
            <span 
              className="product-status-tiled"
              style={{ 
                backgroundColor: `${getStatusColor(product.status)}20`, 
                color: getStatusColor(product.status) 
              }}
            >
              {product.status}
            </span>
          </div>
        </div>
        
        <div className="product-actions-tiled">
          <button onClick={onEdit} className="btn btn-secondary">
            <FiEdit /> Edit Product
          </button>
          <button onClick={() => onManagePlans(product)} className="btn btn-primary">
            <FiSettings /> Manage Plans
          </button>
        </div>
      </div>

      {/* Tiled Content */}
      <div className="tiles-container">
        {/* Analytics Tile */}
        <div className="tile analytics-tile">
          <div className="tile-header">
            <FiBarChart className="tile-icon" />
            <h3>Analytics Overview</h3>
          </div>
          <div className="tile-content">
            <div className="analytics-grid-tiled">
              <div className="analytics-card-mini">
                <div className="card-header-mini">
                  <FiUsers className="card-icon-mini" />
                  <span>Subscriptions</span>
                </div>
                <div className="card-value-mini">
                  <SubscriptionUsersPopup
                    productId={product._id}
                    count={analytics?.summary?.totalSubscriptions || product.analytics?.totalSubscriptions || 0}
                    token={localStorage.getItem('authToken')}
                  />
                </div>
              </div>
              
              <div className="analytics-card-mini">
                <div className="card-header-mini">
                  <FiActivity className="card-icon-mini" />
                  <span>Active</span>
                </div>
                <div className="card-value-mini">
                  {analytics?.summary?.activeSubscriptions || product.analytics?.activeSubscriptions || 0}
                </div>
              </div>
              
              <div className="analytics-card-mini">
                <div className="card-header-mini">
                  <FiDollarSign className="card-icon-mini" />
                  <span>Revenue</span>
                </div>
                <div className="card-value-mini">
                  ${(analytics?.summary?.totalRevenue || product.analytics?.totalRevenue || 0).toFixed(2)}
                </div>
              </div>
              
              <div className="analytics-card-mini">
                <div className="card-header-mini">
                  <FiBarChart className="card-icon-mini" />
                  <span>Conversion</span>
                </div>
                <div className="card-value-mini">
                  {analytics?.summary?.conversionRate || '0'}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Product Information Tile */}
        <div className="tile product-info-tile">
          <div className="tile-header">
            <FiBox className="tile-icon" />
            <h3>Product Information</h3>
          </div>
          <div className="tile-content">
            <div className="info-grid-tiled">
              <div className="info-item-tiled">
                <label><FiFileText /> Description</label>
                <p>{product.description || <span className="empty">No description provided</span>}</p>
              </div>
              
              <div className="info-item-tiled">
                <label><FiTag /> Product Type</label>
                <p>{product.productType.replace('_', ' ')}</p>
              </div>
              
              <div className="info-item-tiled">
                <label><FiFolder /> Category</label>
                <p>{product.category || <span className="empty">Not specified</span>}</p>
              </div>
              
              <div className="info-item-tiled">
                <label><FiDollarSign /> Pricing Model</label>
                <p>{product.pricingModel.replace('_', ' ')}</p>
              </div>
              
              <div className="info-item-tiled">
                <label><FiEye /> Visibility</label>
                <p>
                  {product.isPublic ? (
                    <span className="visibility public"><FiEye /> Public</span>
                  ) : (
                    <span className="visibility private"><FiEyeOff /> Private</span>
                  )}
                </p>
              </div>
              
              <div className="info-item-tiled">
                <label><FiCalendar /> Created</label>
                <p>{formatDate(product.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Digital Content Settings Tile */}
        <div className="tile delivery-config-tile">
          <div className="tile-header">
            <FiSettings className="tile-icon" />
            <h3>Delivery Configuration</h3>
          </div>
          <div className="tile-content">
            {product.productType === 'application' && (
              <div className="config-group-tiled">
                <h4><FiDownload /> Application Settings</h4>
                <div className="config-items-tiled">
                  {product.deliveryConfig?.downloadUrl ? (
                    <div className="config-item-tiled">
                      <label><FiLink /> Download URL</label>
                      <p>{product.deliveryConfig.downloadUrl}</p>
                    </div>
                  ) : (
                    <div className="config-item-tiled">
                      <label><FiLink /> Download URL</label>
                      <p className="empty">Not configured</p>
                    </div>
                  )}
                  {product.deliveryConfig?.version && (
                    <div className="config-item-tiled">
                      <label><FiInfo /> Version</label>
                      <p>{product.deliveryConfig.version}</p>
                    </div>
                  )}
                  {product.deliveryConfig?.platform && product.deliveryConfig.platform.length > 0 && (
                    <div className="config-item-tiled">
                      <label><FiMonitor /> Platforms</label>
                      <div className="platform-list-tiled">
                        {product.deliveryConfig.platform.map((platform, index) => (
                          <span key={index} className="platform-tiled">{platform}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(product.productType === 'service' || product.productType === 'api_access') && (
              <div className="config-group-tiled">
                <h4><FiServer /> Service Settings</h4>
                <div className="config-items-tiled">
                  {product.deliveryConfig?.apiEndpoint && (
                    <div className="config-item-tiled">
                      <label><FiLink /> API Endpoint</label>
                      <p>{product.deliveryConfig.apiEndpoint}</p>
                    </div>
                  )}
                  {product.deliveryConfig?.webhookUrl && (
                    <div className="config-item-tiled">
                      <label><FiLink /> Webhook URL</label>
                      <p>{product.deliveryConfig.webhookUrl}</p>
                    </div>
                  )}
                  {product.deliveryConfig?.redirectUrl && (
                    <div className="config-item-tiled">
                      <label><FiLink /> Redirect URL</label>
                      <p>{product.deliveryConfig.redirectUrl}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {product.productType === 'digital_content' && (
              <div className="config-group-tiled">
                <h4><FiFile /> Digital Content Settings</h4>
                <div className="config-items-tiled">
                  {product.deliveryConfig?.contentUrl && (
                    <div className="config-item-tiled">
                      <label><FiLink /> Content URL</label>
                      <p>{product.deliveryConfig.contentUrl}</p>
                    </div>
                  )}
                  {product.deliveryConfig?.contentType && (
                    <div className="config-item-tiled">
                      <label><FiFile /> Content Type</label>
                      <p>{product.deliveryConfig.contentType}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {product.productType === 'physical' && (
              <div className="config-group-tiled">
                <h4><FiPackage /> Physical Product Settings</h4>
                <div className="config-items-tiled">
                  <div className="config-item-tiled">
                    <label><FiTruck /> Shipping Required</label>
                    <p>{product.deliveryConfig?.shippingRequired ? 'Yes' : 'No'}</p>
                  </div>
                  {product.deliveryConfig?.weight && (
                    <div className="config-item-tiled">
                      <label><FiPackage /> Weight</label>
                      <p>{product.deliveryConfig.weight}g</p>
                    </div>
                  )}
                  {product.deliveryConfig?.dimensions && (
                    <div className="config-item-tiled">
                      <label><FiBox /> Dimensions (L×W×H)</label>
                      <p>
                        {product.deliveryConfig.dimensions.length}×
                        {product.deliveryConfig.dimensions.width}×
                        {product.deliveryConfig.dimensions.height} cm
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Integration & SEO Tile */}
        <div className="tile integration-seo-tile">
          <div className="tile-header">
            <FiKey className="tile-icon" />
            <h3>Integration & SEO</h3>
          </div>
          <div className="tile-content">
            <div className="integration-section-tiled">
              <h4><FiKey /> Integration Settings</h4>
              <div className="config-items-tiled">
                <div className="config-item-tiled">
                  <label><FiKey /> Authentication</label>
                  <p>{product.integrationSettings?.authenticationMethod || 'token'}</p>
                </div>
                
                <div className="config-item-tiled">
                  <label><FiClock /> Token Expiration</label>
                  <p>{product.integrationSettings?.tokenExpirationDays || 30} days</p>
                </div>
                
                <div className="config-item-tiled">
                  <label><FiUsers /> Multiple Sessions</label>
                  <p>{product.integrationSettings?.allowMultipleSessions ? 'Allowed' : 'Not allowed'}</p>
                </div>
              </div>
            </div>

            {(product.seoSettings?.metaTitle || product.seoSettings?.metaDescription || 
              (product.seoSettings?.keywords && product.seoSettings.keywords.length > 0)) && (
              <div className="seo-section-tiled">
                <h4><FiSearch /> SEO Settings</h4>
                <div className="config-items-tiled">
                  {product.seoSettings.metaTitle && (
                    <div className="config-item-tiled">
                      <label><FiFileText /> Meta Title</label>
                      <p>{product.seoSettings.metaTitle}</p>
                    </div>
                  )}
                  
                  {product.seoSettings.metaDescription && (
                    <div className="config-item-tiled">
                      <label><FiFileText /> Meta Description</label>
                      <p>{product.seoSettings.metaDescription}</p>
                    </div>
                  )}
                  
                  {product.seoSettings.keywords && product.seoSettings.keywords.length > 0 && (
                    <div className="config-item-tiled">
                      <label><FiHash /> Keywords</label>
                      <div className="keywords-list-tiled">
                        {product.seoSettings.keywords.map((keyword, index) => (
                          <span key={index} className="keyword-tiled">{keyword}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Product Plans Tile */}
        {plans && plans.length > 0 && (
          <div className="tile plans-tile">
            <div className="tile-header">
              <FiDollarSign className="tile-icon" />
              <h3>Product Plans</h3>
            </div>
            <div className="tile-content">
              <div className="plans-grid-tiled">
                {plans.slice(0, 3).map(plan => (
                  <div key={plan._id} className={`plan-card-tiled ${plan.recommended ? 'recommended' : ''}`}>
                    {plan.recommended && <div className="recommended-badge-tiled">Recommended</div>}
                    <div className="plan-header-tiled">
                      <h4>{plan.name}</h4>
                      <span className={`status-tiled ${plan.status}`}>{plan.status}</span>
                    </div>
                    <div className="plan-pricing-tiled">
                      <span className="price-tiled">${plan.pricing.price}</span>
                      <span className="billing-period-tiled">/ {plan.pricing.period}</span>
                    </div>
                    {plan.trial.enabled && (
                      <div className="trial-info-tiled">
                        {plan.trial.days} day free trial
                      </div>
                    )}
                  </div>
                ))}
                {plans.length > 3 && (
                  <div className="more-plans-tiled">
                    <p>+{plans.length - 3} more plans</p>
                    <button onClick={() => onManagePlans(product)} className="btn btn-link">View All</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tags & Usage Limits Tile */}
        <div className="tile tags-usage-tile">
          <div className="tile-header">
            <FiTag className="tile-icon" />
            <h3>Tags & Usage</h3>
          </div>
          <div className="tile-content">
            {product.tags && product.tags.length > 0 && (
              <div className="tags-section-tiled">
                <h4><FiTag /> Tags</h4>
                <div className="tags-list-tiled">
                  {product.tags.map((tag, index) => (
                    <span key={index} className="tag-tiled">{tag}</span>
                  ))}
                </div>
              </div>
            )}

            {product.usageLimits?.enabled && (
              <div className="usage-section-tiled">
                <h4><FiBarChart /> Usage Limits</h4>
                <div className="config-items-tiled">
                  <div className="config-item-tiled">
                    <label><FiClock /> Reset Period</label>
                    <p>{product.usageLimits.resetPeriod}</p>
                  </div>
                  
                  {product.usageLimits.limits && product.usageLimits.limits.length > 0 && (
                    <div className="limits-list-tiled">
                      {product.usageLimits.limits.slice(0, 3).map((limit, index) => (
                        <div key={index} className="limit-item-tiled">
                          <span className="limit-name-tiled">{limit.name}</span>
                          <span className="limit-value-tiled">{limit.value} {limit.unit}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsTiled;
