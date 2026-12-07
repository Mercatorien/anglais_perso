"""Convertit daily/src/DATE.md en daily/DATE.pdf. Usage: python3 build_pdf.py DATE"""
import re, sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, ListFlowable, ListItem, KeepTogether

D = "/usr/share/fonts/truetype/liberation/"
for n, f in [("R", "LiberationSans-Regular.ttf"), ("B", "LiberationSans-Bold.ttf"), ("I", "LiberationSans-Italic.ttf"), ("BI", "LiberationSans-BoldItalic.ttf")]:
    pdfmetrics.registerFont(TTFont("DV" + n, D + f))
pdfmetrics.registerFontFamily("DVR", normal="DVR", bold="DVB", italic="DVI", boldItalic="DVBI")

body = ParagraphStyle("b", fontName="DVR", fontSize=10.5, leading=15, spaceAfter=5)
h1 = ParagraphStyle("h1", parent=body, fontName="DVB", fontSize=20, leading=25, textColor=colors.HexColor("#1b4f72"), spaceAfter=8)
h2 = ParagraphStyle("h2", parent=body, fontName="DVB", fontSize=14.5, leading=19, textColor=colors.HexColor("#1b4f72"), spaceBefore=12, spaceAfter=6)
h3 = ParagraphStyle("h3", parent=body, fontName="DVB", fontSize=11, leading=15, spaceBefore=7, spaceAfter=3, textColor=colors.HexColor("#2c3e50"))
bul = ParagraphStyle("bl", parent=body, spaceAfter=2)

def inline(s):
    s = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"\*(.+?)\*", r"<i>\1</i>", s)
    return s

def build(date):
    lines = open(f"src/{date}.md", encoding="utf-8").read().split("\n")
    out, items = [], []
    def flush():
        nonlocal items
        if items:
            out.append(ListFlowable([ListItem(Paragraph(inline(i), bul), leftIndent=14) for i in items],
                                    bulletType="bullet", start="•", leftIndent=14, bulletFontName="DVR"))
            out.append(Spacer(1, 4)); items = []
    for l in lines:
        if l.startswith("- "): items.append(l[2:]); continue
        flush()
        if not l.strip(): continue
        if l.startswith("# "): out.append(Paragraph(inline(l[2:]), h1))
        elif l.startswith("## "):
            if re.match(r"## (2|3|4|5|6)\.", l): out.append(PageBreak())
            out.append(Paragraph(inline(l[3:]), h2))
        elif l.startswith("### "): out.append(Paragraph(inline(l[4:]), h3))
        elif re.match(r"\d+\. ", l):
            out.append(Paragraph(inline(l), ParagraphStyle("n", parent=body, leftIndent=14, firstLineIndent=-14)))
        else: out.append(Paragraph(inline(l), body))
    flush()
    def foot(c, d):
        c.setFont("DVR", 8); c.setFillColor(colors.grey)
        c.drawCentredString(A4[0]/2, 1.2*cm, f"Daily English — {date} — page {d.page}")
    SimpleDocTemplate(f"{date}.pdf", pagesize=A4, leftMargin=2*cm, rightMargin=2*cm, topMargin=1.8*cm, bottomMargin=2*cm,
                      title=f"Daily English {date}", author="English coach").build(out, onFirstPage=foot, onLaterPages=foot)

build(sys.argv[1])
