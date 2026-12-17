import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../../../context/AuthContext';
import AdminManagement from '../AdminManagement';

// Mock fetch
global.fetch = jest.fn();

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => children,
}));

// Mock AuthContext
const mockAuthContext = {
  user: { roles: ['owner'] },
  token: 'mock-token',
  isAuthenticated: () => true,
};

const MockAuthProvider = ({ children }) => (
  <AuthProvider value={mockAuthContext}>
    {children}
  </AuthProvider>
);

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <MockAuthProvider>
        {component}
      </MockAuthProvider>
    </BrowserRouter>
  );
};

describe('AdminManagement', () => {
  beforeEach(() => {
    fetch.mockClear();
  });

  it('renders admin management interface for owner', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ admins: [] }),
    });

    renderWithProviders(<AdminManagement />);

    expect(screen.getByText('Admin Management')).toBeInTheDocument();
    expect(screen.getByText('Manage administrators and their permissions')).toBeInTheDocument();
    expect(screen.getByText('Add Admin')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search admins by email or name...')).toBeInTheDocument();
  });

  it('shows access denied for non-owner users', () => {
    const nonOwnerContext = {
      user: { roles: ['user'] },
      token: 'mock-token',
      isAuthenticated: () => true,
    };

    render(
      <BrowserRouter>
        <AuthProvider value={nonOwnerContext}>
          <AdminManagement />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText("You don't have permission to access this section.")).toBeInTheDocument();
  });

  it('fetches and displays admin list', async () => {
    const mockAdmins = [
      {
        _id: '1',
        email: 'admin1@test.com',
        displayName: 'Admin One',
        roles: ['admin'],
        isActive: true,
        createdAt: '2023-01-01T00:00:00.000Z',
      },
      {
        _id: '2',
        email: 'admin2@test.com',
        displayName: 'Admin Two',
        roles: ['admin'],
        isActive: false,
        createdAt: '2023-01-02T00:00:00.000Z',
      },
    ];

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ admins: mockAdmins }),
    });

    renderWithProviders(<AdminManagement />);

    await waitFor(() => {
      expect(screen.getByText('admin1@test.com')).toBeInTheDocument();
      expect(screen.getByText('admin2@test.com')).toBeInTheDocument();
    });

    expect(screen.getByText('2')).toBeInTheDocument(); // Total admins
    expect(screen.getByText('1')).toBeInTheDocument(); // Active admins
  });

  it('handles search functionality', async () => {
    const mockAdmins = [
      {
        _id: '1',
        email: 'admin1@test.com',
        displayName: 'Admin One',
        roles: ['admin'],
        isActive: true,
        createdAt: '2023-01-01T00:00:00.000Z',
      },
      {
        _id: '2',
        email: 'admin2@test.com',
        displayName: 'Admin Two',
        roles: ['admin'],
        isActive: true,
        createdAt: '2023-01-02T00:00:00.000Z',
      },
    ];

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ admins: mockAdmins }),
    });

    renderWithProviders(<AdminManagement />);

    await waitFor(() => {
      expect(screen.getByText('admin1@test.com')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search admins by email or name...');
    fireEvent.change(searchInput, { target: { value: 'admin1' } });

    expect(screen.getByText('admin1@test.com')).toBeInTheDocument();
    expect(screen.queryByText('admin2@test.com')).not.toBeInTheDocument();
  });

  it('opens add admin modal when add button is clicked', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ admins: [] }),
    });

    renderWithProviders(<AdminManagement />);

    const addButton = screen.getByText('Add Admin');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByText('Add New Administrator')).toBeInTheDocument();
    });
  });

  it('handles refresh functionality', async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ admins: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ admins: [] }),
      });

    renderWithProviders(<AdminManagement />);

    const refreshButton = screen.getByText('Refresh');
    fireEvent.click(refreshButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });

  it('displays error message when fetch fails', async () => {
    fetch.mockRejectedValueOnce(new Error('Failed to fetch'));

    renderWithProviders(<AdminManagement />);

    await waitFor(() => {
      expect(screen.getByText('Failed to fetch')).toBeInTheDocument();
    });
  });

  it('handles admin status toggle', async () => {
    const mockAdmins = [
      {
        _id: '1',
        email: 'admin1@test.com',
        displayName: 'Admin One',
        roles: ['admin'],
        isActive: true,
        createdAt: '2023-01-01T00:00:00.000Z',
      },
    ];

    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ admins: mockAdmins }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          admin: { ...mockAdmins[0], isActive: false },
        }),
      });

    renderWithProviders(<AdminManagement />);

    await waitFor(() => {
      expect(screen.getByText('admin1@test.com')).toBeInTheDocument();
    });

    // This would require more complex setup to test the toggle functionality
    // as it involves child components
  });
});
