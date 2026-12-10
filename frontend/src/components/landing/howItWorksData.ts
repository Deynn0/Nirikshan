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

export interface WorkflowStepContent {
  id: WorkflowStepId;
  code: string;
  shortTitle: string;
  title: string;
  summary: string;
  highlightColor: 'violet' | 'emerald' | 'rose' | 'indigo' | 'blue' | 'amber';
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
    shortTitle: 'Ingest & Coordinates',
    title: 'Document Ingestion & Coordinate Extraction',
    summary:
      'When a regulatory PDF enters Nirikshan, the ingestion pipeline parses its native text stream and records exact page coordinates for every word and table cell. If any page lacks a machine-readable text layer, the system rasterizes it at 150 DPI and routes it through deterministic OCR fallback so nothing is missed.',
    highlightColor: 'violet',
  },
  {
    id: 2,
    code: '02',
    shortTitle: 'Crypto & QR Check',
    title: 'Cryptographic Signature & QR Verification',
    summary:
      'Next, Nirikshan inspects embedded PKCS#7 digital signatures and decodes the document QR payload to verify authenticity at the source. Certificates are validated against trusted issuing authority chains while distinguishing genuine issuer endorsements from unverified self-attested filings.',
    highlightColor: 'emerald',
  },
  {
    id: 3,
    code: '03',
    shortTitle: 'Forensic Scan',
    title: 'Structural Forensics & Tamper Detection',
    summary:
      'Forensic detectors analyze raw PDF revision streams, font dictionaries, and pixel layers to surface alterations made after signing. Whiteout overlays, substituted fonts, and seal edge anomalies are flagged with exact page coordinates so officers can inspect suspicious changes immediately.',
    highlightColor: 'rose',
  },
  {
    id: 4,
    code: '04',
    shortTitle: 'Entity Graph',
    title: 'Cross-Institutional Entity Deduplication',
    summary:
      'Extracted institutional identifiers, issuing authorities, and faculty rosters are hashed and indexed into a cross-application relationship graph. When an entity overlaps across multiple submissions, Nirikshan surfaces it as a review indicator rather than automatic proof of fraud.',
    highlightColor: 'indigo',
  },
  {
    id: 5,
    code: '05',
    shortTitle: 'Trust & Rules',
    title: 'Trust Ladder & Deterministic Rule Evaluation',
    summary:
      'Each piece of extracted evidence is assigned an ordinal rank on the Trust Ladder ranging from unverified claims to cryptographic proof. Deterministic AICTE rules only evaluate to pass when supporting evidence meets or exceeds the required trust tier without tampering.',
    highlightColor: 'blue',
  },
  {
    id: 6,
    code: '06',
    shortTitle: 'Scrutiny Report',
    title: 'Final Scrutiny Report & Explainable Citations',
    summary:
      'Finally, Nirikshan compiles all verified proofs, structural alerts, and rule outcomes into an auditable scrutiny report. Every finding remains anchored to its exact clause citation and document coordinates so the reviewing officer retains complete decision authority.',
    highlightColor: 'amber',
  },
];
