import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import PlanManagement from '../PlanManagement/PlanManagement';

// Mock fetch
global.fetch = jest.fn();

describe('PlanManagement', () => {
  const mockOnBack = jest.fn();
  const mockProduct = {
    _id: '1',
    name: 'Test Product',
    productId: 'test-product'
  };

  const mockPlans = [
    {
      _id: 'plan1',
      name: 'Basic Plan',
      planId: 'basic-plan',
      pricing: {
        amount: 9.99,
        currency: 'USD',
        billingCycle: 'monthly',
        trialEnabled: true,
        trialDays: 7
      },
      status: 'active',
      isPublic: true,
      isRecommended: false,
      features: [
        { name: 'Feature 1', included: true },
        { name: 'Feature 2', included: true }
      ],
      usageLimits: [
        { type: 'api_calls', value: 1000, unit: 'requests' }
      ],
      analytics: {
        totalSubscriptions: 10,
        totalRevenue: 99.90
      }
    },
    {
      _id: 'plan2',
      name: 'Pro Plan',
      planId: 'pro-plan',
      pricing: {
        amount: 19.99,
        currency: 'USD',
        billingCycle: 'monthly'
      },
      status: 'active',
      isPublic: true,
      isRecommended: true,
      analytics: {
        totalSubscriptions: 25,
        totalRevenue: 499.75
      }
    }
  ];

  const defaultProps = {
    product: mockProduct,
    onBack: mockOnBack
  };

  beforeEach(() => {
    fetch.mockClear();
    mockOnBack.mockClear();
    localStorage.setItem('authToken', 'mock-token');
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders plan management header correctly', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    render(<PlanManagement {...defaultProps} />);
    
    expect(screen.getByText('Plans for Test Product')).toBeInTheDocument();
    expect(screen.getByText('Manage pricing plans and features for your product')).toBeInTheDocument();
    expect(screen.getByText('← Back to Product')).toBeInTheDocument();
    expect(screen.getByText('Create Plan')).toBeInTheDocument();
  });

  it('fetches and displays plans on mount', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/products/1/plans', {
        headers: {
          'Authorization': 'Bearer mock-token',
          'Content-Type': 'application/json'
        }
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Basic Plan')).toBeInTheDocument();
      expect(screen.getByText('Pro Plan')).toBeInTheDocument();
    });
  });

  it('displays plan cards with correct information', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      // Check Basic Plan
      expect(screen.getByText('Basic Plan')).toBeInTheDocument();
      expect(screen.getByText('$9.99/month')).toBeInTheDocument();
      expect(screen.getByText('7 day free trial')).toBeInTheDocument();
      expect(screen.getByText('10 subscribers')).toBeInTheDocument();
      expect(screen.getByText('$100 revenue')).toBeInTheDocument();
      
      // Check Pro Plan (recommended)
      expect(screen.getByText('Pro Plan')).toBeInTheDocument();
      expect(screen.getByText('$19.99/month')).toBeInTheDocument();
      expect(screen.getByText('Recommended')).toBeInTheDocument();
      expect(screen.getByText('25 subscribers')).toBeInTheDocument();
      expect(screen.getByText('$500 revenue')).toBeInTheDocument();
    });
  });

  it('shows empty state when no plans exist', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => []
    });

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      expect(screen.getByText('No plans created yet')).toBeInTheDocument();
      expect(screen.getByText('Create your first pricing plan to start accepting subscriptions for this product.')).toBeInTheDocument();
      expect(screen.getByText('Create Your First Plan')).toBeInTheDocument();
    });
  });

  it('shows loading state while fetching plans', () => {
    fetch.mockImplementationOnce(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(<PlanManagement {...defaultProps} />);
    
    expect(screen.getByText('Loading plans...')).toBeInTheDocument();
  });

  it('handles back button click', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => []
    });

    render(<PlanManagement {...defaultProps} />);
    
    fireEvent.click(screen.getByText('← Back to Product'));
    
    expect(mockOnBack).toHaveBeenCalled();
  });

  it('opens create plan form when create button is clicked', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => []
    });

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      fireEvent.click(screen.getByText('Create Your First Plan'));
    });
    
    expect(screen.getByText('Create New Plan')).toBeInTheDocument();
    expect(screen.getByLabelText(/Plan Name/)).toBeInTheDocument();
  });

  it('opens edit plan form when edit button is clicked', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      const editButtons = screen.getAllByTitle('Edit plan');
      fireEvent.click(editButtons[0]);
    });
    
    expect(screen.getByText('Edit Plan')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Basic Plan')).toBeInTheDocument();
  });

  it('handles plan deletion with confirmation', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    // Mock delete request
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Plan deleted' })
    });

    // Mock window.confirm
    window.confirm = jest.fn(() => true);

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      const deleteButtons = screen.getAllByTitle('Delete plan');
      fireEvent.click(deleteButtons[0]);
    });

    expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to delete the plan "Basic Plan"?');
    
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/products/plans/plan1', {
        method: 'DELETE',
        headers: {
          'Authorization': 'Bearer mock-token',
          'Content-Type': 'application/json'
        }
      });
    });
  });

  it('cancels plan deletion when user declines confirmation', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    // Mock window.confirm to return false
    window.confirm = jest.fn(() => false);

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      const deleteButtons = screen.getAllByTitle('Delete plan');
      fireEvent.click(deleteButtons[0]);
    });

    expect(window.confirm).toHaveBeenCalled();
    
    // Should not make delete request
    expect(fetch).toHaveBeenCalledTimes(1); // Only the initial fetch
  });

  it('handles plan reordering', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    // Mock reorder request
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Plans reordered successfully' })
    });

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      const moveUpButtons = screen.getAllByTitle('Move up');
      fireEvent.click(moveUpButtons[1]); // Move second plan up
    });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/products/1/plans/reorder', {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer mock-token',
          'Content-Type': 'application/json'
        },
        body: expect.stringContaining('planOrders')
      });
    });
  });

  it('disables move up button for first plan', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      const moveUpButtons = screen.getAllByTitle('Move up');
      expect(moveUpButtons[0]).toBeDisabled();
    });
  });

  it('disables move down button for last plan', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockPlans
    });

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      const moveDownButtons = screen.getAllByTitle('Move down');
      expect(moveDownButtons[moveDownButtons.length - 1]).toBeDisabled();
    });
  });

  it('handles API errors gracefully', async () => {
    fetch.mockRejectedValueOnce(new Error('API Error'));
    
    // Mock console.error
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    render(<PlanManagement {...defaultProps} />);
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Error fetching plans:', expect.any(Error));
    });

    consoleSpy.mockRestore();
  });

  describe('PlanForm', () => {
    it('renders create plan form correctly', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      render(<PlanManagement {...defaultProps} />);
      
      await waitFor(() => {
        fireEvent.click(screen.getByText('Create Your First Plan'));
      });
      
      expect(screen.getByText('Create New Plan')).toBeInTheDocument();
      expect(screen.getByLabelText(/Plan Name/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Plan ID/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Price/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Currency/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Billing Cycle/)).toBeInTheDocument();
    });

    it('handles plan form submission', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      // Mock create plan request
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          _id: 'new-plan',
          name: 'New Plan',
          planId: 'new-plan',
          pricing: { amount: 15.99, currency: 'USD', billingCycle: 'monthly' }
        })
      });

      render(<PlanManagement {...defaultProps} />);
      
      await waitFor(() => {
        fireEvent.click(screen.getByText('Create Your First Plan'));
      });
      
      // Fill form
      fireEvent.change(screen.getByLabelText(/Plan Name/), {
        target: { value: 'New Plan' }
      });
      
      fireEvent.change(screen.getByLabelText(/Plan ID/), {
        target: { value: 'new-plan' }
      });
      
      fireEvent.change(screen.getByLabelText(/Price/), {
        target: { value: '15.99' }
      });
      
      // Submit form
      fireEvent.click(screen.getByText('Create Plan'));
      
      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/products/1/plans', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer mock-token',
            'Content-Type': 'application/json'
          },
          body: expect.stringContaining('"name":"New Plan"')
        });
      });
    });

    it('validates required fields in plan form', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      render(<PlanManagement {...defaultProps} />);
      
      await waitFor(() => {
        fireEvent.click(screen.getByText('Create Your First Plan'));
      });
      
      // Try to submit without filling required fields
      fireEvent.click(screen.getByText('Create Plan'));
      
      await waitFor(() => {
        expect(screen.getByText('Name and Plan ID are required')).toBeInTheDocument();
      });
    });

    it('handles plan form cancellation', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      render(<PlanManagement {...defaultProps} />);
      
      await waitFor(() => {
        fireEvent.click(screen.getByText('Create Your First Plan'));
      });
      
      fireEvent.click(screen.getByText('Cancel'));
      
      // Should return to plan list view
      expect(screen.getByText('No plans created yet')).toBeInTheDocument();
    });

    it('shows trial options when enabled', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => []
      });

      render(<PlanManagement {...defaultProps} />);
      
      await waitFor(() => {
        fireEvent.click(screen.getByText('Create Your First Plan'));
      });
      
      // Enable trial
      fireEvent.click(screen.getByLabelText(/Enable free trial/));
      
      expect(screen.getByLabelText(/Trial Days/)).toBeInTheDocument();
    });
  });
});
