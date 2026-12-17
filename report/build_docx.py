"""Builds the report .docx from the Markdown chapters in report/.

Usage (from the repository root):
    pip install python-docx
    python report/build_docx.py [output.docx]

Formatting follows report/README.md: A4, margins 2/3/2/1 cm, Times New Roman 14,
line spacing 1.5, first-line indent 1 cm, page numbers at the bottom centre
(none on the title page), tables in 13 pt. Citations [@key] become [n] in the
order of first use, and the source list is renumbered the same way. Appendices
include the current text of the repository files.
"""
import os
import re
import sys

from docx import Document
from docx.image.image import Image as DocxImage
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_COLOR_INDEX, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

REPORT = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(REPORT)
CHAPTERS = [
    "00-title.md", "01-intro.md", "02-ch1-requirements.md", "03-ch2-tools.md",
    "04-ch3-setup.md", "05-ch4-testing.md", "06-ch5-evaluation.md",
    "07-conclusions.md", "08-sources.md", "09-appendices.md",
]
FONT = "Times New Roman"
MONO = "Courier New"
TEXT_WIDTH_CM = 16.5
MAX_FIG_HEIGHT_CM = 8.0


# ---------- citations ----------

def load_sources():
    entries = {}
    with open(os.path.join(REPORT, "08-sources.md"), encoding="utf-8") as f:
        for line in f:
            m = re.match(r"- \[([\w-]+)\] (.+)", line.strip())
            if m:
                entries[m.group(1)] = m.group(2)
    return entries


def citation_order(texts):
    order = []
    for t in texts:
        for group in re.findall(r"\[(@[^\]]+)\]", t):
            for key in re.findall(r"@([\w-]+)", group):
                if key not in order:
                    order.append(key)
    return order


def replace_citations(text, numbers):
    def repl(m):
        keys = re.findall(r"@([\w-]+)", m.group(1))
        missing = [k for k in keys if k not in numbers]
        if missing:
            raise SystemExit(f"unknown citation key(s): {missing}")
        return "[" + ", ".join(str(numbers[k]) for k in keys) + "]"
    return re.sub(r"\[(@[^\]]+)\]", repl, text)


# ---------- low-level formatting ----------

def set_run_font(run, name=FONT, size=14, bold=None, italic=None):
    run.font.name = name
    run.font.size = Pt(size)
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), name)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic


def para_format(p, align=WD_ALIGN_PARAGRAPH.JUSTIFY, indent=1.0, spacing=1.5,
                before=0, after=0, keep_next=False):
    pf = p.paragraph_format
    p.alignment = align
    pf.first_line_indent = Cm(indent) if indent else Cm(0)
    pf.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    pf.line_spacing = spacing
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.keep_with_next = keep_next


INLINE = re.compile(r"(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|⟦[^⟧]*⟧|\[[^\]]+\]\([^)]+\))")


def add_inline(p, text, size=14, bold=False, italic=False):
    for part in INLINE.split(text):
        if not part:
            continue
        if part.startswith("`") and part.endswith("`"):
            r = p.add_run(part[1:-1])
            set_run_font(r, MONO, size - 2, bold, italic)
        elif part.startswith("**") and part.endswith("**"):
            add_inline(p, part[2:-2], size, True, italic)
        elif part.startswith("*") and part.endswith("*") and len(part) > 2:
            add_inline(p, part[1:-1], size, bold, True)
        elif part.startswith("⟦"):
            r = p.add_run(part)
            set_run_font(r, FONT, size, bold, italic)
            r.font.highlight_color = WD_COLOR_INDEX.YELLOW
        elif part.startswith("[") and "](" in part:
            label = part[1:part.index("](")]
            r = p.add_run(label)
            set_run_font(r, FONT, size, bold, italic)
        else:
            r = p.add_run(part)
            set_run_font(r, FONT, size, bold, italic)


def page_break(doc):
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def add_field(paragraph, instr):
    run = paragraph.add_run()
    for tag, text in (("begin", None), (None, instr), ("separate", None), ("end", None)):
        if tag:
            el = OxmlElement("w:fldChar")
            el.set(qn("w:fldCharType"), tag)
            run._r.append(el)
        else:
            it = OxmlElement("w:instrText")
            it.set(qn("xml:space"), "preserve")
            it.text = text
            run._r.append(it)
    set_run_font(run)


# ---------- document setup ----------

def setup(doc):
    s = doc.sections[0]
    s.page_height, s.page_width = Cm(29.7), Cm(21.0)
    s.top_margin, s.bottom_margin = Cm(2), Cm(3)
    s.left_margin, s.right_margin = Cm(2), Cm(1)
    s.footer_distance = Cm(2)
    s.different_first_page_header_footer = True
    footer = s.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_field(footer, "PAGE")

    normal = doc.styles["Normal"]
    normal.font.name = FONT
    normal.font.size = Pt(14)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    for name, size in (("Heading 1", 14), ("Heading 2", 14)):
        st = doc.styles[name]
        st.font.name = FONT
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.italic = False
        st.font.color.rgb = None
        rpr = st.element.get_or_add_rPr()
        rfonts = rpr.find(qn("w:rFonts"))
        if rfonts is None:
            rfonts = OxmlElement("w:rFonts")
            rpr.append(rfonts)
        for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
            rfonts.set(qn(attr), FONT)
        for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"):
            if rfonts.get(qn(attr)) is not None:
                del rfonts.attrib[qn(attr)]
        color = rpr.find(qn("w:color"))
        if color is not None:
            rpr.remove(color)

    # Table of contents entries in single spacing so that it fits on one page.
    from docx.enum.style import WD_STYLE_TYPE
    for level, indent in ((1, 0), (2, 0.5)):
        name = f"toc {level}"
        st = doc.styles[name] if name in [x.name for x in doc.styles] else doc.styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
        st.base_style = doc.styles["Normal"]
        st.paragraph_format.line_spacing = 1.0
        st.paragraph_format.space_after = Pt(0)
        st.paragraph_format.left_indent = Cm(indent)
        st.paragraph_format.first_line_indent = Cm(0)

    # Ask Word to refresh the table of contents and page fields on opening.
    settings = doc.settings.element
    upd = OxmlElement("w:updateFields")
    upd.set(qn("w:val"), "true")
    settings.append(upd)


# ---------- block rendering ----------

def heading(doc, text, level, new_page):
    if new_page:
        page_break(doc)
    p = doc.add_paragraph(style="Heading 1" if level == 1 else "Heading 2")
    if level == 1:
        para_format(p, WD_ALIGN_PARAGRAPH.CENTER, 0, 1.5, 0, 12, True)
    else:
        para_format(p, WD_ALIGN_PARAGRAPH.LEFT, 1.0, 1.5, 12, 6, True)
    add_inline(p, text, 14, True)


def paragraph(doc, text, title_page=False):
    p = doc.add_paragraph()
    if title_page:
        para_format(p, WD_ALIGN_PARAGRAPH.CENTER, 0, 1.15, 0, 6)
    elif re.fullmatch(r"\*Таблиця [\d.]+\*", text):
        para_format(p, WD_ALIGN_PARAGRAPH.RIGHT, 0, 1.5, 6, 0, True)
    elif re.fullmatch(r"\*\*[^*]+\*\*", text):
        para_format(p, WD_ALIGN_PARAGRAPH.CENTER, 0, 1.5, 0, 0, True)
    elif re.fullmatch(r"\*Рис\. .+\*", text):
        para_format(p, WD_ALIGN_PARAGRAPH.CENTER, 0, 1.5, 0, 6)
    elif text.startswith("Лістинг "):
        para_format(p, WD_ALIGN_PARAGRAPH.LEFT, 1.0, 1.5, 6, 0, True)
    else:
        para_format(p)
    add_inline(p, text)


def list_item(doc, text, number=None):
    p = doc.add_paragraph()
    para_format(p, indent=1.0)
    prefix = f"{number}. " if number is not None else "– "
    add_inline(p, prefix + text)


def code_block(doc, lines):
    for line in lines or [""]:
        p = doc.add_paragraph()
        para_format(p, WD_ALIGN_PARAGRAPH.LEFT, 0, 1.0, 0, 0)
        r = p.add_run(line.replace("\t", "    ") if line else " ")
        set_run_font(r, MONO, 10)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def image(doc, rel_path):
    path = os.path.join(REPORT, rel_path)
    img = DocxImage.from_file(path)
    w, h = img.px_width, img.px_height
    # Full text width, but no figure taller than MAX_FIG_HEIGHT_CM.
    width = min(TEXT_WIDTH_CM, MAX_FIG_HEIGHT_CM * w / h)
    p = doc.add_paragraph()
    para_format(p, WD_ALIGN_PARAGRAPH.CENTER, 0, 1.0, 6, 0, True)
    p.add_run().add_picture(path, width=Cm(width))


def table(doc, rows, size=13):
    cells = [[c.strip() for c in r.strip().strip("|").split("|")] for r in rows]
    header, body = cells[0], [r for r in cells[2:]]
    t = doc.add_table(rows=1 + len(body), cols=len(header))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate([header] + body):
        for j, value in enumerate(row[:len(header)]):
            cell = t.cell(i, j)
            p = cell.paragraphs[0]
            para_format(p, WD_ALIGN_PARAGRAPH.LEFT if i else WD_ALIGN_PARAGRAPH.CENTER, 0, 1.0)
            add_inline(p, value, size, bold=(i == 0))
    if header[0].startswith("№"):
        # A narrow number column, the rest share the text width.
        t.autofit = False
        rest = (TEXT_WIDTH_CM - 1.5) / (len(header) - 1)
        for j, col in enumerate(t.columns):
            col.width = Cm(1.5 if j == 0 else rest)
        for row in t.rows:
            for j, cell in enumerate(row.cells):
                cell.width = Cm(1.5 if j == 0 else rest)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


def render(doc, text, first_chapter, title_page=False):
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    lines = text.split("\n")
    i = 0
    first_heading = True
    while i < len(lines):
        line = lines[i]
        s = line.strip()
        if not s:
            i += 1
            continue
        if s == "---":
            page_break(doc)
        elif s.startswith("```"):
            j = i + 1
            while j < len(lines) and not lines[j].strip().startswith("```"):
                j += 1
            code_block(doc, lines[i + 1:j])
            i = j
        elif s.startswith("# "):
            heading(doc, s[2:], 1, new_page=not (first_chapter and first_heading))
            first_heading = False
        elif s.startswith("## "):
            heading(doc, s[3:], 2, False)
        elif s.startswith("|"):
            j = i
            while j < len(lines) and lines[j].strip().startswith("|"):
                j += 1
            table(doc, lines[i:j], 12 if title_page else 13)
            i = j - 1
        elif re.match(r"!\[[^\]]*\]\(([^)]+)\)", s):
            image(doc, re.match(r"!\[[^\]]*\]\(([^)]+)\)", s).group(1))
        elif s.startswith("- "):
            list_item(doc, s[2:])
        elif re.match(r"\d+\. ", s):
            n, rest = s.split(". ", 1)
            list_item(doc, rest, int(n))
        elif s == "ЗМІСТ":
            p = doc.add_paragraph()
            para_format(p, WD_ALIGN_PARAGRAPH.CENTER, 0, 1.5, 0, 12)
            add_inline(p, "ЗМІСТ", 14, True)
            add_field(doc.add_paragraph(), 'TOC \\o "1-2" \\h \\z \\u')
        else:
            # Join soft-wrapped lines of one paragraph.
            j = i + 1
            buf = [s]
            while j < len(lines) and lines[j].strip() and not re.match(r"(#|\||- |\d+\. |```|!\[|---)", lines[j].strip()):
                buf.append(lines[j].strip())
                j += 1
            paragraph(doc, " ".join(buf), title_page)
            i = j - 1
        i += 1


def sources_section(doc, order, entries):
    page_break(doc)
    p = doc.add_paragraph(style="Heading 1")
    para_format(p, WD_ALIGN_PARAGRAPH.CENTER, 0, 1.5, 0, 12, True)
    add_inline(p, "СПИСОК ВИКОРИСТАНИХ ДЖЕРЕЛ", 14, True)
    for n, key in enumerate(order, 1):
        p = doc.add_paragraph()
        para_format(p)
        add_inline(p, f"{n}. {entries[key]}")


def appendices(doc, text):
    text = re.sub(r"<!--(?! include).*?-->", "", text, flags=re.S)

    def include(m):
        path = m.group(1).strip()
        with open(os.path.join(ROOT, path), encoding="utf-8") as f:
            body = f.read().rstrip("\n")
        return "```\n" + body + "\n```"
    text = re.sub(r"<!-- include: ([^>]+?) -->", include, text)
    render(doc, text, first_chapter=False)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPORT, "report.docx")
    texts = {}
    for name in CHAPTERS:
        with open(os.path.join(REPORT, name), encoding="utf-8") as f:
            texts[name] = f.read()

    entries = load_sources()
    body_names = CHAPTERS[1:8]
    order = citation_order(texts[n] for n in body_names)
    numbers = {k: i for i, k in enumerate(order, 1)}

    doc = Document()
    setup(doc)
    render(doc, texts["00-title.md"], first_chapter=True, title_page=True)
    for name in body_names:
        render(doc, replace_citations(texts[name], numbers), first_chapter=False)
    sources_section(doc, order, entries)
    appendices(doc, texts["09-appendices.md"])
    doc.save(out)
    unused = sorted(set(entries) - set(order))
    print(f"saved {out}; sources cited: {len(order)}; not cited (dropped): {unused}")


if __name__ == "__main__":
    main()
