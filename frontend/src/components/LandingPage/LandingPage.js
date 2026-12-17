import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Navigation from '../Navigation/Navigation';
import HeroSection from '../Hero/HeroSection';
import FeaturesSection from '../Features/FeaturesSection';
import TestimonialsSection from '../Testimonials/TestimonialsSection';
import CTASection from '../CTA/CTASection';
import Footer from '../Footer/Footer';
import ParticlesBackground from '../Particles/ParticlesBackground';
import AuthModal from '../Auth/AuthModal';
import { useAuth } from '../../context/AuthContext';
import authStateManager from '../../utils/authStateManager';
import './LandingPage.css';

const LandingPage = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, validateCurrentToken } = useAuth();
  const hasValidatedOnMount = useRef(false);

  useEffect(() => {
    // Initialize AOS animations
    AOS.init({
      duration: 1000,
      once: true,
      easing: 'ease-out-cubic',
    });

    // Handle scroll for navbar effect
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Validate token on mount (similar to Dashboard component)
  useEffect(() => {
    const handleValidation = async () => {
      // Check auth state before validation
      const currentState = authStateManager.getState();
      if (currentState === 'expired' || currentState === 'unauthenticated') {
        console.log('User already expired or unauthenticated, skipping landing page validation');
        return;
      }

      // Only validate if user appears to be authenticated
      if (isAuthenticated() && validateCurrentToken && !hasValidatedOnMount.current) {
        console.log('Landing page mounted - triggering initial validation for user data cleanup');
        hasValidatedOnMount.current = true;
        await validateCurrentToken(false);
      }
    };

    handleValidation();
  }, [isAuthenticated, validateCurrentToken]);

  // Open auth modal when on signin or signup pages
  useEffect(() => {
    if (location.pathname === '/signin' || location.pathname === '/signup') {
      setIsAuthModalOpen(true);
    }
  }, [location.pathname]);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // Default to dark theme if no preference saved
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    
    document.querySelector('.landing-page')?.setAttribute('data-theme', initialTheme);
  }, []);

  const openAuthModal = () => {
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    // Navigate back to home page when closing modal to fix URL issue
    if (location.pathname === '/signin' || location.pathname === '/signup') {
      navigate('/');
    }
  };

  return (
    <div className="landing-page">
      <ParticlesBackground />
      <Navigation onOpenAuthModal={openAuthModal} />
      <main>
        <HeroSection />
        <FeaturesSection />
        <TestimonialsSection />
        <CTASection />
      </main>
      <Footer />
      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuthModal} />
    </div>
  );
};

export default LandingPage;
