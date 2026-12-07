import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { VerificationSection } from '../landing/VerificationSection';
import { FireSafetyCertificate } from '../landing/FireSafetyCertificate';
import {
  stageFromChecksStep,
  stageFromProgress,
  storyStageFromProgress,
} from '../landing/verificationProgress';
import { LandingPage } from '../../pages/LandingPage';
import { ThemeProvider } from '../../context/ThemeContext';
import { AuthProvider } from '../../context/AuthContext';

describe('verification scroll stages', () => {
  it('starts on the smile pose with no checks', () => {
    const stage = stageFromProgress(0);
    expect(stage.pose).toBe(0);
    expect(stage.scan).toBe(0);
    expect(stage.checks).toEqual([0, 0, 0]);
    expect(stage.signatureVerified).toBe(false);
  });

  it('transforms the pose and scans before any checkmark', () => {
    const midScan = stageFromProgress(0.3);
    expect(midScan.pose).toBe(1);
    expect(midScan.scan).toBeGreaterThan(0);
    expect(midScan.scan).toBeLessThan(1);
    expect(midScan.checks).toEqual([0, 0, 0]);
    expect(midScan.status).toBe('SCANNING DOCUMENT...');
  });

  it('activates the three checks on later, separate scroll ranges', () => {
    const first = stageFromProgress(0.56);
    expect(first.scan).toBe(1);
    expect(first.checks[0]).toBe(1);
    expect(first.checks[1]).toBe(0);
    expect(first.status).toBe('1 of 3 checks hold');
    expect(first.signatureVerified).toBe(true);

    const second = stageFromProgress(0.7);
    expect(second.checks[0]).toBe(1);
    expect(second.checks[1]).toBe(1);
    expect(second.checks[2]).toBe(0);
    expect(second.status).toBe('2 of 3 checks hold');

    const third = stageFromProgress(0.9);
    expect(third.checks).toEqual([1, 1, 1]);
    expect(third.status).toBe('3 of 3 checks hold');
  });

  it('reverses when progress moves backward', () => {
    const forward = stageFromProgress(0.9);
    const back = stageFromProgress(0.3);
    expect(back.heldCount).toBeLessThan(forward.heldCount);
    expect(back.pose).toBeLessThanOrEqual(forward.pose);
    expect(back.scan).toBeLessThan(forward.scan);
  });
});

describe('VerificationSection', () => {
  it('switches the displayed state from the status pills', async () => {
    const user = userEvent.setup();
    const onMode = viMode();
    render(
      <VerificationSection stage={stageFromProgress(0.9)} mode="hold" onMode={onMode.set} />,
    );

    expect(screen.getByRole('button', { name: /Checks hold/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Registry lookups are simulated/i)).toBeInTheDocument();
    expect(screen.getByText('Simulated')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Needs review/i }));
    expect(onMode.current).toBe('review');
  });

  it('renders Needs Review copy and alert card after Checks Hold finishes', () => {
    const onMode = viMode();
    render(
      <VerificationSection stage={storyStageFromProgress(0.85)} mode="review" onMode={onMode.set} />,
    );

    expect(screen.getByRole('button', { name: /Checks hold/i })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: /Needs review/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('LOOK AGAIN')).toBeInTheDocument();
    expect(screen.getByText('Something changed after signing.')).toBeInTheDocument();
    expect(
      screen.getByText(
        /The open hand means wait\. An official compares the revisions and decides; Nirikshan only shows what changed\./i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('NEEDS HUMAN REVIEW')).toBeInTheDocument();
    expect(screen.getByText('Valid Up To was overwritten after signing:')).toBeInTheDocument();
    expect(screen.getByText('30-06-2027')).toBeInTheDocument();
    expect(screen.getByText('30-06-2025')).toBeInTheDocument();
    expect(
      screen.getByText(
        /Revision 3 was saved after the fire officer signed Revision 1\. The signature still verifies for Revision 1\./i,
      ),
    ).toBeInTheDocument();
  });
});

describe('storyStageFromProgress sequencing', () => {
  it('completes all 3 Checks Hold checks before Needs Review begins', () => {
    for (const p of [0, 0.2, 0.35, 0.45, 0.52]) {
      const s = storyStageFromProgress(p);
      expect(s.holdOut).toBe(0);
      expect(s.reviewIn).toBe(0);
      expect(s.reviewPose).toBe(0);
    }

    const checksDone = storyStageFromProgress(0.55);
    expect(checksDone.checks).toEqual([1, 1, 1]);
    expect(checksDone.status).toBe('3 of 3 checks hold');
    expect(checksDone.reviewIn).toBe(0);

    const reviewActive = storyStageFromProgress(0.85);
    expect(reviewActive.checks).toEqual([1, 1, 1]);
    expect(reviewActive.holdOut).toBe(1);
    expect(reviewActive.reviewIn).toBe(1);
    expect(reviewActive.reviewPose).toBe(1);
    expect(reviewActive.reviewHighlight).toBe(1);

    const reversed = storyStageFromProgress(0.55);
    expect(reversed.reviewIn).toBe(0);
    expect(reversed.status).toBe('3 of 3 checks hold');
  });

  it('animates both certificates emerging from and returning to the land', () => {
    expect(storyStageFromProgress(0.05).certIn).toBe(0);
    expect(storyStageFromProgress(0.28).certIn).toBe(1);

    // Checks Hold certificate sinks into the land before switching to Needs Review
    const sinkingHold = storyStageFromProgress(0.61);
    expect(sinkingHold.certIn).toBeGreaterThan(0);
    expect(sinkingHold.certIn).toBeLessThan(1);
    expect(sinkingHold.reviewPose).toBeLessThan(0.5);

    const undergroundSwap = storyStageFromProgress(0.65);
    expect(undergroundSwap.certIn).toBe(0);

    // Needs Review certificate rises from the land
    const risingReview = storyStageFromProgress(0.69);
    expect(risingReview.certIn).toBeGreaterThan(0);
    expect(risingReview.certIn).toBeLessThan(1);
    expect(risingReview.reviewPose).toBeGreaterThanOrEqual(0.5);

    expect(storyStageFromProgress(0.85).certIn).toBe(1);

    // Needs Review certificate returns to the land at story exit
    const exitingReview = storyStageFromProgress(0.93);
    expect(exitingReview.certIn).toBeGreaterThan(0);
    expect(exitingReview.certIn).toBeLessThan(1);
    expect(storyStageFromProgress(0.98).certIn).toBe(0);
  });
});

describe('FireSafetyCertificate', () => {
  it('renders Revision 1 in Checks Hold and Revision 3 details in Needs Review', () => {
    const { rerender } = render(
      <FireSafetyCertificate
        scan={1}
        status="3 of 3 checks hold"
        showStatus={true}
        signatureVerified={true}
        reviewMode={false}
      />,
    );
    expect(screen.getByText('Revision 1')).toBeInTheDocument();
    expect(screen.getByText('Panchganga Institute of Technology, Kolhapur')).toBeInTheDocument();
    expect(screen.getByText('FSC/KLP/2026/0233')).toBeInTheDocument();

    rerender(
      <FireSafetyCertificate
        scan={0}
        status="3 of 3 checks hold"
        showStatus={true}
        signatureVerified={false}
        reviewMode={true}
        reviewHighlight={1}
      />,
    );
    expect(screen.getByText('NEEDS REVIEW')).toBeInTheDocument();
    expect(screen.getByText('Fire Safety Certificate')).toBeInTheDocument();
    expect(screen.getByText('Office of the Fire Officer, Kolhapur')).toBeInTheDocument();
    expect(screen.getByText('Revision 3')).toBeInTheDocument();
    expect(screen.getByText('Krishna Valley College, Karad')).toBeInTheDocument();
    expect(screen.getByText('FSC/KRD/2024/0419')).toBeInTheDocument();
    expect(screen.getByText('01-07-2024')).toBeInTheDocument();
    expect(screen.getByText('30-06-2027')).toBeInTheDocument();
    expect(screen.getByText('Digitally signed by Fire Officer (Karad)')).toBeInTheDocument();
    expect(screen.getByText('01-07-2024, 11:42 IST, page changed after signing')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /FSC\/KRD\/2024\/0419/i })).toBeInTheDocument();
    expect(screen.getByText('SYNTHETIC TEST DOCUMENT')).toBeInTheDocument();
  });

  it('shows scanning beam while scan is in progress and hides it once complete', () => {
    const { rerender } = render(
      <FireSafetyCertificate
        scan={0.5}
        status="SCANNING DOCUMENT..."
        showStatus={true}
        signatureVerified={false}
        reviewMode={false}
      />,
    );
    expect(screen.getByTestId('certificate-scan-beam')).toBeInTheDocument();

    rerender(
      <FireSafetyCertificate
        scan={1}
        status="0 of 3 checks hold"
        showStatus={true}
        signatureVerified={false}
        reviewMode={false}
      />,
    );
    expect(screen.queryByTestId('certificate-scan-beam')).not.toBeInTheDocument();
  });

  it('highlights the corresponding certificate part green at each green tick', () => {
    const { rerender } = render(
      <FireSafetyCertificate
        scan={1}
        status="0 of 3 checks hold"
        showStatus={true}
        signatureVerified={false}
        checks={[0.5, 0, 0]}
        reviewMode={false}
      />,
    );
    expect(screen.getByTestId('cert-signature-section')).toHaveAttribute('data-highlight-state', 'active');
    expect(screen.getByTestId('cert-qr-section')).toHaveAttribute('data-highlight-state', 'idle');
    expect(screen.getByTestId('cert-dates-section')).toHaveAttribute('data-highlight-state', 'idle');
    expect(screen.getByTestId('cert-issuer-section')).toHaveAttribute('data-highlight-state', 'idle');
    expect(screen.getByTestId('cert-number-pill')).toHaveAttribute('data-highlight-state', 'idle');

    rerender(
      <FireSafetyCertificate
        scan={1}
        status="1 of 3 checks hold"
        showStatus={true}
        signatureVerified={true}
        checks={[1, 0.5, 0]}
        reviewMode={false}
      />,
    );
    expect(screen.getByTestId('cert-signature-section')).toHaveAttribute('data-highlight-state', 'done');
    expect(screen.getByTestId('cert-qr-section')).toHaveAttribute('data-highlight-state', 'active');
    expect(screen.getByTestId('cert-dates-section')).toHaveAttribute('data-highlight-state', 'active');
    expect(screen.getByTestId('cert-issuer-section')).toHaveAttribute('data-highlight-state', 'idle');
    expect(screen.getByTestId('cert-number-pill')).toHaveAttribute('data-highlight-state', 'idle');

    rerender(
      <FireSafetyCertificate
        scan={1}
        status="2 of 3 checks hold"
        showStatus={true}
        signatureVerified={true}
        checks={[1, 1, 0.5]}
        reviewMode={false}
      />,
    );
    expect(screen.getByTestId('cert-qr-section')).toHaveAttribute('data-highlight-state', 'done');
    expect(screen.getByTestId('cert-dates-section')).toHaveAttribute('data-highlight-state', 'done');
    expect(screen.getByTestId('cert-issuer-section')).toHaveAttribute('data-highlight-state', 'active');
    expect(screen.getByTestId('cert-number-pill')).toHaveAttribute('data-highlight-state', 'active');

    rerender(
      <FireSafetyCertificate
        scan={1}
        status="3 of 3 checks hold"
        showStatus={true}
        signatureVerified={true}
        checks={[1, 1, 1]}
        reviewMode={false}
      />,
    );
    expect(screen.getByTestId('cert-issuer-section')).toHaveAttribute('data-highlight-state', 'done');
    expect(screen.getByTestId('cert-number-pill')).toHaveAttribute('data-highlight-state', 'done');
  });
});

describe('stageFromChecksStep 4-scroll sequence', () => {
  it('progresses sequentially through scan and the three check verifications', () => {
    const s0 = stageFromChecksStep(0, 1, 'forward');
    expect(s0.pose).toBe(0);
    expect(s0.scan).toBe(0);
    expect(s0.checks).toEqual([0, 0, 0]);

    const s1Mid = stageFromChecksStep(1, 0.6, 'forward');
    expect(s1Mid.scan).toBeGreaterThan(0);
    expect(s1Mid.scan).toBeLessThan(1);
    expect(s1Mid.checks).toEqual([0, 0, 0]);
    expect(s1Mid.status).toBe('SCANNING DOCUMENT...');

    const s1Done = stageFromChecksStep(1, 1, 'forward');
    expect(s1Done.scan).toBe(1);
    expect(s1Done.checks).toEqual([0, 0, 0]);
    expect(s1Done.status).toBe('0 of 3 checks hold');

    const s2Done = stageFromChecksStep(2, 1, 'forward');
    expect(s2Done.checks).toEqual([1, 0, 0]);
    expect(s2Done.signatureVerified).toBe(true);
    expect(s2Done.status).toBe('1 of 3 checks hold');

    const s3Done = stageFromChecksStep(3, 1, 'forward');
    expect(s3Done.checks).toEqual([1, 1, 0]);
    expect(s3Done.status).toBe('2 of 3 checks hold');

    const s4Done = stageFromChecksStep(4, 1, 'forward');
    expect(s4Done.checks).toEqual([1, 1, 1]);
    expect(s4Done.status).toBe('3 of 3 checks hold');
  });

  it('supports reverse transitions back to earlier stages', () => {
    const backTo3 = stageFromChecksStep(3, 1, 'backward');
    expect(backTo3.checks).toEqual([1, 1, 0]);

    const backTo2 = stageFromChecksStep(2, 1, 'backward');
    expect(backTo2.checks).toEqual([1, 0, 0]);

    const backTo1 = stageFromChecksStep(1, 1, 'backward');
    expect(backTo1.scan).toBe(1);
    expect(backTo1.checks).toEqual([0, 0, 0]);
  });

  it('displays 4-step progress and completion indicator in VerificationSection', async () => {
    const user = userEvent.setup();
    const onMode = viMode();
    const onSelectStep = vi.fn();

    const { rerender } = render(
      <VerificationSection
        stage={stageFromChecksStep(1, 1, 'forward')}
        mode="hold"
        onMode={onMode.set}
        activeStep={1}
        onSelectStep={onSelectStep}
      />,
    );
    expect(screen.getByText('1 / 4')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Step 2 of 4/i }));
    expect(onSelectStep).toHaveBeenCalledWith(2);

    rerender(
      <VerificationSection
        stage={stageFromChecksStep(4, 1, 'forward')}
        mode="hold"
        onMode={onMode.set}
        activeStep={4}
        onSelectStep={onSelectStep}
      />,
    );
    expect(screen.getByText('4 / 4 · Verified')).toBeInTheDocument();
    expect(screen.getByText(/All 3 checks hold · Scroll to continue/i)).toBeInTheDocument();
  });
});

describe('LandingPage 4-scroll Checks Hold controller', () => {
  it('advances one stage per intentional wheel scroll, prevents skipping, and supports reverse scrolling', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    let fakeNow = 1000;
    const nowSpy = vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <BrowserRouter>
              <LandingPage />
            </BrowserRouter>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    const storySection = container.querySelector('section') as HTMLElement;
    Object.defineProperty(storySection, 'offsetHeight', { configurable: true, value: 3000 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    storySection.getBoundingClientRect = () =>
      ({ top: 0, bottom: 3000, left: 0, right: 1200, width: 1200, height: 3000, x: 0, y: 0, toJSON: () => { } }) as DOMRect;

    // Scroll 1 -> Step 1 (Scan complete)
    fireEvent.wheel(window, { deltaY: 100 });
    expect(screen.getByText('1 / 4')).toBeInTheDocument();

    // Trackpad inertia tail within 16ms should NOT skip to Step 2
    fakeNow += 16;
    fireEvent.wheel(window, { deltaY: 40 });
    expect(screen.getByText('1 / 4')).toBeInTheDocument();

    // Scroll 2 -> Step 2 (Check 1)
    fakeNow += 150;
    fireEvent.wheel(window, { deltaY: 100 });
    expect(screen.getByText('2 / 4')).toBeInTheDocument();

    // Scroll 3 -> Step 3 (Check 2)
    fakeNow += 150;
    fireEvent.wheel(window, { deltaY: 100 });
    expect(screen.getByText('3 / 4')).toBeInTheDocument();

    // Scroll 4 -> Step 4 (Check 3 & completion)
    fakeNow += 150;
    fireEvent.wheel(window, { deltaY: 100 });
    expect(screen.getByText('4 / 4 · Verified')).toBeInTheDocument();
    expect(screen.getByText(/All 3 checks hold · Scroll to continue/i)).toBeInTheDocument();

    // Reverse scroll -> back to Step 3
    fakeNow += 150;
    fireEvent.wheel(window, { deltaY: -100 });
    expect(screen.getByText('3 / 4')).toBeInTheDocument();

    nowSpy.mockRestore();
    window.matchMedia = originalMatchMedia;
  });
});

function viMode() {
  const box = { current: 'hold' as 'hold' | 'review', set: (_mode: 'hold' | 'review') => { } };
  box.set = (mode) => {
    box.current = mode;
  };
  return box;
}
