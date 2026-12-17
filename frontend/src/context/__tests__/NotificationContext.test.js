import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { NotificationProvider, useNotification } from '../NotificationContext';

// Test component to use the notification context
const TestComponent = () => {
  const { notifications, addNotification, removeNotification, clearNotifications } = useNotification();
  
  return (
    <div>
      <div data-testid="notification-count">
        {notifications.length}
      </div>
      <button 
        data-testid="add-notification" 
        onClick={() => addNotification({
          type: 'success',
          title: 'Test Notification',
          message: 'This is a test notification'
        })}
      >
        Add Notification
      </button>
      <button 
        data-testid="clear-notifications" 
        onClick={clearNotifications}
      >
        Clear Notifications
      </button>
      {notifications.map(notification => (
        <div key={notification.id} data-testid={`notification-${notification.id}`}>
          <span data-testid={`notification-title-${notification.id}`}>
            {notification.title}
          </span>
          <button 
            data-testid={`remove-notification-${notification.id}`}
            onClick={() => removeNotification(notification.id)}
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  );
};

describe('NotificationContext', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('provides initial state with no notifications', () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );
    
    expect(screen.getByTestId('notification-count')).toHaveTextContent('0');
  });

  test('adds a notification', () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );
    
    const addButton = screen.getByTestId('add-notification');
    addButton.click();
    
    expect(screen.getByTestId('notification-count')).toHaveTextContent('1');
    expect(screen.getByText('Test Notification')).toBeInTheDocument();
  });

  test('removes a notification', () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );
    
    // Add a notification
    const addButton = screen.getByTestId('add-notification');
    addButton.click();
    
    // Get the notification id
    const notificationElement = screen.getByText('Test Notification');
    const notificationId = notificationElement.closest('[data-testid^="notification-"]').dataset.testid.split('-')[1];
    
    // Remove the notification
    const removeButton = screen.getByTestId(`remove-notification-${notificationId}`);
    removeButton.click();
    
    expect(screen.getByTestId('notification-count')).toHaveTextContent('0');
  });

  test('clears all notifications', () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );
    
    // Add two notifications
    const addButton = screen.getByTestId('add-notification');
    addButton.click();
    addButton.click();
    
    expect(screen.getByTestId('notification-count')).toHaveTextContent('2');
    
    // Clear all notifications
    const clearButton = screen.getByTestId('clear-notifications');
    clearButton.click();
    
    expect(screen.getByTestId('notification-count')).toHaveTextContent('0');
  });

  test('automatically removes notification after 5 seconds', () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>
    );
    
    // Add a notification
    const addButton = screen.getByTestId('add-notification');
    addButton.click();
    
    expect(screen.getByTestId('notification-count')).toHaveTextContent('1');
    
    // Fast forward time by 5 seconds
    jest.advanceTimersByTime(5000);
    
    // Wait for the notification to be removed
    waitFor(() => {
      expect(screen.getByTestId('notification-count')).toHaveTextContent('0');
    });
  });

  test('does not auto-remove notification when autoDismiss is false', () => {
    const TestComponentWithNoAutoDismiss = () => {
      const { notifications, addNotification } = useNotification();
      
      return (
        <div>
          <div data-testid="notification-count">
            {notifications.length}
          </div>
          <button 
            data-testid="add-notification" 
            onClick={() => addNotification({
              type: 'success',
              title: 'Test Notification',
              message: 'This is a test notification',
              autoDismiss: false
            })}
          >
            Add Notification
          </button>
          {notifications.map(notification => (
            <div key={notification.id} data-testid={`notification-${notification.id}`}>
              <span data-testid={`notification-title-${notification.id}`}>
                {notification.title}
              </span>
            </div>
          ))}
        </div>
      );
    };
    
    render(
      <NotificationProvider>
        <TestComponentWithNoAutoDismiss />
      </NotificationProvider>
    );
    
    // Add a notification with autoDismiss false
    const addButton = screen.getByTestId('add-notification');
    addButton.click();
    
    expect(screen.getByTestId('notification-count')).toHaveTextContent('1');
    
    // Fast forward time by 5 seconds
    jest.advanceTimersByTime(5000);
    
    // Notification should still be there
    expect(screen.getByTestId('notification-count')).toHaveTextContent('1');
  });
});
