import React, { useState, useEffect } from 'react';
import { FiPlus, FiEdit, FiTrash2, FiDollarSign, FiUsers, FiSettings, FiArrowUp, FiArrowDown } from 'react-icons/fi';
import Checkbox from '../../../common/Checkbox/Checkbox';

const PlanManagement = ({ product, onBack }) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);

  useEffect(() => {
    if (product) {
      fetchPlans();
    }
  }, [product]);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/products/${product._id}/plans`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPlans(data);
      }
    } catch (error) {
      console.error('Error fetching plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePlan = () => {
    setEditingPlan(null);
    setShowForm(true);
  };

  const handleEditPlan = (plan) => {
    setEditingPlan(plan);
    setShowForm(true);
  };

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [planToDelete, setPlanToDelete] = useState(null);

  const handleDeletePlan = async (plan) => {
    setPlanToDelete(plan);
    setShowDeleteModal(true);
  };

  const confirmDeletePlan = async () => {
    if (!planToDelete) return;

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/products/plans/${planToDelete._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setPlans(prev => prev.filter(p => p._id !== planToDelete._id));
        setShowDeleteModal(false);
        setPlanToDelete(null);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to delete plan');
      }
    } catch (error) {
      console.error('Error deleting plan:', error);
      alert('Failed to delete plan');
    }
  };

  const cancelDeletePlan = () => {
    setShowDeleteModal(false);
    setPlanToDelete(null);
  };

  const handlePlanSaved = (savedPlan) => {
    if (editingPlan) {
      setPlans(prev => prev.map(p => p._id === savedPlan._id ? savedPlan : p));
    } else {
      setPlans(prev => [...prev, savedPlan]);
    }
    setShowForm(false);
    setEditingPlan(null);
  };

  const handleReorderPlans = async (planId, direction) => {
    const currentIndex = plans.findIndex(p => p._id === planId);
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
    if (newIndex < 0 || newIndex >= plans.length) return;

    const reorderedPlans = [...plans];
    [reorderedPlans[currentIndex], reorderedPlans[newIndex]] = [reorderedPlans[newIndex], reorderedPlans[currentIndex]];
    
    // Update display orders
    const planOrders = reorderedPlans.map((plan, index) => ({
      planId: plan._id,
      displayOrder: index
    }));

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`/api/products/${product._id}/plans/reorder`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ planOrders })
      });

      if (response.ok) {
        setPlans(reorderedPlans);
      }
    } catch (error) {
      console.error('Error reordering plans:', error);
    }
  };

  const formatPrice = (amount, currency, billingCycle) => {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);

    const cycleMap = {
      daily: '/day',
      weekly: '/week',
      monthly: '/month',
      quarterly: '/quarter',
      yearly: '/year',
      one_time: ' (one-time)'
    };

    return `${formatted}${cycleMap[billingCycle] || ''}`;
  };

  if (showForm) {
    return (
      <PlanForm
        product={product}
        plan={editingPlan}
        onSave={handlePlanSaved}
        onCancel={() => {
          setShowForm(false);
          setEditingPlan(null);
        }}
        isEditing={!!editingPlan}
      />
    );
  }

  return (
    <div className="plan-management-tiled">
      {/* Delete Confirmation Modal */}
      {showDeleteModal && planToDelete && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Confirm Delete</h3>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete the plan "{planToDelete.name}"?</p>
              <p>This action cannot be undone.</p>
            </div>
            <div className="modal-actions">
              <button onClick={cancelDeletePlan} className="btn btn-secondary">
                Cancel
              </button>
              <button onClick={confirmDeletePlan} className="btn btn-danger">
                Delete Plan
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="plan-header-tiled">
        <div className="header-info-tiled">
          <h2>Plans for {product?.name || 'Product'}</h2>
          <p>Manage pricing plans and features for your product</p>
        </div>
        
        <div className="header-actions-tiled">
          <button onClick={onBack} className="btn btn-secondary">
            ← Back to Product
          </button>
          <button onClick={handleCreatePlan} className="btn btn-primary">
            <FiPlus /> Create Plan
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading plans...</p>
        </div>
      ) : plans.length === 0 ? (
        <div className="empty-state">
          <FiDollarSign className="empty-state-icon" />
          <h3>No plans created yet</h3>
          <p>Create your first pricing plan to start accepting subscriptions for this product.</p>
          <button onClick={handleCreatePlan} className="btn btn-primary">
            <FiPlus /> Create Your First Plan
          </button>
        </div>
      ) : (
        <div className="tiles-container">
          {plans.map((plan, index) => (
            <div key={plan._id} className={`tile plan-card-tile ${plan.isRecommended ? 'recommended' : ''}`}>
              {plan.isRecommended && <div className="recommended-badge-tile">★ Recommended</div>}
              
              <div className="tile-header">
                <div className="tile-icon-wrapper">
                  <FiDollarSign className="tile-icon" />
                </div>
                <div className="tile-title-section">
                  <h3>{plan.name}</h3>
                  <span className="plan-id-tile">ID: {plan.planId}</span>
                </div>
              </div>
              
              <div className="tile-content">
                <div className="plan-pricing-tile">
                  <div className="price-tile">
                    {formatPrice(plan.pricing?.amount || 0, plan.pricing?.currency || 'USD', plan.pricing?.billingCycle || 'monthly')}
                  </div>
                  {plan.pricing?.trialEnabled && (
                    <div className="trial-info-tile">
                      🎁 {plan.pricing?.trialDays || 0} day free trial
                    </div>
                  )}
                </div>

                {plan.description && (
                  <p className="plan-description-tile">{plan.description}</p>
                )}

                <div className="plan-stats-tile">
                  <div className="stat-tile">
                    <FiUsers className="stat-icon-tile" />
                    <span><strong>{plan.analytics?.totalSubscriptions || 0}</strong> subscribers</span>
                  </div>
                  <div className="stat-tile">
                    <FiDollarSign className="stat-icon-tile" />
                    <span><strong>${(plan.analytics?.totalRevenue || 0).toFixed(0)}</strong> revenue</span>
                  </div>
                </div>

                {plan.features && plan.features.length > 0 && (
                  <div className="plan-features-tile">
                    <h4>Features</h4>
                    <ul>
                      {plan.features.slice(0, 3).map((feature, idx) => (
                        <li key={idx}>{feature.name}</li>
                      ))}
                      {plan.features.length > 3 && (
                        <li className="more-features-tile">+{plan.features.length - 3} more</li>
                      )}
                    </ul>
                  </div>
                )}

                {plan.usageLimits && plan.usageLimits.length > 0 && (
                  <div className="plan-limits-tile">
                    <h4>Usage Limits</h4>
                    <ul>
                      {plan.usageLimits.slice(0, 2).map((limit, idx) => (
                        <li key={idx}>
                          {limit.value === -1 ? 'Unlimited' : limit.value} {limit.unit}
                        </li>
                      ))}
                      {plan.usageLimits.length > 2 && (
                        <li className="more-limits-tile">+{plan.usageLimits.length - 2} more</li>
                      )}
                    </ul>
                  </div>
                )}

                <div className="plan-footer-tile">
                  <div className="plan-status-tile">
                    <span className={`status-badge-tile ${plan.status}`}>
                      {plan.status}
                    </span>
                    {plan.isPublic && <span className="visibility-badge-tile">Public</span>}
                  </div>
                  
                  <div className="plan-actions-tile">
                    <button
                      onClick={() => handleReorderPlans(plan._id, 'up')}
                      disabled={index === 0}
                      className="action-btn-tile reorder"
                      title="Move up"
                    >
                      <FiArrowUp />
                    </button>
                    <button
                      onClick={() => handleReorderPlans(plan._id, 'down')}
                      disabled={index === plans.length - 1}
                      className="action-btn-tile reorder"
                      title="Move down"
                    >
                      <FiArrowDown />
                    </button>
                    <button
                      onClick={() => handleEditPlan(plan)}
                      className="action-btn-tile edit"
                      title="Edit plan"
                    >
                      <FiEdit />
                    </button>
                    <button
                      onClick={() => handleDeletePlan(plan)}
                      className="action-btn-tile danger"
                      title="Delete plan"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Simple Plan Form Component
const PlanForm = ({ product, plan, onSave, onCancel, isEditing }) => {
  const [formData, setFormData] = useState({
    name: '',
    planId: '',
    description: '',
    pricing: {
      amount: 0,
      currency: 'USD',
      billingCycle: 'monthly',
      trialEnabled: false,
      trialDays: 0
    },
    status: 'active',
    isPublic: true,
    isRecommended: false
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (plan && isEditing) {
      setFormData({
        name: plan.name || '',
        planId: plan.planId || '',
        description: plan.description || '',
        pricing: {
          amount: plan.pricing?.amount || 0,
          currency: plan.pricing?.currency || 'USD',
          billingCycle: plan.pricing?.billingCycle || 'monthly',
          trialEnabled: plan.pricing?.trialEnabled || false,
          trialDays: plan.pricing?.trialDays || 0
        },
        status: plan.status || 'active',
        isPublic: plan.isPublic !== undefined ? plan.isPublic : true,
        isRecommended: plan.isRecommended || false
      });
    }
  }, [plan, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.planId.trim()) {
      setErrors({ general: 'Name and Plan ID are required' });
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      
      const url = isEditing 
        ? `/api/products/plans/${plan._id}`
        : `/api/products/${product._id}/plans`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const savedPlan = await response.json();
        onSave(savedPlan);
      } else {
        const error = await response.json();
        setErrors({ general: error.error || 'Failed to save plan' });
      }
    } catch (error) {
      console.error('Error saving plan:', error);
      setErrors({ general: 'Failed to save plan' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="plan-form">
      <div className="form-header">
        <h2>{isEditing ? 'Edit Plan' : 'Create New Plan'}</h2>
        <p>Configure pricing and features for your product plan</p>
      </div>

      <form onSubmit={handleSubmit}>
        {errors.general && (
          <div className="error-message">{errors.general}</div>
        )}

        <div className="form-section">
          <div className="form-row">
            <div className="form-group">
              <label>Plan Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Basic Plan"
                required
              />
            </div>
            
            <div className="form-group">
              <label>Plan ID *</label>
              <input
                type="text"
                value={formData.planId}
                onChange={(e) => setFormData(prev => ({ ...prev, planId: e.target.value.toLowerCase() }))}
                placeholder="basic-plan"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe what's included in this plan..."
              rows="3"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Price *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.pricing.amount}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  pricing: { ...prev.pricing, amount: parseFloat(e.target.value) || 0 }
                }))}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Currency</label>
              <select
                value={formData.pricing.currency}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  pricing: { ...prev.pricing, currency: e.target.value }
                }))}
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Billing Cycle</label>
              <select
                value={formData.pricing.billingCycle}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  pricing: { ...prev.pricing, billingCycle: e.target.value }
                }))}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="one_time">One-time</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <Checkbox
              checked={formData.pricing.trialEnabled}
              onChange={(v) => setFormData(prev => ({
                ...prev,
                pricing: { ...prev.pricing, trialEnabled: v }
              }))}
              label={<>Enable free trial</>}
              description="Offer a trial period before charging"
            />
          </div>

          {formData.pricing.trialEnabled && (
            <div className="form-group">
              <label>Trial Days</label>
              <input
                type="number"
                min="1"
                max="365"
                value={formData.pricing.trialDays}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  pricing: { ...prev.pricing, trialDays: parseInt(e.target.value) || 0 }
                }))}
              />
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label>Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <Checkbox
              checked={formData.isPublic}
              onChange={(v) => setFormData(prev => ({ ...prev, isPublic: v }))}
              label={<>Make plan publicly visible</>}
              description="Display this plan on the public product page"
            />
          </div>

          <div className="form-group">
            <Checkbox
              checked={formData.isRecommended}
              onChange={(v) => setFormData(prev => ({ ...prev, isRecommended: v }))}
              label={<>Mark as recommended plan</>}
              description="Highlight this plan as the best choice"
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="button" onClick={onCancel} className="btn btn-secondary" disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (isEditing ? 'Update Plan' : 'Create Plan')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PlanManagement;
