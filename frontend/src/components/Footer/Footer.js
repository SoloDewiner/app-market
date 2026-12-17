import React from 'react';
import { motion } from 'framer-motion';
import { FiTwitter, FiFacebook, FiInstagram, FiLinkedin, FiMail, FiPhone, FiMapPin } from 'react-icons/fi';
import './Footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  const socialLinks = [
    { icon: <FiTwitter />, url: '#' },
    { icon: <FiFacebook />, url: '#' },
    { icon: <FiInstagram />, url: '#' },
    { icon: <FiLinkedin />, url: '#' }
  ];
  
  const footerLinks = [
    {
      title: "Product",
      links: [
        { name: "Features", url: "#features" },
        { name: "Pricing", url: "#pricing" },
        { name: "Integrations", url: "#" },
        { name: "Updates", url: "#" }
      ]
    },
    {
      title: "Company",
      links: [
        { name: "About", url: "#" },
        { name: "Blog", url: "#" },
        { name: "Careers", url: "#" },
        { name: "Contact", url: "#contact" }
      ]
    },
    {
      title: "Support",
      links: [
        { name: "Help Center", url: "#" },
        { name: "Community", url: "#" },
        { name: "Status", url: "#" },
        { name: "Terms of Service", url: "#" }
      ]
    }
  ];
  
  return (
    <footer className="footer" id="contact">
      <div className="footer-container">
        <div className="footer-top">
          <motion.div 
            className="footer-brand"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="footer-logo">AppMarket</div>
            <p className="footer-description">
              Your gateway to premium applications and tools for business growth.
            </p>
            <div className="footer-social">
              {socialLinks.map((social, index) => (
                <motion.a 
                  key={index}
                  href={social.url}
                  className="social-icon"
                  whileHover={{ y: -5, scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  {social.icon}
                </motion.a>
              ))}
            </div>
          </motion.div>
          
          <div className="footer-links">
            {footerLinks.map((column, columnIndex) => (
              <motion.div 
                key={columnIndex}
                className="footer-column"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: columnIndex * 0.1 }}
              >
                <h3 className="footer-column-title">{column.title}</h3>
                <ul className="footer-column-links">
                  {column.links.map((link, linkIndex) => (
                    <li key={linkIndex}>
                      <a href={link.url} className="footer-link">{link.name}</a>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
        
        <div className="footer-bottom">
          <div className="footer-contact">
            <motion.div 
              className="contact-item"
              whileHover={{ y: -3 }}
            >
              <FiMail />
              <span>support@appmarket.com</span>
            </motion.div>
            <motion.div 
              className="contact-item"
              whileHover={{ y: -3 }}
            >
              <FiPhone />
              <span>+1 (555) 123-4567</span>
            </motion.div>
            <motion.div 
              className="contact-item"
              whileHover={{ y: -3 }}
            >
              <FiMapPin />
              <span>San Francisco, CA</span>
            </motion.div>
          </div>
          
          <div className="footer-copyright">
            <p>&copy; {currentYear} AppMarket. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
