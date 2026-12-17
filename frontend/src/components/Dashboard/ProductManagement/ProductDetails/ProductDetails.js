import React, { useState, useEffect } from 'react';
import { FiEdit, FiSettings } from 'react-icons/fi';
import ProductDetailsTiled from './ProductDetailsTiled';

const ProductDetails = ({ product, onEdit, onManagePlans }) => {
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

  // Always render tiled view
  return (
    <div className="product-details">
      <ProductDetailsTiled 
        product={product}
        onEdit={onEdit}
        onManagePlans={onManagePlans}
      />
    </div>
  );
};

export default ProductDetails;
