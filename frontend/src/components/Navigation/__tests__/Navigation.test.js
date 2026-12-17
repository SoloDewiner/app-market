import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthProvider } from '../../../context/AuthContext';
import { NotificationProvider } from '../../../context/NotificationContext';
import Navigation from '../Navigation';

// Mock the framer-motion components
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
    nav: ({ children, ...props }) => <nav {...props}>{children}</nav>,
    button: ({ children, ...props }) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }) => <div>{children}</div>,
}));

// Mock the react-icons
jest.mock('react-icons/fi', () => ({
  FiMenu: () => <div>Menu</div>,
  FiX: () => <div>Close</div>,
  FiSun: () => <div>Sun</div>,
  FiMoon: () => <div>Moon</div>,
  FiUser: () => <div>User</div>,
  FiLogOut: () => <div>Logout</div>,
  FiUserProfile: () => <div>Profile</div>, // Add missing mock
}));

// Mock the useAuth hook
const mockLogin = jest.fn();
const mockLogout = jest.fn();
const mockUseAuth = jest.fn();

jest.mock('../../../context/AuthContext', () => ({
  ...jest.requireActual('../../../context/AuthContext'),
  useAuth: () => mockUseAuth(),
}));

const mockOnOpenAuthModal = jest.fn();

const renderWithProviders = (ui, { authValue = {} } = {}) => {
  const defaultAuthValue = {
    user: null,
    login: mockLogin,
    logout: mockLogout,
    isAuthenticated: () => false,
  };
  
  mockUseAuth.mockReturnValue({ ...defaultAuthValue, ...authValue });
  
  return render(
    <NotificationProvider>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </NotificationProvider>
  );
};

describe('Navigation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders navigation for unauthenticated user', () => {
    renderWithProviders(<Navigation onOpenAuthModal={mockOnOpenAuthModal} />);
    
    expect(screen.getByText('AppMarket')).toBeInTheDocument();
    expect(screen.getByText('Sign In')).toBeInTheDocument();
  });

  test('renders navigation for authenticated user', () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      balanceUSD: 123.45
    };
    
    renderWithProviders(
      <Navigation onOpenAuthModal={mockOnOpenAuthModal} />,
      { authValue: { user, isAuthenticated: () => true } }
    );
    
    expect(screen.getByText('T')).toBeInTheDocument(); // First letter of email
    expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Account balance/)).toHaveTextContent('$123.45');
  });

  test('opens auth modal when sign in button is clicked', () => {
    renderWithProviders(<Navigation onOpenAuthModal={mockOnOpenAuthModal} />);
    
    const signInButton = screen.getByText('Sign In');
    fireEvent.click(signInButton);
    
    expect(mockOnOpenAuthModal).toHaveBeenCalledTimes(1);
  });

  test('shows sign out verification when sign out is clicked', () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
    };
    
    renderWithProviders(
      <Navigation onOpenAuthModal={mockOnOpenAuthModal} />,
      { authValue: { user, isAuthenticated: () => true, logout: mockLogout } }
    );
    
    // Click on profile button to open dropdown
    const profileButton = screen.getByText('T');
    fireEvent.click(profileButton);
    
    // Click on sign out button
    const signOutButton = screen.getByText('Sign Out');
    fireEvent.click(signOutButton);
    
    // Check if verification buttons appear
    expect(screen.getByText('Confirm')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  test('calls logout when confirm is clicked', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
    };
    
    renderWithProviders(
      <Navigation onOpenAuthModal={mockOnOpenAuthModal} />,
      { authValue: { user, isAuthenticated: () => true, logout: mockLogout } }
    );
    
    // Click on profile button to open dropdown
    const profileButton = screen.getByText('T');
    fireEvent.click(profileButton);
    
    // Click on sign out button
    const signOutButton = screen.getByText('Sign Out');
    fireEvent.click(signOutButton);
    
    // Click confirm button
    const confirmButton = screen.getByText('Confirm');
    fireEvent.click(confirmButton);
    
    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
  });

  test('does not logout when cancel is clicked', () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
    };
    
    renderWithProviders(
      <Navigation onOpenAuthModal={mockOnOpenAuthModal} />,
      { authValue: { user, isAuthenticated: () => true, logout: mockLogout } }
    );
    
    // Click on profile button to open dropdown
    const profileButton = screen.getByText('T');
    fireEvent.click(profileButton);
    
    // Click on sign out button
    const signOutButton = screen.getByText('Sign Out');
    fireEvent.click(signOutButton);
    
    // Click cancel button
    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);
    
    expect(mockLogout).not.toHaveBeenCalled();
    expect(screen.queryByText('Confirm')).not.toBeInTheDocument();
  });
});
