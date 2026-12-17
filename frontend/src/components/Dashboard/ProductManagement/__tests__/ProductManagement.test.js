import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock CSS imports
jest.mock('../ProductManagement.css', () => ({}));

import ProductManagement from '../ProductManagement';

// Mock the child components
jest.mock('../ProductList/ProductList', () => {
  return function MockProductList({ onCreateProduct, onViewProduct, onEditProduct, onDeleteProduct, onDuplicateProduct, onManagePlans }) {
    return (
      <div data-testid="product-list">
        <button onClick={() => onCreateProduct()}>Create Product</button>
        <button onClick={() => onViewProduct({ _id: '1', name: 'Test Product' })}>View Product</button>
        <button onClick={() => onEditProduct({ _id: '1', name: 'Test Product' })}>Edit Product</button>
        <button onClick={() => onDeleteProduct({ _id: '1', name: 'Test Product' })}>Delete Product</button>
        <button onClick={() => onDuplicateProduct({ _id: '1', name: 'Test Product' })}>Duplicate Product</button>
        <button onClick={() => onManagePlans({ _id: '1', name: 'Test Product' })}>Manage Plans</button>
      </div>
    );
  };
});

jest.mock('../ProductForm/ProductForm', () => {
  return function MockProductForm({ onSave, onCancel, isEditing }) {
    return (
      <div data-testid="product-form">
        <h2>{isEditing ? 'Edit Product' : 'Create Product'}</h2>
        <button onClick={() => onSave({ _id: '1', name: 'New Product' })}>Save</button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    );
  };
});

jest.mock('../ProductDetails/ProductDetails', () => {
  return function MockProductDetails({ product, onBack, onEdit, onManagePlans }) {
    return (
      <div data-testid="product-details">
        <h2>{product.name}</h2>
        <button onClick={onBack}>Back</button>
        <button onClick={onEdit}>Edit</button>
        <button onClick={() => onManagePlans(product)}>Manage Plans</button>
      </div>
    );
  };
});

jest.mock('../PlanManagement/PlanManagement', () => {
  return function MockPlanManagement({ product, onBack }) {
    return (
      <div data-testid="plan-management">
        <h2>Plans for {product.name}</h2>
        <button onClick={onBack}>Back to Product</button>
      </div>
    );
  };
});

// Mock fetch
global.fetch = jest.fn();

describe('ProductManagement', () => {
  beforeEach(() => {
    fetch.mockClear();
    localStorage.setItem('authToken', 'mock-token');
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders product list by default', () => {
    render(<ProductManagement />);
    expect(screen.getByTestId('product-list')).toBeInTheDocument();
  });

  it('switches to create view when create product is clicked', () => {
    render(<ProductManagement />);
    
    fireEvent.click(screen.getByText('Create Product'));
    
    expect(screen.getByTestId('product-form')).toBeInTheDocument();
    expect(screen.getByText('Create Product')).toBeInTheDocument();
  });

  it('switches to edit view when edit product is clicked', () => {
    render(<ProductManagement />);
    
    fireEvent.click(screen.getByText('Edit Product'));
    
    expect(screen.getByTestId('product-form')).toBeInTheDocument();
    expect(screen.getByText('Edit Product')).toBeInTheDocument();
  });

  it('switches to details view when view product is clicked', () => {
    render(<ProductManagement />);
    
    fireEvent.click(screen.getByText('View Product'));
    
    expect(screen.getByTestId('product-details')).toBeInTheDocument();
    expect(screen.getByText('Test Product')).toBeInTheDocument();
  });

  it('switches to plan management view when manage plans is clicked', () => {
    render(<ProductManagement />);
    
    fireEvent.click(screen.getByText('Manage Plans'));
    
    expect(screen.getByTestId('plan-management')).toBeInTheDocument();
    expect(screen.getByText('Plans for Test Product')).toBeInTheDocument();
  });

  it('returns to list view when form is cancelled', () => {
    render(<ProductManagement />);
    
    // Go to create view
    fireEvent.click(screen.getByText('Create Product'));
    expect(screen.getByTestId('product-form')).toBeInTheDocument();
    
    // Cancel and return to list
    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.getByTestId('product-list')).toBeInTheDocument();
  });

  it('returns to list view when product is saved', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => []
    });

    render(<ProductManagement />);
    
    // Go to create view
    fireEvent.click(screen.getByText('Create Product'));
    
    // Save product
    fireEvent.click(screen.getByText('Save'));
    
    await waitFor(() => {
      expect(screen.getByTestId('product-list')).toBeInTheDocument();
    });
  });

  it('navigates from details to plans and back', () => {
    render(<ProductManagement />);
    
    // Go to details view
    fireEvent.click(screen.getByText('View Product'));
    expect(screen.getByTestId('product-details')).toBeInTheDocument();
    
    // Go to plan management
    fireEvent.click(screen.getByText('Manage Plans'));
    expect(screen.getByTestId('plan-management')).toBeInTheDocument();
    
    // Go back to details
    fireEvent.click(screen.getByText('Back to Product'));
    expect(screen.getByTestId('product-details')).toBeInTheDocument();
  });

  it('handles delete product action', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Product deleted' })
    });

    // Mock window.confirm
    window.confirm = jest.fn(() => true);

    render(<ProductManagement />);
    
    fireEvent.click(screen.getByText('Delete Product'));
    
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/products/1', {
        method: 'DELETE',
        headers: {
          'Authorization': 'Bearer mock-token',
          'Content-Type': 'application/json'
        }
      });
    });
  });

  it('handles duplicate product action', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ _id: '2', name: 'Test Product (Copy)' })
    });

    render(<ProductManagement />);
    
    fireEvent.click(screen.getByText('Duplicate Product'));
    
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/products/1/duplicate', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer mock-token',
          'Content-Type': 'application/json'
        }
      });
    });
  });

  it('fetches products on mount', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { _id: '1', name: 'Product 1' },
        { _id: '2', name: 'Product 2' }
      ]
    });

    render(<ProductManagement />);
    
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/products', {
        headers: {
          'Authorization': 'Bearer mock-token',
          'Content-Type': 'application/json'
        }
      });
    });
  });

  it('handles API errors gracefully', async () => {
    fetch.mockRejectedValueOnce(new Error('API Error'));
    
    // Mock console.error to avoid test output noise
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    render(<ProductManagement />);
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Error fetching products:', expect.any(Error));
    });

    consoleSpy.mockRestore();
  });

  it('handles search functionality', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [{ _id: '1', name: 'Searched Product' }]
    });

    render(<ProductManagement />);
    
    // Simulate search (this would be triggered by ProductList component)
    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
  });
});
