from pathlib import Path
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

# Academic palette
NAVY_HEX = "1E3A5F"
SLATE_HEX = "334155"
MUTED_HEX = "64748B"
BORDER_HEX = "CBD5E1"
ROW_ALT_HEX = "F8FAFC"
CODE_BG_HEX = "F8FAFC"
EQ_BG_HEX = "F1F5F9"
CALLOUT_BG_HEX = "EFF6FF"

NAVY = RGBColor(0x1E, 0x3A, 0x5F)
SLATE = RGBColor(0x33, 0x41, 0x55)
INK = RGBColor(0x11, 0x18, 0x27)
MUTED = RGBColor(0x64, 0x74, 0x8B)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)


def _set_run_font(run, name="Times New Roman", size_pt=12, bold=False, italic=False, color=INK):
    run.font.name = name
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), name)
    rFonts.set(qn("w:hAnsi"), name)
    rFonts.set(qn("w:cs"), name)
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color


def _set_cell_shading(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    old = tcPr.find(qn("w:shd"))
    if old is not None:
        tcPr.remove(old)
    tcPr.append(shd)


def _set_cell_margins(cell, top=90, bottom=90, left=110, right=110):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for side, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    old = tcPr.find(qn("w:tcMar"))
    if old is not None:
        tcPr.remove(old)
    tcPr.append(tcMar)


def _set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = tcPr.find(qn("w:tcBorders"))
    if tcBorders is None:
        tcBorders = OxmlElement("w:tcBorders")
        tcPr.append(tcBorders)
    for side, spec in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        if spec is None:
            continue
        val, sz, color = spec
        el = tcBorders.find(qn(f"w:{side}"))
        if el is None:
            el = OxmlElement(f"w:{side}")
            tcBorders.append(el)
        el.set(qn("w:val"), val)
        el.set(qn("w:sz"), str(sz))
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)


def _set_table_borders(table, color=BORDER_HEX, sz=4):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{NAVY_HEX}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{NAVY_HEX}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    )
    old = tblPr.find(qn("w:tblBorders"))
    if old is not None:
        tblPr.remove(old)
    tblPr.append(borders)


def _prevent_row_split(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:cantSplit"))


def _repeat_header_row(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:tblHeader"))


def _add_xml_field(paragraph, field_name, size_pt=9.5, color=MUTED):
    run_begin = paragraph.add_run()
    _set_run_font(run_begin, size_pt=size_pt, color=color)
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    run_begin._r.append(fld_begin)

    run_instr = paragraph.add_run()
    _set_run_font(run_instr, size_pt=size_pt, color=color)
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = f" {field_name} "
    run_instr._r.append(instr)

    run_sep = paragraph.add_run()
    _set_run_font(run_sep, size_pt=size_pt, color=color)
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    run_sep._r.append(fld_sep)

    run_val = paragraph.add_run("1")
    _set_run_font(run_val, size_pt=size_pt, color=color)

    run_end = paragraph.add_run()
    _set_run_font(run_end, size_pt=size_pt, color=color)
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run_end._r.append(fld_end)


def setup_document(doc):
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.5)
    section.bottom_margin = Cm(2.5)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2.5)
    section.header_distance = Cm(1.25)
    section.footer_distance = Cm(1.25)
    section.different_first_page_header_footer = True

    # Normal style
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.font.color.rgb = INK
    rPr = normal.element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:ascii"), "Times New Roman")
    rFonts.set(qn("w:hAnsi"), "Times New Roman")
    rFonts.set(qn("w:cs"), "Times New Roman")
    normal.paragraph_format.line_spacing = 1.5
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    # Running Header (pages 2+)
    hdr = section.header
    hp = hdr.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hp.paragraph_format.space_after = Pt(4)
    hr = hp.add_run("Dijital Dönüşüm — Hibrit Blokzincir ve Temassız MR Tabanlı Akıllı Ev Dijital İkizi")
    _set_run_font(hr, size_pt=9.0, italic=True, color=MUTED)
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        f'<w:bottom w:val="single" w:sz="4" w:space="3" w:color="{BORDER_HEX}"/>'
        f'</w:pBdr>'
    )
    hp._p.get_or_add_pPr().append(pBdr)

    # Running Footer (pages 2+)
    ftr = section.footer
    fp = ftr.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_before = Pt(4)
    fpBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="3" w:color="{BORDER_HEX}"/>'
        f'</w:pBdr>'
    )
    fp._p.get_or_add_pPr().append(fpBdr)
    r_pre = fp.add_run("Sayfa ")
    _set_run_font(r_pre, size_pt=9.5, color=MUTED)
    _add_xml_field(fp, "PAGE", size_pt=9.5, color=MUTED)
    r_mid = fp.add_run(" / ")
    _set_run_font(r_mid, size_pt=9.5, color=MUTED)
    _add_xml_field(fp, "NUMPAGES", size_pt=9.5, color=MUTED)


def add_h1(doc, text, page_break=False):
    if page_break:
        doc.add_page_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(14 if not page_break else 4)
    p.paragraph_format.space_after = Pt(10)
    p.paragraph_format.line_spacing = 1.2
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    _set_run_font(r, size_pt=14, bold=True, color=NAVY)
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        f'<w:bottom w:val="single" w:sz="8" w:space="4" w:color="{NAVY_HEX}"/>'
        f'</w:pBdr>'
    )
    p._p.get_or_add_pPr().append(pBdr)
    return p


def add_h2(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(13)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.line_spacing = 1.2
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    _set_run_font(r, size_pt=12.5, bold=True, color=NAVY)
    return p


def add_h3(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(9)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.2
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    _set_run_font(r, size_pt=12, bold=True, italic=True, color=SLATE)
    return p


def add_body(doc, text, space_after=6, first_line_indent=0.0, bold_prefix=None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.space_after = Pt(space_after)
    if first_line_indent:
        p.paragraph_format.first_line_indent = Cm(first_line_indent)
    if bold_prefix:
        rb = p.add_run(bold_prefix)
        _set_run_font(rb, size_pt=12, bold=True, color=INK)
    r = p.add_run(text)
    _set_run_font(r, size_pt=12, color=INK)
    return p


def add_bullet(doc, lead_bold, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.left_indent = Cm(0.85)
    p.paragraph_format.first_line_indent = Cm(-0.4)
    p.paragraph_format.line_spacing = 1.4
    p.paragraph_format.space_after = Pt(4)
    rm = p.add_run("•  ")
    _set_run_font(rm, size_pt=11.5, bold=True, color=NAVY)
    if lead_bold:
        rb = p.add_run(lead_bold)
        _set_run_font(rb, size_pt=11.5, bold=True, color=INK)
    r = p.add_run(text)
    _set_run_font(r, size_pt=11.5, color=INK)
    return p


def add_callout(doc, title, text):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    cell = tbl.cell(0, 0)
    cell.width = Cm(16.0)
    _set_cell_shading(cell, CALLOUT_BG_HEX)
    _set_cell_margins(cell, top=110, bottom=110, left=160, right=140)
    _set_cell_borders(
        cell,
        top=("single", 4, "BFDBFE"),
        bottom=("single", 4, "BFDBFE"),
        left=("single", 20, NAVY_HEX),
        right=("single", 4, "BFDBFE"),
    )
    _prevent_row_split(tbl.rows[0])
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.line_spacing = 1.35
    p.paragraph_format.space_after = Pt(0)
    rt = p.add_run(f"{title}: ")
    _set_run_font(rt, size_pt=10.5, bold=True, color=NAVY)
    rb = p.add_run(text)
    _set_run_font(rb, size_pt=10.5, color=SLATE)
    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(6)
    return tbl


def add_equation(doc, formula_text, eq_num):
    tbl = doc.add_table(rows=1, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    c0, c1 = tbl.cell(0, 0), tbl.cell(0, 1)
    c0.width = Cm(14.3)
    c1.width = Cm(1.7)
    for c in (c0, c1):
        _set_cell_shading(c, EQ_BG_HEX)
        _set_cell_margins(c, top=85, bottom=85, left=120, right=100)
        _set_cell_borders(
            c,
            top=("single", 4, BORDER_HEX),
            bottom=("single", 4, BORDER_HEX),
            left=("none", 0, "FFFFFF"),
            right=("none", 0, "FFFFFF"),
        )
        c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    _prevent_row_split(tbl.rows[0])
    p0 = c0.paragraphs[0]
    p0.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p0.paragraph_format.line_spacing = 1.2
    p0.paragraph_format.space_after = Pt(0)
    r0 = p0.add_run(formula_text)
    _set_run_font(r0, name="Cambria Math", size_pt=11, italic=True, color=NAVY)
    p1 = c1.paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p1.paragraph_format.space_after = Pt(0)
    r1 = p1.add_run(f"({eq_num})")
    _set_run_font(r1, size_pt=10.5, bold=True, color=SLATE)
    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(4)
    return tbl


def add_code_block(doc, title, code_text):
    tbl = doc.add_table(rows=2, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False

    hdr_cell = tbl.cell(0, 0)
    hdr_cell.width = Cm(16.0)
    _set_cell_shading(hdr_cell, NAVY_HEX)
    _set_cell_margins(hdr_cell, top=60, bottom=60, left=120, right=120)
    _set_cell_borders(
        hdr_cell,
        top=("single", 6, NAVY_HEX),
        bottom=("single", 4, NAVY_HEX),
        left=("single", 6, NAVY_HEX),
        right=("single", 6, NAVY_HEX),
    )
    ph = hdr_cell.paragraphs[0]
    ph.paragraph_format.space_after = Pt(0)
    ph.paragraph_format.keep_with_next = True
    rh = ph.add_run(title)
    _set_run_font(rh, size_pt=9.5, bold=True, color=WHITE)
    _prevent_row_split(tbl.rows[0])

    body_cell = tbl.cell(1, 0)
    body_cell.width = Cm(16.0)
    _set_cell_shading(body_cell, CODE_BG_HEX)
    _set_cell_margins(body_cell, top=85, bottom=85, left=120, right=100)
    _set_cell_borders(
        body_cell,
        top=("none", 0, "FFFFFF"),
        bottom=("single", 6, NAVY_HEX),
        left=("single", 6, BORDER_HEX),
        right=("single", 6, BORDER_HEX),
    )
    pb = body_cell.paragraphs[0]
    pb.alignment = WD_ALIGN_PARAGRAPH.LEFT
    pb.paragraph_format.line_spacing = 1.08
    pb.paragraph_format.space_after = Pt(0)
    rb = pb.add_run(code_text.strip("\n"))
    _set_run_font(rb, name="Consolas", size_pt=8.2, color=INK)
    _prevent_row_split(tbl.rows[1])

    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(6)
    return tbl


def add_academic_table(doc, caption, headers, rows, col_widths_cm=None, font_size=8.8):
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.LEFT
    cap.paragraph_format.space_before = Pt(9)
    cap.paragraph_format.space_after = Pt(4)
    cap.paragraph_format.line_spacing = 1.15
    cap.paragraph_format.keep_with_next = True
    if ". " in caption:
        head, tail = caption.split(". ", 1)
        rc1 = cap.add_run(head + ". ")
        _set_run_font(rc1, size_pt=10, bold=True, color=NAVY)
        rc2 = cap.add_run(tail)
        _set_run_font(rc2, size_pt=10, bold=False, color=INK)
    else:
        rc = cap.add_run(caption)
        _set_run_font(rc, size_pt=10, bold=True, color=NAVY)

    tbl = doc.add_table(rows=len(rows) + 1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    _set_table_borders(tbl)

    if col_widths_cm is None:
        equal_w = 16.0 / len(headers)
        col_widths_cm = [equal_w] * len(headers)

    # Set explicit table grid
    tblGrid = tbl._tbl.tblGrid
    if tblGrid is not None:
        for child in list(tblGrid):
            tblGrid.remove(child)
        for w in col_widths_cm:
            gridCol = OxmlElement("w:gridCol")
            gridCol.set(qn("w:w"), str(int(w * 567)))
            tblGrid.append(gridCol)

    # Header row
    hrow = tbl.rows[0]
    _repeat_header_row(hrow)
    _prevent_row_split(hrow)
    for j, htext in enumerate(headers):
        cell = hrow.cells[j]
        cell.width = Cm(col_widths_cm[j])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        _set_cell_shading(cell, NAVY_HEX)
        _set_cell_margins(cell, top=80, bottom=80, left=80, right=80)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.line_spacing = 1.12
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(str(htext))
        _set_run_font(r, size_pt=font_size, bold=True, color=WHITE)

    # Data rows
    for i, rdata in enumerate(rows):
        row = tbl.rows[i + 1]
        _prevent_row_split(row)
        is_last_summary = isinstance(rdata[0], str) and (
            rdata[0].startswith("Ortalama") or rdata[0].startswith("Önerilen Sistem")
        )
        bg = "E0F2FE" if is_last_summary else (ROW_ALT_HEX if i % 2 == 1 else "FFFFFF")
        for j, val in enumerate(rdata):
            cell = row.cells[j]
            cell.width = Cm(col_widths_cm[j])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            _set_cell_shading(cell, bg)
            _set_cell_margins(cell, top=65, bottom=65, left=80, right=80)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.line_spacing = 1.15
            p.paragraph_format.space_after = Pt(0)
            r = p.add_run(str(val))
            _set_run_font(
                r,
                size_pt=font_size,
                bold=(j == 0 or is_last_summary),
                color=NAVY if is_last_summary else INK,
            )

    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(6)
    return tbl


def add_figure(doc, img_path, caption, width_cm=15.8):
    path = Path(img_path)
    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_before = Pt(8)
    p_img.paragraph_format.space_after = Pt(4)
    p_img.paragraph_format.keep_with_next = True
    run_img = p_img.add_run()
    run_img.add_picture(str(path), width=Cm(width_cm))

    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(10)
    cap.paragraph_format.line_spacing = 1.15
    if ". " in caption:
        head, tail = caption.split(". ", 1)
        rc1 = cap.add_run(head + ". ")
        _set_run_font(rc1, size_pt=9.8, bold=True, color=NAVY)
        rc2 = cap.add_run(tail)
        _set_run_font(rc2, size_pt=9.8, italic=True, color=SLATE)
    else:
        rc = cap.add_run(caption)
        _set_run_font(rc, size_pt=9.8, bold=True, color=NAVY)
    return cap


def add_screenshot_frame(doc, caption, title, instructions):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    cell = tbl.cell(0, 0)
    cell.width = Cm(15.6)
    _set_cell_shading(cell, "F8FAFC")
    _set_cell_margins(cell, top=320, bottom=320, left=200, right=200)
    _set_cell_borders(
        cell,
        top=("dashed", 8, BORDER_HEX),
        bottom=("dashed", 8, BORDER_HEX),
        left=("dashed", 8, BORDER_HEX),
        right=("dashed", 8, BORDER_HEX),
    )
    _prevent_row_split(tbl.rows[0])
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.line_spacing = 1.3
    p.paragraph_format.space_after = Pt(4)
    rt = p.add_run(f"[ Canlı Ekran Görüntüsü Yerleşim Alanı — {title} ]\n")
    _set_run_font(rt, size_pt=10.5, bold=True, color=NAVY)
    ri = p.add_run(instructions)
    _set_run_font(ri, size_pt=9.2, italic=True, color=MUTED)

    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_before = Pt(4)
    cap.paragraph_format.space_after = Pt(10)
    if ". " in caption:
        head, tail = caption.split(". ", 1)
        rc1 = cap.add_run(head + ". ")
        _set_run_font(rc1, size_pt=9.8, bold=True, color=NAVY)
        rc2 = cap.add_run(tail)
        _set_run_font(rc2, size_pt=9.8, italic=True, color=SLATE)
    else:
        rc = cap.add_run(caption)
        _set_run_font(rc, size_pt=9.8, bold=True, color=NAVY)
