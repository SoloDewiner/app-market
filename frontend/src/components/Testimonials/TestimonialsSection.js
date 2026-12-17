import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FiStar, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import './TestimonialsSection.css';

const TestimonialsSection = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const testimonials = [
    {
      id: 1,
      name: "Sarah Johnson",
      role: "CEO, TechStart Inc.",
      content: "AppMarket has completely transformed how we manage our business applications. The subscription model saves us thousands annually while providing access to cutting-edge tools.",
      rating: 5,
      avatar: "/api/placeholder/80/80"
    },
    {
      id: 2,
      name: "Michael Chen",
      role: "CTO, Digital Solutions",
      content: "The integration capabilities are outstanding. We've connected all our tools seamlessly, and the performance is consistently reliable. Highly recommended for any growing business.",
      rating: 5,
      avatar: "/api/placeholder/80/80"
    },
    {
      id: 3,
      name: "Emily Rodriguez",
      role: "Product Manager, InnovateCo",
      content: "As a product manager, I appreciate the attention to detail in every app. The user experience is exceptional, and customer support is always responsive and helpful.",
      rating: 4,
      avatar: "/api/placeholder/80/80"
    }
  ];

  const nextTestimonial = () => {
    setCurrentIndex((prevIndex) => (prevIndex === testimonials.length - 1 ? 0 : prevIndex + 1));
  };

  const prevTestimonial = () => {
    setCurrentIndex((prevIndex) => (prevIndex === 0 ? testimonials.length - 1 : prevIndex - 1));
  };

  return (
    <section className="testimonials-section" id="testimonials">
      <div className="testimonials-container">
        <motion.div 
          className="section-header"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="section-title">What Our Clients Say</h2>
          <p className="section-subtitle">Don't just take our word for it - hear from our satisfied customers</p>
        </motion.div>
        
        <div className="testimonials-wrapper">
          <motion.div 
            className="testimonials-slider"
            key={currentIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.5 }}
          >
            <div className="testimonial-card">
              <div className="testimonial-header">
                <div className="testimonial-avatar">
                  <img src={testimonials[currentIndex].avatar} alt={testimonials[currentIndex].name} />
                </div>
                <div className="testimonial-info">
                  <h3 className="testimonial-name">{testimonials[currentIndex].name}</h3>
                  <p className="testimonial-role">{testimonials[currentIndex].role}</p>
                  <div className="testimonial-rating">
                    {[...Array(5)].map((_, i) => (
                      <FiStar 
                        key={i} 
                        className={i < testimonials[currentIndex].rating ? 'filled' : 'empty'} 
                      />
                    ))}
                  </div>
                </div>
              </div>
              <p className="testimonial-content">{testimonials[currentIndex].content}</p>
            </div>
          </motion.div>
          
          <div className="testimonial-controls">
            <motion.button 
              className="control-button prev"
              onClick={prevTestimonial}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <FiChevronLeft />
            </motion.button>
            <motion.button 
              className="control-button next"
              onClick={nextTestimonial}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <FiChevronRight />
            </motion.button>
          </div>
          
          <div className="testimonial-indicators">
            {testimonials.map((_, index) => (
              <button 
                key={index}
                className={`indicator ${index === currentIndex ? 'active' : ''}`}
                onClick={() => setCurrentIndex(index)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
