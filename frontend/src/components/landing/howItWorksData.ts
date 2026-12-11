import manifest from './officialPdfManifest.json';

export type WorkflowStepId = 1 | 2 | 3 | 4 | 5 | 6;

export interface PdfHighlightBox {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  pdfCoords: string;
  label: string;
  fieldName?: string;
  necessity?: string;
  requirement?: string;
  whyNeeded?: string;
  condition?: string;
  validation?: string;
  supportingDocument?: string;
}

export interface PdfPageEntry {
  page: number;
  imagePath: string;
  widthPx: number;
  heightPx: number;
  wordCount: number;
  excerpt: string[];
}

export interface StepManifestEntry {
  page: number;
  fields: PdfHighlightBox[];
}

export type StepToneKey = 'violet' | 'emerald' | 'rose' | 'indigo' | 'blue' | 'plum';

export interface StepTone {
  accent: string;
  dark: string;
  multiplyFill: string;
  multiplyIdle: string;
  surface: string;
  ring: string;
  glow: string;
  beam: string;
}

export const STEP_TONES: Record<StepToneKey, StepTone> = {
  violet: {
    accent: '#7428ea',
    dark: '#5b21b6',
    multiplyFill: 'rgba(221, 204, 255, 0.72)',
    multiplyIdle: 'rgba(235, 224, 255, 0.42)',
    surface: '#f6f1ff',
    ring: 'rgba(116, 40, 234, 0.22)',
    glow: '0 0 0 3px rgba(116, 40, 234, 0.16), 0 8px 20px rgba(116, 40, 234, 0.14)',
    beam: 'rgba(116, 40, 234, 0.55)',
  },
  emerald: {
    accent: '#0f8a4b',
    dark: '#0b6b3a',
    multiplyFill: 'rgba(196, 242, 217, 0.75)',
    multiplyIdle: 'rgba(220, 247, 232, 0.45)',
    surface: '#eefaf3',
    ring: 'rgba(15, 138, 75, 0.22)',
    glow: '0 0 0 3px rgba(15, 138, 75, 0.16), 0 8px 20px rgba(15, 138, 75, 0.14)',
    beam: 'rgba(15, 138, 75, 0.55)',
  },
  rose: {
    accent: '#d63851',
    dark: '#ae2238',
    multiplyFill: 'rgba(255, 212, 220, 0.78)',
    multiplyIdle: 'rgba(255, 228, 233, 0.48)',
    surface: '#fff2f4',
    ring: 'rgba(214, 56, 81, 0.22)',
    glow: '0 0 0 3px rgba(214, 56, 81, 0.16), 0 8px 20px rgba(214, 56, 81, 0.14)',
    beam: 'rgba(214, 56, 81, 0.55)',
  },
  indigo: {
    accent: '#4f46e5',
    dark: '#3730a3',
    multiplyFill: 'rgba(214, 216, 255, 0.74)',
    multiplyIdle: 'rgba(229, 231, 255, 0.45)',
    surface: '#f2f3ff',
    ring: 'rgba(79, 70, 229, 0.22)',
    glow: '0 0 0 3px rgba(79, 70, 229, 0.16), 0 8px 20px rgba(79, 70, 229, 0.14)',
    beam: 'rgba(79, 70, 229, 0.55)',
  },
  blue: {
    accent: '#2563eb',
    dark: '#1d4ed8',
    multiplyFill: 'rgba(207, 226, 255, 0.75)',
    multiplyIdle: 'rgba(226, 238, 255, 0.45)',
    surface: '#f1f6ff',
    ring: 'rgba(37, 99, 235, 0.22)',
    glow: '0 0 0 3px rgba(37, 99, 235, 0.16), 0 8px 20px rgba(37, 99, 235, 0.14)',
    beam: 'rgba(37, 99, 235, 0.55)',
  },
  plum: {
    accent: '#7428ea',
    dark: '#5b21b6',
    multiplyFill: 'rgba(221, 204, 255, 0.72)',
    multiplyIdle: 'rgba(235, 224, 255, 0.42)',
    surface: '#f6f1ff',
    ring: 'rgba(116, 40, 234, 0.22)',
    glow: '0 0 0 3px rgba(116, 40, 234, 0.16), 0 8px 20px rgba(116, 40, 234, 0.14)',
    beam: 'rgba(116, 40, 234, 0.55)',
  },
};

export interface WorkflowStepContent {
  id: WorkflowStepId;
  code: string;
  shortTitle: string;
  title: string;
  summary: string;
  highlightColor: StepToneKey;
}

export const OFFICIAL_PDF_MANIFEST = manifest as {
  documentId: string;
  fileName: string;
  pdfUrl: string;
  sha256: string;
  pageCount: number;
  pages: PdfPageEntry[];
  stepHighlights: Record<string, StepManifestEntry>;
};

export const WORKFLOW_STEPS: WorkflowStepContent[] = [
  {
    id: 1,
    code: '01',
    shortTitle: 'Ingest & Map',
    title: 'Maps every PDF word to exact coordinates',
    summary: 'Parses native PDF text streams with 150 DPI OCR fallback.',
    highlightColor: 'violet',
  },
  {
    id: 2,
    code: '02',
    shortTitle: 'Verify Signatures',
    title: 'Verifies digital signatures & issuer QR codes',
    summary: 'Checks PKCS#7 chains and QR payloads against trusted issuers.',
    highlightColor: 'emerald',
  },
  {
    id: 3,
    code: '03',
    shortTitle: 'Tamper Forensics',
    title: 'Detects whiteouts, font swaps & post-sign edits',
    summary: 'Inspects revision streams, font tables, and seal pixel edges.',
    highlightColor: 'rose',
  },
  {
    id: 4,
    code: '04',
    shortTitle: 'Entity Overlap',
    title: 'Flags shared faculty & entities across filings',
    summary: 'Hashes institution and faculty IDs into a review graph.',
    highlightColor: 'indigo',
  },
  {
    id: 5,
    code: '05',
    shortTitle: 'Trust & Rules',
    title: 'Evaluates AICTE rules against verified proof',
    summary: 'Gates every rule by Trust Ladder rank—guesses never pass.',
    highlightColor: 'blue',
  },
  {
    id: 6,
    code: '06',
    shortTitle: 'Scrutiny Report',
    title: 'Generates cited audit reports for officers',
    summary: 'Links each finding to exact handbook clauses and coordinates.',
    highlightColor: 'plum',
  },
];
