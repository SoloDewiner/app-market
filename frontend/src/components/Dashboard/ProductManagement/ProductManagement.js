import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Routes, Route, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiBox, FiPlus } from 'react-icons/fi';
import ProductList from './ProductList/ProductList';
import ProductForm from './ProductForm/ProductForm';
import ProductDetails from './ProductDetails/ProductDetails';
import PlanManagement from './PlanManagement/PlanManagement';
import Pagination from '../../common/Pagination/Pagination';
import SearchBox from '../../common/SearchBox/SearchBox';
import RefreshButton from '../../common/RefreshButton';
import './ProductManagement.css';

const COOKIE_KEY_ITEMS_PER_PAGE = 'productManagementItemsPerPage';

const setCookie = (name, value, days = 30) => {
  if (typeof document === 'undefined') return;
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
};

const getCookie = (name) => {
  if (typeof document === 'undefined') return null;
  const nameEQ = `${name}=`;
  const segments = document.cookie.split(';');
  for (let segment of segments) {
    while (segment.charAt(0) === ' ') {
      segment = segment.substring(1);
    }
    if (segment.indexOf(nameEQ) === 0) {
      return segment.substring(nameEQ.length);
    }
  }
  return null;
};

const ProductManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const [selectedProductUsername, setSelectedProductUsername] = useState(null);
  const [activeView, setActiveView] = useState('list'); // list, create, edit, details, plans
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('search') || '';
  });
  const [appliedSearchTerm, setAppliedSearchTerm] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('search') || '';
  });
  const [filters, setFilters] = useState(() => {
    const query = new URLSearchParams(location.search);
    return {
      status: query.get('status') || '',
      productType: query.get('productType') || '',
      category: query.get('category') || ''
    };
  });
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('productViewMode') || 'grid';
  });
  const [duplicatingId, setDuplicatingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(() => {
    const query = new URLSearchParams(location.search);
    const pageParam = parseInt(query.get('page'), 10);
    return Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  });
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    const query = new URLSearchParams(location.search);
    const limitParam = parseInt(query.get('limit'), 10);
    if (Number.isFinite(limitParam) && limitParam > 0) {
      return limitParam;
    }
    const cookieValue = getCookie(COOKIE_KEY_ITEMS_PER_PAGE);
    const cookieNumber = parseInt(cookieValue, 10);
    return Number.isFinite(cookieNumber) && cookieNumber > 0 ? cookieNumber : 10;
  });
  const [totalProducts, setTotalProducts] = useState(0);
  const hasFetchedRef = React.useRef(false);

  // Handle URL-based routing
  useEffect(() => {
    const path = location.pathname;
    const pathParts = path.split('/');
    
    if (pathParts.includes('new')) {
      setActiveView('create');
      setSelectedProductUsername(null);
      setSelectedProductUsername(null);
    } else if (pathParts.includes('edit')) {
      const productUsername = pathParts[pathParts.length - 1];
      if (productUsername && productUsername !== 'edit') {
        setSelectedProductUsername(productUsername);
        setActiveView('edit');
      }
    } else if (pathParts.includes('view')) {
      const productUsername = pathParts[pathParts.length - 1];
      if (productUsername && productUsername !== 'view') {
        setSelectedProductUsername(productUsername);
        setActiveView('details');
      }
    } else if (pathParts.includes('plans')) {
      const productUsername = pathParts[pathParts.length - 1];
      if (productUsername && productUsername !== 'plans') {
        setSelectedProductUsername(productUsername);
        setActiveView('plans');
      }
    } else {
      setActiveView('list');
      setSelectedProductUsername(null);
      setSelectedProductUsername(null);
    }
  }, [location.pathname]);

  useEffect(() => {
    const fetchKey = `${currentPage}-${itemsPerPage}-${appliedSearchTerm}-${JSON.stringify(filters)}`;
    
    if (hasFetchedRef.current !== fetchKey) {
      hasFetchedRef.current = fetchKey;
      fetchProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, itemsPerPage, appliedSearchTerm, filters]);

  useEffect(() => {
    if (selectedProductUsername && products.length > 0) {
      const productFromState = products.find(p => p.username === selectedProductUsername);
      if (productFromState) {
        setSelectedProduct(productFromState);
      } else if (activeView !== 'list') {
        // Product not found, redirect to list
        navigate('/dashboard/product-management');
      }
    }
  }, [selectedProductUsername, products, activeView, navigate]);

  useEffect(() => {
    localStorage.setItem('productViewMode', viewMode);
  }, [viewMode]);

  useEffect(() => {
    const query = new URLSearchParams(location.search);

    const pageParam = parseInt(query.get('page'), 10);
    if (Number.isFinite(pageParam) && pageParam > 0 && pageParam !== currentPage) {
      setCurrentPage(pageParam);
    }

    const limitParam = parseInt(query.get('limit'), 10);
    if (Number.isFinite(limitParam) && limitParam > 0 && limitParam !== itemsPerPage) {
      setItemsPerPage(limitParam);
      setCookie(COOKIE_KEY_ITEMS_PER_PAGE, limitParam);
    }

    const searchParam = query.get('search') || '';
    if (searchParam !== appliedSearchTerm) {
      setAppliedSearchTerm(searchParam);
      setSearchTerm(searchParam);
    }

    const statusParam = query.get('status') || '';
    const productTypeParam = query.get('productType') || '';
    const categoryParam = query.get('category') || '';

    setFilters((prev) => {
      if (
        prev.status === statusParam &&
        prev.productType === productTypeParam &&
        prev.category === categoryParam
      ) {
        return prev;
      }
      return {
        status: statusParam,
        productType: productTypeParam,
        category: categoryParam
      };
    });
  }, [location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const updateParam = (key, value, defaultValue = '') => {
      if (value && String(value) !== defaultValue) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    };

    updateParam('page', currentPage > 1 ? currentPage : '', '');
    updateParam('limit', itemsPerPage !== 10 ? itemsPerPage : '', '');
    updateParam('search', appliedSearchTerm);
    updateParam('status', filters.status);
    updateParam('productType', filters.productType);
    updateParam('category', filters.category);

    const newSearch = params.toString();
    const currentSearch = location.search.startsWith('?') ? location.search.slice(1) : location.search;

    if (newSearch !== currentSearch) {
      navigate({ pathname: location.pathname, search: newSearch ? `?${newSearch}` : '' }, { replace: true });
    }
  }, [currentPage, itemsPerPage, appliedSearchTerm, filters, location.pathname, location.search, navigate]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      const queryParams = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        search: appliedSearchTerm,
        ...filters
      }).toString();

      const response = await fetch(`/api/products?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setProducts(data.products || []);
        setTotalProducts(data.pagination?.totalItems ?? data.products?.length ?? 0);
        if (typeof data.pagination?.currentPage === 'number') {
          setCurrentPage(data.pagination.currentPage);
        }
      } else {
        console.error('Failed to fetch products:', response.status);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle refresh - returns true/false for RefreshButton status
  const handleRefresh = useCallback(async () => {
    hasFetchedRef.current = false;
    try {
      await fetchProducts();
      hasFetchedRef.current = `${currentPage}-${itemsPerPage}-${appliedSearchTerm}-${JSON.stringify(filters)}`;
      return true;
    } catch (error) {
      return false;
    }
  }, [currentPage, itemsPerPage, appliedSearchTerm, filters]);

  const handleSearch = () => {
    setAppliedSearchTerm(searchTerm.trim());
    setCurrentPage(1);
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setAppliedSearchTerm('');
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
    setCookie(COOKIE_KEY_ITEMS_PER_PAGE, newItemsPerPage);
  };

  const handleCreateProduct = () => {
    navigate('/dashboard/product-management/new');
  };

  const handleEditProduct = (product) => {
    navigate(`/dashboard/product-management/edit/${product.username}`);
  };

  const handleViewProduct = (product) => {
    navigate(`/dashboard/product-management/view/${product.username}`);
  };

  const handleManagePlans = (product) => {
    navigate(`/dashboard/product-management/plans/${product.username}`);
  };

  const handleBackFromPlans = () => {
    if (selectedProduct) {
      navigate(`/dashboard/product-management/view/${selectedProduct.username}`);
    } else {
      navigate('/dashboard/product-management');
    }
  };

  const handleProductSaved = (savedProduct) => {
    if (activeView === 'create') {
      setProducts(prev => [savedProduct, ...prev]);
    } else if (activeView === 'edit') {
      setProducts(prev => prev.map(p => p._id === savedProduct._id ? savedProduct : p));
    }
    navigate('/dashboard/product-management');
  };

  const handleProductDeleted = async (deletedProductId) => {
    setProducts(prev => prev.filter(p => p._id !== deletedProductId));
    if (selectedProduct && selectedProduct._id === deletedProductId) {
      navigate('/dashboard/product-management');
    }
    // Refresh after a short delay to ensure backend processing is complete
    setTimeout(() => {
      fetchProducts();
    }, 500);
  };

  const handleDuplicateProduct = (duplicatedProduct) => {
    setProducts(prev => [duplicatedProduct, ...prev]);
    // Refresh after a short delay to ensure backend processing is complete
    setTimeout(() => {
      fetchProducts();
    }, 500);
  };

  const handleExportProduct = async (product) => {
    try {
      const token = localStorage.getItem('authToken');
      
      // Fetch product with plans
      const response = await fetch(`/api/products/${product.username}/export`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const exportData = await response.json();
        
        // Create a formatted JSON string
        const jsonString = JSON.stringify(exportData, null, 2);
        
        // Create a blob and download link
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${product.username}-showcase.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        // Also copy to clipboard
        try {
          await navigator.clipboard.writeText(jsonString);
          alert(`Product "${product.name}" exported successfully!\n\nThe JSON has been downloaded and copied to your clipboard.\n\nTo add this product to the showcase:\n1. Open frontend/src/data/showcaseProducts.js\n2. Add the exported JSON to the showcaseProducts array`);
        } catch (clipboardError) {
          alert(`Product "${product.name}" exported successfully!\n\nThe JSON file has been downloaded.\n\nTo add this product to the showcase:\n1. Open frontend/src/data/showcaseProducts.js\n2. Add the exported JSON to the showcaseProducts array`);
        }
      } else {
        const error = await response.json();
        alert(`Failed to export product: ${error.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error exporting product:', error);
      alert('Failed to export product. Please try again.');
    }
  };

  const renderHeader = () => (
    <div className="product-management-header">
      <div className="header-title">
        <FiBox className="header-icon" />
        <h2>Product Management</h2>
      </div>
      
      {activeView === 'list' && (
        <div className="header-actions">
          <div className="search-filters">
            <SearchBox
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onSearch={handleSearch}
              onClear={handleClearSearch}
              onKeyPress={handleSearchKeyPress}
            />
            
            <div className="filters">
              <select
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                className="filter-select"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
              
              <select
                value={filters.productType}
                onChange={(e) => setFilters(prev => ({ ...prev, productType: e.target.value }))}
                className="filter-select"
              >
                <option value="">All Types</option>
                <option value="application">Application</option>
                <option value="service">Service</option>
                <option value="physical">Physical</option>
                <option value="digital_content">Digital Content</option>
                <option value="api_access">API Access</option>
                <option value="website_subscription">Website Subscription</option>
              </select>
              
              <div className="view-toggle">
                <button
                  onClick={() => setViewMode('tile')}
                  className={`view-btn ${viewMode === 'tile' ? 'active' : ''}`}
                  title="Tile View"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M0 0h7v7H0V0zm9 0h7v7H9V0zM0 9h7v7H0V9zm9 0h7v7H9V9z"/>
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
                  title="List View"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M0 0h16v2H0V0zm0 4h16v2H0V4zm0 4h16v2H0V8zm0 4h16v2H0v-2z"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
          
          <div className="header-actions-group">
            <RefreshButton
              onRefresh={handleRefresh}
              size={16}
              showLabel={true}
              label="Refresh"
              title="Refresh products"
            />
            <button
              onClick={handleCreateProduct}
              className="btn btn-primary create-product-btn"
            >
              <FiPlus /> Create Product
            </button>
          </div>
        </div>
      )}
      
      {activeView !== 'list' && (
        <button
          onClick={() => navigate('/dashboard/product-management')}
          className="btn btn-secondary back-btn"
        >
          ← Back to Products
        </button>
      )}
    </div>
  );

  const renderContent = () => {
    switch (activeView) {
      case 'list':
        return (
          <>
            <div className="results-header">
              <span className="results-count">
                {appliedSearchTerm ? `Search results: ${totalProducts} products` : `${totalProducts} products`}
              </span>
            </div>
            <ProductList
              products={products}
              loading={loading}
              onEdit={handleEditProduct}
              onView={handleViewProduct}
              onDelete={handleProductDeleted}
              onDuplicate={handleDuplicateProduct}
              onManagePlans={handleManagePlans}
              onExport={handleExportProduct}
              onTagClick={(tag) => {
                setSearchTerm(tag);
                setAppliedSearchTerm(tag);
                setCurrentPage(1);
              }}
              viewMode={viewMode}
            />
            {totalProducts > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(totalProducts / itemsPerPage)}
                totalItems={totalProducts}
                itemsPerPage={itemsPerPage}
                onPageChange={handlePageChange}
                onItemsPerPageChange={handleItemsPerPageChange}
                cookieKey="productManagementItemsPerPage"
              />
            )}
          </>
        );
      
      case 'create':
      case 'edit':
        return (
          <ProductForm
            product={selectedProduct}
            onSave={handleProductSaved}
            onCancel={() => navigate('/dashboard/product-management')}
            isEditing={activeView === 'edit'}
          />
        );
      
      case 'details':
        return (
          <ProductDetails
            product={selectedProduct}
            onBack={() => navigate('/dashboard/product-management')}
            onEdit={() => navigate(`/dashboard/product-management/edit/${selectedProduct.username}`)}
            onManagePlans={handleManagePlans}
          />
        );
      
      case 'plans':
        return (
          <PlanManagement
            product={selectedProduct}
            onBack={handleBackFromPlans}
          />
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="product-management">
      {renderHeader()}
      
      <div className="product-management-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ProductManagement;
