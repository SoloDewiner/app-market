import React, { useState } from 'react';
import { FiBox, FiEdit, FiEye, FiTrash2, FiCopy, FiSettings, FiBarChart, FiImage, FiCheck, FiX, FiDownload } from 'react-icons/fi';
import SubscriptionUsersPopup from '../../../common/SubscriptionUsersPopup/SubscriptionUsersPopup';
import { useNotification } from '../../../../context/NotificationContext';

const ProductList = ({ 
  products, 
  loading, 
  onEdit, 
  onView, 
  onDelete, 
  onDuplicate, 
  onManagePlans,
  onExport,
  onTagClick,
  viewMode = 'tile'
}) => {
  const [deletingId, setDeletingId] = useState(null);
  const [duplicatingId, setDuplicatingId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [refreshing, setRefreshing] = useState(false);
  const { addNotification } = useNotification();
  
  // Copy username to clipboard with fallback
  const handleCopyUsername = (username, e) => {
    e.stopPropagation();
    e.preventDefault();
    
    const copyWithFallback = () => {
      // Fallback method using textarea
      const textArea = document.createElement('textarea');
      textArea.value = username;
      textArea.style.position = 'fixed';
      textArea.style.left = '0';
      textArea.style.top = '0';
      textArea.style.width = '2em';
      textArea.style.height = '2em';
      textArea.style.padding = '0';
      textArea.style.border = 'none';
      textArea.style.outline = 'none';
      textArea.style.boxShadow = 'none';
      textArea.style.background = 'transparent';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      let success = false;
      try {
        success = document.execCommand('copy');
      } catch (err) {
        console.error('execCommand copy failed:', err);
      }
      
      document.body.removeChild(textArea);
      return success;
    };
    
    // Try modern clipboard API first (only works on HTTPS)
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(username)
        .then(() => {
          addNotification({
            type: 'success',
            title: 'Copied to Clipboard',
            message: `Username: ${username}`,
            duration: 3000
          });
        })
        .catch(() => {
          // Fallback if clipboard API fails
          if (copyWithFallback()) {
            addNotification({
              type: 'success',
              title: 'Copied to Clipboard',
              message: `Username: ${username}`,
              duration: 3000
            });
          } else {
            addNotification({
              type: 'error',
              title: 'Copy Failed',
              message: 'Failed to copy username to clipboard',
              duration: 3000
            });
          }
        });
    } else {
      // Use fallback directly for non-secure contexts
      if (copyWithFallback()) {
        addNotification({
          type: 'success',
          title: 'Copied to Clipboard',
          message: `Username: ${username}`,
          duration: 3000
        });
      } else {
        addNotification({
          type: 'error',
          title: 'Copy Failed',
          message: 'Failed to copy username to clipboard',
          duration: 3000
        });
      }
    }
  };
  
  // Sort products based on sortConfig
  const sortedProducts = React.useMemo(() => {
    if (!sortConfig.key) return products;
    
    return [...products].sort((a, b) => {
      // Handle nested properties
      let aValue, bValue;
      
      if (sortConfig.key.includes('.')) {
        const keys = sortConfig.key.split('.');
        aValue = a;
        bValue = b;
        for (const key of keys) {
          aValue = aValue?.[key];
          bValue = bValue?.[key];
        }
      } else {
        aValue = a[sortConfig.key];
        bValue = b[sortConfig.key];
      }
      
      // Handle null/undefined values
      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;
      
      // Handle different data types
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      }
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        const comparison = aValue - bValue;
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      }
      
      // Convert to string for other types
      const comparison = String(aValue).localeCompare(String(bValue));
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
  }, [products, sortConfig]);

  const handleDelete = async (product) => {
    if (showDeleteConfirm !== product._id) {
      // Cancel any other confirmations
      setShowDuplicateConfirm(null);
      setShowDeleteConfirm(product._id);
      return;
    }
    
    // Proceed with deletion
    try {
      setDeletingId(product._id);
      const token = localStorage.getItem('authToken');
      
      const response = await fetch(`/api/products/${product._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        onDelete(product._id);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to delete product');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product');
    } finally {
      setDeletingId(null);
      setShowDeleteConfirm(null);
    }
  };

  const handleDuplicate = async (product) => {
    if (showDuplicateConfirm !== product._id) {
      // Cancel any other confirmations
      setShowDeleteConfirm(null);
      setShowDuplicateConfirm(product._id);
      return;
    }
    
    // Proceed with duplication
    try {
      setDuplicatingId(product._id);
      const token = localStorage.getItem('authToken');
      const newUsername = `${product.username}_copy_${Date.now()}`;
      const newName = `${product.name} (Copy)`;

      const response = await fetch(`/api/products/${product._id}/duplicate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          newUsername,
          newName
        })
      });

      if (response.ok) {
        const duplicatedProduct = await response.json();
        onDuplicate(duplicatedProduct);
      } else {
        const errorData = await response.json();
        console.error('Failed to duplicate product:', response.status, errorData);
        alert(errorData.error || 'Failed to duplicate product');
      }
    } catch (error) {
      console.error('Error duplicating product:', error);
      alert('Failed to duplicate product. Please try again.');
    } finally {
      setDuplicatingId(null);
      setShowDuplicateConfirm(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };
  
  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return ' ↕️';
    }
    return sortConfig.direction === 'asc' ? ' ↑' : ' ↓';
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

  if (loading) {
    return (
      <div className="product-list">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading products...</p>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="product-list">
        <div className="empty-state">
          <FiBox className="empty-state-icon" />
          <h3>No products found</h3>
          <p>Get started by creating your first product. Products can be applications, services, digital content, or physical items.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="product-list">
      {viewMode === 'list' ? (
        <div className="product-table-container">
          <div className="product-table-wrapper">
            <table className="product-table">
            <thead>
              <tr>
                <th onClick={() => requestSort('name')} style={{ cursor: 'pointer' }}>
                  Product {getSortIcon('name')}
                </th>
                <th onClick={() => requestSort('productType')} style={{ cursor: 'pointer' }}>
                  Type {getSortIcon('productType')}
                </th>
                <th onClick={() => requestSort('status')} style={{ cursor: 'pointer' }}>
                  Status {getSortIcon('status')}
                </th>
                <th onClick={() => requestSort('createdAt')} style={{ cursor: 'pointer' }}>
                  Created {getSortIcon('createdAt')}
                </th>
                <th onClick={() => requestSort('analytics.totalSubscriptions')} style={{ cursor: 'pointer' }}>
                  Subscriptions {getSortIcon('analytics.totalSubscriptions')}
                </th>
                <th onClick={() => requestSort('analytics.totalRevenue')} style={{ cursor: 'pointer' }}>
                  Revenue {getSortIcon('analytics.totalRevenue')}
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedProducts.map((product) => (
                <tr key={product._id}>
                  <td>
                    <div className="product-info-cell">
                      <div className="product-icon-small">
                        {product.icon ? (
                          <img 
                            src={product.icon} 
                            alt={product.name} 
                            onError={(e) => {
                              e.target.src = getPlaceholderImage(product.productType);
                            }}
                          />
                        ) : (
                          <img 
                            src={getPlaceholderImage(product.productType)} 
                            alt={product.name} 
                          />
                        )}
                      </div>
                      <div>
                        <div className="product-name-cell">{product.name}</div>
                        <div className="product-username-cell">@{product.username}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="product-type-cell">{product.productType.replace('_', ' ')}</span>
                  </td>
                  <td>
                    <span 
                      className={`product-status-cell ${product.status}`}
                      style={{ backgroundColor: `${getStatusColor(product.status)}20`, color: getStatusColor(product.status) }}
                    >
                      {product.status}
                    </span>
                  </td>
                  <td>{formatDate(product.createdAt)}</td>
                  <td>
                    <SubscriptionUsersPopup
                      productId={product._id}
                      count={product.analytics?.totalSubscriptions || 0}
                      token={localStorage.getItem('authToken')}
                    />
                  </td>
                  <td>${(product.analytics?.totalRevenue || 0).toFixed(0)}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        onClick={() => onView(product)}
                        className="action-btn small"
                        title="View Details"
                      >
                        <FiEye />
                      </button>
                      <button
                        onClick={() => onEdit(product)}
                        className="action-btn small"
                        title="Edit Product"
                      >
                        <FiEdit />
                      </button>
                      <button
                        onClick={() => onManagePlans(product)}
                        className="action-btn small"
                        title="Manage Plans"
                      >
                        <FiSettings />
                      </button>
                      {onExport && (
                        <button
                          onClick={() => onExport(product)}
                          className="action-btn small export-btn"
                          title="Export for Showcase"
                        >
                          <FiDownload />
                        </button>
                      )}
                      <div className="action-wrapper">
                        {showDuplicateConfirm === product._id ? (
                          <div className="action-confirmation-inline">
                            <span className="confirmation-message">Duplicate this product?</span>
                            <div className="confirmation-buttons">
                              <button
                                onClick={() => handleDuplicate(product)}
                                className="confirmation-btn confirm small"
                                title="Confirm Duplicate"
                              >
                                <FiCheck />
                              </button>
                              <button
                                onClick={() => setShowDuplicateConfirm(null)}
                                className="confirmation-btn cancel small"
                                title="Cancel Duplicate"
                              >
                                <FiX />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleDuplicate(product)}
                            className={`action-btn small ${duplicatingId === product._id ? 'loading' : ''}`}
                            title="Duplicate Product"
                            disabled={duplicatingId === product._id || showDeleteConfirm === product._id}
                          >
                            {duplicatingId === product._id ? (
                              <>
                                <FiCopy />
                                <span>Duplicating...</span>
                              </>
                            ) : (
                              <FiCopy />
                            )}
                          </button>
                        )}
                      </div>
                      <div className="action-wrapper">
                        {showDeleteConfirm === product._id ? (
                          <div className="action-confirmation-inline">
                            <span className="confirmation-message">Delete this product?</span>
                            <div className="confirmation-buttons">
                              <button
                                onClick={() => handleDelete(product)}
                                className="confirmation-btn confirm small"
                                title="Confirm Delete"
                              >
                                <FiCheck />
                              </button>
                              <button
                                onClick={() => setShowDeleteConfirm(null)}
                                className="confirmation-btn cancel small"
                                title="Cancel Delete"
                              >
                                <FiX />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleDelete(product)}
                            className={`action-btn small danger ${deletingId === product._id ? 'loading' : ''}`}
                            title="Delete Product"
                            disabled={deletingId === product._id || showDuplicateConfirm === product._id}
                          >
                            {deletingId === product._id ? (
                              <>
                                <FiTrash2 />
                                <span>Deleting...</span>
                              </>
                            ) : (
                              <FiTrash2 />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <div key={product._id} className="product-card">
              <div className="product-card-header">
                <div className="product-icon">
                  {product.icon ? (
                    <img 
                      src={product.icon} 
                      alt={product.name} 
                      onError={(e) => {
                        e.target.src = getPlaceholderImage(product.productType);
                      }}
                    />
                  ) : (
                    <img 
                      src={getPlaceholderImage(product.productType)} 
                      alt={product.name} 
                    />
                  )}
                </div>
                <div className="product-info">
                  <h3 className="product-name" title={product.name}>
                    {product.name}
                  </h3>
                  <div className="product-info-row">
                    <span 
                      className="product-username" 
                      title={`Click to copy: ${product.username}`}
                      onClick={(e) => handleCopyUsername(product.username, e)}
                    >
                      @{product.username}
                    </span>
                    <span 
                      className={`product-status ${product.status}`}
                      style={{ backgroundColor: `${getStatusColor(product.status)}20`, color: getStatusColor(product.status) }}
                    >
                      {product.status}
                    </span>
                  </div>
                </div>
              </div>

              <p className="product-description" title={product.description}>
                {product.description}
              </p>

              <div className="product-meta">
                <span className="product-type">{product.productType.replace('_', ' ')}</span>
              </div>
              
              <div className="product-created">
                <span>Created {formatDate(product.createdAt)}</span>
              </div>

              <div className="product-stats">
                <div className="stat-item">
                  <span className="stat-label">Subscriptions</span>
                  <span className="stat-value">
                    <SubscriptionUsersPopup
                      productId={product._id}
                      count={product.analytics?.totalSubscriptions || 0}
                      token={localStorage.getItem('authToken')}
                    />
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Active</span>
                  <span className="stat-value">{product.analytics?.activeSubscriptions || 0}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Revenue</span>
                  <span className="stat-value">${(product.analytics?.totalRevenue || 0).toFixed(0)}</span>
                </div>
              </div>

              {product.tags?.length > 0 && (
                <div className="product-tags">
                  {product.tags.map((tag, index) => (
                    <span 
                      key={index} 
                      className="product-tag clickable"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTagClick && onTagClick(tag);
                      }}
                      title={`Filter by "${tag}"`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="product-actions">
                <button
                  onClick={() => onView(product)}
                  className="action-btn"
                  title="View Details"
                >
                  <FiEye /> View
                </button>
                
                <button
                  onClick={() => onEdit(product)}
                  className="action-btn"
                  title="Edit Product"
                >
                  <FiEdit /> Edit
                </button>
                
                <button
                  onClick={() => onManagePlans(product)}
                  className="action-btn"
                  title="Manage Plans"
                >
                  <FiSettings /> Plans
                </button>
                
                {onExport && (
                  <button
                    onClick={() => onExport(product)}
                    className="action-btn export-btn"
                    title="Export for Showcase"
                  >
                    <FiDownload /> Export
                  </button>
                )}
                
                {showDuplicateConfirm === product._id ? (
                  <div className="action-confirmation">
                    <div className="confirmation-content">
                      <div className="confirmation-question">
                        <FiCopy className="confirmation-icon" />
                        <span>Duplicate this product?</span>
                      </div>
                      <div className="confirmation-actions">
                        <button
                          onClick={() => handleDuplicate(product)}
                          className="confirmation-btn confirm"
                          title="Confirm Duplicate"
                        >
                          <FiCheck /> Yes
                        </button>
                        <button
                          onClick={() => setShowDuplicateConfirm(null)}
                          className="confirmation-btn cancel"
                          title="Cancel Duplicate"
                        >
                          <FiX /> No
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => handleDuplicate(product)}
                    className={`action-btn ${duplicatingId === product._id ? 'loading' : ''}`}
                    title="Duplicate Product"
                    disabled={duplicatingId === product._id}
                  >
                    {duplicatingId === product._id ? (
                      <>
                        <FiCopy />
                        <span>Duplicating...</span>
                      </>
                    ) : (
                      <>
                        <FiCopy /> Duplicate
                      </>
                    )}
                  </button>
                )}
                
                {showDeleteConfirm === product._id ? (
                  <div className="action-confirmation">
                    <div className="confirmation-content">
                      <div className="confirmation-question">
                        <FiTrash2 className="confirmation-icon" />
                        <span>Delete this product?</span>
                      </div>
                      <div className="confirmation-actions">
                        <button
                          onClick={() => handleDelete(product)}
                          className="confirmation-btn confirm"
                          title="Confirm Delete"
                        >
                          <FiCheck /> Yes
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(null)}
                          className="confirmation-btn cancel"
                          title="Cancel Delete"
                        >
                          <FiX /> No
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => handleDelete(product)}
                    className={`action-btn danger ${deletingId === product._id ? 'loading' : ''}`}
                    title="Delete Product"
                    disabled={deletingId === product._id}
                  >
                    {deletingId === product._id ? (
                      <>
                        <FiTrash2 />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <>
                        <FiTrash2 /> Delete
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductList;
