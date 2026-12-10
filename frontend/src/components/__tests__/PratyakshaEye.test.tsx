import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { computeLayout, lidEdge } from '../../landing/hero/eyeState';
import StaticEye from '../../landing/hero/StaticEye';
import MiniEye from '../../landing/hero/MiniEye';
import { LoginPage } from '../../pages/LoginPage';
import { AuthProvider } from '../../context/AuthContext';
import { ThemeProvider } from '../../context/ThemeContext';

describe('Pratyaksha voxel-eye geometry & components', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('computes responsive eye layout and almond lid curve accurately', () => {
    const width = 800;
    const height = 900;
    const copyW = Math.min(300, width * 0.42);
    const copyH = Math.min(150, height * 0.2);
    const l = computeLayout(width, height, copyW, copyH, { compact: false });

    const expectedHalfDiag = 0.5 * Math.hypot(300, 150);
    const expectedPupilR = expectedHalfDiag + 14;
    const expectedIrisR = expectedPupilR / 0.7;

    expect(l.compact).toBe(false);
    expect(l.pupilR).toBeCloseTo(expectedPupilR, 5);
    expect(l.irisR).toBeCloseTo(expectedIrisR, 5);
    expect(l.apertureTop).toBeCloseTo(Math.min(height * 0.4, expectedIrisR * 0.9), 5);
    expect(l.apertureBottom).toBeCloseTo(l.apertureTop * 0.92, 5);
    expect(l.apertureA).toBeCloseTo(width * 0.51, 5);
    expect(l.shapeP).toBe(0.78);

    const centerEdge = lidEdge(l, 0);
    expect(centerEdge.top).toBeCloseTo(l.apertureTop, 5);
    expect(centerEdge.bottom).toBeCloseTo(-l.apertureBottom, 5);

    const cornerEdge = lidEdge(l, l.apertureA);
    expect(cornerEdge.top).toBe(0);
    expect(cornerEdge.bottom).toBe(-0);
  });

  it('clamps irisR to height * 0.6 and pupilR >= irisR * 0.72 on short viewports', () => {
    const l = computeLayout(900, 320, 300, 150, { compact: false });
    expect(l.irisR).toBeCloseTo(320 * 0.6, 5);
    expect(l.pupilR).toBeGreaterThanOrEqual(l.irisR * 0.72);
  });

  it('renders StaticEye SVG with 96 iris wedges, exact gradients, limbal circle, and lens stroke', () => {
    const l = computeLayout(800, 900, 300, 150, { compact: false });
    const { container } = render(<StaticEye layout={l} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();

    const wedges = container.querySelectorAll('path');
    expect(wedges.length).toBe(96);

    const circles = Array.from(container.querySelectorAll('circle'));
    expect(circles[0]?.getAttribute('fill')).toBe('#3b157f');
    expect(circles[1]?.getAttribute('stroke')).toBe('#5d1fc2');
    expect(circles[1]?.getAttribute('stroke-opacity')).toBe('0.5');
    expect(circles[1]?.getAttribute('stroke-width')).toBe('2');

    const stopColors = Array.from(container.querySelectorAll('stop')).map((s) => s.getAttribute('stop-color'));
    expect(stopColors).toEqual(['#7a36ee', '#b45ee0', '#f3a3c7', '#fffaf6', '#fbf3ff', '#efe2ff']);
  });

  it('renders MiniEye with Pratyaksha overlay and falls back to StaticEye after 6s timeout', () => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 720,
      height: 860,
      top: 0,
      left: 0,
      right: 720,
      bottom: 860,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const { container } = render(
      <MiniEye>
        <p>Pratyaksha</p>
        <p>Perception, the first pramana. Every finding points at what was seen.</p>
      </MiniEye>,
    );

    expect(screen.getByText('Pratyaksha')).toBeInTheDocument();
    expect(screen.getByText('Perception, the first pramana. Every finding points at what was seen.')).toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('renders Pratyaksha panel copy on LoginPage', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={['/login']}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('complementary', { name: 'Pratyaksha' })).toBeInTheDocument();
    expect(await screen.findByText('Pratyaksha')).toBeInTheDocument();
    expect(await screen.findByText('Perception, the first pramana. Every finding points at what was seen.')).toBeInTheDocument();
  });
});
