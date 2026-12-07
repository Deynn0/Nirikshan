import React from 'react';
import { SyntheticQrCode } from './SyntheticQrCode';

interface FireSafetyCertificateProps {
  scan: number;
  status: string;
  showStatus: boolean;
  signatureVerified: boolean;
  reviewMode: boolean;
  reviewHighlight?: number;
  allChecksHold?: boolean;
  checks?: [number, number, number];
}

function bandFocus(scan: number, center: number, radius = 0.22): number {
  const dist = Math.abs(scan - center);
  if (dist >= radius) return 0;
  const x = 1 - dist / radius;
  return x * x * (3 - 2 * x);
}

function greenHighlight(progress: number, inspectGlow = 0) {
  const active = progress > 0.02 && progress < 0.999;
  const done = progress >= 0.999;
  const pulse = active ? Math.sin(progress * Math.PI) : 0;
  return {
    active,
    done,
    pulse,
    state: active ? 'active' : done ? 'done' : 'idle',
    bg: active
      ? `rgba(231, 246, 236, ${0.48 + 0.52 * progress})`
      : done
        ? '#eefaf2'
        : inspectGlow > 0.02
          ? `rgba(116, 40, 234, ${0.055 * inspectGlow})`
          : undefined,
    ring: active
      ? `0 0 0 ${1.5 + pulse * 1.5}px rgba(31, 160, 85, ${0.32 + pulse * 0.25}), 0 4px 12px rgba(31, 160, 85, ${0.14 * pulse})`
      : done
        ? 'inset 0 0 0 1px rgba(31, 160, 85, 0.28)'
        : undefined,
  };
}

export const FireSafetyCertificate: React.FC<FireSafetyCertificateProps> = ({
  scan,
  status,
  showStatus,
  signatureVerified,
  reviewMode,
  reviewHighlight = 0,
  allChecksHold,
  checks,
}) => {
  const beamOn = !reviewMode && scan > 0.01 && scan < 0.995;
  const scanComplete = !reviewMode && scan >= 0.995;
  const c1 = reviewMode ? 0 : (checks?.[0] ?? (signatureVerified ? 1 : 0));
  const c2 = reviewMode
    ? 0
    : (checks?.[1] ??
      (allChecksHold || status === '3 of 3 checks hold' || status === '2 of 3 checks hold' ? 1 : 0));
  const c3 = reviewMode
    ? 0
    : (checks?.[2] ?? (allChecksHold || status === '3 of 3 checks hold' ? 1 : 0));

  const allVerified = !reviewMode && (allChecksHold ?? (c3 >= 0.999 || status === '3 of 3 checks hold'));
  const beamOpacity = beamOn
    ? Math.min(1, scan / 0.08) * Math.min(1, (1 - scan) / 0.08)
    : 0;
  const qrGlow = beamOn ? (0.35 + Math.sin(scan * Math.PI) * 0.65) * beamOpacity : 0;
  const verified = c1 >= 0.999 && !reviewMode;
  const sigActive = !reviewMode && c1 > 0.02 && c1 < 0.999;
  const sigPulse = sigActive ? Math.sin(c1 * Math.PI) : 0;
  const pillBg = reviewMode ? '#b4232a' : '#167c41';
  const pillShadow = reviewMode
    ? '0 8px 18px rgba(180,35,42,0.28)'
    : allVerified
      ? '0 8px 22px rgba(22,124,65,0.36), 0 0 0 3px rgba(31,160,85,0.16)'
      : '0 8px 18px rgba(22,124,65,0.28)';
  const pillLabel = reviewMode ? 'NEEDS REVIEW' : status;
  const highlightRing = reviewMode ? reviewHighlight : 0;

  const headerInspect = beamOn ? bandFocus(scan, 0.16) * beamOpacity : 0;
  const bodyInspect = beamOn ? bandFocus(scan, 0.42) * beamOpacity : 0;
  const datesInspect = beamOn ? bandFocus(scan, 0.64) * beamOpacity : 0;
  const sigInspect = beamOn ? bandFocus(scan, 0.84) * beamOpacity : 0;

  // Per-tick green highlights matching VerificationSection checks 1, 2, 3
  const datesHl = greenHighlight(c2, datesInspect);
  const qrHl = greenHighlight(c2, qrGlow);
  const headerHl = greenHighlight(c3, headerInspect);
  const institutionHl = greenHighlight(c3, bodyInspect);
  const certNoActive = !reviewMode && c3 > 0.02 && c3 < 0.999;
  const certNoDone = !reviewMode && c3 >= 0.999;
  const certNoPulse = certNoActive ? Math.sin(c3 * Math.PI) : 0;

  const cardShadow = allVerified
    ? '0 22px 48px rgba(48,16,80,0.14), 0 0 0 1px rgba(31,160,85,0.28), 0 0 28px rgba(31,160,85,0.16)'
    : beamOn
      ? '0 22px 48px rgba(48,16,80,0.18), 0 0 24px rgba(116,40,234,0.16)'
      : '0 22px 48px rgba(48,16,80,0.16)';

  return (
    <div className="cert-float relative">
      {showStatus && (
        <div
          className="absolute -top-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-semibold tracking-wide text-white transition-all duration-300 ease-out"
          style={{ background: pillBg, boxShadow: pillShadow }}
          role="status"
          aria-live="polite"
        >
          {pillLabel}
        </div>
      )}

      <article
        className="relative overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow] duration-300 ease-out"
        style={{
          borderColor: allVerified ? '#b7e4c7' : beamOn ? '#d9c7f7' : '#ece4e5',
          boxShadow: cardShadow,
        }}
      >
        <div
          className="pointer-events-none absolute inset-y-3 left-0 w-px transition-opacity duration-300"
          style={{
            background: 'linear-gradient(180deg, transparent, rgba(116,40,234,0.55), transparent)',
            opacity: beamOn ? 0.95 : scanComplete ? 0.25 : 0.15,
          }}
        />
        <div
          className="pointer-events-none absolute inset-y-3 right-0 w-px transition-opacity duration-300"
          style={{
            background: 'linear-gradient(180deg, transparent, rgba(31,160,85,0.5), transparent)',
            opacity: beamOn ? 0.9 : allVerified ? 0.45 : 0.12,
          }}
        />

        {beamOn && (
          <>
            {/* Subtle full-certificate light sweep backdrop */}
            <div
              className="pointer-events-none absolute inset-0 z-[5]"
              style={{
                background: `radial-gradient(120% 38% at 50% ${scan * 100}%, rgba(116,40,234,0.10) 0%, rgba(31,160,85,0.06) 45%, transparent 80%)`,
                opacity: beamOpacity,
              }}
            />
            {/* Smooth scanning beam & trailing sweep */}
            <div
              className="pointer-events-none absolute inset-x-0 z-10 -translate-y-full"
              style={{ top: `${scan * 100}%`, opacity: beamOpacity }}
              data-testid="certificate-scan-beam"
            >
              <div className="h-10 w-full bg-gradient-to-t from-[#7428ea]/22 via-[#1fa055]/10 to-transparent" />
              <div
                className="h-[2px] w-full bg-gradient-to-r from-[#7428ea]/40 via-[#7428ea] to-[#1fa055]"
                style={{
                  boxShadow: '0 0 12px rgba(116,40,234,0.55), 0 0 6px rgba(31,160,85,0.45)',
                }}
              />
            </div>
          </>
        )}

        <div className="px-3.5 pb-2.5 pt-4">
          <header
            className="flex items-start justify-between gap-2 rounded-lg px-1.5 py-1 -mx-1.5 transition-[background-color,box-shadow] duration-200"
            data-testid="cert-issuer-section"
            data-highlight-state={headerHl.state}
            style={{
              backgroundColor: headerHl.bg,
              boxShadow: headerHl.ring,
            }}
          >
            <div>
              <h3 className="font-display text-[13px] font-bold leading-tight tracking-[-0.02em] text-[#1c1622]">
                Fire Safety Certificate
              </h3>
              <p
                className="mt-0.5 text-[9px] leading-snug transition-colors duration-200"
                style={{ color: headerHl.active || headerHl.done ? '#12723a' : '#6f6679' }}
              >
                Office of the Fire Officer, Kolhapur
              </p>
            </div>
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold transition-colors duration-300"
              style={
                reviewMode
                  ? {
                      background: '#fdebec',
                      color: '#b4232a',
                      border: '1px solid #f5c2c5',
                    }
                  : {
                      background: '#e2d3ff',
                      color: '#47198f',
                    }
              }
            >
              {reviewMode ? 'Revision 3' : 'Revision 1'}
            </span>
          </header>

          <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2.5">
            <div className="min-w-0 space-y-2">
              <div
                className="rounded-md px-1.5 py-0.5 -mx-1.5 transition-[background-color,box-shadow] duration-200"
                style={{
                  backgroundColor: institutionHl.bg,
                  boxShadow: institutionHl.ring,
                }}
              >
                <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6f6679]">Institution</p>
                <p className="mt-0.5 text-[10px] font-medium leading-snug text-[#1c1622]">
                  {reviewMode
                    ? 'Krishna Valley College, Karad'
                    : 'Panchganga Institute of Technology, Kolhapur'}
                </p>
              </div>
              <div
                className="rounded-md px-1.5 py-0.5 -mx-1.5 transition-colors duration-200"
                style={{
                  backgroundColor:
                    !certNoActive && !certNoDone && bodyInspect > 0.02
                      ? `rgba(31, 160, 85, ${0.05 * bodyInspect})`
                      : undefined,
                }}
              >
                <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6f6679]">Certificate no.</p>
                <p
                  data-testid="cert-number-pill"
                  data-highlight-state={certNoActive ? 'active' : certNoDone ? 'done' : 'idle'}
                  className={
                    reviewMode || (!certNoActive && !certNoDone)
                      ? 'mt-0.5 inline-block rounded-md border border-[#dfd4d8] bg-[#faf8f5] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#1c1622] transition-[border-color,background-color,color,box-shadow] duration-200'
                      : 'mt-0.5 inline-block rounded-md border border-[#1fa055] bg-[#e7f6ec] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#12723a] transition-[border-color,background-color,color,box-shadow] duration-200'
                  }
                  style={{
                    boxShadow: certNoActive
                      ? `0 0 0 ${2 + certNoPulse * 2}px rgba(31, 160, 85, ${0.24 + certNoPulse * 0.16})`
                      : undefined,
                  }}
                >
                  {reviewMode ? 'FSC/KRD/2024/0419' : 'FSC/KLP/2026/0233'}
                </p>
              </div>
              <div
                className="grid grid-cols-2 gap-2 rounded-md px-1.5 py-0.5 -mx-1.5 transition-[background-color,box-shadow] duration-200"
                data-testid="cert-dates-section"
                data-highlight-state={datesHl.state}
                style={{
                  backgroundColor: datesHl.bg,
                  boxShadow: datesHl.ring,
                }}
              >
                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6f6679]">Issued on</p>
                  <p
                    className="mt-0.5 font-mono text-[10px] transition-colors duration-200"
                    style={{
                      color: !reviewMode && (datesHl.active || datesHl.done) ? '#12723a' : '#1c1622',
                      fontWeight: !reviewMode && (datesHl.active || datesHl.done) ? 600 : 400,
                    }}
                  >
                    {reviewMode ? '01-07-2024' : '02-04-2026'}
                  </p>
                </div>
                <div>
                  <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6f6679]">Valid up to</p>
                  {reviewMode ? (
                    <p
                      className="mt-0.5 inline-block rounded-md border border-[#e5484d] bg-[#fdebec] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#b4232a] transition-shadow duration-300"
                      style={{
                        boxShadow:
                          highlightRing > 0.1
                            ? `0 0 0 ${2 + Math.sin(highlightRing * Math.PI) * 1.5}px rgba(229,72,77,${0.22 * highlightRing})`
                            : undefined,
                      }}
                    >
                      30-06-2027
                    </p>
                  ) : (
                    <p
                      className="mt-0.5 font-mono text-[10px] transition-colors duration-200"
                      style={{
                        color: datesHl.active || datesHl.done ? '#12723a' : '#1c1622',
                        fontWeight: datesHl.active || datesHl.done ? 600 : 400,
                      }}
                    >
                      31-03-2027
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div
              data-testid="cert-qr-section"
              data-highlight-state={qrHl.state}
              className="relative h-[76px] w-[76px] rounded-md border p-1 transition-[border-color,background-color,box-shadow] duration-200"
              style={{
                backgroundColor: qrHl.active ? '#e7f6ec' : qrHl.done ? '#f4fbf6' : '#ffffff',
                borderColor: qrHl.active || qrHl.done ? '#1fa055' : '#ece4e5',
                boxShadow: qrHl.active
                  ? `0 0 0 ${2 + qrHl.pulse * 2}px rgba(31,160,85,${0.22 + qrHl.pulse * 0.2}), 0 0 16px rgba(31,160,85,0.28)`
                  : qrHl.done
                    ? '0 0 0 1.5px rgba(31,160,85,0.18), 0 4px 12px rgba(31,160,85,0.12)'
                    : qrGlow
                      ? `0 0 0 4px rgba(116,40,234,${0.08 + qrGlow * 0.12}), 0 0 18px rgba(31,160,85,${0.15 + qrGlow * 0.35})`
                      : undefined,
              }}
            >
              {qrHl.done && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-[#1fa055] text-[9px] font-bold text-white shadow-sm"
                >
                  ✓
                </span>
              )}
              <SyntheticQrCode
                className="h-full w-full"
                certNo={reviewMode ? 'FSC/KRD/2024/0419' : 'FSC/KLP/2026/0233'}
                seed={reviewMode ? 0xf5c0419 : 0xf5c0233}
              />
            </div>
          </div>

          <div
            data-testid="cert-signature-section"
            data-highlight-state={sigActive ? 'active' : verified ? 'done' : 'idle'}
            className="mt-2.5 flex items-start gap-2 rounded-lg px-2 py-1.5 transition-[background-color,border-color,box-shadow] duration-300 ease-out"
            style={{
              background: verified
                ? '#e7f6ec'
                : sigActive
                  ? `rgba(231, 246, 236, ${0.48 + 0.52 * c1})`
                  : reviewMode
                    ? '#fdebec'
                    : sigInspect > 0.05
                      ? `rgba(231, 246, 236, ${0.45 * sigInspect})`
                      : '#f6f1ee',
              border: verified || sigActive
                ? '1px solid #1fa055'
                : reviewMode
                  ? '1px solid #f2a6aa'
                  : sigInspect > 0.05
                    ? '1px solid rgba(116, 40, 234, 0.35)'
                    : '1px solid #e6dfd8',
              boxShadow: sigActive
                ? `0 0 0 ${2 + sigPulse * 2}px rgba(31, 160, 85, ${0.22 + sigPulse * 0.18}), 0 4px 12px rgba(31, 160, 85, 0.16)`
                : undefined,
            }}
          >
            <span
              className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-200"
              style={{ background: verified || sigActive ? '#1fa055' : reviewMode ? '#e5484d' : '#b3b0ba' }}
            />
            <div>
              <p className="text-[10px] font-semibold leading-tight text-[#1c1622]">
                {reviewMode
                  ? 'Digitally signed by Fire Officer (Karad)'
                  : 'Digitally signed by Fire Officer (Kolhapur)'}
              </p>
              <p className="mt-0.5 text-[9px] leading-snug text-[#6f6679]">
                {verified
                  ? '02-04-2026, 10:14 IST, signature intact'
                  : reviewMode
                    ? '01-07-2024, 11:42 IST, page changed after signing'
                    : '02-04-2026, 10:14 IST'}
              </p>
            </div>
          </div>

          <p className="mt-2 text-center text-[8px] font-semibold uppercase tracking-[0.18em] text-[#aaa1b0]">
            SYNTHETIC TEST DOCUMENT
          </p>
        </div>
      </article>
    </div>
  );
};
