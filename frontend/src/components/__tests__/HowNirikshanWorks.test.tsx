import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { HowNirikshanWorks } from '../landing/HowNirikshanWorks';

describe('HowNirikshanWorks one-step-at-a-time PDF walkthrough', () => {
  it('displays the walkthrough heading, clean PDF page without filename/page chrome, and pulled-out highlights', () => {
    render(<HowNirikshanWorks />);

    // Editorial walkthrough heading
    expect(
      screen.getByRole('heading', { name: /From Raw PDF to Verified Proof/i }),
    ).toBeInTheDocument();

    // Removed filename, Open PDF link, and Page X / Y chrome
    expect(
      screen.queryByText('nirikshan_official_application_dossier.pdf'),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Open PDF/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Page 1 \/ 6/i)).not.toBeInTheDocument();

    // Step 01 active initially (Page 1 image)
    expect(screen.getByText('STEP 01 / 06')).toBeInTheDocument();
    expect(
      screen.getByAltText('Official AICTE Regulatory Dossier Page 1'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Maps every PDF word to exact coordinates/i }),
    ).toBeInTheDocument();

    // Real extracted text from Page 1 of the PDF
    expect(screen.getByText(/Document ID AICTE-APH-2024-2027-DOSSIER-01/i)).toBeInTheDocument();

    // Confirm other steps are NOT displayed simultaneously
    expect(
      screen.queryByRole('heading', { name: /Verifies digital signatures & issuer QR codes/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /Generates cited audit reports for officers/i }),
    ).not.toBeInTheDocument();
  });

  it('transitions one step at a time and synchronizes each step with its real PDF page and highlights', async () => {
    const user = userEvent.setup();
    render(<HowNirikshanWorks />);

    // Navigate to Step 02 -> Page 6 (QR Code & Document Authentication)
    await user.click(screen.getByRole('tab', { name: /Step 02/i }));
    await waitFor(
      () => {
        expect(screen.getByText('STEP 02 / 06')).toBeInTheDocument();
        expect(
          screen.getByAltText('Official AICTE Regulatory Dossier Page 6'),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole('heading', { name: /Maps every PDF word to exact coordinates/i }),
        ).not.toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    expect(screen.getAllByText(/Verification QR Code/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByAltText('Extracted Verification QR Code')).toBeInTheDocument();

    // Navigate to Step 03 -> Page 2 (Eligibility Requirements)
    await user.click(screen.getByRole('button', { name: /Next step/i }));
    await waitFor(
      () => {
        expect(screen.getByText('STEP 03 / 06')).toBeInTheDocument();
        expect(
          screen.getByAltText('Official AICTE Regulatory Dossier Page 2'),
        ).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    expect(screen.getAllByText(/AICTE-LAND-AREA-002/i).length).toBeGreaterThanOrEqual(1);

    // Navigate to Step 05 -> Page 4 (Rules & Conditions)
    await user.click(screen.getByRole('tab', { name: /Step 05/i }));
    await waitFor(
      () => {
        expect(screen.getByText('STEP 05 / 06')).toBeInTheDocument();
        expect(
          screen.getByAltText('Official AICTE Regulatory Dossier Page 4'),
        ).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    expect(screen.getAllByText(/AICTE-INFRA-PLAN-001/i).length).toBeGreaterThanOrEqual(1);

    // Navigate to Step 06 -> Page 5 (Verification Process & Declaration)
    await user.click(screen.getByRole('button', { name: /Next step/i }));
    await waitFor(
      () => {
        expect(screen.getByText('STEP 06 / 06')).toBeInTheDocument();
        expect(
          screen.getByAltText('Official AICTE Regulatory Dossier Page 5'),
        ).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    expect(screen.getAllByText(/Declaration and Confirmation/i).length).toBeGreaterThanOrEqual(1);
  }, 10000);

  it('pins a highlight box on click to show its optical zoom loupe and validation check', async () => {
    const user = userEvent.setup();
    render(<HowNirikshanWorks />);

    const boxButton = screen.getByRole('button', {
      name: /Document ID: Document ID AICTE-APH-2024-2027-DOSSIER-01/i,
    });
    expect(boxButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(boxButton);
    expect(boxButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/2\.3× LENS/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(/Regex & header consistency match against QR payload reference/i).length,
    ).toBeGreaterThanOrEqual(1);

    // Clicking again unpins it
    await user.click(boxButton);
    expect(boxButton).toHaveAttribute('aria-pressed', 'false');
  });
});
