"""Generate the clean, official Nirikshan AICTE Regulatory Scrutiny Dossier PDF,
rasterize each page with pypdfium2, and extract real word/region bounding boxes
with pdfplumber into frontend/src/components/landing/officialPdfManifest.json.

Source content comes strictly from:
  - backend/rulesets/aicte_aph_sample.yaml
  - backend/trust/issuers.yaml
  - backend/nirikshan/api/routes_scan.py (/scan QR verification endpoint)
No invented approvals, signatures, or external links.
"""

from __future__ import annotations

import hashlib
import io
import json
from pathlib import Path
from typing import Any

import pdfplumber
import pypdfium2 as pdfium
import qrcode
import yaml
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Image as RLImage,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parents[2]
RULESET_PATH = ROOT / "backend" / "rulesets" / "aicte_aph_sample.yaml"
PUBLIC_SAMPLES_DIR = ROOT / "frontend" / "public" / "samples"
PDF_OUT_PATH = PUBLIC_SAMPLES_DIR / "nirikshan_official_application_dossier.pdf"
MANIFEST_OUT_PATH = ROOT / "frontend" / "src" / "components" / "landing" / "officialPdfManifest.json"

DOC_ID = "AICTE-APH-2024-2027-DOSSIER-01"
VERIFY_PATH = f"/scan?doc={DOC_ID}"

# Official Government / Brand Palette (Clean white + deep navy + subtle violet accent)
NAVY = colors.HexColor("#1E293B")
NAVY_SOFT = colors.HexColor("#334155")
SLATE = colors.HexColor("#475569")
MUTED = colors.HexColor("#64748B")
LINE = colors.HexColor("#CBD5E1")
LINE_LIGHT = colors.HexColor("#E2E8F0")
BG_SUBTLE = colors.HexColor("#F8FAFC")
BG_ACCENT = colors.HexColor("#F1F5F9")
BRAND_ACCENT = colors.HexColor("#5D1FC2")


def _build_styles() -> dict[str, ParagraphStyle]:
    def S(name: str, **kw: Any) -> ParagraphStyle:
        return ParagraphStyle(name, **kw)

    return {
        "eyebrow": S(
            "eyebrow",
            fontName="Helvetica-Bold",
            fontSize=8.5,
            textColor=BRAND_ACCENT,
            leading=12,
            spaceAfter=4,
        ),
        "cover_title": S(
            "cover_title",
            fontName="Helvetica-Bold",
            fontSize=22,
            textColor=NAVY,
            leading=27,
            spaceAfter=8,
        ),
        "cover_subtitle": S(
            "cover_subtitle",
            fontName="Helvetica",
            fontSize=11,
            textColor=SLATE,
            leading=16,
            spaceAfter=14,
        ),
        "h1": S(
            "h1",
            fontName="Helvetica-Bold",
            fontSize=14,
            textColor=NAVY,
            leading=19,
            spaceBefore=6,
            spaceAfter=6,
        ),
        "h2": S(
            "h2",
            fontName="Helvetica-Bold",
            fontSize=11,
            textColor=NAVY_SOFT,
            leading=15,
            spaceBefore=10,
            spaceAfter=4,
        ),
        "body": S(
            "body",
            fontName="Helvetica",
            fontSize=9.2,
            textColor=SLATE,
            leading=13.5,
            alignment=TA_JUSTIFY,
            spaceAfter=5,
        ),
        "bullet": S(
            "bullet",
            fontName="Helvetica",
            fontSize=9.0,
            textColor=SLATE,
            leading=13,
            leftIndent=12,
            spaceAfter=3.5,
        ),
        "th": S(
            "th",
            fontName="Helvetica-Bold",
            fontSize=8.2,
            textColor=colors.white,
            leading=11,
            alignment=TA_LEFT,
        ),
        "td": S(
            "td",
            fontName="Helvetica",
            fontSize=8.1,
            textColor=NAVY_SOFT,
            leading=11.5,
            alignment=TA_LEFT,
        ),
        "td_bold": S(
            "td_bold",
            fontName="Helvetica-Bold",
            fontSize=8.1,
            textColor=NAVY,
            leading=11.5,
            alignment=TA_LEFT,
        ),
        "mono_small": S(
            "mono_small",
            fontName="Courier",
            fontSize=7.8,
            textColor=NAVY_SOFT,
            leading=11,
        ),
        "note": S(
            "note",
            fontName="Helvetica-Oblique",
            fontSize=8.2,
            textColor=MUTED,
            leading=11.5,
        ),
    }


def _make_qr_png_bytes(payload_text: str) -> bytes:
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(payload_text)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#1E293B", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _draw_header_footer(canvas: Any, doc: Any) -> None:
    canvas.saveState()
    w, h = A4
    page_num = doc.page

    # Top subtle accent bar
    canvas.setFillColor(NAVY)
    canvas.rect(0, h - 4 * mm, w, 4 * mm, fill=1, stroke=0)

    if page_num > 1:
        canvas.setFont("Helvetica-Bold", 7.5)
        canvas.setFillColor(NAVY)
        canvas.drawString(18 * mm, h - 12 * mm, "AICTE REGULATORY SCRUTINY DOSSIER (APH 2024-2027)")
        canvas.setFont("Courier", 7.5)
        canvas.setFillColor(MUTED)
        canvas.drawRightString(w - 18 * mm, h - 12 * mm, f"DOC ID: {DOC_ID}")
        canvas.setStrokeColor(LINE)
        canvas.setLineWidth(0.5)
        canvas.line(18 * mm, h - 14.5 * mm, w - 18 * mm, h - 14.5 * mm)

    # Consistent Footer with page number
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(0.5)
    canvas.line(18 * mm, 14 * mm, w - 18 * mm, 14 * mm)
    canvas.setFont("Helvetica", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(
        18 * mm,
        9.5 * mm,
        "Nirikshan Regulatory Scrutiny Platform · Decision Support Standard",
    )
    canvas.setFont("Helvetica-Bold", 7.5)
    canvas.setFillColor(NAVY)
    canvas.drawRightString(w - 18 * mm, 9.5 * mm, f"Page {page_num} of 6")
    canvas.restoreState()


def _table_style() -> TableStyle:
    return TableStyle(
        [
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, BG_SUBTLE]),
            ("GRID", (0, 0), (-1, -1), 0.4, LINE),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ]
    )


def build_official_pdf() -> None:
    PUBLIC_SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    with RULESET_PATH.open("r", encoding="utf-8") as f:
        ruleset = yaml.safe_load(f)

    rules_by_id = {r["rule_id"]: r for r in ruleset["rules"]}
    s = _build_styles()

    doc = SimpleDocTemplate(
        str(PDF_OUT_PATH),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=19 * mm,
        title="AICTE Regulatory Compliance & Verification Dossier",
        author="All India Council for Technical Education (AICTE) — Reference Ruleset",
        subject="AICTE Approval Process Handbook 2024-2027 Scrutiny Standard",
    )

    story: list[Any] = []
    usable_w = A4[0] - 36 * mm

    # =========================================================================
    # PAGE 1: CLEAN FRONT / COVER PAGE
    # =========================================================================
    story.append(Spacer(1, 8 * mm))
    story.append(
        Paragraph(
            "ALL INDIA COUNCIL FOR TECHNICAL EDUCATION (AICTE) · STATUTORY REFERENCE",
            s["eyebrow"],
        )
    )
    story.append(
        Paragraph(
            "Regulatory Compliance &amp; Verification Dossier",
            s["cover_title"],
        )
    )
    story.append(
        Paragraph(
            "Structured Application Checklist, Mandatory Statutory Conditions, and Cryptographic Verification Protocol based on AICTE Approval Process Handbook (2024-2027).",
            s["cover_subtitle"],
        )
    )
    story.append(HRFlowable(width="100%", thickness=1.2, color=NAVY, spaceAfter=12))

    # Document & Institution Particulars (Clean official template fields)
    cover_meta = [
        [Paragraph("Field", s["th"]), Paragraph("Official Particulars / Entry", s["th"])],
        [Paragraph("Document Title", s["td_bold"]), Paragraph("Regulatory Compliance &amp; Verification Dossier", s["td"])],
        [Paragraph("Document ID", s["td_bold"]), Paragraph(DOC_ID, s["mono_small"])],
        [Paragraph("Regulatory Standard", s["td_bold"]), Paragraph(ruleset["handbook_title"], s["td"])],
        [Paragraph("Issuing Publisher", s["td_bold"]), Paragraph(ruleset["publisher"], s["td"])],
        [Paragraph("Effective Date", s["td_bold"]), Paragraph(ruleset["effective_from"], s["td"])],
        [Paragraph("Institution Name", s["td_bold"]), Paragraph("____________________________________________ (Applicant Entry)", s["td"])],
        [Paragraph("Application ID", s["td_bold"]), Paragraph("____________________________________________ (Portal Ref)", s["td"])],
        [Paragraph("Academic Year", s["td_bold"]), Paragraph("2024-2025 / 2025-2026 / 2026-2027", s["td"])],
    ]
    t_cover = Table(cover_meta, colWidths=[usable_w * 0.34, usable_w * 0.66])
    t_cover.setStyle(_table_style())
    story.append(t_cover)
    story.append(Spacer(1, 12 * mm))

    story.append(Paragraph("Dossier Structure &amp; Contents", s["h2"]))
    toc_rows = [
        [Paragraph("Section", s["th"]), Paragraph("Title", s["th"]), Paragraph("Page", s["th"])],
        [Paragraph("1", s["td_bold"]), Paragraph("Document Overview", s["td"]), Paragraph("2", s["td"])],
        [Paragraph("2", s["td_bold"]), Paragraph("Eligibility Requirements (Land &amp; Title)", s["td"]), Paragraph("2", s["td"])],
        [Paragraph("3", s["td_bold"]), Paragraph("Mandatory Requirements (Safety, Financial &amp; Accessibility)", s["td"]), Paragraph("3", s["td"])],
        [Paragraph("4", s["td_bold"]), Paragraph("Required Documents &amp; Issuing Authorities", s["td"]), Paragraph("3", s["td"])],
        [Paragraph("5", s["td_bold"]), Paragraph("Rules and Conditions (Infrastructure, Faculty, Registration, Labs &amp; ICT)", s["td"]), Paragraph("4", s["td"])],
        [Paragraph("6", s["td_bold"]), Paragraph("Verification Process (Nirikshan Scrutiny Pipeline)", s["td"]), Paragraph("5", s["td"])],
        [Paragraph("7", s["td_bold"]), Paragraph("Declaration and Confirmation", s["td"]), Paragraph("5", s["td"])],
        [Paragraph("8", s["td_bold"]), Paragraph("Signature Section (Authorized Signatory Block)", s["td"]), Paragraph("6", s["td"])],
        [Paragraph("9", s["td_bold"]), Paragraph("QR Code and Document Authentication", s["td"]), Paragraph("6", s["td"])],
    ]
    t_toc = Table(toc_rows, colWidths=[usable_w * 0.14, usable_w * 0.74, usable_w * 0.12])
    t_toc.setStyle(_table_style())
    story.append(t_toc)
    story.append(Spacer(1, 10 * mm))
    story.append(
        Paragraph(
            "Notice: This official reference document preserves the exact rules, evidence thresholds, and citations defined in the AICTE Approval Process Handbook (2024-2027) sample ruleset. Unfilled fields denote applicant-supplied entries prior to authorized signing.",
            s["note"],
        )
    )
    story.append(PageBreak())

    # =========================================================================
    # PAGE 2: 1. DOCUMENT OVERVIEW & 2. ELIGIBILITY REQUIREMENTS
    # =========================================================================
    story.append(Paragraph("1. Document Overview", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=6))
    story.append(
        Paragraph(
            "This dossier standardizes regulatory evidence submitted by technical institutions seeking approval under the AICTE Approval Process Handbook (APH 2024-2027). Every statutory claim is evaluated deterministically against atomic rules, cited handbook clauses, and verifiable evidentiary trust levels.",
            s["body"],
        )
    )
    story.append(
        Paragraph(
            "All findings generated by automated ingestion, cryptographic verification, structural forensics, and cross-institutional graph indexing function strictly as decision support for human scrutiny officers.",
            s["body"],
        )
    )
    story.append(Spacer(1, 4 * mm))

    story.append(Paragraph("2. Eligibility Requirements (Land &amp; Title)", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=6))
    story.append(
        Paragraph(
            "Applicant institutions must satisfy foundational land ownership, minimum contiguous area, lease tenure, and educational land-use conversion eligibility prior to infrastructure evaluation.",
            s["body"],
        )
    )

    elig_ids = [
        "AICTE-LAND-OWN-001",
        "AICTE-LAND-AREA-002",
        "AICTE-LAND-LEASE-003",
        "AICTE-LAND-CONV-004",
    ]
    elig_rows = [
        [
            Paragraph("Rule ID &amp; Clause", s["th"]),
            Paragraph("Eligibility Requirement", s["th"]),
            Paragraph("Min Trust", s["th"]),
        ]
    ]
    for rid in elig_ids:
        r = rules_by_id[rid]
        cit = r["citation"]
        min_t = r["evidence_requirements"][0]["min_trust_level"]
        elig_rows.append(
            [
                Paragraph(f"{rid}<br/>{cit['clause']}, p.{cit['page']}", s["mono_small"]),
                Paragraph(f"<b>{r['title']}</b><br/>{r['description'].strip()}", s["td"]),
                Paragraph(min_t, s["td_bold"]),
            ]
        )
    t_elig = Table(elig_rows, colWidths=[usable_w * 0.28, usable_w * 0.57, usable_w * 0.15])
    t_elig.setStyle(_table_style())
    story.append(t_elig)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 3: 3. MANDATORY REQUIREMENTS & 4. REQUIRED DOCUMENTS
    # =========================================================================
    story.append(Paragraph("3. Mandatory Requirements", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=6))
    story.append(
        Paragraph(
            "No approval or extension may proceed without verified compliance across statutory fire safety, joint financial security deposit, and barrier-free accessibility mandates.",
            s["body"],
        )
    )

    mand_ids = ["AICTE-SAFE-FIRE-001", "AICTE-FIN-FDR-001", "AICTE-ACC-DIV-001"]
    mand_rows = [
        [
            Paragraph("Rule ID &amp; Severity", s["th"]),
            Paragraph("Mandatory Statutory Condition", s["th"]),
            Paragraph("Clause &amp; Trust", s["th"]),
        ]
    ]
    for rid in mand_ids:
        r = rules_by_id[rid]
        cit = r["citation"]
        min_t = r["evidence_requirements"][0]["min_trust_level"]
        mand_rows.append(
            [
                Paragraph(f"{rid}<br/>[{r['severity']}]", s["mono_small"]),
                Paragraph(f"<b>{r['title']}</b><br/>{r['description'].strip()}", s["td"]),
                Paragraph(f"{cit['clause']}, p.{cit['page']}<br/>Min: <b>{min_t}</b>", s["td"]),
            ]
        )
    t_mand = Table(mand_rows, colWidths=[usable_w * 0.25, usable_w * 0.53, usable_w * 0.22])
    t_mand.setStyle(_table_style())
    story.append(t_mand)
    story.append(Spacer(1, 7 * mm))

    story.append(Paragraph("4. Required Documents", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=6))
    story.append(
        Paragraph(
            "Each submitted document must originate from a recognized statutory authority registered in the Nirikshan issuer registry and meet its minimum required evidence tier.",
            s["body"],
        )
    )

    doc_rows = [
        [
            Paragraph("Document Code", s["th"]),
            Paragraph("Competent Issuing Authority", s["th"]),
            Paragraph("Required Evidence Tier", s["th"]),
        ],
        [Paragraph("FIRE_SAFETY_NOC", s["mono_small"]), Paragraph("Directorate of Fire and Emergency Services", s["td"]), Paragraph("ISSUER", s["td_bold"])],
        [Paragraph("LAND_SALE_DEED / LEASE", s["mono_small"]), Paragraph("Department of Revenue &amp; Sub-Registrar Office", s["td"]), Paragraph("RECORD", s["td_bold"])],
        [Paragraph("LAND_USE_CONVERSION_CERT", s["mono_small"]), Paragraph("Competent Revenue Authority / Tahsildar", s["td"]), Paragraph("ISSUER", s["td_bold"])],
        [Paragraph("BUILDING_PLAN_APPROVED", s["mono_small"]), Paragraph("Town and Country Planning / Municipal Body", s["td"]), Paragraph("ISSUER", s["td_bold"])],
        [Paragraph("BUILDING_COMPLETION_CERT", s["mono_small"]), Paragraph("Municipal / Urban Development Authority", s["td"]), Paragraph("ISSUER", s["td_bold"])],
        [Paragraph("FACULTY_MASTER_LIST", s["mono_small"]), Paragraph("Institution Roll cross-checked with AISHE / EPF", s["td"]), Paragraph("RECORD", s["td_bold"])],
        [Paragraph("SOCIETY_REGISTRATION_CERT", s["mono_small"]), Paragraph("Registrar of Societies / Registrar of Companies", s["td"]), Paragraph("ISSUER", s["td_bold"])],
        [Paragraph("FDR_RECEIPT", s["mono_small"]), Paragraph("Scheduled Bank (Jointly Held with AICTE RO)", s["td"]), Paragraph("ISSUER", s["td_bold"])],
    ]
    t_docs = Table(doc_rows, colWidths=[usable_w * 0.31, usable_w * 0.49, usable_w * 0.20])
    t_docs.setStyle(_table_style())
    story.append(t_docs)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 4: 5. RULES AND CONDITIONS
    # =========================================================================
    story.append(Paragraph("5. Rules and Conditions", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=6))
    story.append(
        Paragraph(
            "Infrastructure, academic faculty cadre, institutional registration, laboratory equipment, and ICT connectivity are governed by deterministic conditions in AICTE APH 2024-2027.",
            s["body"],
        )
    )

    cond_ids = [
        "AICTE-INFRA-PLAN-001",
        "AICTE-INFRA-OCC-002",
        "AICTE-FAC-FSR-001",
        "AICTE-FAC-CADRE-002",
        "AICTE-SOC-REG-001",
        "AICTE-LAB-INV-001",
        "AICTE-ICT-NET-001",
    ]
    cond_rows = [
        [
            Paragraph("Rule ID", s["th"]),
            Paragraph("Condition &amp; Logic Summary", s["th"]),
            Paragraph("Citation", s["th"]),
        ]
    ]
    for rid in cond_ids:
        r = rules_by_id[rid]
        cit = r["citation"]
        page_lbl = f"p.{cit['page']}" if cit["page"] != "TODO" else "Handbook"
        cond_rows.append(
            [
                Paragraph(f"{rid}<br/>[{r['severity']}]", s["mono_small"]),
                Paragraph(f"<b>{r['title']}</b><br/>{r['description'].strip()}", s["td"]),
                Paragraph(f"{cit['clause']}<br/>{page_lbl}", s["td"]),
            ]
        )
    t_cond = Table(cond_rows, colWidths=[usable_w * 0.24, usable_w * 0.56, usable_w * 0.20])
    t_cond.setStyle(_table_style())
    story.append(t_cond)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 5: 6. VERIFICATION PROCESS & 7. DECLARATION AND CONFIRMATION
    # =========================================================================
    story.append(Paragraph("6. Verification Process", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=6))
    story.append(
        Paragraph(
            "Every uploaded PDF progresses sequentially through six deterministic and forensic scrutiny stages prior to final officer review:",
            s["body"],
        )
    )
    proc_steps = [
        "1. Document Ingestion & OCR Fallback: Extracts native PDF text, font trees, and word bounding coordinates, rasterizing scanned pages at 150 DPI when no text layer exists.",
        "2. Cryptographic & QR Verification: Validates PKCS#7 / X.509 certificate chains against CCA India roots and verifies signed Ed25519 / ECDSA QR payloads.",
        "3. Document Forensics & Tamper Detection: Inspects incremental EOF revisions, font substitutions, opaque whiteout overlays, and seal edge artifacts.",
        "4. Cross-Institutional Deduplication: Indexes salted entity identifiers across applications to highlight shared faculty, trustees, or addresses as review indicators.",
        "5. Trust Ladder & Deterministic Rule Evaluation: Ranks evidence from UNVERIFIED_CLAIM (0) to CRYPTOGRAPHIC (60); advisory ML or self-attestations never pass statutory gates.",
        "6. Final Scrutiny Report: Compiles pass/fail/review verdicts with verbatim handbook citations and clickable PDF page coordinates.",
    ]
    for line in proc_steps:
        story.append(Paragraph(line, s["bullet"]))

    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph("7. Declaration and Confirmation", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=6))
    decl_items = [
        "[  ] All statutory certificates, land deeds, and faculty records enclosed with this dossier are true, complete, and unaltered copies issued by competent authorities.",
        "[  ] No post-signature edits, whiteout overlays, or font substitutions have been applied to any digitally signed regulatory document.",
        "[  ] I acknowledge that self-attested declarations remain classified at UNVERIFIED_CLAIM on the Trust Ladder and require supporting authority records.",
        "[  ] Automated verification indicators are subject to final determination by the competent AICTE Scrutiny Committee.",
    ]
    for item in decl_items:
        story.append(Paragraph(item, s["bullet"]))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 6: 8. SIGNATURE SECTION & 9. QR CODE AND DOCUMENT AUTHENTICATION
    # =========================================================================
    story.append(Paragraph("8. Signature Section", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=8))
    story.append(
        Paragraph(
            "Authorized Institutional Signatory / Scrutiny Officer Attestation (leave blank until physical or PKCS#7 execution):",
            s["body"],
        )
    )

    sig_rows = [
        [
            Paragraph("Authorized Person's Name", s["td_bold"]),
            Paragraph("________________________________________________", s["td"]),
        ],
        [
            Paragraph("Designation", s["td_bold"]),
            Paragraph("________________________________________________", s["td"]),
        ],
        [
            Paragraph("Institution / Authority", s["td_bold"]),
            Paragraph("________________________________________________", s["td"]),
        ],
        [
            Paragraph("Date &amp; Place", s["td_bold"]),
            Paragraph("Date: ____ / ____ / 20____     Place: ______________", s["td"]),
        ],
        [
            Paragraph("Signature &amp; Official Seal", s["td_bold"]),
            Paragraph(
                "<br/><br/><br/>________________________________________<br/>Authorized Signature (Affix Official Seal)",
                s["td"],
            ),
        ],
    ]
    t_sig = Table(sig_rows, colWidths=[usable_w * 0.34, usable_w * 0.66])
    t_sig.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), BG_SUBTLE),
                ("GRID", (0, 0), (-1, -1), 0.5, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(t_sig)
    story.append(Spacer(1, 14 * mm))

    story.append(Paragraph("9. QR Code and Document Authentication", s["h1"]))
    story.append(HRFlowable(width="100%", thickness=0.6, color=LINE, spaceAfter=8))

    qr_payload = json.dumps(
        {
            "doc_id": DOC_ID,
            "verify_path": VERIFY_PATH,
            "standard": "AICTE APH 2024-2027",
        },
        separators=(",", ":"),
    )
    qr_png_bytes = _make_qr_png_bytes(qr_payload)
    qr_img = RLImage(io.BytesIO(qr_png_bytes), width=34 * mm, height=34 * mm)

    auth_text = Paragraph(
        f"<b>Scan to Verify Document</b><br/><br/>"
        f"<b>Document Reference:</b> {DOC_ID}<br/>"
        f"<b>Verification Endpoint:</b> {VERIFY_PATH}<br/>"
        f"<b>Standard:</b> AICTE Approval Process Handbook (2024-2027)<br/>"
        f"<b>Payload:</b> <font name='Courier' size='7.5'>{qr_payload}</font><br/><br/>"
        f"<i>Note: Use the Nirikshan /scan verifier to inspect document reference integrity against the registered issuer keyring.</i>",
        s["td"],
    )

    t_qr = Table([[qr_img, auth_text]], colWidths=[40 * mm, usable_w - 40 * mm])
    t_qr.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.white),
                ("BOX", (0, 0), (-1, -1), 0.8, NAVY),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (0, 0), (0, 0), "CENTER"),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    story.append(t_qr)

    doc.build(story, onFirstPage=_draw_header_footer, onLaterPages=_draw_header_footer)
    print(f"Generated PDF: {PDF_OUT_PATH}")


def _find_line_box(words: list[dict[str, Any]], page_w: float, page_h: float, phrase_tokens: list[str]) -> dict[str, Any] | None:
    """Locate bounding box covering consecutive words matching phrase_tokens (case-insensitive)."""
    lowered = [w["text"].lower() for w in words]
    targets = [t.lower() for t in phrase_tokens]
    for i in range(len(lowered) - len(targets) + 1):
        if all(targets[j] in lowered[i + j] for j in range(len(targets))):
            matched = words[i : i + len(targets)]
            x0 = min(w["x0"] for w in matched)
            top = min(w["top"] for w in matched)
            x1 = max(w["x1"] for w in matched)
            bottom = max(w["bottom"] for w in matched)
            # Pad slightly for clean highlight
            pad_x = 4.0
            pad_y = 3.0
            return {
                "x": round(max(0.0, (x0 - pad_x) / page_w * 100), 2),
                "y": round(max(0.0, (top - pad_y) / page_h * 100), 2),
                "w": round(min(100.0, (x1 - x0 + 2 * pad_x) / page_w * 100), 2),
                "h": round(min(100.0, (bottom - top + 2 * pad_y) / page_h * 100), 2),
                "text": " ".join(w["text"] for w in matched),
                "pdfCoords": f"p.{{page}} [x:{round(x0)}, y:{round(top)}, w:{round(x1 - x0)}, h:{round(bottom - top)}]",
            }
    return None


def rasterize_and_extract_manifest() -> None:
    pdf_bytes = PDF_OUT_PATH.read_bytes()
    sha256_hex = hashlib.sha256(pdf_bytes).hexdigest()

    # 1. Rasterize actual PDF pages via pypdfium2
    pdfium_doc = pdfium.PdfDocument(str(PDF_OUT_PATH))
    page_images: list[dict[str, Any]] = []
    scale = 180 / 72.0
    try:
        for idx in range(len(pdfium_doc)):
            page = pdfium_doc[idx]
            bitmap = page.render(scale=scale, rotation=0)
            pil_img = bitmap.to_pil()
            img_name = f"dossier-page-{idx + 1}.png"
            img_path = PUBLIC_SAMPLES_DIR / img_name
            pil_img.save(str(img_path), format="PNG", optimize=True)
            page_images.append(
                {
                    "page": idx + 1,
                    "imagePath": f"/samples/{img_name}",
                    "widthPx": pil_img.width,
                    "heightPx": pil_img.height,
                }
            )
    finally:
        pdfium_doc.close()

    # 2. Extract real text and coordinates via pdfplumber
    pages_data: list[dict[str, Any]] = []
    with pdfplumber.open(str(PDF_OUT_PATH)) as plumber_pdf:
        for idx, p in enumerate(plumber_pdf.pages):
            words = p.extract_words()
            raw_text = p.extract_text() or ""
            lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
            pages_data.append(
                {
                    "page": idx + 1,
                    "widthPt": round(float(p.width), 2),
                    "heightPt": round(float(p.height), 2),
                    "wordCount": len(words),
                    "lines": lines,
                    "words": words,
                    "images": p.images,
                }
            )

    def box_from_image(page_num: int, label: str) -> dict[str, Any]:
        pdata = pages_data[page_num - 1]
        imgs = pdata.get("images") or []
        if imgs:
            im = imgs[0]
            pw, ph = pdata["widthPt"], pdata["heightPt"]
            x0, top, x1, bottom = float(im["x0"]), float(im["top"]), float(im["x1"]), float(im["bottom"])
            pad = 3.0
            return {
                "x": round(max(0.0, (x0 - pad) / pw * 100), 2),
                "y": round(max(0.0, (top - pad) / ph * 100), 2),
                "w": round(min(100.0, (x1 - x0 + 2 * pad) / pw * 100), 2),
                "h": round(min(100.0, (bottom - top + 2 * pad) / ph * 100), 2),
                "text": f"QR Code ({VERIFY_PATH})",
                "pdfCoords": f"p.{page_num} [x:{round(x0)}, y:{round(top)}, w:{round(x1 - x0)}, h:{round(bottom - top)}]",
                "label": label,
            }
        return {"x": 10.0, "y": 44.5, "w": 17.5, "h": 14.5, "text": f"QR Code ({VERIFY_PATH})", "pdfCoords": f"p.{page_num}", "label": label}

    def box_from(page_num: int, phrase: list[str], fallback_box: dict[str, float], label: str) -> dict[str, Any]:
        pdata = pages_data[page_num - 1]
        found = _find_line_box(pdata["words"], pdata["widthPt"], pdata["heightPt"], phrase)
        if found:
            found["pdfCoords"] = found["pdfCoords"].format(page=page_num)
            found["label"] = label
            return found
        return {**fallback_box, "text": " ".join(phrase), "pdfCoords": f"p.{page_num}", "label": label}

    # Build step-aligned real PDF highlights from actual extracted coordinates
    step_highlights = {
        "1": {
            "page": 1,
            "boxes": [
                box_from(1, ["Regulatory", "Compliance", "&", "Verification", "Dossier"], {"x": 8, "y": 11, "w": 70, "h": 5}, "Document Title"),
                box_from(1, ["Document", "ID", DOC_ID], {"x": 8, "y": 29, "w": 68, "h": 4}, "Document ID"),
                box_from(1, ["Effective", "Date", "2024-04-01"], {"x": 8, "y": 38, "w": 55, "h": 4}, "Effective Date"),
            ],
            "excerptLines": [
                ln for ln in pages_data[0]["lines"]
                if any(k in ln for k in ("Regulatory Compliance", "Document ID", "Regulatory Standard", "Effective Date"))
            ][:4],
        },
        "2": {
            "page": 6,
            "boxes": [
                box_from_image(6, "Scannable QR"),
                box_from(6, ["Scan", "to", "Verify", "Document"], {"x": 28, "y": 44, "w": 20, "h": 2.5}, "Verification Label"),
                box_from(6, ["Verification", "Endpoint:", VERIFY_PATH], {"x": 28, "y": 48, "w": 46, "h": 2.5}, "Verification Endpoint"),
            ],
            "excerptLines": [
                ln for ln in pages_data[5]["lines"]
                if any(k in ln for k in ("Scan to Verify", "Document Reference", "Verification Endpoint", "Standard:"))
            ][:4],
        },
        "3": {
            "page": 2,
            "boxes": [
                box_from(2, ["2.", "Eligibility", "Requirements"], {"x": 8, "y": 26, "w": 50, "h": 3.5}, "Eligibility Section"),
                box_from(2, ["AICTE-LAND-AREA-002"], {"x": 9, "y": 46, "w": 24, "h": 3.5}, "Contiguous Land Rule"),
                box_from(2, ["Minimum", "Contiguous", "Land", "Area"], {"x": 33, "y": 46, "w": 38, "h": 4}, "Target Field Integrity"),
            ],
            "excerptLines": [
                ln for ln in pages_data[1]["lines"]
                if any(k in ln for k in ("AICTE-LAND-OWN-001", "AICTE-LAND-AREA-002", "2.5 contiguous acres"))
            ][:4],
        },
        "4": {
            "page": 3,
            "boxes": [
                box_from(3, ["4.", "Required", "Documents"], {"x": 8, "y": 46, "w": 38, "h": 3.5}, "Required Documents"),
                box_from(3, ["FIRE_SAFETY_NOC"], {"x": 9, "y": 56, "w": 25, "h": 3.2}, "Fire Safety Issuer"),
                box_from(3, ["FACULTY_MASTER_LIST"], {"x": 9, "y": 73, "w": 26, "h": 3.2}, "Faculty Roster Entity"),
            ],
            "excerptLines": [
                ln for ln in pages_data[2]["lines"]
                if any(k in ln for k in ("FIRE_SAFETY_NOC", "FACULTY_MASTER_LIST", "SOCIETY_REGISTRATION_CERT"))
            ][:4],
        },
        "5": {
            "page": 4,
            "boxes": [
                box_from(4, ["5.", "Rules", "and", "Conditions"], {"x": 8, "y": 7.5, "w": 40, "h": 3.5}, "Rules Section"),
                box_from(4, ["AICTE-INFRA-PLAN-001"], {"x": 9, "y": 19, "w": 24, "h": 3.2}, "Infrastructure Gate"),
                box_from(4, ["AICTE-FAC-FSR-001"], {"x": 9, "y": 38, "w": 24, "h": 3.2}, "Faculty Ratio Gate"),
            ],
            "excerptLines": [
                ln for ln in pages_data[3]["lines"]
                if any(k in ln for k in ("AICTE-INFRA-PLAN-001", "AICTE-FAC-FSR-001", "AICTE-SOC-REG-001"))
            ][:4],
        },
        "6": {
            "page": 5,
            "boxes": [
                box_from(5, ["6.", "Verification", "Process"], {"x": 8, "y": 7.5, "w": 38, "h": 3.5}, "Scrutiny Pipeline"),
                box_from(5, ["6.", "Final", "Scrutiny", "Report:"], {"x": 9, "y": 39, "w": 75, "h": 4}, "Explainable Report"),
                box_from(5, ["7.", "Declaration", "and", "Confirmation"], {"x": 8, "y": 48, "w": 48, "h": 3.5}, "Declaration & Review"),
            ],
            "excerptLines": [
                ln for ln in pages_data[4]["lines"]
                if any(k in ln for k in ("5. Trust Ladder", "6. Final Scrutiny Report", "Automated verification indicators"))
            ][:4],
        },
    }

    manifest = {
        "documentId": DOC_ID,
        "fileName": PDF_OUT_PATH.name,
        "pdfUrl": f"/samples/{PDF_OUT_PATH.name}",
        "sha256": sha256_hex,
        "pageCount": len(page_images),
        "pages": [
            {
                "page": img["page"],
                "imagePath": img["imagePath"],
                "widthPx": img["widthPx"],
                "heightPx": img["heightPx"],
                "wordCount": pages_data[idx]["wordCount"],
                "excerpt": pages_data[idx]["lines"][:6],
            }
            for idx, img in enumerate(page_images)
        ],
        "stepHighlights": step_highlights,
    }

    MANIFEST_OUT_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Generated manifest: {MANIFEST_OUT_PATH} (sha256={sha256_hex[:12]}...)")


if __name__ == "__main__":
    build_official_pdf()
    rasterize_and_extract_manifest()
