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
  FiEye: () => <div>Eye</div>,
  FiEyeOff: () => <div>EyeOff</div>,
  FiCheck: () => <div>Check</div>,
  FiXCircle: () => <div>XCircle</div>,
  FiRefreshCw: () => <div>Refresh</div>,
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

describe('AccountManagement 2FA', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock validateCurrentToken to resolve immediately
    mockValidateCurrentToken.mockResolvedValue(true);
    // Mock refreshUserData to resolve immediately
    mockRefreshUserData.mockResolvedValue();
  });

  test('shows 2FA disabled status for user without 2FA', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      displayName: 'Test User',
      isActive: true,
      twoFactorEnabled: false,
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
    
    expect(screen.getByText('Two-Factor Authentication')).toBeInTheDocument();
    expect(screen.getByText('Disabled')).toBeInTheDocument();
    expect(screen.getByText('Enable 2FA')).toBeInTheDocument();
  });

  test('shows 2FA enabled status for user with 2FA', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      displayName: 'Test User',
      isActive: true,
      twoFactorEnabled: true,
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
    
    expect(screen.getByText('Two-Factor Authentication')).toBeInTheDocument();
    expect(screen.getByText('Enabled')).toBeInTheDocument();
    expect(screen.getByText('Disable 2FA')).toBeInTheDocument();
    expect(screen.getByText('Your account is protected with two-factor authentication.')).toBeInTheDocument();
  });

  test('shows 2FA setup modal when enabling 2FA', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      displayName: 'Test User',
      isActive: true,
      twoFactorEnabled: false,
    };
    
    // Mock localStorage
    Storage.prototype.getItem = jest.fn((key) => {
      if (key === 'authToken') return 'test-token';
      return null;
    });
    
    // Mock the fetch call for 2FA setup
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          secret: 'TESTSECRET',
          qrCode: 'data:image/png;base64,test'
        })
      })
    );
    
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
    
    // Click enable 2FA button
    const enable2FAButton = screen.getByText('Enable 2FA');
    fireEvent.click(enable2FAButton);
    
    // Wait for modal to appear
    await waitFor(() => {
      expect(screen.getByText('Setup Two-Factor Authentication')).toBeInTheDocument();
    });
    
    // Check that the modal content is displayed
    expect(screen.getByAltText('2FA QR Code')).toBeInTheDocument();
    expect(screen.getByText('TESTSECRET')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('123456')).toBeInTheDocument();
  });

  test('calls disable 2FA API when disabling 2FA', async () => {
    const user = {
      email: 'test@example.com',
      roles: ['user'],
      displayName: 'Test User',
      isActive: true,
      twoFactorEnabled: true,
    };
    
    // Mock localStorage
    Storage.prototype.getItem = jest.fn((key) => {
      if (key === 'authToken') return 'test-token';
      return null;
    });
    
    // Mock the fetch call for 2FA disable
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          message: '2FA disabled successfully'
        })
      })
    );
    
    // Mock refreshUserData
    mockRefreshUserData.mockResolvedValue();
    
    renderWithProviders(<AccountManagement />, {
      authValue: { user, updateProfile: mockUpdateProfile, validateCurrentToken: mockValidateCurrentToken, refreshUserData: mockRefreshUserData }
    });
    
    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.getByText('Password & Security')).toBeInTheDocument();
    });
    
    // Switch to security tab
    const securityTab = screen.getByText('Password & Security');
    fireEvent.click(securityTab);
    
    // Click disable 2FA button
    const disable2FAButton = screen.getByText('Disable 2FA');
    fireEvent.click(disable2FAButton);
    
    // Wait a bit for the API call to be made
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Verify notification was called
    expect(mockAddNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'success',
        title: '2FA Disabled',
        message: 'Two-factor authentication has been disabled'
      })
    );
  });
});
