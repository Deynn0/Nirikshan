import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  AnalyseDocumentView,
  IntegrityView,
} from '../../pages/workspace/ToolsAndGovernanceViews';
import { IntegrityNetwork } from '../officer/IntegrityNetwork';

vi.mock('../../api/hooks', () => ({
  useFraudGraph: () => ({ data: undefined, isLoading: false }),
}));

vi.mock('cytoscape', () => ({
  default: () => ({
    on: vi.fn(),
    zoom: vi.fn(() => 1),
    fit: vi.fn(),
    destroy: vi.fn(),
  }),
}));

describe('Simplified Document Check and Shared Records views', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders AnalyseDocumentView in plain language and runs sample check', () => {
    vi.useFakeTimers();
    render(
      <BrowserRouter>
        <AnalyseDocumentView />
      </BrowserRouter>
    );

    expect(screen.getByText('Check a Document')).toBeInTheDocument();
    expect(
      screen.getByText('Upload a document to check if it is original and ready for review.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Try Sample: Building Certificate/i }));
    expect(screen.getByText(/Checking Architect_Builtup_Area_Certificate\.pdf/i)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1900);
    });

    expect(screen.getByText('Document Added to Review Queue')).toBeInTheDocument();
    expect(screen.getByText('Edited After Signing')).toBeInTheDocument();
  }, 15000);

  it('renders IntegrityView in plain language without technical jargon', () => {
    render(
      <BrowserRouter>
        <IntegrityView />
      </BrowserRouter>
    );

    expect(screen.getByText('Shared Records Check')).toBeInTheDocument();
    expect(
      screen.getByText('Spot teachers, addresses, or trustees listed at more than one college.')
    ).toBeInTheDocument();
    expect(screen.getByText('Teachers Listed at Multiple Colleges')).toBeInTheDocument();
    expect(screen.getByText('Same Land Address Used Twice')).toBeInTheDocument();
  });

  it('renders IntegrityNetwork in plain language with minimal text', () => {
    render(<IntegrityNetwork />);

    expect(screen.getByText('Shared Records Graph')).toBeInTheDocument();
    expect(
      screen.getByText('See teachers and documents shared across multiple colleges.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Click any circle on the graph to see details.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Urgent' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Important' })).toBeInTheDocument();
  });
});
