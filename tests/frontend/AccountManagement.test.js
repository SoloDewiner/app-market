import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthProvider } from '../../../../context/AuthContext';
import { NotificationProvider } from '../../../../context/NotificationContext';
import AccountManagement from '../AccountManagement';

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
    button: ({ children, ...props }) => <button {...props}>{children}</button>,
    li: ({ children, ...props }) => <li {...props}>{children}</li>,
  },
  AnimatePresence: ({ children }) => <div>{children}</div>,
}));

// Mock react-icons
jest.mock('react-icons/fi', () => ({
  FiUser: () => <div>User</div>,
  FiMail: () => <div>Mail</div>,
  FiLock: () => <div>Lock</div>,
  FiCamera: () => <div>Camera</div>,
  FiSave: () => <div>Save</div>,
  FiX: () => <div>Cancel</div>,
}));

// Mock the useAuth hook
const mockUseAuth = jest.fn();
const mockUpdateProfile = jest.fn();
const mockChangePassword = jest.fn();
const mockRefreshUserData = jest.fn();
const mockValidateCurrentToken = jest.fn();

jest.mock('../../../../context/AuthContext', () => ({
  ...jest.requireActual('../../../../context/AuthContext'),
  useAuth: () => mockUseAuth(),
}));

// Mock the useNotification hook
const mockAddNotification = jest.fn();

jest.mock('../../../../context/NotificationContext', () => ({
  ...jest.requireActual('../../../../context/NotificationContext'),
  useNotification: () => ({
    addNotification: mockAddNotification,
  }),
}));

const renderWithProviders = (ui, { authValue = {} } = {}) => {
  const defaultAuthValue = {
    user: null,
    updateProfile: mockUpdateProfile,
    changePassword: mockChangePassword,
    refreshUserData: mockRefreshUserData,
    validateCurrentToken: mockValidateCurrentToken,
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

describe('AccountManagement', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock validateCurrentToken to resolve immediately
    mockValidateCurrentToken.mockResolvedValue(true);
    // Mock refreshUserData to resolve immediately
    mockRefreshUserData.mockResolvedValue();
  });

  test('renders account management for user', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      displayName: 'Test User',
      isActive: true,
    };
    
    renderWithProviders(<AccountManagement />, {
      authValue: { user, updateProfile: mockUpdateProfile, validateCurrentToken: mockValidateCurrentToken }
    });
    
    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.getByText('Account Management')).toBeInTheDocument();
    });
    
    expect(screen.getByText('Profile Information')).toBeInTheDocument();
    expect(screen.getByText('Password & Security')).toBeInTheDocument();
    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  test('switches between profile and security tabs', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      displayName: 'Test User',
      isActive: true,
    };
    
    renderWithProviders(<AccountManagement />, {
      authValue: { user, updateProfile: mockUpdateProfile, validateCurrentToken: mockValidateCurrentToken }
    });
    
    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.getByText('Profile Information')).toBeInTheDocument();
    });
    
    // Switch to security tab
    const securityTab = screen.getByText('Password & Security');
    fireEvent.click(securityTab);
    
    expect(screen.getByText('Change Password')).toBeInTheDocument();
    expect(screen.getByText('Two-Factor Authentication')).toBeInTheDocument();
  });

  test('enters edit mode for profile', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      displayName: 'Test User',
      isActive: true,
    };
    
    renderWithProviders(<AccountManagement />, {
      authValue: { user, updateProfile: mockUpdateProfile, validateCurrentToken: mockValidateCurrentToken }
    });
    
    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.getByText('Edit Profile')).toBeInTheDocument();
    });
    
    const editButton = screen.getByText('Edit Profile');
    fireEvent.click(editButton);
    
    expect(screen.getByText('Save Changes')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  test('shows validation error for password mismatch', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      displayName: 'Test User',
      isActive: true,
    };
    
    renderWithProviders(<AccountManagement />, {
      authValue: { user, updateProfile: mockUpdateProfile, validateCurrentToken: mockValidateCurrentToken }
    });
    
    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.getByText('Password & Security')).toBeInTheDocument();
    });
    
    // Switch to security tab
    const securityTab = screen.getByText('Password & Security');
    fireEvent.click(securityTab);
    
    // Fill in password fields with mismatched passwords
    const newPasswordInput = screen.getByPlaceholderText('Enter new password');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirm new password');
    
    fireEvent.change(newPasswordInput, { target: { value: 'newpassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'differentpassword' } });
    
    const updatePasswordButton = screen.getByText('Update Password');
    fireEvent.click(updatePasswordButton);
    
    // Verify notification was called with error
    expect(mockAddNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'error',
        title: 'Password Error',
        message: 'New passwords do not match.'
      })
    );
  });
});
