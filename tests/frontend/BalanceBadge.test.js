import React from 'react';
import { render, screen } from '@testing-library/react';
import BalanceBadge from './BalanceBadge';

describe('BalanceBadge', () => {
  it('renders formatted balance with USD currency', () => {
    render(<BalanceBadge amount={1234.5} />);
    expect(screen.getByLabelText(/Account balance/)).toHaveTextContent('$1,234.50');
    expect(screen.getByText('Balance')).toBeInTheDocument();
  });

  it('defaults to zero when amount is not provided', () => {
    render(<BalanceBadge />);
    expect(screen.getByLabelText(/Account balance/)).toHaveTextContent('$0.00');
  });
});
