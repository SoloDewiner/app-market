import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  FiPackage, FiTag, FiClock, FiCheck, FiArrowRight, 
  FiGrid, FiList, FiSearch, FiFilter, FiX,
  FiStar, FiUsers, FiZap, FiShield
} from 'react-icons/fi';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Navigation from '../Navigation/Navigation';
import Footer from '../Footer/Footer';
import ParticlesBackground from '../Particles/ParticlesBackground';
import AuthModal from '../Auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import '../LandingPage/LandingPage.css';
import './ProductsShowcase.css';

// Static products data - this will be populated by owner exports
import { showcaseProducts } from '../../data/showcaseProducts';

const ProductsShowcase = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Initialize AOS animations
    AOS.init({
      duration: 1000,
      once: true,
      easing: 'ease-out-cubic',
    });
  }, []);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // Default to dark theme if no preference saved
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    
    document.querySelector('.landing-page')?.setAttribute('data-theme', initialTheme);
  }, []);

  useEffect(() => {
    // Load products from static data
    setProducts(showcaseProducts);
    setFilteredProducts(showcaseProducts);
  }, []);

  useEffect(() => {
    let filtered = products;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Filter by type
    if (selectedType !== 'all') {
      filtered = filtered.filter(product => product.productType === selectedType);
    }

    setFilteredProducts(filtered);
  }, [searchQuery, selectedType, products]);

  const productTypes = ['all', ...new Set(products.map(p => p.productType))];

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getProductTypeIcon = (type) => {
    switch (type) {
      case 'application': return <FiPackage />;
      case 'service': return <FiZap />;
      case 'digital_content': return <FiStar />;
      case 'api_access': return <FiShield />;
      case 'website_subscription': return <FiUsers />;
      default: return <FiPackage />;
    }
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  return (
    <div className="landing-page products-showcase-page">
      <ParticlesBackground />
      <Navigation onOpenAuthModal={openAuthModal} />
      
      <main className="products-showcase-main">
        {/* Hero Section */}
        <section className="products-hero">
          <motion.div
            className="products-hero-content"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="products-hero-title">
              Discover Our <span className="highlight">Premium Products</span>
            </h1>
            <p className="products-hero-subtitle">
              Explore our collection of powerful applications, services, and digital content 
              designed to boost your productivity and grow your business.
            </p>
          </motion.div>
        </section>

        {/* Filters Section */}
        <section className="products-filters">
          <div className="filters-container">
            <div className="search-box">
              <FiSearch className="search-icon" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="clear-search" onClick={() => setSearchQuery('')}>
                  <FiX />
                </button>
              )}
            </div>

            <div className="filter-tabs">
              {productTypes.map(type => (
                <button
                  key={type}
                  className={`filter-tab ${selectedType === type ? 'active' : ''}`}
                  onClick={() => setSelectedType(type)}
                >
                  {type === 'all' ? 'All Products' : type.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className="view-toggle">
              <button
                className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <FiGrid />
              </button>
              <button
                className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <FiList />
              </button>
            </div>
          </div>
        </section>

        {/* Products Grid */}
        <section className="products-grid-section">
          {filteredProducts.length === 0 ? (
            <motion.div 
              className="no-products"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <FiPackage className="no-products-icon" />
              <h3>No Products Found</h3>
              <p>Try adjusting your search or filter criteria</p>
            </motion.div>
          ) : (
            <div className={`products-grid ${viewMode}`}>
              <AnimatePresence>
                {filteredProducts.map((product, index) => (
                  <motion.div
                    key={product.username}
                    className="product-showcase-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                    whileHover={{ y: -5, scale: 1.02 }}
                    onClick={() => navigate(`/product/${product.username}`)}
                  >
                    <div className="product-card-image">
                      <img 
                        src={product.icon || `https://placehold.co/400x400/6366f1/white?text=${product.name.charAt(0)}`} 
                        alt={product.name}
                      />
                      <div className="product-type-badge">
                        {getProductTypeIcon(product.productType)}
                        <span>{product.productType.replace('_', ' ')}</span>
                      </div>
                    </div>
                    
                    <div className="product-card-content">
                      <h3 className="product-card-title">{product.name}</h3>
                      <p className="product-card-username">@{product.username}</p>
                      <p className="product-card-description">{product.description}</p>
                      
                      {product.tags?.length > 0 && (
                        <div className="product-card-tags">
                          {product.tags.slice(0, 3).map((tag, i) => (
                            <span key={i} className="product-tag">{tag}</span>
                          ))}
                          {product.tags.length > 3 && (
                            <span className="product-tag more">+{product.tags.length - 3}</span>
                          )}
                        </div>
                      )}
                      
                      {product.plans?.length > 0 && (
                        <div className="product-card-pricing">
                          <span className="price-from">From</span>
                          <span className="price-amount">
                            ${Math.min(...product.plans.map(p => p.price)).toFixed(2)}
                          </span>
                          <span className="price-period">
                            /{product.plans[0]?.billingCycle || 'month'}
                          </span>
                        </div>
                      )}
                      
                      <button className="product-card-cta">
                        View Details <FiArrowRight />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>
      </main>

      <Footer />
      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} />
    </div>
  );
};

export default ProductsShowcase;
