import io
import datetime
from typing import List
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

from app.models import ReconciliationItem, IDPMSReconciliationItem, EbrcAuditItem

# ============================================================================
# Institutional Banking Styling Standards
# ============================================================================

FONT_NAME = "Calibri"

# Native Excel Number Formats
INR_ACCOUNTING_FORMAT = '[$\u20B9-4009] #,##,##0.00;-[$\u20B9-4009] #,##,##0.00;"-"'
USD_ACCOUNTING_FORMAT = '$#,##0.00;-$#,##0.00;"-"'
PERCENT_FORMAT = '0.00%;-0.00%;"-"'

NAVY_HEADER_FILL = PatternFill(start_color="0F2942", end_color="0F2942", fill_type="solid")
WHITE_HEADER_FONT = Font(name=FONT_NAME, size=10, bold=True, color="FFFFFF")

BANNER_TITLE_FONT = Font(name=FONT_NAME, size=13, bold=True, color="FFFFFF")
BANNER_TITLE_FILL = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
BANNER_SUB_FONT = Font(name=FONT_NAME, size=9.5, color="CBD5E1")
BANNER_SUB_FILL = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")

DATA_FONT = Font(name=FONT_NAME, size=10, color="0F172A")
DATA_FONT_MUTED = Font(name=FONT_NAME, size=9.5, color="475569")
BOLD_DATA_FONT = Font(name=FONT_NAME, size=10, bold=True, color="0F172A")

ZEBRA_WHITE_FILL = PatternFill(start_color="FFFFFF", end_color="FFFFFF", fill_type="solid")
ZEBRA_LIGHT_FILL = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")

TOTAL_FILL = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
TOTAL_FONT = Font(name=FONT_NAME, size=10.5, bold=True, color="0F172A")

BORDER_THIN_SIDE = Side(style='thin', color="CBD5E1")
BORDER_MEDIUM_TOP = Side(style='medium', color="0F2942")
BORDER_DOUBLE_BOTTOM = Side(style='double', color="0F2942")

CELL_BORDER = Border(left=BORDER_THIN_SIDE, right=BORDER_THIN_SIDE, top=BORDER_THIN_SIDE, bottom=BORDER_THIN_SIDE)
TOTAL_ROW_BORDER = Border(left=BORDER_THIN_SIDE, right=BORDER_THIN_SIDE, top=BORDER_MEDIUM_TOP, bottom=BORDER_DOUBLE_BOTTOM)

STATUS_FILLS = {
    "Matched": PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid"),
    "Reg4_2": PatternFill(start_color="E0F2FE", end_color="E0F2FE", fill_type="solid"),
    "Variance": PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid"),
    "Overdue": PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid"),
    "Exempt": PatternFill(start_color="F3E8FF", end_color="F3E8FF", fill_type="solid"),
}

STATUS_FONTS = {
    "Matched": Font(name=FONT_NAME, size=9.5, bold=True, color="166534"),
    "Reg4_2": Font(name=FONT_NAME, size=9.5, bold=True, color="0369A1"),
    "Variance": Font(name=FONT_NAME, size=9.5, bold=True, color="92400E"),
    "Overdue": Font(name=FONT_NAME, size=9.5, bold=True, color="991B1B"),
    "Exempt": Font(name=FONT_NAME, size=9.5, bold=True, color="6B21A8"),
}


def setup_landscape_page(ws, freeze_cell="A6"):
    ws.views.sheetView[0].showGridLines = True
    ws.freeze_panes = freeze_cell
    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0


def auto_fit_columns(ws, min_col=1, max_col=None, min_width=14, padding=5):
    if max_col is None:
        max_col = ws.max_column
    for col_idx in range(min_col, max_col + 1):
        col_letter = get_column_letter(col_idx)
        max_len = 0
        for cell in ws[col_letter]:
            if cell.row in [1, 2, 3]:
                continue
            val = cell.value
            if val is not None:
                val_str = str(val)
                if val_str.startswith('='):
                    val_len = 16
                elif isinstance(val, (int, float)):
                    val_len = len(f"{val:,.2f}") + 5
                else:
                    val_len = len(val_str)
                if val_len > max_len:
                    max_len = val_len
        ws.column_dimensions[col_letter].width = max(max_len + padding, min_width)


def set_cell_background(cell, fill_hex):
    shading_xml = f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>'
    cell._tc.get_or_add_tcPr().append(parse_xml(shading_xml))


# ============================================================================
# 1. RBI Reg 4(2) Consolidated Quarterly Self-Declaration (Word, PDF, Excel)
# ============================================================================

def generate_quarterly_self_declaration_docx(
    export_items: List[ReconciliationItem],
    import_items: List[IDPMSReconciliationItem],
    quarter: str = "Q3 (Oct-Dec 2026)",
    bank_name: str = "HDFC Bank Ltd"
) -> bytes:
    doc = Document()
    for s in doc.sections:
        s.top_margin = Inches(0.8)
        s.bottom_margin = Inches(0.8)
        s.left_margin = Inches(0.8)
        s.right_margin = Inches(0.8)

    # Header
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r1 = p.add_run("ACME EXPORTS INDIA PRIVATE LIMITED\n")
    r1.bold = True
    r1.font.name = "Calibri"
    r1.font.size = Pt(11.5)
    r2 = p.add_run("IEC: 0319482012 | PAN: AAACA1234F | AD Code: 0510008\nPlot 42, Export Promotion Industrial Park, Navi Mumbai - 400705\n")
    r2.font.name = "Calibri"
    r2.font.size = Pt(8.5)
    r2.font.color.rgb = RGBColor(100, 116, 139)

    doc.add_paragraph(f"Date: {datetime.date.today().strftime('%d %B %Y')}").paragraph_format.space_after = Pt(8)

    p_to = doc.add_paragraph()
    p_to.add_run("To,\nThe Branch Manager / Foreign Trade Compliance Desk\n").bold = True
    p_to.add_run(f"{bank_name}\nAuthorized Dealer Category-I Branch, Mumbai\n")
    p_to.paragraph_format.space_after = Pt(12)

    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_after = Pt(12)
    p_sub.add_run("SUBJECT: ").bold = True
    p_sub.add_run(f"Consolidated Quarterly Self-Declaration under Regulation 4(2) of Foreign Exchange Management (Export & Import of Goods & Services) Regulations, 2026 for {quarter}").bold = True

    doc.add_paragraph("Dear Sir / Madam,")
    doc.add_paragraph(
        "In accordance with Regulation 4(2) of the Foreign Exchange Management (Export and Import of Goods and Services) Regulations, 2026 (effective October 1, 2026), read with RBI circulars dated September 22, 2026 and November 2, 2026, we hereby submit our Consolidated Quarterly Self-Declaration for all export and import transactions valued at or below INR 10,00,000 (Rupees Ten Lakhs each)."
    )

    exp_tot = sum(e.inr_value for e in export_items)
    imp_tot = sum(i.cif_inr for i in import_items)

    doc.add_paragraph(
        f"1. Export Transactions (EDPMS): A total of {len(export_items)} export shipping bills with aggregate FOB value of INR {exp_tot:,.2f} have been fully realized or adjusted for customary marketplace commission/discounts within permitted thresholds.\n"
        f"2. Import Transactions (IDPMS): A total of {len(import_items)} import bills of entry / service entries with aggregate CIF value of INR {imp_tot:,.2f} are certified as settled in compliance with FEMA guidelines."
    )

    doc.add_paragraph(
        "Statutory Affirmation: We certify that the detailed schedule attached hereto represents true and genuine commercial transactions where value deductions (if any) are on account of customary e-commerce fees, foreign banking charges, quality adjustments, or trade discounts permitted under the consolidated declaration framework without requiring individual write-off approvals."
    )

    # Summary Table with clean INR labels (No tofu characters)
    tbl = doc.add_table(rows=4, cols=3)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_headers = ["Category", "Eligible Transactions (<= INR 10L)", "Aggregate Value (INR)"]
    for idx, th in enumerate(tbl_headers):
        cell = tbl.cell(0, idx)
        cell.text = th
        cell.paragraphs[0].runs[0].bold = True
        cell.paragraphs[0].runs[0].font.size = Pt(9.5)
        set_cell_background(cell, "F1F5F9")

    data = [
        ("Export Shipping Bills (EDPMS)", f"{len(export_items)} Entries", f"INR {exp_tot:,.2f}"),
        ("Import Bills of Entry (IDPMS)", f"{len(import_items)} Entries", f"INR {imp_tot:,.2f}"),
        ("Total Consolidated Declaration", f"{len(export_items)+len(import_items)} Entries", f"INR {exp_tot+imp_tot:,.2f}")
    ]
    for row_idx, row_data in enumerate(data, start=1):
        for col_idx, text in enumerate(row_data):
            cell = tbl.cell(row_idx, col_idx)
            cell.text = text
            if row_idx == 3:
                cell.paragraphs[0].runs[0].bold = True
            cell.paragraphs[0].runs[0].font.size = Pt(9)

    doc.add_paragraph(
        "\nWe request you to accept this quarterly consolidated declaration to update and regularize our EDPMS and IDPMS records on the Reserve Bank of India portal."
    )

    p_sign = doc.add_paragraph()
    p_sign.add_run("\nYours faithfully,\nFor ACME EXPORTS INDIA PRIVATE LIMITED\n\n\n").bold = True
    p_sign.add_run("Authorized Signatory\nName: Rajesh Sharma\nDesignation: Head of Finance & Regulatory Trade Compliance\n")

    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()


def generate_quarterly_self_declaration_pdf(
    export_items: List[ReconciliationItem],
    import_items: List[IDPMSReconciliationItem],
    quarter: str = "Q3 (Oct-Dec 2026)",
    bank_name: str = "HDFC Bank Ltd"
) -> bytes:
    out = io.BytesIO()
    doc = SimpleDocTemplate(out, pagesize=letter, rightMargin=45, leftMargin=45, topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()
    normal = styles['Normal']

    style_company = ParagraphStyle('Comp', parent=normal, fontName='Helvetica-Bold', fontSize=12, alignment=2, textColor=colors.HexColor('#0F172A'))
    style_sub = ParagraphStyle('Sub', parent=normal, fontName='Helvetica', fontSize=8, alignment=2, textColor=colors.HexColor('#64748B'))
    style_heading = ParagraphStyle('Head', parent=normal, fontName='Helvetica-Bold', fontSize=10, leading=14, textColor=colors.HexColor('#0F172A'))
    style_body = ParagraphStyle('Body', parent=normal, fontName='Helvetica', fontSize=9, leading=13, textColor=colors.HexColor('#1E293B'))

    story = []
    story.append(Paragraph("ACME EXPORTS INDIA PRIVATE LIMITED", style_company))
    story.append(Paragraph("IEC: 0319482012 | PAN: AAACA1234F | AD Code: 0510008<br/>Navi Mumbai - 400705", style_sub))
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#0F172A'), spaceAfter=10))

    story.append(Paragraph(f"<b>Date:</b> {datetime.date.today().strftime('%d %B %Y')}", style_body))
    story.append(Spacer(1, 8))
    story.append(Paragraph(f"<b>To,</b><br/><b>The Branch Manager / Trade Finance Desk</b><br/>{bank_name}, Mumbai Branch", style_body))
    story.append(Spacer(1, 10))

    sub = f"<b>SUBJECT: Consolidated Quarterly Self-Declaration under Regulation 4(2) of FEMA 2026 for {quarter}</b>"
    story.append(Paragraph(sub, style_heading))
    story.append(Spacer(1, 8))

    story.append(Paragraph("Dear Sir / Madam,", style_body))
    story.append(Spacer(1, 6))

    b1 = "In accordance with <b>Regulation 4(2) of the Foreign Exchange Management (Export and Import of Goods and Services) Regulations, 2026</b>, read with RBI circulars dated September 22, 2026 and November 2, 2026, we hereby submit our Consolidated Quarterly Self-Declaration for all export and import transactions valued at or below <b>INR 10,00,000 (Rupees Ten Lakhs each)</b>."
    story.append(Paragraph(b1, style_body))
    story.append(Spacer(1, 6))

    exp_tot = sum(e.inr_value for e in export_items)
    imp_tot = sum(i.cif_inr for i in import_items)

    # Use clean ASCII "INR " in table to avoid tofu box glyphs in ReportLab Helvetica
    table_data = [
        [Paragraph("<b>Category</b>", style_body), Paragraph("<b>Eligible Transactions (&lt;= INR 10L)</b>", style_body), Paragraph("<b>Aggregate Value (INR)</b>", style_body)],
        [Paragraph("Export Shipping Bills (EDPMS)", style_body), Paragraph(f"{len(export_items)} Entries", style_body), Paragraph(f"INR {exp_tot:,.2f}", style_body)],
        [Paragraph("Import Bills of Entry (IDPMS)", style_body), Paragraph(f"{len(import_items)} Entries", style_body), Paragraph(f"INR {imp_tot:,.2f}", style_body)],
        [Paragraph("<b>Total Consolidated Declaration</b>", style_body), Paragraph(f"<b>{len(export_items)+len(import_items)} Entries</b>", style_body), Paragraph(f"<b>INR {exp_tot+imp_tot:,.2f}</b>", style_body)]
    ]
    t = Table(table_data, colWidths=[180, 160, 180])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F1F5F9')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t)
    story.append(Spacer(1, 10))

    b2 = "<b>Statutory Declaration:</b> We certify that value deductions, marketplace charges, or fee variances in the declared entries are within allowable commercial limits under Regulation 4(2), entitling immediate regularized closure in EDPMS and IDPMS without individual case-by-case bank certificates."
    story.append(Paragraph(b2, style_body))
    story.append(Spacer(1, 12))

    story.append(Paragraph("<b>Yours faithfully,<br/>For ACME EXPORTS INDIA PRIVATE LIMITED</b><br/><br/><br/><b>Authorized Signatory</b><br/>Name: Rajesh Sharma<br/>Designation: Head of Finance & Regulatory Compliance", style_body))

    doc.build(story)
    return out.getvalue()


def generate_quarterly_self_declaration_excel(
    export_items: List[ReconciliationItem],
    import_items: List[IDPMSReconciliationItem]
) -> bytes:
    """Generate Institutional Reg 4(2) Excel Schedule with live SUM formulas and true numeric cells."""
    wb = Workbook()
    today_str = datetime.date.today().strftime('%d-%b-%Y')

    # Sheet 1: Export <= 10L
    ws1 = wb.active
    ws1.title = "Exports Schedule (<= 10L)"
    setup_landscape_page(ws1, freeze_cell="A6")

    ws1.merge_cells("A1:K1")
    ws1["A1"] = "FEMA 2026 REGULATION 4(2) CONSOLIDATED EXPORT SCHEDULE (VALUE <= INR 10 LAKHS)"
    ws1["A1"].font = BANNER_TITLE_FONT
    ws1["A1"].fill = BANNER_TITLE_FILL
    ws1["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws1.row_dimensions[1].height = 32

    ws1.merge_cells("A2:K2")
    ws1["A2"] = f"Entity: ACME EXPORTS INDIA PVT LTD | IEC: 0319482012 | Audit Date: {today_str}"
    ws1["A2"].font = BANNER_SUB_FONT
    ws1["A2"].fill = BANNER_SUB_FILL
    ws1["A2"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws1.row_dimensions[2].height = 20

    ws1.merge_cells("A3:K3")
    ws1["A3"] = "Statutory Waiver: Regularized under quarterly self-declaration without individual AD Category-I bank certificate."
    ws1["A3"].font = Font(name=FONT_NAME, size=9, italic=True, color="64748B")
    ws1["A3"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws1.row_dimensions[3].height = 18

    headers1 = [
        ("Shipping Bill #", "center"),
        ("SB Date", "center"),
        ("Port Code", "center"),
        ("Invoice No", "center"),
        ("Buyer Name", "left"),
        ("Currency", "center"),
        ("FOB Value (FCY)", "right"),
        ("Value in INR (₹)", "right"),
        ("Matched Credit (FCY)", "right"),
        ("Fee / FX Var %", "right"),
        ("Regularization Status", "center")
    ]
    ws1.row_dimensions[5].height = 28
    for col_idx, (h_text, align) in enumerate(headers1, 1):
        cell = ws1.cell(row=5, column=col_idx, value=h_text)
        cell.font = WHITE_HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal=align, vertical="center", wrap_text=True)
        cell.border = CELL_BORDER

    r = 6
    start_row1 = 6
    for idx, it in enumerate(export_items):
        ws1.row_dimensions[r].height = 22
        fill = ZEBRA_LIGHT_FILL if idx % 2 == 1 else ZEBRA_WHITE_FILL

        ws1.cell(row=r, column=1, value=it.sb_number).alignment = Alignment(horizontal="center", vertical="center")
        ws1.cell(row=r, column=2, value=it.sb_date).alignment = Alignment(horizontal="center", vertical="center")
        ws1.cell(row=r, column=3, value=it.port_code).alignment = Alignment(horizontal="center", vertical="center")
        ws1.cell(row=r, column=4, value=it.invoice_no).alignment = Alignment(horizontal="center", vertical="center")
        ws1.cell(row=r, column=5, value=it.buyer_name).alignment = Alignment(horizontal="left", vertical="center")
        ws1.cell(row=r, column=6, value=it.currency).alignment = Alignment(horizontal="center", vertical="center")

        c7 = ws1.cell(row=r, column=7, value=float(round(it.fob_amount, 2)))
        c7.number_format = USD_ACCOUNTING_FORMAT
        c7.alignment = Alignment(horizontal="right", vertical="center")

        c8 = ws1.cell(row=r, column=8, value=float(round(it.inr_value, 2)))
        c8.number_format = INR_ACCOUNTING_FORMAT
        c8.alignment = Alignment(horizontal="right", vertical="center")

        c9 = ws1.cell(row=r, column=9, value=float(round(it.matched_credit_fcy or 0.0, 2)))
        c9.number_format = USD_ACCOUNTING_FORMAT
        c9.alignment = Alignment(horizontal="right", vertical="center")

        var_float = (it.fee_variance_pct / 100.0) if it.matched_credit_fcy else 0.0
        c10 = ws1.cell(row=r, column=10, value=float(round(var_float, 4)))
        c10.number_format = PERCENT_FORMAT
        c10.alignment = Alignment(horizontal="right", vertical="center")

        c11 = ws1.cell(row=r, column=11, value=it.status)
        c11.alignment = Alignment(horizontal="center", vertical="center")
        c11.fill = STATUS_FILLS["Reg4_2"]
        c11.font = STATUS_FONTS["Reg4_2"]

        for c_idx in range(1, 12):
            cell_item = ws1.cell(row=r, column=c_idx)
            cell_item.border = CELL_BORDER
            cell_item.font = DATA_FONT if c_idx != 11 else STATUS_FONTS["Reg4_2"]
            if c_idx != 11:
                cell_item.fill = fill
        r += 1

    end_row1 = r - 1

    # Total Row with LIVE Excel =SUM(...) formulas
    ws1.row_dimensions[r].height = 24
    ws1.merge_cells(f"A{r}:F{r}")
    tot1 = ws1.cell(row=r, column=1, value="TOTAL ELIGIBLE EXPORTS (<= INR 10 LAKHS)")
    tot1.font = TOTAL_FONT
    tot1.alignment = Alignment(horizontal="right", vertical="center", indent=1)

    c7_tot = ws1.cell(row=r, column=7, value=f"=SUM(G{start_row1}:G{end_row1})" if end_row1 >= start_row1 else 0.0)
    c7_tot.font = TOTAL_FONT
    c7_tot.number_format = USD_ACCOUNTING_FORMAT
    c7_tot.alignment = Alignment(horizontal="right", vertical="center")

    c8_tot = ws1.cell(row=r, column=8, value=f"=SUM(H{start_row1}:H{end_row1})" if end_row1 >= start_row1 else 0.0)
    c8_tot.font = TOTAL_FONT
    c8_tot.number_format = INR_ACCOUNTING_FORMAT
    c8_tot.alignment = Alignment(horizontal="right", vertical="center")

    c9_tot = ws1.cell(row=r, column=9, value=f"=SUM(I{start_row1}:I{end_row1})" if end_row1 >= start_row1 else 0.0)
    c9_tot.font = TOTAL_FONT
    c9_tot.number_format = USD_ACCOUNTING_FORMAT
    c9_tot.alignment = Alignment(horizontal="right", vertical="center")

    for c_idx in range(1, 12):
        cell_item = ws1.cell(row=r, column=c_idx)
        cell_item.border = TOTAL_ROW_BORDER
        cell_item.fill = TOTAL_FILL

    if end_row1 >= start_row1:
        ws1.auto_filter.ref = f"A5:K{end_row1}"
    auto_fit_columns(ws1, min_col=1, max_col=11, min_width=14)

    # Sheet 2: Imports <= 10L
    ws2 = wb.create_sheet(title="Imports Schedule (<= 10L)")
    setup_landscape_page(ws2, freeze_cell="A6")

    ws2.merge_cells("A1:K1")
    ws2["A1"] = "FEMA 2026 REGULATION 4(2) CONSOLIDATED IMPORT SCHEDULE (VALUE <= INR 10 LAKHS)"
    ws2["A1"].font = BANNER_TITLE_FONT
    ws2["A1"].fill = BANNER_TITLE_FILL
    ws2["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws2.row_dimensions[1].height = 32

    ws2.merge_cells("A2:K2")
    ws2["A2"] = f"Entity: ACME EXPORTS INDIA PVT LTD | IEC: 0319482012 | Audit Date: {today_str}"
    ws2["A2"].font = BANNER_SUB_FONT
    ws2["A2"].fill = BANNER_SUB_FILL
    ws2["A2"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws2.row_dimensions[2].height = 20

    ws2.merge_cells("A3:K3")
    ws2["A3"] = "Statutory Waiver: Regularized under quarterly self-declaration without individual AD Category-I bank certificate."
    ws2["A3"].font = Font(name=FONT_NAME, size=9, italic=True, color="64748B")
    ws2["A3"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws2.row_dimensions[3].height = 18

    headers2 = [
        ("BoE Number", "center"),
        ("BoE Date", "center"),
        ("Port Code", "center"),
        ("Invoice No", "center"),
        ("Supplier Name", "left"),
        ("Import Type", "center"),
        ("CIF Value (FCY)", "right"),
        ("CIF Value in INR (₹)", "right"),
        ("Paid Amount (FCY)", "right"),
        ("Variance %", "right"),
        ("IDPMS Status", "center")
    ]
    ws2.row_dimensions[5].height = 28
    for col_idx, (h_text, align) in enumerate(headers2, 1):
        cell = ws2.cell(row=5, column=col_idx, value=h_text)
        cell.font = WHITE_HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal=align, vertical="center", wrap_text=True)
        cell.border = CELL_BORDER

    r = 6
    start_row2 = 6
    for idx, it in enumerate(import_items):
        ws2.row_dimensions[r].height = 22
        fill = ZEBRA_LIGHT_FILL if idx % 2 == 1 else ZEBRA_WHITE_FILL

        ws2.cell(row=r, column=1, value=it.boe_number).alignment = Alignment(horizontal="center", vertical="center")
        ws2.cell(row=r, column=2, value=it.boe_date).alignment = Alignment(horizontal="center", vertical="center")
        ws2.cell(row=r, column=3, value=it.port_code).alignment = Alignment(horizontal="center", vertical="center")
        ws2.cell(row=r, column=4, value=it.invoice_no).alignment = Alignment(horizontal="center", vertical="center")
        ws2.cell(row=r, column=5, value=it.supplier_name).alignment = Alignment(horizontal="left", vertical="center")
        ws2.cell(row=r, column=6, value=it.import_type).alignment = Alignment(horizontal="center", vertical="center")

        c7 = ws2.cell(row=r, column=7, value=float(round(it.cif_value, 2)))
        c7.number_format = USD_ACCOUNTING_FORMAT
        c7.alignment = Alignment(horizontal="right", vertical="center")

        c8 = ws2.cell(row=r, column=8, value=float(round(it.cif_inr, 2)))
        c8.number_format = INR_ACCOUNTING_FORMAT
        c8.alignment = Alignment(horizontal="right", vertical="center")

        c9 = ws2.cell(row=r, column=9, value=float(round(it.paid_amount_fcy or 0.0, 2)))
        c9.number_format = USD_ACCOUNTING_FORMAT
        c9.alignment = Alignment(horizontal="right", vertical="center")

        var_float = (it.variance_pct / 100.0) if it.paid_amount_fcy else 0.0
        c10 = ws2.cell(row=r, column=10, value=float(round(var_float, 4)))
        c10.number_format = PERCENT_FORMAT
        c10.alignment = Alignment(horizontal="right", vertical="center")

        c11 = ws2.cell(row=r, column=11, value=it.idpms_status)
        c11.alignment = Alignment(horizontal="center", vertical="center")
        c11.fill = STATUS_FILLS["Reg4_2"]
        c11.font = STATUS_FONTS["Reg4_2"]

        for c_idx in range(1, 12):
            cell_item = ws2.cell(row=r, column=c_idx)
            cell_item.border = CELL_BORDER
            cell_item.font = DATA_FONT if c_idx != 11 else STATUS_FONTS["Reg4_2"]
            if c_idx != 11:
                cell_item.fill = fill
        r += 1

    end_row2 = r - 1

    # Total Row with LIVE Excel =SUM(...) formulas
    ws2.row_dimensions[r].height = 24
    ws2.merge_cells(f"A{r}:F{r}")
    tot2 = ws2.cell(row=r, column=1, value="TOTAL ELIGIBLE IMPORTS (<= INR 10 LAKHS)")
    tot2.font = TOTAL_FONT
    tot2.alignment = Alignment(horizontal="right", vertical="center", indent=1)

    c7_tot2 = ws2.cell(row=r, column=7, value=f"=SUM(G{start_row2}:G{end_row2})" if end_row2 >= start_row2 else 0.0)
    c7_tot2.font = TOTAL_FONT
    c7_tot2.number_format = USD_ACCOUNTING_FORMAT
    c7_tot2.alignment = Alignment(horizontal="right", vertical="center")

    c8_tot2 = ws2.cell(row=r, column=8, value=f"=SUM(H{start_row2}:H{end_row2})" if end_row2 >= start_row2 else 0.0)
    c8_tot2.font = TOTAL_FONT
    c8_tot2.number_format = INR_ACCOUNTING_FORMAT
    c8_tot2.alignment = Alignment(horizontal="right", vertical="center")

    c9_tot2 = ws2.cell(row=r, column=9, value=f"=SUM(I{start_row2}:I{end_row2})" if end_row2 >= start_row2 else 0.0)
    c9_tot2.font = TOTAL_FONT
    c9_tot2.number_format = USD_ACCOUNTING_FORMAT
    c9_tot2.alignment = Alignment(horizontal="right", vertical="center")

    for c_idx in range(1, 12):
        cell_item = ws2.cell(row=r, column=c_idx)
        cell_item.border = TOTAL_ROW_BORDER
        cell_item.fill = TOTAL_FILL

    if end_row2 >= start_row2:
        ws2.auto_filter.ref = f"A5:K{end_row2}"
    auto_fit_columns(ws2, min_col=1, max_col=11, min_width=14)

    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()


# ============================================================================
# 2. AD Bank IDPMS Knock-Off & BoE Closure Packet (> ₹10L)
# ============================================================================

def generate_idpms_closure_excel(items: List[IDPMSReconciliationItem]) -> bytes:
    """Generate Institutional IDPMS BoE Knock-off Dossier with live SUM formulas and true numeric cells."""
    wb = Workbook()
    ws = wb.active
    ws.title = "IDPMS Knock-Off Dossier"
    setup_landscape_page(ws, freeze_cell="A6")
    today_str = datetime.date.today().strftime('%d-%b-%Y')

    ws.merge_cells("A1:M1")
    ws["A1"] = "AD BANK IDPMS IMPORT BILL OF ENTRY (BoE) KNOCK-OFF & CLOSURE DOSSIER"
    ws["A1"].font = BANNER_TITLE_FONT
    ws["A1"].fill = BANNER_TITLE_FILL
    ws["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 32

    ws.merge_cells("A2:M2")
    ws["A2"] = f"Entity: ACME EXPORTS INDIA PVT LTD | IEC: 0319482012 | Audit Date: {today_str}"
    ws["A2"].font = BANNER_SUB_FONT
    ws["A2"].fill = BANNER_SUB_FILL
    ws["A2"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[2].height = 20

    ws.merge_cells("A3:M3")
    ws["A3"] = "Authorized Dealer Category-I Bank Desk: HDFC Bank Ltd / Trade Finance & Regulatory Services"
    ws["A3"].font = Font(name=FONT_NAME, size=9, italic=True, color="64748B")
    ws["A3"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[3].height = 18

    headers = [
        ("Bill of Entry #", "center"),
        ("BoE Date", "center"),
        ("Port Code", "center"),
        ("Invoice No", "center"),
        ("Supplier Name", "left"),
        ("Import Type", "center"),
        ("CIF Value (USD)", "right"),
        ("Assessable Value in INR (₹)", "right"),
        ("Matched ORM / A2", "center"),
        ("Paid Amount (USD)", "right"),
        ("Paid Amount in INR (₹)", "right"),
        ("FX Variance %", "right"),
        ("IDPMS Regularization Status", "left")
    ]
    ws.row_dimensions[5].height = 28
    for col_idx, (h_text, align) in enumerate(headers, 1):
        cell = ws.cell(row=5, column=col_idx, value=h_text)
        cell.font = WHITE_HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal=align, vertical="center", wrap_text=True)
        cell.border = CELL_BORDER

    r = 6
    start_row = 6
    for idx, it in enumerate(items):
        ws.row_dimensions[r].height = 22
        fill = ZEBRA_LIGHT_FILL if idx % 2 == 1 else ZEBRA_WHITE_FILL

        ws.cell(row=r, column=1, value=it.boe_number).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=2, value=it.boe_date).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=3, value=it.port_code).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=4, value=it.invoice_no).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=5, value=it.supplier_name).alignment = Alignment(horizontal="left", vertical="center")
        ws.cell(row=r, column=6, value=it.import_type).alignment = Alignment(horizontal="center", vertical="center")

        c7 = ws.cell(row=r, column=7, value=float(round(it.cif_value, 2)))
        c7.number_format = USD_ACCOUNTING_FORMAT
        c7.alignment = Alignment(horizontal="right", vertical="center")

        c8 = ws.cell(row=r, column=8, value=float(round(it.cif_inr, 2)))
        c8.number_format = INR_ACCOUNTING_FORMAT
        c8.alignment = Alignment(horizontal="right", vertical="center")

        ws.cell(row=r, column=9, value=it.matched_orm_ref or "Pending ORM").alignment = Alignment(horizontal="center", vertical="center")

        c10 = ws.cell(row=r, column=10, value=float(round(it.paid_amount_fcy or 0.0, 2)))
        c10.number_format = USD_ACCOUNTING_FORMAT
        c10.alignment = Alignment(horizontal="right", vertical="center")

        c11 = ws.cell(row=r, column=11, value=float(round(it.paid_amount_inr or 0.0, 2)))
        c11.number_format = INR_ACCOUNTING_FORMAT
        c11.alignment = Alignment(horizontal="right", vertical="center")

        var_float = (it.variance_pct / 100.0) if it.paid_amount_fcy else 0.0
        c12 = ws.cell(row=r, column=12, value=float(round(var_float, 4)))
        c12.number_format = PERCENT_FORMAT
        c12.alignment = Alignment(horizontal="right", vertical="center")

        c13 = ws.cell(row=r, column=13, value=it.idpms_status)
        c13.alignment = Alignment(horizontal="left", vertical="center")
        if it.is_service_exempt:
            c13.fill = STATUS_FILLS["Exempt"]
            c13.font = STATUS_FONTS["Exempt"]
        elif it.fema_quarterly_eligible:
            c13.fill = STATUS_FILLS["Reg4_2"]
            c13.font = STATUS_FONTS["Reg4_2"]
        elif it.status == "Matched":
            c13.fill = STATUS_FILLS["Matched"]
            c13.font = STATUS_FONTS["Matched"]
        else:
            c13.fill = STATUS_FILLS["Overdue"]
            c13.font = STATUS_FONTS["Overdue"]

        for c_idx in range(1, 14):
            cell_item = ws.cell(row=r, column=c_idx)
            cell_item.border = CELL_BORDER
            cell_item.font = DATA_FONT if c_idx != 13 else c13.font
            if c_idx != 13:
                cell_item.fill = fill
        r += 1

    end_row = r - 1

    # Total Row with LIVE Excel =SUM(...) formulas
    ws.row_dimensions[r].height = 24
    ws.merge_cells(f"A{r}:F{r}")
    tot = ws.cell(row=r, column=1, value="TOTAL IDPMS IMPORT TRANSACTIONS")
    tot.font = TOTAL_FONT
    tot.alignment = Alignment(horizontal="right", vertical="center", indent=1)

    c7_tot = ws.cell(row=r, column=7, value=f"=SUM(G{start_row}:G{end_row})" if end_row >= start_row else 0.0)
    c7_tot.font = TOTAL_FONT
    c7_tot.number_format = USD_ACCOUNTING_FORMAT
    c7_tot.alignment = Alignment(horizontal="right", vertical="center")

    c8_tot = ws.cell(row=r, column=8, value=f"=SUM(H{start_row}:H{end_row})" if end_row >= start_row else 0.0)
    c8_tot.font = TOTAL_FONT
    c8_tot.number_format = INR_ACCOUNTING_FORMAT
    c8_tot.alignment = Alignment(horizontal="right", vertical="center")

    c10_tot = ws.cell(row=r, column=10, value=f"=SUM(J{start_row}:J{end_row})" if end_row >= start_row else 0.0)
    c10_tot.font = TOTAL_FONT
    c10_tot.number_format = USD_ACCOUNTING_FORMAT
    c10_tot.alignment = Alignment(horizontal="right", vertical="center")

    c11_tot = ws.cell(row=r, column=11, value=f"=SUM(K{start_row}:K{end_row})" if end_row >= start_row else 0.0)
    c11_tot.font = TOTAL_FONT
    c11_tot.number_format = INR_ACCOUNTING_FORMAT
    c11_tot.alignment = Alignment(horizontal="right", vertical="center")

    for c_idx in range(1, 14):
        cell_item = ws.cell(row=r, column=c_idx)
        cell_item.border = TOTAL_ROW_BORDER
        cell_item.fill = TOTAL_FILL

    if end_row >= start_row:
        ws.auto_filter.ref = f"A5:M{end_row}"
    auto_fit_columns(ws, min_col=1, max_col=13, min_width=14)

    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()


# ============================================================================
# 3. Missing e-BRC Bank Escalation Sheet (.xlsx)
# ============================================================================

def generate_missing_ebrc_escalation_excel(items: List[EbrcAuditItem]) -> bytes:
    """Generate Institutional Missing e-BRC Escalation Sheet with live SUM formulas and true numeric cells."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Missing e-BRC Escalation"
    setup_landscape_page(ws, freeze_cell="A6")
    today_str = datetime.date.today().strftime('%d-%b-%Y')

    ws.merge_cells("A1:K1")
    ws["A1"] = "DGFT e-BRC PENDING TRANSMISSION & INCENTIVE BLOCKAGE ESCALATION SCHEDULE"
    ws["A1"].font = BANNER_TITLE_FONT
    ws["A1"].fill = PatternFill(start_color="991B1B", end_color="991B1B", fill_type="solid")
    ws["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 32

    ws.merge_cells("A2:K2")
    ws["A2"] = f"Entity: ACME EXPORTS INDIA PVT LTD | IEC: 0319482012 | Submission Date: {today_str}"
    ws["A2"].font = BANNER_SUB_FONT
    ws["A2"].fill = PatternFill(start_color="7F1D1D", end_color="7F1D1D", fill_type="solid")
    ws["A2"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[2].height = 20

    ws.merge_cells("A3:K3")
    ws["A3"] = "Action Required: Immediate AD Bank transmission of realization advice to DGFT Gateway to unlock RoDTEP/Drawback refunds."
    ws["A3"].font = Font(name=FONT_NAME, size=9, italic=True, color="64748B")
    ws["A3"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[3].height = 18

    headers = [
        ("Shipping Bill #", "center"),
        ("SB Date", "center"),
        ("Port Code", "center"),
        ("Invoice No", "center"),
        ("Overseas Buyer", "left"),
        ("FOB Value (USD)", "right"),
        ("Realized Bank Credit (USD)", "right"),
        ("Assessed Value in INR (₹)", "right"),
        ("AD Bank Branch Desk", "left"),
        ("e-BRC Status", "center"),
        ("Blocked Incentive Impact", "left")
    ]
    ws.row_dimensions[5].height = 28
    for col_idx, (h_text, align) in enumerate(headers, 1):
        cell = ws.cell(row=5, column=col_idx, value=h_text)
        cell.font = WHITE_HEADER_FONT
        cell.fill = PatternFill(start_color="991B1B", end_color="991B1B", fill_type="solid")
        cell.alignment = Alignment(horizontal=align, vertical="center", wrap_text=True)
        cell.border = CELL_BORDER

    r = 6
    start_row = 6
    for idx, it in enumerate(items):
        ws.row_dimensions[r].height = 22
        fill = ZEBRA_LIGHT_FILL if idx % 2 == 1 else ZEBRA_WHITE_FILL

        ws.cell(row=r, column=1, value=it.sb_number).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=2, value=it.sb_date).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=3, value=it.port_code).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=4, value=it.invoice_no).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=5, value=it.buyer_name).alignment = Alignment(horizontal="left", vertical="center")

        c6 = ws.cell(row=r, column=6, value=float(round(it.fob_amount, 2)))
        c6.number_format = USD_ACCOUNTING_FORMAT
        c6.alignment = Alignment(horizontal="right", vertical="center")

        c7 = ws.cell(row=r, column=7, value=float(round(it.matched_credit_fcy or 0.0, 2)))
        c7.number_format = USD_ACCOUNTING_FORMAT
        c7.alignment = Alignment(horizontal="right", vertical="center")

        inr_val = round(it.fob_amount * 83.25, 2)
        c8 = ws.cell(row=r, column=8, value=float(inr_val))
        c8.number_format = INR_ACCOUNTING_FORMAT
        c8.alignment = Alignment(horizontal="right", vertical="center")

        ws.cell(row=r, column=9, value=it.bank_name).alignment = Alignment(horizontal="left", vertical="center")

        c10 = ws.cell(row=r, column=10, value=it.ebrc_status)
        c10.alignment = Alignment(horizontal="center", vertical="center")
        if it.ebrc_status == "e-BRC Generated":
            c10.fill = STATUS_FILLS["Matched"]
            c10.font = STATUS_FONTS["Matched"]
        elif it.ebrc_status == "e-BRC Value Mismatch / Discrepancy":
            c10.fill = STATUS_FILLS["Variance"]
            c10.font = STATUS_FONTS["Variance"]
        else:
            c10.fill = STATUS_FILLS["Overdue"]
            c10.font = STATUS_FONTS["Overdue"]

        ws.cell(row=r, column=11, value=it.incentive_impact).alignment = Alignment(horizontal="left", vertical="center")

        for c_idx in range(1, 12):
            cell_item = ws.cell(row=r, column=c_idx)
            cell_item.border = CELL_BORDER
            cell_item.font = DATA_FONT if c_idx != 10 else c10.font
            if c_idx != 10:
                cell_item.fill = fill
        r += 1

    end_row = r - 1

    # Total Row with LIVE Excel =SUM(...) formulas
    ws.row_dimensions[r].height = 24
    ws.merge_cells(f"A{r}:E{r}")
    tot = ws.cell(row=r, column=1, value="TOTAL ESCALATION ENTRIES")
    tot.font = TOTAL_FONT
    tot.alignment = Alignment(horizontal="right", vertical="center", indent=1)

    c6_tot = ws.cell(row=r, column=6, value=f"=SUM(F{start_row}:F{end_row})" if end_row >= start_row else 0.0)
    c6_tot.font = TOTAL_FONT
    c6_tot.number_format = USD_ACCOUNTING_FORMAT
    c6_tot.alignment = Alignment(horizontal="right", vertical="center")

    c7_tot = ws.cell(row=r, column=7, value=f"=SUM(G{start_row}:G{end_row})" if end_row >= start_row else 0.0)
    c7_tot.font = TOTAL_FONT
    c7_tot.number_format = USD_ACCOUNTING_FORMAT
    c7_tot.alignment = Alignment(horizontal="right", vertical="center")

    c8_tot = ws.cell(row=r, column=8, value=f"=SUM(H{start_row}:H{end_row})" if end_row >= start_row else 0.0)
    c8_tot.font = TOTAL_FONT
    c8_tot.number_format = INR_ACCOUNTING_FORMAT
    c8_tot.alignment = Alignment(horizontal="right", vertical="center")

    for c_idx in range(1, 12):
        cell_item = ws.cell(row=r, column=c_idx)
        cell_item.border = TOTAL_ROW_BORDER
        cell_item.fill = TOTAL_FILL

    if end_row >= start_row:
        ws.auto_filter.ref = f"A5:K{end_row}"
    auto_fit_columns(ws, min_col=1, max_col=11, min_width=14)

    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()
