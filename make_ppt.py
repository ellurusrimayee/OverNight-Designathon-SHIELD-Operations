"""
SHIELD Operations — Designathon PPT Generator
Generates a fully styled dark-theme PPTX with all 14 slides.
"""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt
import copy

# ── Colour Palette ──────────────────────────────────────────
BG_DARK    = RGBColor(0x06, 0x0B, 0x18)   # #060b18  deep navy
BG_CARD    = RGBColor(0x0D, 0x1A, 0x30)   # #0d1a30  card navy
CYAN       = RGBColor(0x00, 0xD4, 0xFF)   # #00d4ff  primary accent
VIOLET     = RGBColor(0x7C, 0x3A, 0xED)   # #7c3aed  secondary accent
AMBER      = RGBColor(0xF5, 0x9E, 0x0B)   # #f59e0b  warning
CRIMSON    = RGBColor(0xEF, 0x44, 0x44)   # #ef4444  danger
EMERALD    = RGBColor(0x10, 0xB9, 0x81)   # #10b981  success
WHITE      = RGBColor(0xFF, 0xFF, 0xFF)
TEXT_SEC   = RGBColor(0x88, 0x99, 0xBB)   # #8899bb  secondary text
TEXT_MUT   = RGBColor(0x4A, 0x55, 0x68)   # #4a5568  muted

W = Inches(13.33)   # widescreen width
H = Inches(7.5)     # widescreen height

# ── Helpers ─────────────────────────────────────────────────
def new_prs():
    prs = Presentation()
    prs.slide_width  = W
    prs.slide_height = H
    return prs

def blank_slide(prs):
    blank_layout = prs.slide_layouts[6]   # completely blank
    return prs.slides.add_slide(blank_layout)

def fill_bg(slide, color=BG_DARK):
    """Solid background rectangle."""
    bg = slide.shapes.add_shape(1, 0, 0, W, H)   # 1 = MSO_SHAPE_TYPE.RECTANGLE
    bg.fill.solid()
    bg.fill.fore_color.rgb = color
    bg.line.fill.background()
    return bg

def add_rect(slide, x, y, w, h, fill, line_color=None, line_width=Pt(0)):
    r = slide.shapes.add_shape(1, x, y, w, h)
    r.fill.solid()
    r.fill.fore_color.rgb = fill
    if line_color:
        r.line.color.rgb = line_color
        r.line.width = line_width
    else:
        r.line.fill.background()
    return r

def add_text(slide, text, x, y, w, h,
             font_size=Pt(14), bold=False, color=WHITE,
             align=PP_ALIGN.LEFT, italic=False, wrap=True):
    txb = slide.shapes.add_textbox(x, y, w, h)
    txb.word_wrap = wrap
    tf  = txb.text_frame
    tf.word_wrap = wrap
    p   = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size  = font_size
    run.font.bold  = bold
    run.font.color.rgb = color
    run.font.italic = italic
    run.font.name  = "Calibri"
    return txb

def add_multiline(slide, lines, x, y, w, h,
                  font_size=Pt(13), bold=False, color=WHITE,
                  align=PP_ALIGN.LEFT, line_spacing=Pt(6),
                  bullet_char="", accent=None):
    """Add a text box with one paragraph per line. accent=colour for the bullet char."""
    txb = slide.shapes.add_textbox(x, y, w, h)
    txb.word_wrap = True
    tf  = txb.text_frame
    tf.word_wrap = True
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = line_spacing
        if bullet_char and line.strip():
            # coloured bullet run
            br = p.add_run()
            br.text = bullet_char + " "
            br.font.size  = font_size
            br.font.bold  = True
            br.font.name  = "Calibri"
            br.font.color.rgb = accent or CYAN
        # text run
        r = p.add_run()
        r.text = line
        r.font.size  = font_size
        r.font.bold  = bold
        r.font.color.rgb = color
        r.font.name  = "Calibri"
    return txb

def top_bar(slide, label="SHIELD Operations",
            tag="AI Alchemist · Overnight Designathon 2024"):
    """Gradient-ish top bar using two layered rectangles."""
    add_rect(slide, 0, 0, W, Inches(0.72), BG_CARD)
    add_rect(slide, 0, 0, Inches(0.08), Inches(0.72), CYAN)   # left accent stripe
    add_text(slide, "🛡 " + label,
             Inches(0.22), Inches(0.1), Inches(9), Inches(0.5),
             font_size=Pt(16), bold=True, color=CYAN)
    add_text(slide, tag,
             Inches(0.22), Inches(0.38), Inches(9), Inches(0.3),
             font_size=Pt(9), color=TEXT_SEC)
    # slide number placeholder area (right side)
    return

def bottom_bar(slide, page_no, total=14):
    add_rect(slide, 0, H - Inches(0.32), W, Inches(0.32), BG_CARD)
    add_rect(slide, 0, H - Inches(0.32), W, Inches(0.015), CYAN)   # top cyan line
    add_text(slide, f"© 2024 AI Alchemist · SHIELD Operations · Slide {page_no} of {total}",
             Inches(0.3), H - Inches(0.30), Inches(10), Inches(0.28),
             font_size=Pt(8), color=TEXT_MUT)

def section_heading(slide, title, subtitle="", y_offset=Inches(0.85)):
    # Underline bar
    add_rect(slide, Inches(0.5), y_offset + Inches(0.46),
             Inches(2), Inches(0.03), CYAN)
    add_text(slide, title, Inches(0.5), y_offset, Inches(12), Inches(0.5),
             font_size=Pt(22), bold=True, color=WHITE)
    if subtitle:
        add_text(slide, subtitle,
                 Inches(0.5), y_offset + Inches(0.5), Inches(12), Inches(0.3),
                 font_size=Pt(11), color=TEXT_SEC, italic=True)

def card_box(slide, x, y, w, h, title="", title_color=CYAN):
    add_rect(slide, x, y, w, h, BG_CARD,
             line_color=RGBColor(0x1A, 0x2A, 0x4A), line_width=Pt(1))
    add_rect(slide, x, y, w, Inches(0.04), title_color)   # top accent line
    if title:
        add_text(slide, title, x + Inches(0.18), y + Inches(0.1),
                 w - Inches(0.36), Inches(0.35),
                 font_size=Pt(13), bold=True, color=title_color)
    return y + (Inches(0.5) if title else Inches(0.1))   # returns y for content start

def table_rows(slide, headers, rows, x, y, col_widths, row_h=Inches(0.42),
               hdr_color=BG_CARD, alt_color=RGBColor(0x0A, 0x14, 0x28)):
    """Draw a simple table."""
    total_w = sum(col_widths)
    # Header row
    cx = x
    for ci, hdr in enumerate(headers):
        add_rect(slide, cx, y, col_widths[ci], row_h, CYAN if ci == 0 else BG_CARD)
        add_text(slide, hdr, cx + Inches(0.08), y + Inches(0.08),
                 col_widths[ci] - Inches(0.16), row_h - Inches(0.1),
                 font_size=Pt(11), bold=True,
                 color=BG_DARK if ci == 0 else CYAN)
        cx += col_widths[ci]
    # Data rows
    for ri, row in enumerate(rows):
        cy = y + row_h * (ri + 1)
        cx = x
        bg = alt_color if ri % 2 == 0 else BG_CARD
        for ci, cell in enumerate(row):
            add_rect(slide, cx, cy, col_widths[ci], row_h,
                     BG_CARD if ci == 0 else bg)
            fc = CYAN if ci == 0 else WHITE
            add_text(slide, cell, cx + Inches(0.1), cy + Inches(0.07),
                     col_widths[ci] - Inches(0.2), row_h - Inches(0.1),
                     font_size=Pt(11), color=fc, bold=(ci == 0))
            cx += col_widths[ci]

# ═══════════════════════════════════════════════════════════
# SLIDES
# ═══════════════════════════════════════════════════════════
prs = new_prs()

# ── SLIDE 1 — Title ─────────────────────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
# Large gradient-ish hero background element
add_rect(sl, 0, 0, W, Inches(5.2), RGBColor(0x07, 0x10, 0x25))
add_rect(sl, 0, 0, Inches(0.14), H, CYAN)   # left stripe

# Shield icon placeholder (big circle)
add_rect(sl, Inches(9.8), Inches(0.6), Inches(2.9), Inches(4.4),
         RGBColor(0x0A, 0x18, 0x38))
circle = sl.shapes.add_shape(9, Inches(10.0), Inches(0.9), Inches(2.5), Inches(2.5))  # 9=oval
circle.fill.solid(); circle.fill.fore_color.rgb = RGBColor(0x00, 0x20, 0x40)
circle.line.color.rgb = CYAN; circle.line.width = Pt(2)
add_text(sl, "🛡️", Inches(10.3), Inches(1.2), Inches(2), Inches(1.8),
         font_size=Pt(60), align=PP_ALIGN.CENTER)
add_text(sl, "SHIELD Operations",
         Inches(10.0), Inches(3.5), Inches(2.8), Inches(0.5),
         font_size=Pt(11), bold=True, color=CYAN, align=PP_ALIGN.CENTER)

# Title text
add_text(sl, "SHIELD Operations",
         Inches(0.5), Inches(1.1), Inches(9.0), Inches(1.3),
         font_size=Pt(52), bold=True, color=WHITE)
add_text(sl, "AI Deepfake & Synthetic Identity Defense",
         Inches(0.5), Inches(2.4), Inches(9.2), Inches(0.6),
         font_size=Pt(22), bold=False, color=CYAN)
# Tagline
add_rect(sl, Inches(0.5), Inches(3.1), Inches(8.5), Inches(0.72),
         RGBColor(0x00, 0x20, 0x40))
add_rect(sl, Inches(0.5), Inches(3.1), Inches(0.06), Inches(0.72), AMBER)
add_text(sl,
         "Turning synthetic fraud into verified trust — one onboarding at a time.",
         Inches(0.7), Inches(3.18), Inches(8.1), Inches(0.55),
         font_size=Pt(16), italic=True, color=AMBER)

# Meta pills
for i, (label, val, col) in enumerate([
    ("TEAM", "AI Alchemist", CYAN),
    ("MEMBER", "Elluru Srimayee · 2000112408", VIOLET),
    ("BUILD", "Solo · Overnight Designathon", EMERALD),
]):
    bx = Inches(0.5 + i * 3.1)
    add_rect(sl, bx, Inches(4.2), Inches(2.9), Inches(0.6),
             RGBColor(0x0A, 0x18, 0x38))
    add_rect(sl, bx, Inches(4.2), Inches(0.06), Inches(0.6), col)
    add_text(sl, label, bx + Inches(0.1), Inches(4.22),
             Inches(2.7), Inches(0.22), font_size=Pt(8), bold=True, color=col)
    add_text(sl, val, bx + Inches(0.1), Inches(4.42),
             Inches(2.7), Inches(0.3), font_size=Pt(11), bold=True, color=WHITE)

bottom_bar(sl, 1)

# ── SLIDE 2 — Team Details ───────────────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "Team Details", "About the people behind SHIELD")

table_rows(sl,
    headers=["Field", "Detail"],
    rows=[
        ("Team Name",      "AI Alchemist"),
        ("Application",    "SHIELD Operations"),
        ("Team Members",   "Elluru Srimayee"),
        ("Employee IDs",   "2000112408"),
        ("Team Size",      "1 — Solo Build"),
    ],
    x=Inches(1.5), y=Inches(1.6),
    col_widths=[Inches(3.2), Inches(7.5)],
    row_h=Inches(0.6)
)

# decorative right panel
add_rect(sl, Inches(11.0), Inches(0.75), Inches(1.9), Inches(6.4), BG_CARD)
add_text(sl, "🛡️", Inches(11.0), Inches(1.5), Inches(1.9), Inches(1.5),
         font_size=Pt(50), align=PP_ALIGN.CENTER)
add_text(sl, "AI\nAlchemist", Inches(11.0), Inches(3.0), Inches(1.9), Inches(1.0),
         font_size=Pt(14), bold=True, color=CYAN, align=PP_ALIGN.CENTER)
add_text(sl, "Overnight\nDesignathon\n2024",
         Inches(11.0), Inches(4.1), Inches(1.9), Inches(1.0),
         font_size=Pt(10), color=TEXT_SEC, align=PP_ALIGN.CENTER)

bottom_bar(sl, 2)

# ── SLIDE 3 — Impact / Potential Value ──────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "Impact & Potential Value", "Why SHIELD matters at scale")

impacts = [
    ("💸", "Fraud Loss Reduction",
     "Mule accounts via deepfakes & synthetic identities are the primary money-laundering channel.\nReal-time screening at onboarding closes the front door.",
     CRIMSON),
    ("📡", "Scale",
     "Video KYC, selfie verification & remote onboarding are standard for banks, loans, SIM cards & wallets.\nEvery session becomes a protected checkpoint.",
     CYAN),
    ("🤝", "Financial Inclusion",
     "Risk-based adaptive flow means genuine applicants are NOT mass-rejected.\nOnly true high-risk sessions are escalated — protecting conversion.",
     EMERALD),
    ("📋", "Compliance Ready",
     "Audit-ready verification reports with signal-level explanations support regulator & internal audit requirements.",
     AMBER),
    ("👨‍⚖️", "Reviewer Efficiency",
     "Human reviewers only see escalated, evidence-packed cases in a side-by-side queue — not everything.",
     VIOLET),
]

cols = [(Inches(0.4), Inches(1.55)), (Inches(4.55), Inches(1.55)), (Inches(8.7), Inches(1.55)),
        (Inches(0.4), Inches(4.0)),  (Inches(4.55), Inches(4.0))]

for i, (icon, title, body, col) in enumerate(impacts):
    cx, cy = cols[i]
    cw, ch = Inches(3.9), Inches(2.2)
    add_rect(sl, cx, cy, cw, ch, BG_CARD)
    add_rect(sl, cx, cy, cw, Inches(0.05), col)
    add_text(sl, icon, cx + Inches(0.1), cy + Inches(0.1), Inches(0.6), Inches(0.5),
             font_size=Pt(20))
    add_text(sl, title, cx + Inches(0.75), cy + Inches(0.12), cw - Inches(0.9), Inches(0.4),
             font_size=Pt(13), bold=True, color=col)
    add_text(sl, body, cx + Inches(0.1), cy + Inches(0.55), cw - Inches(0.2), Inches(1.55),
             font_size=Pt(10), color=TEXT_SEC)

bottom_bar(sl, 3)

# ── SLIDE 4 — Solution ───────────────────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "The Solution — SHIELD Operations",
                "Agentic AI for real-time identity defense")

# Left column — highlights
card_box(sl, Inches(0.4), Inches(1.55), Inches(5.8), Inches(5.55),
         "✦  Solution Highlights", CYAN)
highlights = [
    "Agentic AI engine screens every onboarding session in real time.",
    "Fuses liveness, document, device, network, behavioral &\n   velocity signals → single identity-risk score.",
    "Clear decision: Approve / Re-verify / Route to Reviewer / Reject.",
    "Explains which signals drove each decision with confidence scores.",
    "Produces an audit-ready verification report.",
]
add_multiline(sl, highlights, Inches(0.6), Inches(2.2), Inches(5.4), Inches(4.6),
              font_size=Pt(12), color=WHITE, bullet_char="›", accent=CYAN, line_spacing=Pt(10))

# Right column — features
card_box(sl, Inches(6.5), Inches(1.55), Inches(6.5), Inches(5.55),
         "⚙  Key Features / Approach", VIOLET)
features = [
    "Multi-signal ensemble — not a single-model decision.",
    "Synthetic-identity link analysis across\n   past applications (graph-based).",
    "Reviewer-in-the-loop queue with\n   side-by-side evidence & approve/reject.",
    "🎲  Randomised liveness challenge agent  [BONUS]",
    "🕸  Graph view of linked suspicious apps  [BONUS]",
]
add_multiline(sl, features, Inches(6.7), Inches(2.2), Inches(6.1), Inches(4.6),
              font_size=Pt(12), color=WHITE, bullet_char="›", accent=VIOLET, line_spacing=Pt(10))

bottom_bar(sl, 4)

# ── SLIDE 5 — Technologies ───────────────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "Technologies Used", "Production-grade stack powering SHIELD")

tech_rows = [
    ("Language / Runtime",   "Python 3.11"),
    ("API Framework",        "FastAPI"),
    ("Deep Learning",        "PyTorch"),
    ("Computer Vision",      "OpenCV"),
    ("Face / Liveness",      "Pre-trained deepfake & anti-spoofing models"),
    ("Document Forensics",   "OpenCV + image forensics libraries"),
    ("Graph Analysis",       "NetworkX + Neo4j"),
    ("Data Store",           "PostgreSQL (sessions, decisions, audit)"),
    ("Review Console",       "React (reviewer queue & evidence view)"),
    ("Orchestration",        "Agentic framework for adaptive flow control"),
]

table_rows(sl,
    headers=["Layer", "Technology"],
    rows=tech_rows,
    x=Inches(0.5), y=Inches(1.55),
    col_widths=[Inches(3.4), Inches(8.8)],
    row_h=Inches(0.46)
)

# right badge
add_rect(sl, Inches(12.0), Inches(1.55), Inches(1.0), Inches(5.6), BG_CARD)
for i, (icon, label) in enumerate([
    ("🐍","Python"),("⚡","FastAPI"),("🔥","PyTorch"),
    ("👁","OpenCV"),("🕸","Neo4j"),("🗄","Postgres"),("⚛","React"),
]):
    add_text(sl, icon, Inches(12.1), Inches(1.65 + i * 0.73), Inches(0.8), Inches(0.4),
             font_size=Pt(16), align=PP_ALIGN.CENTER)
    add_text(sl, label, Inches(12.0), Inches(1.95 + i * 0.73), Inches(1.0), Inches(0.22),
             font_size=Pt(7), color=TEXT_SEC, align=PP_ALIGN.CENTER)

bottom_bar(sl, 5)

# ── SLIDE 6 — Gen AI Utilization ────────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "Generative AI Tool Utilization",
                "How Gen AI and agent frameworks power SHIELD")

ai_items = [
    ("🤖", "LLM Explanation Layer",
     "Converts raw signal scores into human-readable decision rationales & audit reports.",
     CYAN),
    ("🎭", "Deepfake / Diffusion Detectors",
     "Pre-trained generative-artifact detection models flag face-swaps and AI-generated ID images.",
     CRIMSON),
    ("🔀", "Agent Orchestration",
     "Agentic control layer sequences liveness, document, device & behavioural checks dynamically based on risk.",
     VIOLET),
    ("📄", "Document Anomaly Detection",
     "Vision models trained to flag tampered fonts, mismatched fields & AI-generated ID cards.",
     AMBER),
    ("📊", "Risk Scoring Model",
     "A fused model combining all agent outputs into one calibrated identity-risk score.",
     EMERALD),
]

for i, (icon, title, body, col) in enumerate(ai_items):
    cy = Inches(1.55 + i * 1.09)
    add_rect(sl, Inches(0.4), cy, Inches(12.5), Inches(0.95), BG_CARD)
    add_rect(sl, Inches(0.4), cy, Inches(0.07), Inches(0.95), col)
    add_text(sl, icon, Inches(0.6), cy + Inches(0.18), Inches(0.6), Inches(0.6),
             font_size=Pt(22))
    add_text(sl, title, Inches(1.3), cy + Inches(0.07), Inches(3.0), Inches(0.35),
             font_size=Pt(13), bold=True, color=col)
    add_text(sl, body, Inches(1.3), cy + Inches(0.42), Inches(11.4), Inches(0.46),
             font_size=Pt(11), color=TEXT_SEC)

bottom_bar(sl, 6)

# ── SLIDE 7 — System Architecture ───────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "System Architecture & Data Flow",
                "End-to-end agentic pipeline")

# Draw flow diagram manually
def flow_box(slide, x, y, w, h, label, sublabel="", col=CYAN, icon=""):
    add_rect(slide, x, y, w, h, BG_CARD)
    add_rect(slide, x, y, w, Inches(0.05), col)
    if icon:
        add_text(slide, icon, x + Inches(0.05), y + Inches(0.08),
                 Inches(0.4), h - Inches(0.1), font_size=Pt(16))
    add_text(slide, label,
             x + (Inches(0.5) if icon else Inches(0.1)), y + Inches(0.1),
             w - (Inches(0.6) if icon else Inches(0.2)), Inches(0.35),
             font_size=Pt(11), bold=True, color=col)
    if sublabel:
        add_text(slide, sublabel,
                 x + (Inches(0.5) if icon else Inches(0.1)),
                 y + Inches(0.42), w - Inches(0.2), h - Inches(0.5),
                 font_size=Pt(9), color=TEXT_SEC)

def arrow(slide, x1, y1, x2, y2, col=CYAN):
    """Draw an arrow as a thin rectangle + triangle approximation."""
    if x1 == x2:  # vertical
        add_rect(slide, x1 - Inches(0.015), min(y1,y2),
                 Inches(0.03), abs(y2-y1), col)
    else:          # horizontal
        add_rect(slide, min(x1,x2), y1 - Inches(0.015),
                 abs(x2-x1), Inches(0.03), col)

BW = Inches(2.1); BH = Inches(0.78)
row1_y = Inches(1.5)
row2_y = Inches(2.6)
row3_y = Inches(3.75)
row4_y = Inches(4.85)

# Row 0: Applicant
flow_box(sl, Inches(0.3), row1_y, Inches(2.4), BH,
         "Applicant", "Selfie/Video KYC + ID doc + details", col=AMBER, icon="👤")
arrow(sl, Inches(2.7), row1_y + BH/2, Inches(3.1), row1_y + BH/2)

# Row 0: Ingest Agent
flow_box(sl, Inches(3.1), row1_y, Inches(2.2), BH,
         "Ingest Agent", "Session normalisation", col=CYAN, icon="📥")
arrow(sl, Inches(5.3), row1_y + BH/2, Inches(5.7), row1_y + BH/2)

# Row 0: Parallel Agents header
add_rect(sl, Inches(5.7), row1_y, Inches(5.0), BH, RGBColor(0x0A, 0x14, 0x28))
add_rect(sl, Inches(5.7), row1_y, Inches(5.0), Inches(0.05), VIOLET)
add_text(sl, "⚡  Parallel Specialist Agents",
         Inches(5.8), row1_y + Inches(0.08), Inches(4.8), Inches(0.3),
         font_size=Pt(11), bold=True, color=VIOLET)

parallel_agents = [
    ("👁 Liveness / Deepfake / Replay",),
    ("📄 Document Forensics",),
    ("🔗 Cross-check: Doc vs Face vs Entered",),
    ("📡 Device · Network · Velocity Signals",),
    ("🕸 Synthetic-Identity Link Analysis",),
]
for pi, (a,) in enumerate(parallel_agents):
    px = Inches(5.9)
    py = row1_y + Inches(0.38) + pi * Inches(0.17)
    add_text(sl, a, px, py, Inches(4.6), Inches(0.17),
             font_size=Pt(8.5), color=TEXT_SEC)

# Row 2: Risk Fusion
arrow(sl, Inches(8.2), row1_y + BH, Inches(8.2), row2_y)
flow_box(sl, Inches(5.7), row2_y, Inches(5.0), BH,
         "Risk Fusion Agent",
         "Combines all signals → identity-risk score + confidence", col=CYAN, icon="⚖️")

# Row 2: Decision Agent
arrow(sl, Inches(5.3), row2_y + BH/2, Inches(4.9), row2_y + BH/2)
flow_box(sl, Inches(2.8), row2_y, Inches(2.4), BH,
         "Decision Agent",
         "Approve / Re-verify / Review / Reject", col=EMERALD, icon="🎯")

# Row 3: Explanation Agent
arrow(sl, Inches(4.0), row2_y + BH, Inches(4.0), row3_y)
flow_box(sl, Inches(2.8), row3_y, Inches(2.4), BH,
         "Explanation Agent",
         "Audit report + signal rationales", col=AMBER, icon="📝")

# Row 3: Reviewer Console
arrow(sl, Inches(5.2), row3_y + BH/2, Inches(5.6), row3_y + BH/2)
flow_box(sl, Inches(5.6), row3_y, Inches(5.1), BH,
         "Reviewer Console",
         "Side-by-side evidence · Approve / Reject action", col=VIOLET, icon="👨‍⚖️")

# APIs at bottom
add_rect(sl, Inches(0.3), row4_y, Inches(12.7), Inches(0.6), BG_CARD)
add_text(sl, "APIs:  Ingest · Liveness · Document Forensics · Signal Graph · Risk Score · Decision · Audit Report · Review Console UI",
         Inches(0.5), row4_y + Inches(0.1), Inches(12.3), Inches(0.42),
         font_size=Pt(9.5), color=TEXT_SEC)

bottom_bar(sl, 7)

# ── SLIDE 8 — Functional Architecture ──────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "How It Works — Functional Architecture",
                "Real-time, signal-fused, adaptive")

func_items = [
    ("⚡", "Real-Time Screening",
     "Every session is scored as it happens — not in batch. Sub-2-second decisions.",
     CYAN),
    ("🔀", "Signal Fusion",
     "Liveness + Document + Device + Network + Velocity + Behavioural → one calibrated risk score.",
     VIOLET),
    ("🔀", "Adaptive Decision Flow",
     "Low risk → Approve.   Medium → Re-capture / live agent call.   High → Human review or Reject.",
     EMERALD),
    ("💡", "Explainability",
     "Each decision lists the driving signals and their individual confidence scores.",
     AMBER),
    ("📋", "Audit Readiness",
     "Every session produces a stored, reproducible verification report for compliance.",
     CRIMSON),
    ("👨‍⚖️", "Reviewer in the Loop",
     "Humans handle only escalated cases, with full side-by-side evidence — not everything.",
     TEXT_SEC),
]

for i, (icon, title, body, col) in enumerate(func_items):
    col_x = Inches(0.4) if i % 2 == 0 else Inches(6.75)
    row_y = Inches(1.6 + (i // 2) * 1.72)
    add_rect(sl, col_x, row_y, Inches(6.1), Inches(1.5), BG_CARD)
    add_rect(sl, col_x, row_y, Inches(0.07), Inches(1.5), col)
    add_text(sl, icon, col_x + Inches(0.18), row_y + Inches(0.2),
             Inches(0.6), Inches(0.6), font_size=Pt(24))
    add_text(sl, title, col_x + Inches(0.85), row_y + Inches(0.1),
             Inches(5.1), Inches(0.4), font_size=Pt(13), bold=True, color=col)
    add_text(sl, body, col_x + Inches(0.85), row_y + Inches(0.5),
             Inches(5.1), Inches(0.9), font_size=Pt(11), color=TEXT_SEC)

bottom_bar(sl, 8)

# ── SLIDE 9 — Technical Architecture ────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "How It Works — Technical Architecture",
                "The engineering layers powering SHIELD")

tech_arch = [
    ("⚙️", "Pipelines",
     "Parallel Python agents under a FastAPI gateway with async orchestration for maximum throughput.",
     CYAN),
    ("🔥", "Models",
     "PyTorch + OpenCV for liveness / deepfake detection; specialist forensics models for document checks.",
     VIOLET),
    ("🕸️", "Graph Engine",
     "NetworkX over a graph store (Neo4j) for synthetic-identity link analysis across historical applications.",
     AMBER),
    ("🗄️", "State & Audit",
     "PostgreSQL stores sessions, signals, scores, decisions, and all audit reports with full reproducibility.",
     EMERALD),
    ("🤖", "Explanation Layer",
     "LLM layer converts numeric signal outputs into compliant, natural-language decision rationales.",
     CRIMSON),
    ("⚛️", "Review Console",
     "React front-end for the reviewer queue, side-by-side evidence view, and approve / reject workflow.",
     TEXT_SEC),
    ("🎯", "Decisioning",
     "Calibrated threshold bands map the fused risk score to Approve / Re-verify / Review / Reject.",
     CYAN),
]

for i, (icon, title, body, col) in enumerate(tech_arch):
    cy = Inches(1.55 + i * 0.79)
    add_rect(sl, Inches(0.4), cy, Inches(12.5), Inches(0.68), BG_CARD)
    add_rect(sl, Inches(0.4), cy, Inches(0.07), Inches(0.68), col)
    add_text(sl, icon, Inches(0.6), cy + Inches(0.1), Inches(0.5), Inches(0.5), font_size=Pt(18))
    add_text(sl, title, Inches(1.2), cy + Inches(0.06), Inches(2.6), Inches(0.3),
             font_size=Pt(12), bold=True, color=col)
    add_text(sl, body, Inches(3.9), cy + Inches(0.1), Inches(8.8), Inches(0.52),
             font_size=Pt(11), color=WHITE)

bottom_bar(sl, 9)

# ── SLIDE 10 — Scalability, Performance & Security ──────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "Scalability, Performance & Security", "Built for production-grade deployment")

cols_data = [
    ("📈 Scalability", CYAN, [
        "Stateless agents behind FastAPI —\nhorizontally scalable.",
        "Parallel signal agents reduce\nend-to-end latency.",
        "Graph store scales across\nhistorical application volume.",
    ]),
    ("⚡ Performance", AMBER, [
        "Real-time scoring target for\nevery onboarding session.",
        "Async orchestration — slow checks\ndon't block fast ones.",
        "(e.g., liveness returns while\ndocument forensics completes.)",
    ]),
    ("🔐 Security", CRIMSON, [
        "Session data encrypted\nin transit and at rest.",
        "Access-controlled reviewer console\nwith full action audit trail.",
        "No raw biometrics retained beyond\ncompliance-required windows.",
        "Every decision logged &\nreproducible for audit.",
    ]),
]

for ci, (title, col, points) in enumerate(cols_data):
    cx = Inches(0.4 + ci * 4.3)
    add_rect(sl, cx, Inches(1.55), Inches(4.1), Inches(5.55), BG_CARD)
    add_rect(sl, cx, Inches(1.55), Inches(4.1), Inches(0.05), col)
    add_text(sl, title, cx + Inches(0.1), Inches(1.65), Inches(3.9), Inches(0.4),
             font_size=Pt(14), bold=True, color=col)
    add_multiline(sl, points,
                  cx + Inches(0.1), Inches(2.15), Inches(3.9), Inches(4.7),
                  font_size=Pt(12), color=WHITE, bullet_char="›",
                  accent=col, line_spacing=Pt(12))

bottom_bar(sl, 10)

# ── SLIDE 11 — Best Practices ────────────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "Best Practices & Industry Standards",
                "SHIELD is built on proven principles")

bps = [
    ("💡", "Explainable AI",
     "Every decision carries signal-level rationales — no black-box verdicts.", CYAN),
    ("👨‍⚖️", "Human-in-the-Loop",
     "Reviewer queue for escalated cases with full side-by-side evidence.", VIOLET),
    ("🔒", "Data Minimisation",
     "Retain only what is needed and what is compliance-approved.", AMBER),
    ("🎯", "Calibrated Risk Scoring",
     "Thresholds tuned to balance fraud catch-rate against genuine-applicant approval.", EMERALD),
    ("📋", "Audit Trail",
     "Reproducible verification reports for regulator and internal audit at any time.", CRIMSON),
    ("🎲", "Liveness Challenges",
     "Randomised challenges defeat replay attacks and pre-recorded video fraud.", AMBER),
    ("🕸", "Graph-Based Link Analysis",
     "Detect mule-account clusters across applications using graph connectivity.", CYAN),
]

for i, (icon, title, body, col) in enumerate(bps):
    col_x = Inches(0.4) if i % 2 == 0 else Inches(6.8)
    row_y = Inches(1.55 + (i // 2) * 1.3)
    if i == 6:   # last item — centre it
        col_x = Inches(3.6)
    add_rect(sl, col_x, row_y, Inches(6.1), Inches(1.1), BG_CARD)
    add_rect(sl, col_x, row_y, Inches(0.07), Inches(1.1), col)
    add_text(sl, icon, col_x + Inches(0.18), row_y + Inches(0.2),
             Inches(0.5), Inches(0.6), font_size=Pt(20))
    add_text(sl, title, col_x + Inches(0.78), row_y + Inches(0.1),
             Inches(5.1), Inches(0.3), font_size=Pt(12), bold=True, color=col)
    add_text(sl, body, col_x + Inches(0.78), row_y + Inches(0.45),
             Inches(5.1), Inches(0.6), font_size=Pt(11), color=TEXT_SEC)

bottom_bar(sl, 11)

# ── SLIDE 12 — User Experience ───────────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "User Experience", "Three lenses — Applicant · Reviewer · Compliance")

ux_cols = [
    ("👤 Applicant Side", CYAN, [
        "Standard onboarding flow —\nselfie / video + ID document.",
        "Medium risk: prompted to re-capture\nor complete a live action challenge.",
        "Minimal friction for genuine applicants;\nno mass-rejection.",
    ]),
    ("👨‍⚖️ Reviewer Side", VIOLET, [
        "Side-by-side evidence view —\ndocument, selfie, signals, risk score.",
        "One-click Approve / Reject action.",
        "Clear explanation of why the case\nwas escalated.",
    ]),
    ("📋 Compliance Side", AMBER, [
        "Downloadable, audit-ready\nverification report per session.",
        "Full decision rationales and\nconfidence scores for each signal.",
        "Reproducible — every decision\nis stored and re-queryable.",
    ]),
]

for ci, (title, col, points) in enumerate(ux_cols):
    cx = Inches(0.4 + ci * 4.3)
    add_rect(sl, cx, Inches(1.55), Inches(4.1), Inches(5.5), BG_CARD)
    add_rect(sl, cx, Inches(1.55), Inches(4.1), Inches(0.05), col)
    add_text(sl, title, cx + Inches(0.1), Inches(1.65), Inches(3.9), Inches(0.4),
             font_size=Pt(14), bold=True, color=col)
    add_multiline(sl, points,
                  cx + Inches(0.1), Inches(2.18), Inches(3.9), Inches(4.6),
                  font_size=Pt(12), color=WHITE, bullet_char="›",
                  accent=col, line_spacing=Pt(12))

bottom_bar(sl, 12)

# ── SLIDE 13 — Console Output Details ───────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "Console Output Details", "Prototype & delivery artefacts")

table_rows(sl,
    headers=["Field", "Detail"],
    rows=[
        ("GitHub Repo",
         "github.com/ellurusrimayee/OverNight-Designathon-SHIELD-Operations"),
        ("Prototype / PoC",
         "Local build — demo runs in local environment (no cloud deployment)"),
        ("Demo Video",
         "Not provided (live walkthrough during judging)"),
        ("Console Output",
         "Reviewer queue · Side-by-side evidence · Identity-risk score · "
         "Driving signals · Approve / Reject actions"),
    ],
    x=Inches(0.5), y=Inches(1.6),
    col_widths=[Inches(2.8), Inches(9.8)],
    row_h=Inches(0.72)
)

# Note box
add_rect(sl, Inches(0.5), Inches(5.5), Inches(12.3), Inches(0.9), BG_CARD)
add_rect(sl, Inches(0.5), Inches(5.5), Inches(0.07), Inches(0.9), CYAN)
add_text(sl,
         "🛡  SHIELD Operations is a fully functional local demo covering all minimum-scope requirements:\n"
         "deepfake detection · document tampering · combined risk score · reviewer queue with approve/reject.",
         Inches(0.7), Inches(5.56), Inches(12.0), Inches(0.8),
         font_size=Pt(11), color=TEXT_SEC)

bottom_bar(sl, 13)

# ── SLIDE 14 — Judging Criteria ──────────────────────────────
sl = blank_slide(prs)
fill_bg(sl)
top_bar(sl)
section_heading(sl, "Phase 1 Judging Criteria",
                "How SHIELD Operations addresses each criterion")

criteria = [
    ("Problem Understanding",
     "Directly addresses deepfake, replay & synthetic-identity fraud at digital onboarding.",
     EMERALD),
    ("Solution Relevance",
     "Agentic multi-signal engine with real-time risk scoring and an adaptive decision flow.",
     CYAN),
    ("Innovation",
     "Graph-based synthetic-identity link analysis + fully explainable, signal-level decisions.",
     VIOLET),
    ("Feasibility",
     "Built on standard open-source stack (Python / FastAPI / PyTorch); runs locally for demo.",
     AMBER),
    ("Impact",
     "Protects banks, loans, SIM, wallets; preserves genuine-applicant conversion.",
     CRIMSON),
    ("Minimum Scope Completeness",
     "Deepfake score · document tampering checks · combined risk decision · reviewer queue.",
     EMERALD),
    ("Presentation Quality",
     "Structured deck mapped 1-to-1 with the designathon template; clear diagrams.",
     CYAN),
]

for i, (crit, appr, col) in enumerate(criteria):
    cy = Inches(1.55 + i * 0.73)
    add_rect(sl, Inches(0.4), cy, Inches(12.5), Inches(0.62), BG_CARD)
    add_rect(sl, Inches(0.4), cy, Inches(0.07), Inches(0.62), col)
    add_text(sl, "✦", Inches(0.6), cy + Inches(0.1), Inches(0.3), Inches(0.4),
             font_size=Pt(14), color=col)
    add_text(sl, crit, Inches(0.98), cy + Inches(0.07), Inches(3.1), Inches(0.3),
             font_size=Pt(11), bold=True, color=col)
    add_text(sl, appr, Inches(4.2), cy + Inches(0.1), Inches(8.5), Inches(0.45),
             font_size=Pt(11), color=WHITE)
    # divider
    add_rect(sl, Inches(4.0), cy + Inches(0.1), Inches(0.015), Inches(0.4), TEXT_MUT)

bottom_bar(sl, 14)

# ── SAVE ────────────────────────────────────────────────────
out_path = r"C:\Users\2000112408\.gemini\antigravity\scratch\shield-kyc\SHIELD_Operations_Designathon.pptx"
prs.save(out_path)
print(f"✅ Saved: {out_path}")
print(f"   Slides: {len(prs.slides)}")
