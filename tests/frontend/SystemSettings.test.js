import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AuthProvider } from '../../../context/AuthContext';
import { NotificationProvider } from '../../../context/NotificationContext';
import SystemSettings from '../SystemSettings';

// Mock fetch API
global.fetch = jest.fn();

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => children,
}));

const renderWithProviders = (ui) => {
  return render(
    <NotificationProvider>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </NotificationProvider>
  );
};

describe('SystemSettings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders system settings page for owner', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        displayNameMaxLength: 50,
        emailMaxLength: 254,
        maxLoginAttempts: 5,
        lockoutDuration: 30,
        sessionTimeout: 60,
        logoutCountdown: 5,
        enableUserRegistration: true,
        requireEmailVerification: true,
        enableAuditLogging: true,
        retentionPeriod: 90,
        enableTwoFactorAuth: true
      }),
    });

    renderWithProviders(<SystemSettings />);

    // Wait for the settings to load
    await waitFor(() => {
      expect(screen.getByText('System Settings')).toBeInTheDocument();
    });

    // Check that all sections are rendered
    expect(screen.getByText('User Data Limits')).toBeInTheDocument();
    expect(screen.getByText('Security Settings')).toBeInTheDocument();
    expect(screen.getByText('User Registration')).toBeInTheDocument();
    expect(screen.getByText('Audit & Logging')).toBeInTheDocument();
  });

  test('shows access restricted message for non-owners', async () => {
    // Mock the AuthContext to return non-owner user
    const originalUseAuth = require('../../../context/AuthContext').useAuth;
    require('../../../context/AuthContext').useAuth = jest.fn(() => ({
      user: { roles: ['user'] },
      canAccessOwnerFeatures: () => false,
    }));

    renderWithProviders(<SystemSettings />);

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.getByText('Only owners can access system settings.')).toBeInTheDocument();

    // Restore original useAuth
    require('../../../context/AuthContext').useAuth = originalUseAuth;
  });

  test('shows discard changes button when settings are modified', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        displayNameMaxLength: 50,
        emailMaxLength: 254,
        maxLoginAttempts: 5,
        lockoutDuration: 30,
        sessionTimeout: 60,
        logoutCountdown: 5,
        enableUserRegistration: true,
        requireEmailVerification: true,
        enableAuditLogging: true,
        retentionPeriod: 90,
        enableTwoFactorAuth: true
      }),
    });

    renderWithProviders(<SystemSettings />);

    // Wait for the settings to load
    await waitFor(() => {
      expect(screen.getByText('System Settings')).toBeInTheDocument();
    });

    // Initially, discard button should not be visible
    expect(screen.queryByText('Discard Changes')).not.toBeInTheDocument();

    // Change a setting
    const displayNameInput = screen.getByLabelText('Display Name Max Length');
    fireEvent.change(displayNameInput, { target: { value: '60' } });

    // Discard button should now be visible
    expect(screen.getByText('Discard Changes')).toBeInTheDocument();
  });

  test('saves settings successfully', async () => {
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          displayNameMaxLength: 50,
          emailMaxLength: 254,
          maxLoginAttempts: 5,
          lockoutDuration: 30,
          sessionTimeout: 60,
          logoutCountdown: 5,
          enableUserRegistration: true,
          requireEmailVerification: true,
          enableAuditLogging: true,
          retentionPeriod: 90,
          enableTwoFactorAuth: true
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ message: 'Settings Saved' })
      });
          retentionPeriod: 90,
          enableTwoFactorAuth: true
        }),
      });

    renderWithProviders(<SystemSettings />);

    // Wait for the settings to load
    await waitFor(() => {
      expect(screen.getByText('System Settings')).toBeInTheDocument();
    });

    // Change a setting
    const displayNameInput = screen.getByLabelText('Display Name Max Length');
    fireEvent.change(displayNameInput, { target: { value: '60' } });

    // Click save button
    const saveButton = screen.getByText('Save Settings');
    fireEvent.click(saveButton);

    // Check that success notification was shown
    await waitFor(() => {
      })
      .mockResolvedValueOnce({
        ok: false,
        json: () => Promise.resolve({
          message: 'Save Failed'
        })
      });

    // Wait for the settings to load
    await waitFor(() => {
      expect(screen.getByText('System Settings')).toBeInTheDocument();
    });

    // Change a setting
    const displayNameInput = screen.getByLabelText('Display Name Max Length');
    fireEvent.change(displayNameInput, { target: { value: '60' } });

    // Click save button
    const saveButton = screen.getByText('Save Settings');
    fireEvent.click(saveButton);

    // Check that error notification was shown
    await waitFor(() => {
      expect(screen.getByText('Save Failed')).toBeInTheDocument();
    });
  });
});
