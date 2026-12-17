import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import ProductManagement from '../components/Dashboard/ProductManagement/ProductManagement';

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

// Mock react-router-dom hooks
const mockNavigate = jest.fn();
const mockUseParams = jest.fn();
const mockUseLocation = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useParams: () => mockUseParams(),
  useLocation: () => mockUseLocation(),
  Routes: ({ children }) => children,
  Route: ({ element }) => element,
}));

describe('ProductManagement Component', () => {
  const mockProducts = [
    {
      _id: '1',
      name: 'Test Product 1',
      username: 'test-product-1',
      description: 'Test description 1',
      productType: 'application',
      status: 'active',
      isPublic: true,
      category: 'Testing',
      tags: ['test'],
      pricingModel: 'subscription',
      createdAt: '2023-01-01T00:00:00.000Z',
      updatedAt: '2023-01-01T00:00:00.000Z'
    },
    {
      _id: '2',
      name: 'Test Product 2',
      username: 'test-product-2',
      description: 'Test description 2',
      productType: 'service',
      status: 'draft',
      isPublic: false,
      category: 'Development',
      tags: ['dev'],
      pricingModel: 'one-time',
      createdAt: '2023-01-02T00:00:00.000Z',
      updatedAt: '2023-01-02T00:00:00.000Z'
    }
  ];

  beforeEach(() => {
    fetch.mockClear();
    mockNavigate.mockClear();
    localStorageMock.getItem.mockReturnValue('fake-token');
    mockUseParams.mockReturnValue({ productId: 'test-product-id' });
    mockUseLocation.mockReturnValue({ pathname: '/product-management' });
  });

  const renderWithRouter = (component, initialEntries = ['/product-management']) => {
    return render(
      <MemoryRouter initialEntries={initialEntries}>
        {component}
      </MemoryRouter>
    );
  };

  describe('Product List View', () => {
    beforeEach(() => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ products: mockProducts, total: 2 })
      });
    });

    it('renders product list correctly', async () => {
      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        expect(screen.getByText('Test Product 1')).toBeInTheDocument();
        expect(screen.getByText('Test Product 2')).toBeInTheDocument();
      });

      expect(screen.getByText('application')).toBeInTheDocument();
      expect(screen.getByText('service')).toBeInTheDocument();
    });

    it('displays create new product button', async () => {
      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        expect(screen.getByText('Create New Product')).toBeInTheDocument();
      });
    });

    it('handles search functionality', async () => {
      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const searchInput = screen.getByPlaceholderText(/search products/i);
        expect(searchInput).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText(/search products/i);
      fireEvent.change(searchInput, { target: { value: 'Test Product 1' } });

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining('search=Test%20Product%201'),
          expect.any(Object)
        );
      });
    });

    it('handles filter functionality', async () => {
      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const statusFilter = screen.getByDisplayValue('all');
        expect(statusFilter).toBeInTheDocument();
      });

      const statusFilter = screen.getByDisplayValue('all');
      fireEvent.change(statusFilter, { target: { value: 'active' } });

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining('status=active'),
          expect.any(Object)
        );
      });
    });

    it('navigates to create new product', async () => {
      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const createButton = screen.getByText('Create New Product');
        fireEvent.click(createButton);
      });

      expect(mockNavigate).toHaveBeenCalledWith('new');
    });

    it('navigates to product details', async () => {
      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const viewButton = screen.getAllByText('View')[0];
        fireEvent.click(viewButton);
      });

      expect(mockNavigate).toHaveBeenCalledWith('view/1');
    });

    it('navigates to edit product', async () => {
      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const editButton = screen.getAllByText('Edit')[0];
        fireEvent.click(editButton);
      });

      expect(mockNavigate).toHaveBeenCalledWith('edit/1');
    });

    it('navigates to manage plans', async () => {
      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const plansButton = screen.getAllByText('Plans')[0];
        fireEvent.click(plansButton);
      });

      expect(mockNavigate).toHaveBeenCalledWith('plans/1');
    });
  });

  describe('Product Creation View', () => {
    it('renders product form for new product', async () => {
      renderWithRouter(<ProductManagement />, ['/product-management/new']);

      await waitFor(() => {
        expect(screen.getByText('Create New Product')).toBeInTheDocument();
      });
    });

    it('handles back navigation from create form', async () => {
      renderWithRouter(<ProductManagement />, ['/product-management/new']);

      await waitFor(() => {
        const backButton = screen.getByText('Back to Products');
        fireEvent.click(backButton);
      });

      expect(mockNavigate).toHaveBeenCalledWith('/product-management');
    });
  });

  describe('Product Edit View', () => {
    beforeEach(() => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockProducts[0]
      });
    });

    it('renders product form for editing', async () => {
      renderWithRouter(<ProductManagement />, ['/product-management/edit/1']);

      await waitFor(() => {
        expect(screen.getByText('Edit Product')).toBeInTheDocument();
      });
    });

    it('loads product data for editing', async () => {
      renderWithRouter(<ProductManagement />, ['/product-management/edit/1']);

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith(
          '/api/products/1',
          expect.objectContaining({
            headers: expect.objectContaining({
              'Authorization': 'Bearer fake-token'
            })
          })
        );
      });
    });
  });

  describe('Product Details View', () => {
    beforeEach(() => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockProducts[0]
      });
    });

    it('renders product details', async () => {
      renderWithRouter(<ProductManagement />, ['/product-management/view/1']);

      await waitFor(() => {
        expect(screen.getByText('Product Details')).toBeInTheDocument();
      });
    });

    it('loads product data for viewing', async () => {
      renderWithRouter(<ProductManagement />, ['/product-management/view/1']);

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith(
          '/api/products/1',
          expect.objectContaining({
            headers: expect.objectContaining({
              'Authorization': 'Bearer fake-token'
            })
          })
        );
      });
    });
  });

  describe('Product Plans Management', () => {
    beforeEach(() => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockProducts[0]
      });
    });

    it('renders product plans management', async () => {
      renderWithRouter(<ProductManagement />, ['/product-management/plans/1']);

      await waitFor(() => {
        expect(screen.getByText('Product Plans')).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('handles API errors gracefully', async () => {
      fetch.mockRejectedValueOnce(new Error('API Error'));

      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        expect(screen.getByText(/error loading products/i)).toBeInTheDocument();
      });
    });

    it('handles network errors', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Server Error' })
      });

      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        expect(screen.getByText(/error loading products/i)).toBeInTheDocument();
      });
    });

    it('handles unauthorized access', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Unauthorized' })
      });

      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        expect(screen.getByText(/unauthorized/i)).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('shows loading state while fetching products', () => {
      fetch.mockImplementationOnce(() => new Promise(() => {})); // Never resolves

      renderWithRouter(<ProductManagement />);

      expect(screen.getByText(/loading/i)).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('adapts to mobile view', async () => {
      // Mock window.innerWidth
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const container = screen.getByTestId('product-management-container');
        expect(container).toHaveClass('mobile-view');
      });
    });
  });

  describe('Pagination', () => {
    it('handles pagination correctly', async () => {
      const paginatedResponse = {
        products: mockProducts,
        total: 20,
        page: 1,
        totalPages: 2
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => paginatedResponse
      });

      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        expect(screen.getByText('Next')).toBeInTheDocument();
      });

      const nextButton = screen.getByText('Next');
      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining('page=2'),
          expect.any(Object)
        );
      });
    });
  });

  describe('Product Actions', () => {
    beforeEach(() => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ products: mockProducts, total: 2 })
      });
    });

    it('handles product duplication', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...mockProducts[0], _id: '3', name: 'Test Product 1 (Copy)' })
      });

      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const duplicateButton = screen.getAllByText('Duplicate')[0];
        fireEvent.click(duplicateButton);
      });

      expect(fetch).toHaveBeenCalledWith(
        '/api/products/1/duplicate',
        expect.objectContaining({
          method: 'POST'
        })
      );
    });

    it('handles product deletion with confirmation', async () => {
      // Mock window.confirm
      window.confirm = jest.fn(() => true);

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ message: 'Product deleted successfully' })
      });

      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const deleteButton = screen.getAllByText('Delete')[0];
        fireEvent.click(deleteButton);
      });

      expect(window.confirm).toHaveBeenCalledWith(
        expect.stringContaining('Are you sure you want to delete')
      );

      expect(fetch).toHaveBeenCalledWith(
        '/api/products/1',
        expect.objectContaining({
          method: 'DELETE'
        })
      );
    });

    it('cancels deletion when user declines confirmation', async () => {
      window.confirm = jest.fn(() => false);

      renderWithRouter(<ProductManagement />);

      await waitFor(() => {
        const deleteButton = screen.getAllByText('Delete')[0];
        fireEvent.click(deleteButton);
      });

      expect(window.confirm).toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalledWith(
        expect.stringContaining('/api/products/1'),
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });
});
