import io
import datetime
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

from app.models import ReconciliationItem

def set_cell_background(cell, fill_hex):
    shading_xml = f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>'
    cell._tc.get_or_add_tcPr().append(parse_xml(shading_xml))

def generate_bank_letter_docx(item: ReconciliationItem, bank_name: str = "HDFC Bank Ltd") -> bytes:
    doc = Document()
    
    # Page Margins
    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.8)
        section.right_margin = Inches(0.8)

    # Header / Letterhead
    p_header = doc.add_paragraph()
    p_header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run_company = p_header.add_run("ACME EXPORTS INDIA PRIVATE LIMITED\n")
    run_company.bold = True
    run_company.font.size = Pt(12)
    run_company.font.color.rgb = RGBColor(15, 23, 42)
    
    run_address = p_header.add_run("Plot 42, Export Promotion Industrial Park, MIDC, Navi Mumbai - 400705\nIEC No: 0319482012 | PAN: AAACA1234F | GSTIN: 27AAACA1234F1Z5\nEmail: trade.compliance@acme-exports.in\n")
    run_address.font.size = Pt(8.5)
    run_address.font.color.rgb = RGBColor(100, 116, 139)

    doc.add_paragraph().paragraph_format.space_after = Pt(4)

    # Date
    today_str = datetime.date.today().strftime("%d %B %Y")
    p_date = doc.add_paragraph()
    p_date.add_run(f"Date: {today_str}\n").bold = True
    p_date.paragraph_format.space_after = Pt(12)

    # Recipient
    p_to = doc.add_paragraph()
    p_to.add_run("To,\nThe Branch Manager / Inward Remittance Desk\n").bold = True
    p_to.add_run(f"{bank_name}\nTrade Services & International Operations Department\nFort Branch, Mumbai - 400001\n")
    p_to.paragraph_format.space_after = Pt(14)

    # Subject Line
    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.left_indent = Inches(0.2)
    p_sub.paragraph_format.right_indent = Inches(0.2)
    p_sub.paragraph_format.space_after = Pt(14)
    run_sub_lbl = p_sub.add_run("SUBJECT: ")
    run_sub_lbl.bold = True
    run_sub_lbl.font.size = Pt(10.5)
    run_sub = p_sub.add_run(f"Request for Issuance of IRM & EDPMS Knock-Off / Regularization against Shipping Bill No. {item.sb_number} (Port: {item.port_code})")
    run_sub.bold = True
    run_sub.font.size = Pt(10.5)
    run_sub.font.color.rgb = RGBColor(15, 23, 42)

    # Salutation & Body
    doc.add_paragraph("Dear Sir / Madam,")
    
    p_body1 = doc.add_paragraph(
        f"We refer to the export transaction effected by us through Customs Port {item.port_code} under Shipping Bill No. {item.sb_number} dated {item.sb_date}, corresponding to Commercial Invoice No. {item.invoice_no} for an aggregate FOB value of {item.currency} {item.fob_amount:,.2f}."
    )
    p_body1.paragraph_format.space_after = Pt(8)

    credit_desc = f"{item.currency} {item.matched_credit_fcy:,.2f}" if item.matched_credit_fcy else "Awaiting Credit"
    inr_desc = f"INR {item.matched_credit_inr:,.2f}" if item.matched_credit_inr else "N/A"
    irm_desc = item.matched_bank_ref or "Refer Attached Statement"

    p_body2 = doc.add_paragraph(
        f"We confirm that the inward export proceeds amounting to {credit_desc} (equivalent to {inr_desc}) have been received into our Current Account via Foreign Inward Remittance Reference / UTR {irm_desc}."
    )
    p_body2.paragraph_format.space_after = Pt(10)

    # Summary Table
    table = doc.add_table(rows=7, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    
    col_widths = [Inches(2.5), Inches(4.0)]
    for row in table.rows:
        for i, w in enumerate(col_widths):
            row.cells[i].width = w

    fields = [
        ("Shipping Bill Number & Date", f"{item.sb_number} dated {item.sb_date}"),
        ("Customs Port of Export", f"{item.port_code}"),
        ("Commercial Invoice Number", f"{item.invoice_no}"),
        ("FOB Invoice Amount (USD)", f"${item.fob_amount:,.2f}"),
        ("Realized Bank Inward (USD / INR)", f"${item.matched_credit_fcy or 0:,.2f} / INR {item.matched_credit_inr or 0:,.2f}"),
        ("Foreign Deduction / Intermediary Fee", f"${abs(item.fee_variance_amount):,.2f} ({abs(item.fee_variance_pct):.2f}%)"),
        ("Inward Remittance Message (IRM) / UTR", f"{irm_desc}"),
    ]

    for idx, (label, val) in enumerate(fields):
        c0 = table.cell(idx, 0)
        c1 = table.cell(idx, 1)
        c0.text = label
        c1.text = val
        c0.paragraphs[0].runs[0].font.bold = True
        c0.paragraphs[0].runs[0].font.size = Pt(9.5)
        c1.paragraphs[0].runs[0].font.size = Pt(9.5)
        set_cell_background(c0, "F8FAFC")
        set_cell_background(c1, "FFFFFF")

    doc.add_paragraph().paragraph_format.space_after = Pt(8)

    # RBI Declaration / Justification Clause
    p_just = doc.add_paragraph()
    p_just.paragraph_format.space_after = Pt(8)
    if item.fee_variance_amount and abs(item.fee_variance_pct) > 0.05:
        p_just.add_run(
            f"Explanation for Deduction Variance: The variance of USD {abs(item.fee_variance_amount):,.2f} ({abs(item.fee_variance_pct):.2f}%) represents allowable foreign banking / intermediary SWIFT handling charges deducted at source by the overseas correspondent bank. Under Master Direction on Export of Goods and Services (FED Master Direction No. 16/2015-16, Part III, Section C), AD Category-I banks are empowered to regularize and knock-off EDPMS bills where deductions towards customary banking charges/commission do not exceed 10% of FOB value."
        )
    else:
        p_just.add_run(
            "We confirm that 100% of the invoice proceeds have been realized without unpermitted deductions, satisfying full export realization within the prescribed 9-month timeframe under Foreign Exchange Management Act (FEMA) regulations."
        )

    p_req = doc.add_paragraph(
        "In view of the above, we request you to kindly generate the Inward Remittance Message (IRM) in the RBI EDPMS portal and close / knock-off the pending export entry against Shipping Bill No. "
        f"{item.sb_number} to prevent caution listing."
    )
    p_req.paragraph_format.space_after = Pt(14)

    # Sign-off
    p_sign = doc.add_paragraph()
    p_sign.add_run("Thanking you,\nYours faithfully,\nFor ACME EXPORTS INDIA PRIVATE LIMITED\n\n\n\n").bold = True
    p_sign.add_run("Authorized Signatory\nName: Rajesh Sharma\nDesignation: Head of Finance & Foreign Trade Compliance\n")
    
    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()

def generate_bank_letter_pdf(item: ReconciliationItem, bank_name: str = "HDFC Bank Ltd") -> bytes:
    """Generate an official high-trust PDF of the Bank Request Letter."""
    out = io.BytesIO()
    doc = SimpleDocTemplate(out, pagesize=letter, rightMargin=45, leftMargin=45, topMargin=45, bottomMargin=45)
    
    styles = getSampleStyleSheet()
    normal = styles['Normal']
    
    style_company = ParagraphStyle(
        'CompanyHeader',
        parent=normal,
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        alignment=2, # Right
        textColor=colors.HexColor('#0F172A')
    )
    style_address = ParagraphStyle(
        'CompanySub',
        parent=normal,
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        alignment=2,
        textColor=colors.HexColor('#64748B')
    )
    style_sub = ParagraphStyle(
        'Subject',
        parent=normal,
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#0F172A')
    )
    style_body = ParagraphStyle(
        'Body',
        parent=normal,
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor('#1E293B')
    )
    style_table_lbl = ParagraphStyle(
        'TableLbl',
        parent=normal,
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#334155')
    )
    style_table_val = ParagraphStyle(
        'TableVal',
        parent=normal,
        fontName='Helvetica',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#0F172A')
    )

    story = []
    
    # Letterhead
    story.append(Paragraph("ACME EXPORTS INDIA PRIVATE LIMITED", style_company))
    story.append(Paragraph("Plot 42, Export Promotion Industrial Park, MIDC, Navi Mumbai - 400705<br/>IEC No: 0319482012 | PAN: AAACA1234F | GSTIN: 27AAACA1234F1Z5<br/>Email: trade.compliance@acme-exports.in", style_address))
    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#CBD5E1'), spaceAfter=12))

    # Date
    today_str = datetime.date.today().strftime("%d %B %Y")
    story.append(Paragraph(f"<b>Date:</b> {today_str}", style_body))
    story.append(Spacer(1, 10))

    # Recipient
    to_text = f"<b>To,</b><br/><b>The Branch Manager / Inward Remittance Desk</b><br/>{bank_name}<br/>Trade Services & International Operations Department<br/>Fort Branch, Mumbai - 400001"
    story.append(Paragraph(to_text, style_body))
    story.append(Spacer(1, 12))

    # Subject
    sub_text = f"<b>SUBJECT: Request for Issuance of IRM & EDPMS Knock-Off / Regularization against Shipping Bill No. {item.sb_number} (Port: {item.port_code})</b>"
    story.append(Paragraph(sub_text, style_sub))
    story.append(Spacer(1, 10))

    # Salutation & Body
    story.append(Paragraph("Dear Sir / Madam,", style_body))
    story.append(Spacer(1, 6))

    b1 = f"We refer to the export transaction effected by us through Customs Port <b>{item.port_code}</b> under Shipping Bill No. <b>{item.sb_number}</b> dated <b>{item.sb_date}</b>, corresponding to Commercial Invoice No. <b>{item.invoice_no}</b> for an aggregate FOB value of <b>{item.currency} {item.fob_amount:,.2f}</b>."
    story.append(Paragraph(b1, style_body))
    story.append(Spacer(1, 6))

    credit_desc = f"{item.currency} {item.matched_credit_fcy:,.2f}" if item.matched_credit_fcy else "Awaiting Credit"
    inr_desc = f"INR {item.matched_credit_inr:,.2f}" if item.matched_credit_inr else "N/A"
    irm_desc = item.matched_bank_ref or "Attached Remittance Advice"

    b2 = f"We confirm that the inward export proceeds amounting to <b>{credit_desc}</b> (equivalent to <b>{inr_desc}</b>) have been credited to our Foreign Inward Remittance Account via Reference / UTR <b>{irm_desc}</b>."
    story.append(Paragraph(b2, style_body))
    story.append(Spacer(1, 10))

    # Table of particulars
    data = [
        [Paragraph("Shipping Bill Number & Date", style_table_lbl), Paragraph(f"{item.sb_number} dated {item.sb_date}", style_table_val)],
        [Paragraph("Customs Port of Export", style_table_lbl), Paragraph(f"{item.port_code}", style_table_val)],
        [Paragraph("Commercial Invoice Number", style_table_lbl), Paragraph(f"{item.invoice_no}", style_table_val)],
        [Paragraph("FOB Invoice Amount (USD)", style_table_lbl), Paragraph(f"${item.fob_amount:,.2f}", style_table_val)],
        [Paragraph("Realized Bank Inward (USD / INR)", style_table_lbl), Paragraph(f"${item.matched_credit_fcy or 0:,.2f} / INR {item.matched_credit_inr or 0:,.2f}", style_table_val)],
        [Paragraph("Foreign Intermediary Fee / Deduction", style_table_lbl), Paragraph(f"${abs(item.fee_variance_amount):,.2f} ({abs(item.fee_variance_pct):.2f}%)", style_table_val)],
        [Paragraph("IRM Reference / UTR", style_table_lbl), Paragraph(f"{irm_desc}", style_table_val)],
    ]

    t = Table(data, colWidths=[200, 320])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#F8FAFC')),
        ('BACKGROUND', (1, 0), (1, -1), colors.white),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#0F172A')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(t)
    story.append(Spacer(1, 10))

    # Explanation Clause
    if item.fee_variance_amount and abs(item.fee_variance_pct) > 0.05:
        explanation = f"<b>Explanation for Deduction Variance:</b> The variance of USD {abs(item.fee_variance_amount):,.2f} ({abs(item.fee_variance_pct):.2f}%) represents allowable foreign banking / intermediary SWIFT handling charges deducted at source. Under Master Direction on Export of Goods and Services (FED Master Direction No. 16/2015-16, Part III, Section C), AD Category-I banks are empowered to regularize and knock-off EDPMS bills where deductions towards customary banking charges/commission do not exceed 10% of FOB value."
    else:
        explanation = "<b>Compliance Declaration:</b> We confirm that 100% of the invoice proceeds have been realized without unauthorized deductions, satisfying full export realization within the prescribed 9-month timeframe under Foreign Exchange Management Act (FEMA) regulations."

    story.append(Paragraph(explanation, style_body))
    story.append(Spacer(1, 6))

    story.append(Paragraph(f"In view of the above, we request you to kindly generate the Inward Remittance Message (IRM) in the RBI EDPMS portal and close / knock-off the pending export entry against Shipping Bill No. <b>{item.sb_number}</b> to prevent caution listing.", style_body))
    story.append(Spacer(1, 14))

    # Signature
    story.append(Paragraph("<b>Yours faithfully,<br/>For ACME EXPORTS INDIA PRIVATE LIMITED</b><br/><br/><br/><b>Authorized Signatory</b><br/>Name: Rajesh Sharma<br/>Designation: Head of Finance & Foreign Trade Compliance", style_body))

    doc.build(story)
    return out.getvalue()
