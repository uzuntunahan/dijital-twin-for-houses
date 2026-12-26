import json
import re
from pathlib import Path
from docx import Document

from docx_builder.styles import setup_document
from docx_builder.sec_front_and_intro import build_cover_and_front, build_section_2_intro
from docx_builder.sec_method import build_section_3_method
from docx_builder.sec_results_and_conclusion import build_sections_4_5_6

REPORT_DIR = Path(__file__).resolve().parent
PROJECT_DIR = REPORT_DIR.parent
FIG_DIR = REPORT_DIR / "figures"
OUT_PATH = REPORT_DIR / "Dijital_Ikiz_Akilli_Ev_Makale.docx"


def expand_ranges(text):
    """Find both individual [n] and ranges like [12]–[22] or [14]-[17]."""
    found = set()
    for m in re.finditer(r"\[(\d{1,2})\]", text):
        found.add(int(m.group(1)))
    for m in re.finditer(r"\[(\d{1,2})\]\s*[–-]\s*\[(\d{1,2})\]", text):
        a, b = int(m.group(1)), int(m.group(2))
        for k in range(a, b + 1):
            found.add(k)
    return found


def audit_document(docx_path):
    doc = Document(str(docx_path))
    all_para_texts = [p.text for p in doc.paragraphs]
    full_text = "\n".join(all_para_texts)

    # Split at Section 6 heading
    marker = "6. KAYNAKLAR"
    if marker not in full_text:
        raise RuntimeError("Section 6 heading not found in generated DOCX!")

    body_text, refs_text = full_text.split(marker, 1)

    # Also include table text inside body_text audit
    table_words = 0
    for tbl in doc.tables:
        for row in tbl.rows:
            for cell in row.cells:
                body_text += "\n" + cell.text
                table_words += len(cell.text.split())

    cited_in_body = expand_ranges(body_text)
    present_in_refs = set(int(m.group(1)) for m in re.finditer(r"^\[(\d{1,2})\]", refs_text, re.MULTILINE))

    expected = set(range(1, 31))
    missing_body = sorted(expected - cited_in_body)
    missing_refs = sorted(expected - present_in_refs)

    para_words = sum(len(t.split()) for t in all_para_texts)
    total_words = para_words + table_words
    num_tables = len(doc.tables)
    num_images = len(doc.inline_shapes)

    # Estimate A4 pages (Times New Roman 12pt, 1.5 spacing, 2.5cm margins)
    # ~275 body words/page, ~0.55 page per embedded full-width figure, ~0.35 page per table, +3 cover/TOC/lists
    est_pages = round((para_words / 275.0) + (num_images * 0.55) + (num_tables * 0.30) + 2.0, 1)

    stats = {
        "outputFile": str(docx_path),
        "fileSizeKb": round(docx_path.stat().st_size / 1024, 1),
        "paragraphCount": len(doc.paragraphs),
        "paraWords": para_words,
        "tableWords": table_words,
        "totalWords": total_words,
        "tableAndBoxCount": num_tables,
        "embeddedImages": num_images,
        "estimatedA4Pages": est_pages,
        "missingInBody": missing_body,
        "missingInRefs": missing_refs,
    }
    print(json.dumps(stats, indent=2, ensure_ascii=False))

    if missing_body or missing_refs:
        raise SystemExit(f"CITATION AUDIT FAILED: body={missing_body}, refs={missing_refs}")


def main():
    with open(REPORT_DIR / "experimental-metrics.json", "r", encoding="utf-8") as f:
        metrics = json.load(f)
    with open(REPORT_DIR / "verified-references.json", "r", encoding="utf-8") as f:
        references = json.load(f)
    with open(PROJECT_DIR / "shared" / "houseConfig.json", "r", encoding="utf-8") as f:
        house_config = json.load(f)

    doc = Document()
    setup_document(doc)

    build_cover_and_front(doc, metrics)
    build_section_2_intro(doc)
    build_section_3_method(doc, house_config, FIG_DIR)
    build_sections_4_5_6(doc, metrics, references, FIG_DIR)

    doc.save(str(OUT_PATH))
    print(f"Saved DOCX -> {OUT_PATH}")
    audit_document(OUT_PATH)


if __name__ == "__main__":
    main()
