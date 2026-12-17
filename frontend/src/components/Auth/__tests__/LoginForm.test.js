import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../../../context/AuthContext';
import { NotificationProvider } from '../../../context/NotificationContext';
import LoginForm from '../LoginForm';

// Mock the AuthContext's login function
const mockLogin = jest.fn();
const mockOnClose = jest.fn();

const renderWithProviders = (ui) => {
  return render(
    <NotificationProvider>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </NotificationProvider>
  );
};

jest.mock('../../../context/AuthContext', () => ({
  ...jest.requireActual('../../../context/AuthContext'),
  useAuth: () => ({
    login: mockLogin,
  }),
}));

describe('LoginForm', () => {
  beforeEach(() => {
    mockLogin.mockClear();
    mockOnClose.mockClear();
  });

  test('closes the modal on successful login', async () => {
    mockLogin.mockResolvedValue({ success: true });

    renderWithProviders(<LoginForm onClose={mockOnClose} />);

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
    const errorMessage = 'Invalid credentials';
    mockLogin.mockResolvedValue({ success: false, error: errorMessage });

    renderWithProviders(<LoginForm onClose={mockOnClose} />);

    userEvent.type(screen.getByLabelText(/email/i), 'wrong@example.com');
    userEvent.type(screen.getByLabelText(/password/i), 'wrongpassword');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('wrong@example.com', 'wrongpassword');
    });

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
    expect(mockOnClose).not.toHaveBeenCalled();
  });
});
