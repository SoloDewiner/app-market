const React = require('react');

const motion = {
  div: React.forwardRef(({ children, ...props }, ref) => 
    React.createElement('div', { ...props, ref }, children)
  ),
  form: React.forwardRef(({ children, ...props }, ref) => 
    React.createElement('form', { ...props, ref }, children)
  ),
  button: React.forwardRef(({ children, ...props }, ref) => 
    React.createElement('button', { ...props, ref }, children)
  ),
  span: React.forwardRef(({ children, ...props }, ref) => 
    React.createElement('span', { ...props, ref }, children)
  ),
};

const AnimatePresence = ({ children }) => children || null;

module.exports = {
  motion,
  AnimatePresence,
};
