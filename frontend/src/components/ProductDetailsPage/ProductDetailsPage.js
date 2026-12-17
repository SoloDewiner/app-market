import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiPackage, FiTag, FiClock, FiCheck, FiArrowRight, 
  FiStar, FiUsers, FiZap, FiShield, FiLayout, FiCpu,
  FiPlay, FiImage, FiMessageSquare, FiMaximize2
} from 'react-icons/fi';
import Navigation from '../Navigation/Navigation';
import Footer from '../Footer/Footer';
import ParticlesBackground from '../Particles/ParticlesBackground';
import AuthModal from '../Auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import { showcaseProducts } from '../../data/showcaseProducts';
import '../LandingPage/LandingPage.css';
import './ProductDetailsPage.css';

const ProductDetailsPage = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [product, setProduct] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState(0);

  // Mock Data
  const videos = [
    { id: 1, title: 'Getting Started Guide', duration: '5:20', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    { id: 2, title: 'Advanced Features Tour', duration: '8:45', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
    { id: 3, title: 'Tips & Tricks', duration: '3:15', url: 'https://www.youtube.com/embed/dQw4w9WgXcQ' },
  ];

  const reviews = [
    { id: 1, user: 'Alex M.', role: 'Developer', content: 'This tool completely transformed our workflow. The efficiency gains are incredible.', rating: 5 },
    { id: 2, user: 'Sarah K.', role: 'Product Manager', content: 'Intuitive, powerful, and reliable. Exactly what we needed for our team.', rating: 5 },
    { id: 3, user: 'James L.', role: 'Freelancer', content: 'Best investment I made this year. The support team is also top-notch.', rating: 4 },
  ];

  const galleryImages = [
    'https://placehold.co/600x400/6366f1/white?text=Dashboard',
    'https://placehold.co/600x400/22d3ee/white?text=Analytics',
    'https://placehold.co/600x400/10b981/white?text=Settings',
    'https://placehold.co/600x400/f472b6/white?text=Mobile+View',
  ];

  useEffect(() => {
    // Find product by username
    const foundProduct = showcaseProducts.find(p => p.username === username);
    if (foundProduct) {
      setProduct(foundProduct);
    } else {
      // Redirect to products if not found
      navigate('/products');
    }
  }, [username, navigate]);

  // Initialize theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    document.querySelector('.landing-page')?.setAttribute('data-theme', initialTheme);
  }, []);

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

  const handleGetStarted = () => {
    if (isAuthenticated()) {
      navigate(`/dashboard/subscriptions?buy=${product.username}`);
    } else {
      setIsAuthModalOpen(true);
    }
  };

  if (!product) return <div className="loading-screen">Loading...</div>;

  return (
    <div className="product-details-page landing-page">
      <ParticlesBackground />
      <Navigation onOpenAuthModal={() => setIsAuthModalOpen(true)} />
      
      <main className="product-details-main">
        {/* Hero Section */}
        <section className="product-hero">
          <div className="product-hero-content">
            <motion.div 
              className="product-icon-wrapper"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <img 
                src={product.icon || `https://placehold.co/400x400/6366f1/white?text=${product.name.charAt(0)}`} 
                alt={product.name} 
                className="product-icon-large"
              />
            </motion.div>
            
            <motion.div 
              className="product-info-wrapper"
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="product-badges">
                <span className="product-type-badge">
                  {getProductTypeIcon(product.productType)}
                  {product.productType.replace('_', ' ')}
                </span>
                {product.tags?.map((tag, i) => (
                  <span key={i} className="product-tag-badge">#{tag}</span>
                ))}
              </div>
              
              <h1 className="product-title">{product.name}</h1>
              <p className="product-subtitle">{product.description}</p>
              
              <div className="product-actions">
                <button className="btn-get-started" onClick={handleGetStarted}>
                  Get Started <FiArrowRight />
                </button>
                <div className="product-pricing-preview">
                  From <span className="highlight">${Math.min(...product.plans.map(p => p.price)).toFixed(2)}</span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Videos Section */}
        <section className="product-videos-section">
          <div className="section-container">
            <div className="section-header">
              <div className="section-icon-wrapper"><FiPlay /></div>
              <h2>See it in Action</h2>
              <p>Watch how {product.name} can streamline your process</p>
            </div>
            <div className="videos-container">
              <div className="video-playlist">
                {videos.map((video, index) => (
                  <motion.div 
                    key={video.id}
                    className={`video-playlist-item ${activeVideo === index ? 'active' : ''}`}
                    onClick={() => setActiveVideo(index)}
                    whileHover={{ x: 5 }}
                  >
                    <div className="play-icon-small"><FiPlay /></div>
                    <div className="video-info">
                      <h4>{video.title}</h4>
                      <span>{video.duration}</span>
                    </div>
                    {activeVideo === index && <div className="playing-indicator">Now Playing</div>}
                  </motion.div>
                ))}
              </div>
              <div className="video-player-wrapper">
                <div className="video-frame">
                  <iframe 
                    src={videos[activeVideo].url} 
                    title={videos[activeVideo].title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features / Details Section */}
        <section className="product-features-section">
          <div className="features-container">
            <div className="section-header">
              <h2>Features & Capabilities</h2>
              <p>Everything you need to succeed with {product.name}</p>
            </div>
            
            <div className="features-grid">
              {/* Generate some generic features based on plans if not explicitly listed */}
              <div className="feature-card">
                <div className="feature-icon-box"><FiZap /></div>
                <h3>High Performance</h3>
                <p>Optimized for speed and reliability, ensuring smooth operation for all your tasks.</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon-box"><FiLayout /></div>
                <h3>User Friendly</h3>
                <p>Intuitive interface designed for the best user experience and ease of use.</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon-box"><FiShield /></div>
                <h3>Secure & Reliable</h3>
                <p>Built with security in mind to protect your data and privacy at all times.</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon-box"><FiCpu /></div>
                <h3>Advanced Technology</h3>
                <p>Powered by the latest technologies to deliver cutting-edge solutions.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Gallery Section */}
        <section className="product-gallery-section">
          <div className="section-container">
            <div className="section-header">
              <div className="section-icon-wrapper"><FiImage /></div>
              <h2>Interface Gallery</h2>
              <p>A closer look at the user interface</p>
            </div>
            <div className="gallery-grid">
              {galleryImages.map((img, index) => (
                <motion.div 
                  key={index} 
                  className="gallery-item"
                  whileHover={{ y: -5, scale: 1.02 }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <img src={img} alt={`Screenshot ${index + 1}`} />
                  <div className="gallery-overlay">
                    <FiMaximize2 />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Reviews Section */}
        <section className="product-reviews-section">
          <div className="section-container">
            <div className="section-header">
              <div className="section-icon-wrapper"><FiMessageSquare /></div>
              <h2>User Experiences</h2>
              <p>What our community is saying</p>
            </div>
            <div className="reviews-grid">
              {reviews.map((review, index) => (
                <motion.div 
                  key={review.id} 
                  className="review-card"
                  initial={{ y: 20, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="review-header">
                    <div className="review-avatar">{review.user.charAt(0)}</div>
                    <div>
                      <h4>{review.user}</h4>
                      <span>{review.role}</span>
                    </div>
                    <div className="review-rating">
                      {[...Array(review.rating)].map((_, i) => <FiStar key={i} className="star-filled" />)}
                    </div>
                  </div>
                  <p className="review-content">"{review.content}"</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Plans Section */}
        <section className="product-plans-section">
          <div className="plans-container">
            <div className="section-header">
              <h2>Available Plans</h2>
              <p>Choose the perfect plan for your needs</p>
            </div>
            
            <div className="plans-grid-display">
              {product.plans.map((plan, index) => (
                <motion.div 
                  key={index} 
                  className="plan-display-card"
                  initial={{ y: 50, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="plan-header">
                    <h3>{plan.name}</h3>
                    <div className="plan-price">
                      <span className="currency">$</span>
                      <span className="amount">{plan.price}</span>
                      <span className="period">/{plan.billingCycle}</span>
                    </div>
                    <p className="plan-desc">{plan.description}</p>
                  </div>
                  
                  <div className="plan-features">
                    {plan.features.map((feature, i) => (
                      <div key={i} className="feature-row">
                        <FiCheck className="check-icon" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <button className="btn-select-plan" onClick={handleGetStarted}>
                    Select Plan
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </div>
  );
};

export default ProductDetailsPage;
