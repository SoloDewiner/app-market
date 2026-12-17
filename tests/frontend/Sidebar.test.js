import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { AuthProvider } from '../../../context/AuthContext';
import Sidebar from '../Sidebar';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
    li: ({ children, ...props }) => <li {...props}>{children}</li>,
    button: ({ children, ...props }) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }) => <div>{children}</div>,
}));

// Mock react-icons
jest.mock('react-icons/fi', () => ({
  FiHome: () => <div>Home</div>,
  FiUser: () => <div>User</div>,
  FiShoppingCart: () => <div>Cart</div>,
  FiCreditCard: () => <div>Card</div>,
  FiPackage: () => <div>Package</div>,
  FiSettings: () => <div>Settings</div>,
  FiLogOut: () => <div>Logout</div>,
  FiMenu: () => <div>Menu</div>,
  FiX: () => <div>Close</div>,
}));

// Mock the useAuth hook
const mockLogout = jest.fn();

jest.mock('../../../context/AuthContext', () => ({
  ...jest.requireActual('../../../context/AuthContext'),
  useAuth: () => ({
    logout: mockLogout,
  }),
}));

const mockOnTabChange = jest.fn();
const mockOnClose = jest.fn();

const renderSidebar = (props = {}) => {
  const defaultProps = {
    isOpen: true,
    activeTab: 'account',
    onTabChange: mockOnTabChange,
    onClose: mockOnClose,
  };
  
  return render(
    <AuthProvider>
      <Sidebar {...defaultProps} {...props} />
    </AuthProvider>
  );
};

describe('Sidebar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders sidebar with all menu items', () => {
    renderSidebar();
    
    expect(screen.getByText('AppMarket')).toBeInTheDocument();
    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Account')).toBeInTheDocument();
    expect(screen.getByText('Orders')).toBeInTheDocument();
    expect(screen.getByText('Payments')).toBeInTheDocument();
    expect(screen.getByText('Subscriptions')).toBeInTheDocument();
    expect(screen.getByText('Logout')).toBeInTheDocument();
  });

  test('calls onTabChange when menu item is clicked', () => {
    renderSidebar();
    
    const accountItem = screen.getByText('Account');
    fireEvent.click(accountItem);
    
    expect(mockOnTabChange).toHaveBeenCalledWith('account');
  });

  test('shows logout confirmation when logout is clicked', () => {
    renderSidebar();
    
    const logoutItem = screen.getByText('Logout');
    fireEvent.click(logoutItem);
    
    expect(screen.getByText('Are you sure you want to logout?')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(screen.getByText('No')).toBeInTheDocument();
  });

  test('calls logout function when confirmation is clicked', () => {
    renderSidebar();
    
    const logoutItem = screen.getByText('Logout');
    fireEvent.click(logoutItem);
    
    const confirmButton = screen.getByText('Yes');
    fireEvent.click(confirmButton);
    
    expect(mockLogout).toHaveBeenCalled();
  });

  test('cancels logout when cancel is clicked', () => {
    renderSidebar();
    
    const logoutItem = screen.getByText('Logout');
    fireEvent.click(logoutItem);
    
    const cancelButton = screen.getByText('No');
    fireEvent.click(cancelButton);
    
    expect(screen.queryByText('Are you sure you want to logout?')).not.toBeInTheDocument();
    expect(mockLogout).not.toHaveBeenCalled();
  });
});
