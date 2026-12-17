import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import RegisterForm from '../RegisterForm';
import { AuthProvider } from '../../../context/AuthContext';
import { NotificationProvider } from '../../../context/NotificationContext';

// Mock framer-motion to avoid test environment issues
jest.mock('framer-motion');

// Create mock functions
const mockRegister = jest.fn();
const mockOnClose = jest.fn();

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
    register: mockRegister,
  }),
}));

describe('RegisterForm', () => {
  beforeEach(() => {
    mockRegister.mockClear();
    mockOnClose.mockClear();
  });

  test('closes the modal on successful registration', async () => {
    mockRegister.mockResolvedValue({ success: true });

    renderWithProviders(<RegisterForm onClose={mockOnClose} />);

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
    const errorMessage = 'User already exists';
    mockRegister.mockResolvedValue({ success: false, error: errorMessage });

    renderWithProviders(<RegisterForm onClose={mockOnClose} />);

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

  test('shows an error message if passwords do not match', async () => {
    renderWithProviders(<RegisterForm onClose={mockOnClose} />);

    userEvent.type(screen.getByLabelText(/email/i), 'test@example.com');
    userEvent.type(screen.getByLabelText('Password'), 'password123');
    userEvent.type(screen.getByLabelText(/confirm password/i), 'password456');
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
    expect(mockOnClose).not.toHaveBeenCalled();
  });
});
