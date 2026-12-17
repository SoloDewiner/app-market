import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import NotificationDropdown from './NotificationDropdown';

const notifications = [
  { id: 1, type: 'success', title: 'Profile Updated', message: 'Your profile has been updated.', time: '2 mins ago', read: false },
  { id: 2, type: 'error', title: 'Payment Failed', message: 'Your payment failed.', time: '1 hour ago', read: false },
  { id: 3, type: 'info', title: 'New Feature', message: 'Check out our new feature!', time: '5 hours ago', read: true },
];

describe('NotificationDropdown Component', () => {
  const onMarkAllAsRead = jest.fn();
  const onMarkOneAsRead = jest.fn();
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders all notifications', () => {
    render(<NotificationDropdown notifications={notifications} onMarkAllAsRead={onMarkAllAsRead} onMarkOneAsRead={onMarkOneAsRead} onClose={onClose} unreadCount={2} />);
    expect(screen.getByText('Profile Updated')).toBeInTheDocument();
    expect(screen.getByText('Payment Failed')).toBeInTheDocument();
    expect(screen.getByText('New Feature')).toBeInTheDocument();
  });

  test('calls onMarkAllAsRead when the button is clicked', () => {
    render(<NotificationDropdown notifications={notifications} onMarkAllAsRead={onMarkAllAsRead} onMarkOneAsRead={onMarkOneAsRead} onClose={onClose} unreadCount={2} />);
    fireEvent.click(screen.getByText('Mark all as read'));
    expect(onMarkAllAsRead).toHaveBeenCalledTimes(1);
  });

  test('disables \'Mark all as read\' button when there are no unread notifications', () => {
    render(<NotificationDropdown notifications={notifications} onMarkAllAsRead={onMarkAllAsRead} onMarkOneAsRead={onMarkOneAsRead} onClose={onClose} unreadCount={0} />);
    expect(screen.getByText('Mark all as read')).toBeDisabled();
  });

  test('calls onMarkOneAsRead when an individual notification is marked as read', () => {
    render(<NotificationDropdown notifications={notifications} onMarkAllAsRead={onMarkAllAsRead} onMarkOneAsRead={onMarkOneAsRead} onClose={onClose} unreadCount={2} />);
    const markAsReadButtons = screen.getAllByRole('button', { name: /mark as read/i });
    fireEvent.click(markAsReadButtons[0]); // Click the first unread notification's button
    expect(onMarkOneAsRead).toHaveBeenCalledWith(1);
  });

  test('displays a message when there are no notifications', () => {
    render(<NotificationDropdown notifications={[]} onMarkAllAsRead={onMarkAllAsRead} onMarkOneAsRead={onMarkOneAsRead} onClose={onClose} unreadCount={0} />);
    expect(screen.getByText('No new notifications')).toBeInTheDocument();
  });
});
