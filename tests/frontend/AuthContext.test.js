import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AuthProvider, useAuth } from '../AuthContext';
import { NotificationProvider } from '../NotificationContext';

// Mock fetch API
global.fetch = jest.fn();

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

// Test component to use the auth context
const TestComponent = () => {
  const { user, login, register, logout, isAuthenticated } = useAuth();
  
  return (
    <div>
      <div data-testid="auth-status">
        {isAuthenticated() ? 'Authenticated' : 'Not Authenticated'}
      </div>
      <div data-testid="user-email">
        {user ? user.email : 'No User'}
      </div>
      <button data-testid="login-btn" onClick={() => login('test@example.com', 'password')}>
        Login
      </button>
      <button data-testid="register-btn" onClick={() => register('test@example.com', 'password')}>
        Register
      </button>
      <button data-testid="logout-btn" onClick={logout}>
        Logout
      </button>
    </div>
  );
};

const renderWithProviders = (ui) => {
  return render(
    <NotificationProvider>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </NotificationProvider>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    fetch.mockClear();
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
    localStorageMock.removeItem.mockClear();
    localStorageMock.clear.mockClear();
  });

  test('provides initial state', () => {
    renderWithProviders(<TestComponent />);
    
    expect(screen.getByTestId('auth-status')).toHaveTextContent('Not Authenticated');
    expect(screen.getByTestId('user-email')).toHaveTextContent('No User');
  });

  test('handles successful login', async () => {
    const mockResponse = {
      ok: true,
      json: () => Promise.resolve({
        token: 'test-token',
        user: { email: 'test@example.com', roles: ['user'] }
      })
    };
    
    fetch.mockResolvedValueOnce(mockResponse);
    
    renderWithProviders(<TestComponent />);
    
    const loginButton = screen.getByTestId('login-btn');
    loginButton.click();
    
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Authenticated');
      expect(screen.getByTestId('user-email')).toHaveTextContent('test@example.com');
    });
    
    expect(localStorage.setItem).toHaveBeenCalledWith('authToken', 'test-token');
    expect(localStorage.setItem).toHaveBeenCalledWith('user', JSON.stringify({ email: 'test@example.com', roles: ['user'] }));
  });

  test('handles login error', async () => {
    const mockResponse = {
      ok: false,
      json: () => Promise.resolve({
        error: 'Invalid credentials'
      })
    };
    
    fetch.mockResolvedValueOnce(mockResponse);
    
    renderWithProviders(<TestComponent />);
    
    const loginButton = screen.getByTestId('login-btn');
    loginButton.click();
    
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Not Authenticated');
    });
  });

  test('handles successful registration', async () => {
    const mockResponse = {
      ok: true,
      json: () => Promise.resolve({
        token: 'test-token',
        user: { email: 'newuser@example.com', roles: ['user'] }
      })
    };
    
    fetch.mockResolvedValueOnce(mockResponse);
    
    renderWithProviders(<TestComponent />);
    
    const registerButton = screen.getByTestId('register-btn');
    registerButton.click();
    
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Authenticated');
      expect(screen.getByTestId('user-email')).toHaveTextContent('newuser@example.com');
    });
  });

  test('handles logout', async () => {
    // First login
    const mockLoginResponse = {
      ok: true,
      json: () => Promise.resolve({
        token: 'test-token',
        user: { email: 'test@example.com', roles: ['user'] }
      })
    };
    
    fetch.mockResolvedValueOnce(mockLoginResponse);
    
    renderWithProviders(<TestComponent />);
    
    const loginButton = screen.getByTestId('login-btn');
    loginButton.click();
    
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Authenticated');
    });
    
    // Clear the mock calls from login
    localStorageMock.removeItem.mockClear();
    
    // Then logout
    const mockLogoutResponse = {
      ok: true,
      json: () => Promise.resolve({
        message: 'Logout successful'
      })
    };
    
    fetch.mockResolvedValueOnce(mockLogoutResponse);
    
    const logoutButton = screen.getByTestId('logout-btn');
    
    await act(async () => {
      logoutButton.click();
    });
    
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Not Authenticated');
      expect(screen.getByTestId('user-email')).toHaveTextContent('No User');
    });
    
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('authToken');
    expect(localStorageMock.removeItem).toHaveBeenCalledWith('user');
  });
});
