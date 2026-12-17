import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import ProtectedRoute from '../ProtectedRoute';

// Mock the useAuth hook
const mockUseAuth = jest.fn();
jest.mock('../../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock the useNotification hook
const mockAddNotification = jest.fn();
jest.mock('../../../context/NotificationContext', () => ({
  useNotification: () => ({
    addNotification: mockAddNotification,
  }),
}));

// Mock react-router-dom Navigate to avoid infinite loops
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  Navigate: ({ to, state }) => <div data-testid="navigate" data-to={to} data-state={JSON.stringify(state)} />,
  useLocation: () => ({ pathname: '/protected' }),
}));

const TestComponent = () => <div data-testid="protected-content">Protected Content</div>;

const renderWithRouter = (ui, { initialEntries = ['/protected'] } = {}) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      {ui}
    </MemoryRouter>
  );
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockUseAuth.mockClear();
    mockAddNotification.mockClear();
  });

  test('renders children when user is authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: { email: 'test@example.com', roles: ['user'] },
      isAuthenticated: () => true,
    });

    renderWithRouter(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  test('redirects to home when user is not authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: () => false,
    });

    renderWithRouter(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>
    );

    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', '/');
    expect(mockAddNotification).toHaveBeenCalledWith({
      type: 'warning',
      title: 'Session Expired',
      message: 'Your session has expired. Please log in again to continue.',
      duration: 5000
    });
  });

  test('allows admin access when user has admin role and adminActive is true', () => {
    mockUseAuth.mockReturnValue({
      user: { 
        email: 'admin@example.com', 
        roles: ['user', 'admin'],
        adminActive: true
      },
      isAuthenticated: () => true,
    });

    renderWithRouter(
      <ProtectedRoute requireAdmin={true}>
        <TestComponent />
      </ProtectedRoute>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  test('denies admin access when user has admin role but adminActive is false', () => {
    mockUseAuth.mockReturnValue({
      user: { 
        email: 'admin@example.com', 
        roles: ['user', 'admin'],
        adminActive: false
      },
      isAuthenticated: () => true,
    });

    renderWithRouter(
      <ProtectedRoute requireAdmin={true}>
        <TestComponent />
      </ProtectedRoute>
    );

    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', '/');
    expect(mockAddNotification).toHaveBeenCalledWith({
      type: 'error',
      title: 'Access Denied',
      message: 'You do not have permission to access this page.',
      duration: 5000
    });
  });

  test('allows owner access regardless of adminActive status', () => {
    mockUseAuth.mockReturnValue({
      user: { 
        email: 'owner@example.com', 
        roles: ['owner'],
        adminActive: false
      },
      isAuthenticated: () => true,
    });

    renderWithRouter(
      <ProtectedRoute requireAdmin={true}>
        <TestComponent />
      </ProtectedRoute>
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
  });

  test('denies admin access when user has no admin role', () => {
    mockUseAuth.mockReturnValue({
      user: { 
        email: 'user@example.com', 
        roles: ['user']
      },
      isAuthenticated: () => true,
    });

    renderWithRouter(
      <ProtectedRoute requireAdmin={true}>
        <TestComponent />
      </ProtectedRoute>
    );

    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', '/');
    expect(mockAddNotification).toHaveBeenCalledWith({
      type: 'error',
      title: 'Access Denied',
      message: 'You do not have permission to access this page.',
      duration: 5000
    });
  });
});
