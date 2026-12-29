import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AuditLogPage } from '../../pages/workspace/AuditLogPage';

describe('AuditLogPage', () => {
  it('renders plain-language Activity History without technical jargon', () => {
    render(<AuditLogPage />);

    expect(screen.getByText('Activity History')).toBeInTheDocument();
    expect(
      screen.getByText('See a clear record of all checks and review actions.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Read and checked all uploaded application documents/i)
    ).toBeInTheDocument();
  }, 15000);

  it('filters activity entries by search and category', () => {
    render(<AuditLogPage />);

    const searchInput = screen.getByLabelText(/Search activity/i);
    fireEvent.change(searchInput, { target: { value: 'Teacher' } });

    expect(
      screen.getByText(/Checked 64 teachers against other college lists/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Added a review note on the Land Lease Deed/i)
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear search/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Officer Notes$/i }));

    expect(
      screen.getByText(/Added a review note on the Land Lease Deed/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Read and checked all uploaded application documents/i)
    ).not.toBeInTheDocument();
  });
});
