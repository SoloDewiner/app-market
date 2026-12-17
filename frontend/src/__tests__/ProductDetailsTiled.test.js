import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProductDetailsTiled from '../components/Dashboard/ProductManagement/ProductDetails/ProductDetailsTiled';

// Mock fetch
global.fetch = jest.fn();

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

describe('ProductDetailsTiled Component', () => {
  const mockProduct = {
    _id: 'test-product-id',
    name: 'Test Product',
    username: 'test-product',
    description: 'A comprehensive test product for testing purposes',
    productType: 'application',
    status: 'active',
    isPublic: true,
    category: 'Testing',
    tags: ['test', 'application', 'demo'],
    pricingModel: 'subscription',
    icon: 'https://example.com/icon.png',
    deliveryConfig: {
      downloadUrl: 'https://example.com/download',
      version: '1.0.0',
      platform: ['windows', 'mac', 'linux'],
      fileSize: '150MB',
      requirements: 'Node.js 16+, 4GB RAM'
    },
    usageLimits: {
      enabled: true,
      resetPeriod: 'monthly',
      limits: [
        { name: 'API Calls', value: 1000, unit: 'requests' },
        { name: 'Storage', value: 5, unit: 'GB' }
      ]
    },
    integrationSettings: {
      authenticationMethod: 'token',
      tokenExpirationDays: 30,
      allowMultipleSessions: true,
      webhookUrl: 'https://example.com/webhook'
    },
    seoSettings: {
      metaTitle: 'Test Product - Amazing Software',
      metaDescription: 'The best test product for all your testing needs',
      keywords: ['test', 'product', 'software']
    },
    createdAt: '2023-01-01T00:00:00.000Z',
    updatedAt: '2023-01-15T00:00:00.000Z'
  };

  const mockAnalytics = {
    summary: {
      totalSubscriptions: 150,
      activeSubscriptions: 120,
      totalRevenue: 15000,
      monthlyRecurringRevenue: 1200,
      churnRate: 5.2,
      averageRevenuePerUser: 125
    },
    chartData: {
      subscriptions: [
        { date: '2023-01-01', value: 100 },
        { date: '2023-01-02', value: 110 },
        { date: '2023-01-03', value: 120 }
      ],
      revenue: [
        { date: '2023-01-01', value: 10000 },
        { date: '2023-01-02', value: 12000 },
        { date: '2023-01-03', value: 15000 }
      ]
    }
  };

  const mockPlans = [
    {
      _id: 'plan-1',
      name: 'Basic Plan',
      description: 'Perfect for getting started',
      pricing: { price: 9.99, currency: 'USD', period: 'monthly' },
      features: ['Feature 1', 'Feature 2', 'Feature 3'],
      status: 'active',
      recommended: false
    },
    {
      _id: 'plan-2',
      name: 'Pro Plan',
      description: 'For professional users',
      pricing: { price: 29.99, currency: 'USD', period: 'monthly' },
      features: ['All Basic features', 'Feature 4', 'Feature 5', 'Priority Support'],
      status: 'active',
      recommended: true
    }
  ];

  const defaultProps = {
    product: mockProduct,
    onEdit: jest.fn(),
    onManagePlans: jest.fn()
  };

  beforeEach(() => {
    fetch.mockClear();
    localStorageMock.getItem.mockReturnValue('fake-token');
    
    // Mock analytics API call
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockAnalytics
    });
    
    // Mock plans API call
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ plans: mockPlans })
    });
  });

  describe('Component Rendering', () => {
    it('renders all main tiles', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Product Analytics')).toBeInTheDocument();
        expect(screen.getByText('Product Information')).toBeInTheDocument();
        expect(screen.getByText('Delivery Configuration')).toBeInTheDocument();
        expect(screen.getByText('Integration & SEO')).toBeInTheDocument();
        expect(screen.getByText('Product Plans')).toBeInTheDocument();
        expect(screen.getByText('Tags & Usage Limits')).toBeInTheDocument();
      });
    });

    it('displays product information correctly', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Product')).toBeInTheDocument();
        expect(screen.getByText('test-product')).toBeInTheDocument();
        expect(screen.getByText('A comprehensive test product for testing purposes')).toBeInTheDocument();
        expect(screen.getByText('application')).toBeInTheDocument();
        expect(screen.getByText('active')).toBeInTheDocument();
        expect(screen.getByText('Testing')).toBeInTheDocument();
      });
    });

    it('displays analytics data correctly', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('150')).toBeInTheDocument(); // Total subscriptions
        expect(screen.getByText('120')).toBeInTheDocument(); // Active subscriptions
        expect(screen.getByText('$15,000')).toBeInTheDocument(); // Total revenue
        expect(screen.getByText('$1,200')).toBeInTheDocument(); // MRR
      });
    });

    it('displays delivery configuration', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('1.0.0')).toBeInTheDocument();
        expect(screen.getByText('150MB')).toBeInTheDocument();
        expect(screen.getByText('Node.js 16+, 4GB RAM')).toBeInTheDocument();
        expect(screen.getByText('windows, mac, linux')).toBeInTheDocument();
      });
    });

    it('displays integration settings', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('token')).toBeInTheDocument();
        expect(screen.getByText('30 days')).toBeInTheDocument();
        expect(screen.getByText('Yes')).toBeInTheDocument(); // Multiple sessions
      });
    });

    it('displays SEO settings', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Product - Amazing Software')).toBeInTheDocument();
        expect(screen.getByText('The best test product for all your testing needs')).toBeInTheDocument();
        expect(screen.getByText('test, product, software')).toBeInTheDocument();
      });
    });

    it('displays product plans', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Basic Plan')).toBeInTheDocument();
        expect(screen.getByText('Pro Plan')).toBeInTheDocument();
        expect(screen.getByText('$9.99/monthly')).toBeInTheDocument();
        expect(screen.getByText('$29.99/monthly')).toBeInTheDocument();
        expect(screen.getByText('Recommended')).toBeInTheDocument();
      });
    });

    it('displays tags and usage limits', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('test')).toBeInTheDocument();
        expect(screen.getByText('application')).toBeInTheDocument();
        expect(screen.getByText('demo')).toBeInTheDocument();
        expect(screen.getByText('API Calls: 1000 requests')).toBeInTheDocument();
        expect(screen.getByText('Storage: 5 GB')).toBeInTheDocument();
      });
    });
  });

  describe('Interactive Elements', () => {
    it('calls onEdit when edit button is clicked', async () => {
      const onEdit = jest.fn();
      render(<ProductDetailsTiled {...defaultProps} onEdit={onEdit} />);

      await waitFor(() => {
        const editButton = screen.getByText('Edit Product');
        fireEvent.click(editButton);
      });

      expect(onEdit).toHaveBeenCalledWith(mockProduct);
    });

    it('calls onManagePlans when manage plans button is clicked', async () => {
      const onManagePlans = jest.fn();
      render(<ProductDetailsTiled {...defaultProps} onManagePlans={onManagePlans} />);

      await waitFor(() => {
        const managePlansButton = screen.getByText('Manage Plans');
        fireEvent.click(managePlansButton);
      });

      expect(onManagePlans).toHaveBeenCalledWith(mockProduct);
    });

    it('handles tile expansion/collapse', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        const analyticsHeader = screen.getByText('Product Analytics');
        fireEvent.click(analyticsHeader);
      });

      // Check if tile content is hidden/shown
      const analyticsContent = screen.getByTestId('analytics-content');
      expect(analyticsContent).toHaveClass('collapsed');
    });
  });

  describe('Loading States', () => {
    it('shows loading state for analytics', () => {
      fetch.mockImplementationOnce(() => new Promise(() => {})); // Never resolves

      render(<ProductDetailsTiled {...defaultProps} />);

      expect(screen.getByText('Loading analytics...')).toBeInTheDocument();
    });

    it('shows loading state for plans', () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockAnalytics
      });
      fetch.mockImplementationOnce(() => new Promise(() => {})); // Never resolves

      render(<ProductDetailsTiled {...defaultProps} />);

      expect(screen.getByText('Loading plans...')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('handles analytics API errors', async () => {
      fetch.mockRejectedValueOnce(new Error('Analytics API Error'));
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ plans: mockPlans })
      });

      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Error loading analytics')).toBeInTheDocument();
      });
    });

    it('handles plans API errors', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockAnalytics
      });
      fetch.mockRejectedValueOnce(new Error('Plans API Error'));

      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Error loading plans')).toBeInTheDocument();
      });
    });

    it('handles missing product data gracefully', () => {
      render(<ProductDetailsTiled {...defaultProps} product={null} />);

      expect(screen.getByText('Product not found')).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('adapts grid layout for mobile', async () => {
      // Mock window.innerWidth
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        const tilesGrid = screen.getByTestId('tiles-grid');
        expect(tilesGrid).toHaveClass('mobile-grid');
      });
    });

    it('uses desktop layout for larger screens', async () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1200,
      });

      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        const tilesGrid = screen.getByTestId('tiles-grid');
        expect(tilesGrid).toHaveClass('desktop-grid');
      });
    });
  });

  describe('Data Formatting', () => {
    it('formats currency correctly', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('$15,000')).toBeInTheDocument();
        expect(screen.getByText('$1,200')).toBeInTheDocument();
      });
    });

    it('formats dates correctly', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Jan 1, 2023')).toBeInTheDocument(); // Created date
        expect(screen.getByText('Jan 15, 2023')).toBeInTheDocument(); // Updated date
      });
    });

    it('formats arrays as comma-separated strings', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('windows, mac, linux')).toBeInTheDocument();
        expect(screen.getByText('test, product, software')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByLabelText('Product Analytics')).toBeInTheDocument();
        expect(screen.getByLabelText('Product Information')).toBeInTheDocument();
        expect(screen.getByLabelText('Edit Product')).toBeInTheDocument();
        expect(screen.getByLabelText('Manage Plans')).toBeInTheDocument();
      });
    });

    it('supports keyboard navigation', async () => {
      render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        const editButton = screen.getByText('Edit Product');
        editButton.focus();
        expect(editButton).toHaveFocus();
      });
    });
  });

  describe('Performance', () => {
    it('memoizes expensive calculations', async () => {
      const { rerender } = render(<ProductDetailsTiled {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Test Product')).toBeInTheDocument();
      });

      // Rerender with same props
      rerender(<ProductDetailsTiled {...defaultProps} />);

      // Should not make additional API calls
      expect(fetch).toHaveBeenCalledTimes(2); // Only initial calls
    });
  });
});
