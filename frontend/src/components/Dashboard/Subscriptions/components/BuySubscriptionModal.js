import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiX, FiCheck, FiSearch, FiPackage, FiDollarSign, 
  FiAlertCircle, FiShoppingCart, FiTag, FiInfo,
  FiChevronRight, FiClock, FiZap, FiGrid, FiList,
  FiChevronLeft, FiArrowRight
} from 'react-icons/fi';

const BuySubscriptionModal = ({ 
  showModal, 
  handleClose, 
  userBalance,
  onSubscriptionPurchased,
  token,
  addNotification,
  initialProductUsername,
  onSearchChange,
  onStepChange
}) => {
  const [step, setStep] = useState(1); // 1: Select Product, 2: Select Plan, 3: Confirm
  const [products, setProducts] = useState([]);
  const [plans, setPlans] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [searchTerm, setSearchTerm] = useState(initialProductUsername || '');
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [productPage, setProductPage] = useState(1);
  const [hasMoreProducts, setHasMoreProducts] = useState(true);
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('buyModalViewMode') || 'list';
  });

  // Save view mode preference
  useEffect(() => {
    localStorage.setItem('buyModalViewMode', viewMode);
  }, [viewMode]);

  // Notify parent of step changes for URL sync
  useEffect(() => {
    if (onStepChange) {
      onStepChange(step, selectedProduct?.username);
    }
  }, [step, selectedProduct, onStepChange]);

  // Fetch available products
  useEffect(() => {
    if (showModal) {
      if (initialProductUsername) {
        fetchProducts(initialProductUsername);
      } else {
        fetchProducts();
      }
    }
  }, [showModal, initialProductUsername]);

  const fetchProducts = async (search = '') => {
    try {
      setLoadingProducts(true);
      const params = new URLSearchParams({
        page: productPage,
        limit: 20,
        search
      });

      const response = await fetch(`/api/subscriptions/products?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setProducts(data.products || []);
        setHasMoreProducts(data.pagination?.currentPage < data.pagination?.totalPages);

        // Auto-select if searching for specific product
        if (search && initialProductUsername && search === initialProductUsername) {
          const match = data.products?.find(p => p.username === initialProductUsername);
          if (match) {
            handleProductSelect(match);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load products',
        duration: 3000
      });
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchPlans = async (productId) => {
    try {
      setLoadingPlans(true);
      const response = await fetch(`/api/subscriptions/products/${productId}/plans`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPlans(data.plans || []);
        setSelectedProduct(data.product);
      }
    } catch (error) {
      console.error('Error fetching plans:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load product plans',
        duration: 3000
      });
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleProductSelect = (product) => {
    setSelectedProduct(product);
    fetchPlans(product._id);
    setStep(2);
  };

  const handlePlanSelect = (plan) => {
    setSelectedPlan(plan);
    setStep(3);
  };

  const handlePurchase = async () => {
    if (!selectedProduct || !selectedPlan) return;

    try {
      setPurchasing(true);
      const response = await fetch('/api/subscriptions/create', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          productId: selectedProduct._id,
          planId: selectedPlan._id
        })
      });

      const data = await response.json();

      if (response.ok) {
        addNotification({
          type: 'success',
          title: 'Success',
          message: 'Subscription created successfully!',
          duration: 3000
        });
        onSubscriptionPurchased();
      } else {
        throw new Error(data.message || 'Failed to create subscription');
      }
    } catch (error) {
      console.error('Error creating subscription:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to create subscription',
        duration: 3000
      });
    } finally {
      setPurchasing(false);
    }
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    // Notify parent of search change for URL sync
    if (onSearchChange) {
      onSearchChange(value);
    }
    
    if (value.length > 2 || value.length === 0) {
      fetchProducts(value);
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
      setSelectedPlan(null);
    } else if (step === 3) {
      setStep(2);
    }
  };

  const formatBillingCycle = (cycle) => {
    const cycleMap = {
      'daily': '/day',
      'weekly': '/week',
      'monthly': '/month',
      'quarterly': '/quarter',
      'yearly': '/year',
      'one_time': ' (one-time)'
    };
    return cycleMap[cycle] || `/${cycle}`;
  };

  const totalCost = selectedPlan ? 
    (selectedPlan.pricing?.amount || 0) + (selectedPlan.pricing?.setupFee || 0) : 0;

  if (!showModal) return null;

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !purchasing && handleClose()}
    >
      <motion.div
        className={`${step === 2 ? 'modal-content-step2' : step === 3 ? 'modal-content-step3' : 'modal-content'}`}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>
            <FiShoppingCart /> Buy Subscription
            {step > 1 && (
              <span className="modal-steps">
                {' '}Step {step} of 3
              </span>
            )}
          </h3>
          <button 
            className="modal-close"
            onClick={handleClose}
            disabled={purchasing}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Step 1: Select Product */}
          {step === 1 && (
            <div className="product-selection">
              <div className="product-selection-header">
                <div className="modal-search">
                  <FiSearch className="search-icon" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={handleSearch}
                  />
                  {searchTerm && (
                    <button 
                      className="search-clear"
                      onClick={() => {
                        setSearchTerm('');
                        if (onSearchChange) onSearchChange('');
                        fetchProducts('');
                      }}
                    >
                      <FiX size={14} />
                    </button>
                  )}
                </div>
                <div className="view-toggle">
                  <button 
                    className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
                    onClick={() => setViewMode('list')}
                    title="List View"
                  >
                    <FiList size={16} />
                  </button>
                  <button 
                    className={`view-btn ${viewMode === 'tile' ? 'active' : ''}`}
                    onClick={() => setViewMode('tile')}
                    title="Tile View"
                  >
                    <FiGrid size={16} />
                  </button>
                </div>
              </div>

              {loadingProducts ? (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p>Loading available products...</p>
                </div>
              ) : products.length === 0 ? (
                <div className="empty-state">
                  <FiPackage size={48} />
                  <h4>No Products Found</h4>
                  <p>No products are currently available for subscription.</p>
                </div>
              ) : viewMode === 'list' ? (
                <div className="products-list">
                  {products.map((product) => (
                    <motion.div
                      key={product._id}
                      className="product-list-item"
                      whileHover={{ x: 4 }}
                      onClick={() => handleProductSelect(product)}
                    >
                      <div className="product-list-icon">
                        {product.icon ? (
                          <img src={product.icon} alt={product.name} />
                        ) : (
                          <FiPackage size={20} />
                        )}
                      </div>
                      <div className="product-list-info">
                        <div className="product-list-name">{product.name}</div>
                        <div className="product-list-desc">{product.description?.substring(0, 80)}{product.description?.length > 80 ? '...' : ''}</div>
                      </div>
                      {product.category && (
                        <span className="product-list-category">
                          <FiTag size={10} />
                          {product.category}
                        </span>
                      )}
                      <FiChevronRight className="product-list-arrow" />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="products-grid-compact">
                  {products.map((product) => (
                    <motion.div
                      key={product._id}
                      className="product-tile"
                      whileHover={{ scale: 1.02, y: -2 }}
                      onClick={() => handleProductSelect(product)}
                    >
                      <div className="product-tile-icon">
                        {product.icon ? (
                          <img src={product.icon} alt={product.name} />
                        ) : (
                          <FiPackage size={24} />
                        )}
                      </div>
                      <div className="product-tile-name">{product.name}</div>
                      {product.category && (
                        <span className="product-tile-category">
                          <FiTag size={10} />
                          {product.category}
                        </span>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Select Plan */}
          {step === 2 && selectedProduct && (
            <div className="plan-selection">
              <div className="product-header">
                <div className="product-header-content">
                  {selectedProduct.icon && (
                    <img 
                      src={selectedProduct.icon} 
                      alt={selectedProduct.name}
                      className="product-header-image"
                    />
                  )}
                  <div className="product-header-info">
                    <h2 className="product-header-title">{selectedProduct.name}</h2>
                    <p className="product-header-description">{selectedProduct.description}</p>
                    {selectedProduct.category && (
                      <div className="product-header-tags">
                        <span className="product-tag">{selectedProduct.category}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="plans-container">
                {loadingPlans ? (
                  <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <p>Loading plans...</p>
                  </div>
                ) : plans.length === 0 ? (
                  <div className="empty-state">
                    <FiPackage size={48} />
                    <h4>No Plans Available</h4>
                    <p>This product doesn't have any active plans.</p>
                  </div>
                ) : (
                  <div className="plans-grid">
                    {plans.map((plan) => (
                    <motion.div
                      key={plan._id}
                      className={`plan-card ${plan.isRecommended ? 'recommended' : ''}`}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => handlePlanSelect(plan)}
                    >
                      {plan.isRecommended && (
                        <div className="plan-badge">
                          <FiZap size={12} />
                          Recommended
                        </div>
                      )}
                      <div className="plan-card-header">
                        <h4 className="plan-card-name">{plan.name}</h4>
                        {plan.description && <p className="plan-card-tagline">{plan.description}</p>}
                      </div>
                      <div className="plan-card-price">
                        <span className="plan-price-currency">$</span>
                        <span className="plan-price-amount">{plan.pricing?.amount?.toFixed(2)}</span>
                        <span className="plan-price-period">{formatBillingCycle(plan.pricing?.billingCycle)}</span>
                      </div>
                      {plan.pricing?.trialEnabled && (
                        <div className="trial-badge">
                          <FiClock size={12} />
                          {plan.pricing.trialDays} day trial
                        </div>
                      )}
                      {plan.features && plan.features.length > 0 && (
                        <ul className="plan-card-features">
                          {plan.features.slice(0, 5).map((feature, index) => (
                            <li key={index} className="plan-feature">
                              <FiCheck size={12} className="plan-feature-icon" />
                              <div className="plan-feature-content">
                                <div className="plan-feature-name">{feature.name}</div>
                              </div>
                            </li>
                          ))}
                          {plan.features.length > 5 && (
                            <li className="more-features">
                              +{plan.features.length - 5} more features
                            </li>
                          )}
                        </ul>
                      )}
                      <div className="plan-card-footer">
                        <button className="btn-select-plan">
                          SELECT PLAN
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Confirm Purchase */}
          {step === 3 && selectedProduct && selectedPlan && (
            <div className="purchase-confirmation">
              <div className="confirmation-header">
                <h2 className="confirmation-title">Confirm Subscription</h2>
                <p className="confirmation-subtitle">You are about to subscribe to:</p>
              </div>
              <div className="confirmation-body">
                
                <div className="confirmation-split-view">
                  <div className="confirmation-details-column">
                    <h3 className="confirmation-section-title">
                      <span className="confirmation-section-icon">📦</span>
                      Subscription Details
                    </h3>
                    <div className="confirmation-row">
                      <span className="confirmation-label">Product:</span>
                      <span className="confirmation-value">{selectedProduct.name}</span>
                    </div>
                    <div className="confirmation-row">
                      <span className="confirmation-label">Plan:</span>
                      <span className="confirmation-value">{selectedPlan.name}</span>
                    </div>
                    <div className="confirmation-row">
                      <span className="confirmation-label">Billing Cycle:</span>
                      <span className="confirmation-value">{formatBillingCycle(selectedPlan.pricing?.billingCycle)}</span>
                    </div>
                    <div className="confirmation-row">
                      <span className="confirmation-label">Amount:</span>
                      <span className="confirmation-value highlight">${selectedPlan.pricing?.amount?.toFixed(2)}</span>
                    </div>
                    {selectedPlan.pricing?.setupFee > 0 && (
                      <div className="confirmation-row">
                        <span className="confirmation-label">Setup Fee:</span>
                        <span className="confirmation-value">${selectedPlan.pricing.setupFee.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="confirmation-row total-row">
                      <span className="confirmation-label">Total Cost:</span>
                      <span className="confirmation-value amount">${totalCost.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="confirmation-balance-column">
                    <h3 className="confirmation-section-title">
                      <span className="confirmation-section-icon">💰</span>
                      Balance Impact
                    </h3>
                    <div className="balance-summary-compact">
                      <div className="balance-row">
                        <span className="balance-label">Current:</span>
                        <span className="balance-value current">${userBalance.toFixed(2)}</span>
                      </div>
                      <div className="balance-arrow-compact">↓</div>
                      <div className="balance-row">
                        <span className="balance-label">Remaining:</span>
                        <span className="balance-value remaining">${Math.max(0, userBalance - totalCost).toFixed(2)}</span>
                      </div>
                    </div>
                    
                    {userBalance < totalCost && (
                      <div className="modal-warning compact">
                        <FiAlertCircle size={14} />
                        <span>Insufficient balance. Need ${(totalCost - userBalance).toFixed(2)} more.</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedPlan.pricing?.trialEnabled && (
                  <div className="modal-info">
                    <FiInfo size={16} />
                    <span>This plan includes a {selectedPlan.pricing.trialDays}-day free trial. You'll be charged after the trial ends.</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className={step === 3 ? "confirmation-footer" : "modal-footer"}>
          {step > 1 && (
            <button 
              className={step === 3 ? "btn-back-enhanced" : "btn-back"}
              onClick={handleBack}
              disabled={purchasing}
            >
              Back
            </button>
          )}
          {step === 1 && (
            <button 
              className="btn-cancel"
              onClick={handleClose}
            >
              Cancel
            </button>
          )}
          {step === 3 && (
            <button 
              className="btn-purchase-enhanced"
              onClick={handlePurchase}
              disabled={purchasing || userBalance < totalCost}
            >
              {purchasing ? (
                <>
                  <div className="btn-spinner"></div>
                  <span className="btn-purchase-text">Processing...</span>
                </>
              ) : (
                <>
                  <FiCheck size={16} className="btn-purchase-icon" />
                  <span className="btn-purchase-text">Purchase Subscription</span>
                </>
              )}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default BuySubscriptionModal;
