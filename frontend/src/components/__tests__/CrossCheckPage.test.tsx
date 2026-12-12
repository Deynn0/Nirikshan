import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect } from 'vitest';
import { AuthProvider } from '../../context/AuthContext';
import { ThemeProvider } from '../../context/ThemeContext';
import { CrossCheckSection } from '../landing/CrossCheckSection';
import { LandingPage } from '../../pages/LandingPage';

const renderWithProviders = (ui: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>{ui}</BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
};

describe('CrossCheckSection in Landing Scroll', () => {
  it(
    'renders inside LandingPage alongside a fixed persistent header',
    () => {
      renderWithProviders(<LandingPage />);

      const navHeader = screen.getByRole('navigation').closest('header');
      expect(navHeader).not.toBeNull();
      expect(navHeader!.className).toContain('fixed');

      expect(
        screen.getByRole('heading', {
          name: /Every shared faculty, NOC & parcel cross-checked across filings/i,
        }),
      ).toBeInTheDocument();
    },
    10000,
  );

  it('filters clusters by category and runs a live hash reconciliation check', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CrossCheckSection />);

    expect(
      screen.getAllByText(/Concurrent Full-Time Faculty Overlap/i).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Apex Institute of Technology & Management/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Shared NOC/i }));
    await waitFor(() => {
      expect(
        screen.getAllByText(/Shared Fire Safety NOC Serial Number/i).length,
      ).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByText(/Trinity Polytechnic Institute/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Run Live Hash Check/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/indicator confirmed for officer review/i),
      ).toBeInTheDocument();
    });
  });
});
