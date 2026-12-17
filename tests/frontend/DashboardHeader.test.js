import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { AuthProvider } from '../../context/AuthContext';
import { NotificationProvider } from '../../context/NotificationContext';
import DashboardHeader from './DashboardHeader';

const renderWithProviders = (ui) => {
  return render(
    <NotificationProvider>
      <AuthProvider>
        {ui}
      </AuthProvider>
    </NotificationProvider>
  );
};

describe('DashboardHeader Component', () => {
  const onToggleSidebar = jest.fn();
  const user = { email: 'test@example.com', roles: ['user'], balanceUSD: 250.5 };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders the header with user info and controls', () => {
    renderWithProviders(<DashboardHeader user={user} onToggleSidebar={onToggleSidebar} />);
    expect(screen.getByText('AppMarket')).toBeInTheDocument();
    expect(screen.getByLabelText('Toggle theme')).toBeInTheDocument();
    expect(screen.getByLabelText(/Account balance/)).toHaveTextContent('$250.50');
    expect(screen.getByLabelText('User profile')).toBeInTheDocument();
  });

  test('toggles theme when theme button is clicked', () => {
    renderWithProviders(<DashboardHeader user={user} onToggleSidebar={onToggleSidebar} />);
    const themeButton = screen.getByLabelText('Toggle theme');
    const htmlElement = document.documentElement;

    // Initial theme is dark
    expect(htmlElement.getAttribute('data-theme')).toBe('dark');

    // Click to switch to light
    fireEvent.click(themeButton);
    expect(htmlElement.getAttribute('data-theme')).toBe('light');

    // Click to switch back to dark
    fireEvent.click(themeButton);
    expect(htmlElement.getAttribute('data-theme')).toBe('dark');
  });

  test('opens and closes notification dropdown', () => {
    renderWithProviders(<DashboardHeader user={user} onToggleSidebar={onToggleSidebar} />);
    const notificationButton = screen.getByRole('button', { name: /notifications/i });

    // Dropdown is initially closed
    expect(screen.queryByText('Notifications')).not.toBeInTheDocument();

    // Click to open
    fireEvent.click(notificationButton);
    expect(screen.getByText('Notifications')).toBeInTheDocument();

    // Click again to close (or click outside, which is harder to test here)
    fireEvent.click(notificationButton);
    expect(screen.queryByText('Notifications')).not.toBeInTheDocument();
  });

  test('marks all notifications as read', () => {
    renderWithProviders(<DashboardHeader user={user} onToggleSidebar={onToggleSidebar} />);
    const notificationButton = screen.getByRole('button', { name: /notifications/i });
    fireEvent.click(notificationButton);

    const markAllButton = screen.getByText('Mark all as read');
    fireEvent.click(markAllButton);

    // After marking all as read, the unread badge should disappear
    expect(screen.queryByText(/[0-9]/)).not.toBeInTheDocument();
  });
});
