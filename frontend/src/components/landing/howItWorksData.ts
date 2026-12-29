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

export const WALKTHROUGH_TONE: StepTone = {
  accent: '#7428ea',
  dark: '#551cb8',
  multiplyFill: 'rgba(221, 204, 255, 0.74)',
  multiplyIdle: 'rgba(235, 224, 255, 0.45)',
  surface: '#f3ecff',
  ring: 'rgba(116, 40, 234, 0.22)',
  glow: '0 0 0 3px rgba(116, 40, 234, 0.16), 0 8px 20px rgba(116, 40, 234, 0.14)',
  beam: 'rgba(116, 40, 234, 0.55)',
};

// Single cohesive Royal Purple accent across all steps
export const STEP_TONES: Record<StepToneKey, StepTone> = {
  violet: WALKTHROUGH_TONE,
  emerald: WALKTHROUGH_TONE,
  rose: WALKTHROUGH_TONE,
  indigo: WALKTHROUGH_TONE,
  blue: WALKTHROUGH_TONE,
  plum: WALKTHROUGH_TONE,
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
    shortTitle: 'Read Details',
    title: 'Reads your PDF details',
    summary: 'Finds your college name, file number, and year.',
    highlightColor: 'violet',
  },
  {
    id: 2,
    code: '02',
    shortTitle: 'Check Signatures',
    title: 'Verifies signatures & QR',
    summary: 'Confirms the document came from a real office.',
    highlightColor: 'emerald',
  },
  {
    id: 3,
    code: '03',
    shortTitle: 'Spot Edits',
    title: 'Spots edited pages',
    summary: 'Flags changed dates, numbers, or missing land papers.',
    highlightColor: 'rose',
  },
  {
    id: 4,
    code: '04',
    shortTitle: 'Check Overlap',
    title: 'Finds shared records',
    summary: 'Checks if a teacher or certificate is listed twice.',
    highlightColor: 'indigo',
  },
  {
    id: 5,
    code: '05',
    shortTitle: 'Check Rules',
    title: 'Checks basic limits',
    summary: 'Makes sure building, teacher, and internet limits pass.',
    highlightColor: 'blue',
  },
  {
    id: 6,
    code: '06',
    shortTitle: 'Review Summary',
    title: 'Builds officer summary',
    summary: 'Links every finding to the exact page for fast review.',
    highlightColor: 'plum',
  },
];
