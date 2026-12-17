import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProductForm from '../ProductForm/ProductForm';

// Mock fetch
global.fetch = jest.fn();

describe('ProductForm', () => {
  const mockOnSave = jest.fn();
  const mockOnCancel = jest.fn();

  const defaultProps = {
    onSave: mockOnSave,
    onCancel: mockOnCancel,
    isEditing: false
  };

  beforeEach(() => {
    fetch.mockClear();
    mockOnSave.mockClear();
    mockOnCancel.mockClear();
    localStorage.setItem('authToken', 'mock-token');
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders create form correctly', () => {
    render(<ProductForm {...defaultProps} />);
    
    expect(screen.getByText('Create New Product')).toBeInTheDocument();
    expect(screen.getByLabelText(/Product Name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Product ID/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Description/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Product Type/)).toBeInTheDocument();
    expect(screen.getByText('Create Product')).toBeInTheDocument();
  });

  it('renders edit form correctly', () => {
    const product = {
      _id: '1',
      name: 'Test Product',
      productId: 'test-product',
      description: 'Test description',
      type: 'application',
      status: 'active'
    };

    render(<ProductForm {...defaultProps} product={product} isEditing={true} />);
    
    expect(screen.getByText('Edit Product')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test Product')).toBeInTheDocument();
    expect(screen.getByDisplayValue('test-product')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test description')).toBeInTheDocument();
    expect(screen.getByText('Update Product')).toBeInTheDocument();
  });

  it('validates required fields', async () => {
    render(<ProductForm {...defaultProps} />);
    
    // Try to submit without filling required fields
    fireEvent.click(screen.getByText('Create Product'));
    
    await waitFor(() => {
      expect(screen.getByText(/Product name is required/)).toBeInTheDocument();
    });
  });

  it('validates product ID format', async () => {
    render(<ProductForm {...defaultProps} />);
    
    fireEvent.change(screen.getByLabelText(/Product Name/), {
      target: { value: 'Test Product' }
    });
    
    fireEvent.change(screen.getByLabelText(/Product ID/), {
      target: { value: 'Invalid ID!' }
    });
    
    fireEvent.click(screen.getByText('Create Product'));
    
    await waitFor(() => {
      expect(screen.getByText(/Product ID can only contain lowercase letters, numbers, and hyphens/)).toBeInTheDocument();
    });
  });

  it('auto-generates product ID from name', () => {
    render(<ProductForm {...defaultProps} />);
    
    fireEvent.change(screen.getByLabelText(/Product Name/), {
      target: { value: 'My Awesome Product' }
    });
    
    expect(screen.getByLabelText(/Product ID/).value).toBe('my-awesome-product');
  });

  it('shows delivery configuration based on product type', () => {
    render(<ProductForm {...defaultProps} />);
    
    // Select application type
    fireEvent.change(screen.getByLabelText(/Product Type/), {
      target: { value: 'application' }
    });
    
    expect(screen.getByText('Application Delivery')).toBeInTheDocument();
    expect(screen.getByLabelText(/Download URL/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Version/)).toBeInTheDocument();
  });

  it('handles form submission for create', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ _id: '1', name: 'New Product' })
    });

    render(<ProductForm {...defaultProps} />);
    
    // Fill form
    fireEvent.change(screen.getByLabelText(/Product Name/), {
      target: { value: 'New Product' }
    });
    
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: 'Product description' }
    });
    
    fireEvent.change(screen.getByLabelText(/Product Type/), {
      target: { value: 'application' }
    });
    
    // Submit form
    fireEvent.click(screen.getByText('Create Product'));
    
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/products', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer mock-token',
          'Content-Type': 'application/json'
        },
        body: expect.stringContaining('"name":"New Product"')
      });
    });
    
    expect(mockOnSave).toHaveBeenCalledWith({ _id: '1', name: 'New Product' });
  });

  it('handles form submission for edit', async () => {
    const product = {
      _id: '1',
      name: 'Test Product',
      productId: 'test-product',
      type: 'application'
    };

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ...product, name: 'Updated Product' })
    });

    render(<ProductForm {...defaultProps} product={product} isEditing={true} />);
    
    // Update name
    fireEvent.change(screen.getByLabelText(/Product Name/), {
      target: { value: 'Updated Product' }
    });
    
    // Submit form
    fireEvent.click(screen.getByText('Update Product'));
    
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/products/1', {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer mock-token',
          'Content-Type': 'application/json'
        },
        body: expect.stringContaining('"name":"Updated Product"')
      });
    });
    
    expect(mockOnSave).toHaveBeenCalled();
  });

  it('handles API errors', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Product ID already exists' })
    });

    render(<ProductForm {...defaultProps} />);
    
    // Fill and submit form
    fireEvent.change(screen.getByLabelText(/Product Name/), {
      target: { value: 'Test Product' }
    });
    
    fireEvent.click(screen.getByText('Create Product'));
    
    await waitFor(() => {
      expect(screen.getByText('Product ID already exists')).toBeInTheDocument();
    });
  });

  it('handles cancel action', () => {
    render(<ProductForm {...defaultProps} />);
    
    fireEvent.click(screen.getByText('Cancel'));
    
    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('manages usage limits', () => {
    render(<ProductForm {...defaultProps} />);
    
    // Add usage limit
    fireEvent.click(screen.getByText('Add Usage Limit'));
    
    expect(screen.getByLabelText(/Limit Type/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Value/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Unit/)).toBeInTheDocument();
  });

  it('manages tags', () => {
    render(<ProductForm {...defaultProps} />);
    
    const tagInput = screen.getByPlaceholderText(/Add tags/);
    
    // Add tag
    fireEvent.change(tagInput, { target: { value: 'software' } });
    fireEvent.keyDown(tagInput, { key: 'Enter', code: 'Enter' });
    
    expect(screen.getByText('software')).toBeInTheDocument();
  });

  it('handles pricing configuration', () => {
    render(<ProductForm {...defaultProps} />);
    
    const basePriceInput = screen.getByLabelText(/Base Price/);
    const currencySelect = screen.getByLabelText(/Currency/);
    
    fireEvent.change(basePriceInput, { target: { value: '29.99' } });
    fireEvent.change(currencySelect, { target: { value: 'EUR' } });
    
    expect(basePriceInput.value).toBe('29.99');
    expect(currencySelect.value).toBe('EUR');
  });

  it('handles SEO settings', () => {
    render(<ProductForm {...defaultProps} />);
    
    const metaTitleInput = screen.getByLabelText(/Meta Title/);
    const metaDescInput = screen.getByLabelText(/Meta Description/);
    
    fireEvent.change(metaTitleInput, { target: { value: 'SEO Title' } });
    fireEvent.change(metaDescInput, { target: { value: 'SEO Description' } });
    
    expect(metaTitleInput.value).toBe('SEO Title');
    expect(metaDescInput.value).toBe('SEO Description');
  });

  it('shows loading state during submission', async () => {
    fetch.mockImplementationOnce(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(<ProductForm {...defaultProps} />);
    
    // Fill required fields
    fireEvent.change(screen.getByLabelText(/Product Name/), {
      target: { value: 'Test Product' }
    });
    
    // Submit form
    fireEvent.click(screen.getByText('Create Product'));
    
    expect(screen.getByText('Creating...')).toBeInTheDocument();
  });

  it('handles network errors', async () => {
    fetch.mockRejectedValueOnce(new Error('Network error'));
    
    // Mock console.error
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    render(<ProductForm {...defaultProps} />);
    
    // Fill and submit form
    fireEvent.change(screen.getByLabelText(/Product Name/), {
      target: { value: 'Test Product' }
    });
    
    fireEvent.click(screen.getByText('Create Product'));
    
    await waitFor(() => {
      expect(screen.getByText(/Failed to save product/)).toBeInTheDocument();
    });

    consoleSpy.mockRestore();
  });
});
