import React from 'react';
import { motion } from 'framer-motion';
import { FiZap, FiShield, FiBarChart2, FiSmartphone, FiCloud, FiLock } from 'react-icons/fi';
import './FeaturesSection.css';

const FeaturesSection = () => {
  const features = [
    {
      id: 1,
      icon: <FiZap />,
      title: "Lightning Fast",
      description: "Experience blazing fast performance with our optimized applications."
    },
    {
      id: 2,
      icon: <FiShield />,
      title: "Secure & Reliable",
      description: "Enterprise-grade security to keep your data safe and protected."
    },
    {
      id: 3,
      icon: <FiBarChart2 />,
      title: "Advanced Analytics",
      description: "Gain valuable insights with our powerful analytics tools."
    },
    {
      id: 4,
      icon: <FiSmartphone />,
      title: "Mobile Optimized",
      description: "Access your apps seamlessly across all devices."
    },
    {
      id: 5,
      icon: <FiCloud />,
      title: "Cloud Integration",
      description: "Seamless integration with popular cloud services."
    },
    {
      id: 6,
      icon: <FiLock />,
      title: "Privacy Focused",
      description: "Your privacy is our priority. We never sell your data."
    }
  ];

  return (
    <section className="features-section" id="features">
      <div className="features-container">
        <motion.div 
          className="section-header"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="section-title">Amazing Features</h2>
          <p className="section-subtitle">Everything you need to boost your productivity and grow your business</p>
        </motion.div>
        
        <div className="features-grid">
          {features.map((feature, index) => (
            <motion.div 
              key={feature.id}
              className="feature-card"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{ y: -10, transition: { duration: 0.3 } }}
            >
              <div className="feature-icon">
                {feature.icon}
              </div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-description">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
