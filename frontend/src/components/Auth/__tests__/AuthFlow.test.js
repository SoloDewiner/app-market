import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import AuthModal from '../AuthModal';
import { AuthProvider } from '../../../context/AuthContext';
import { NotificationProvider } from '../../../context/NotificationContext';

// Mock fetch globally
global.fetch = jest.fn();

// Create mock functions
const mockLogin = jest.fn();
const mockRegister = jest.fn();
const mockLogout = jest.fn();

const renderWithProviders = (ui) => {
  return render(
    <BrowserRouter>
      <NotificationProvider>
        <AuthProvider>
          {ui}
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
};

jest.mock('../../../context/AuthContext', () => ({
  ...jest.requireActual('../../../context/AuthContext'),
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    logout: mockLogout,
    user: null,
    token: null
  }),
}));

describe('Authentication Flow', () => {
  beforeEach(() => {
    mockLogin.mockClear();
    mockRegister.mockClear();
    mockLogout.mockClear();
  });

  test('renders AuthModal with LoginForm by default', () => {
    renderWithProviders(<AuthModal isOpen={true} onClose={jest.fn()} />);
    
    expect(screen.getByText('Welcome Back')).toBeInTheDocument();
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  test('switches to RegisterForm when Sign Up link is clicked', () => {
    renderWithProviders(<AuthModal isOpen={true} onClose={jest.fn()} />);
    
    // Initially shows LoginForm
    expect(screen.getByText('Welcome Back')).toBeInTheDocument();
    
    // Click Sign Up link
    fireEvent.click(screen.getByText('Sign Up'));
    
    // Should now show RegisterForm
    expect(screen.getByText('Create Account')).toBeInTheDocument();
    expect(screen.getByText('Sign up for a new account')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument();
  });

  test('switches back to LoginForm when Sign In link is clicked', () => {
    renderWithProviders(<AuthModal isOpen={true} onClose={jest.fn()} />);
    
    // Switch to RegisterForm
    fireEvent.click(screen.getByText('Sign Up'));
    expect(screen.getByText('Create Account')).toBeInTheDocument();
    
    // Click Sign In link
    fireEvent.click(screen.getByText('Sign In'));
    
    // Should now show LoginForm
    expect(screen.getByText('Welcome Back')).toBeInTheDocument();
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
  });

  test('closes the modal on successful login', async () => {
    const mockOnClose = jest.fn();
    mockLogin.mockResolvedValue({ success: true });

    renderWithProviders(<AuthModal isOpen={true} onClose={mockOnClose} />);

    userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
    userEvent.type(screen.getByLabelText(/password/i), 'password123');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
    });

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  test('shows an error message on failed login', async () => {
    const mockOnClose = jest.fn();
    const errorMessage = 'Invalid credentials';
    mockLogin.mockResolvedValue({ success: false, error: errorMessage });

    renderWithProviders(<AuthModal isOpen={true} onClose={mockOnClose} />);

    userEvent.type(screen.getByLabelText(/email/i), 'wrong@example.com');
    userEvent.type(screen.getByLabelText(/password/i), 'wrongpassword');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('wrong@example.com', 'wrongpassword');
    });

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  test('closes the modal on successful registration', async () => {
    const mockOnClose = jest.fn();
    mockRegister.mockResolvedValue({ success: true });

    renderWithProviders(<AuthModal isOpen={true} onClose={mockOnClose} />);
    
    // Switch to RegisterForm
    fireEvent.click(screen.getByText('Sign Up'));

    userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
    userEvent.type(screen.getByLabelText('Password'), 'password123');
    userEvent.type(screen.getByLabelText(/confirm password/i), 'password123');
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith('test@example.com', 'password123');
    });

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  test('shows an error message on failed registration', async () => {
    const mockOnClose = jest.fn();
    const errorMessage = 'User already exists';
    mockRegister.mockResolvedValue({ success: false, error: errorMessage });

    renderWithProviders(<AuthModal isOpen={true} onClose={mockOnClose} />);
    
    // Switch to RegisterForm
    fireEvent.click(screen.getByText('Sign Up'));

    userEvent.type(screen.getByLabelText(/email/i), 'existing@example.com');
    userEvent.type(screen.getByLabelText('Password'), 'password123');
    userEvent.type(screen.getByLabelText(/confirm password/i), 'password123');
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith('existing@example.com', 'password123');
    });

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  test('shows an error message if passwords do not match during registration', async () => {
    const mockOnClose = jest.fn();
    renderWithProviders(<AuthModal isOpen={true} onClose={mockOnClose} />);
    
    // Switch to RegisterForm
    fireEvent.click(screen.getByText('Sign Up'));

    userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
    userEvent.type(screen.getByLabelText('Password'), 'password123');
    userEvent.type(screen.getByLabelText(/confirm password/i), 'password456');
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
    expect(mockOnClose).not.toHaveBeenCalled();
  });
});
