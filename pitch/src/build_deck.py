"""Builds the 4-slide deck in all four languages, as editable PPTX plus PDF.

usage (repo root):  python pitch/src/build_deck.py
Backgrounds are stills from the film engine, kept in pitch/src/stills/.
PDF export drives the installed Microsoft PowerPoint (needs pywin32).
"""
import json
import os
import subprocess
from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[2]
PITCH = ROOT / "pitch"
SRC = PITCH / "src"
STILLS = SRC / "stills"
FONT = "Times New Roman"

FOREST_DEEP = RGBColor(0x07, 0x29, 0x1F)
FOREST = RGBColor(0x0F, 0x5C, 0x45)
SNOW = RGBColor(0xF4, 0xF7, 0xF5)
MIST = RGBColor(0xC4, 0xDC, 0xD1)
AMBER = RGBColor(0xE8, 0xAB, 0x4F)
INK = RGBColor(0x12, 0x20, 0x1A)

# still name -> (film time, horizontal shift of the subject)
FRAMES = {"s1": (3.0, None), "s2": (11.0, None), "s3": (31.5, None), "s4": (23.35, 0.23)}


def render_stills():
    STILLS.mkdir(exist_ok=True)
    for name, (time, shift) in FRAMES.items():
        target = STILLS / f"{name}.jpg"
        if target.exists():
            continue
        tmp = STILLS / "tmp"
        args = ["node", str(SRC / "render.cjs"), "stills", "ru", str(tmp), str(time), "--plain"]
        if shift:
            args.append(f"--shift={shift}")
        subprocess.run(args, check=True, cwd=ROOT)
        frame = next(tmp.glob("*.png"))
        Image.open(frame).convert("RGB").save(target, quality=92)
        frame.unlink()
        tmp.rmdir()


def scrim(name, left=0.0, right=0.0, base=0.0):
    """Darkens a still so projected text stays readable from the back of the room."""
    image = Image.open(STILLS / f"{name}.jpg").convert("RGB")
    w, h = image.size
    mask = Image.new("L", (w, 1))
    for x in range(w):
        k = x / (w - 1)
        # hold the left value over the text column, then ease into the right value
        t = min(max((k - 0.38) / 0.34, 0), 1)
        t = t * t * (3 - 2 * t)
        amount = max(base, left * (1 - t) + right * t)
        mask.putpixel((x, 0), int(255 * amount))
    shade = Image.new("RGB", image.size, (4, 22, 17))
    out = Image.composite(shade, image, mask.resize((w, h)))
    path = STILLS / f"{name}-slide.jpg"
    out.save(path, quality=90)
    return path


def text(slide, x, y, w, h, content, size, color=SNOW, bold=False, align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP, spacing=1.0):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    frame = box.text_frame
    frame.word_wrap = True
    frame.vertical_anchor = anchor
    frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
    runs = content if isinstance(content, list) else [(content, color)]
    paragraph = frame.paragraphs[0]
    paragraph.alignment = align
    paragraph.line_spacing = spacing
    for value, tint in runs:
        run = paragraph.add_run()
        run.text = value
        run.font.name = FONT
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = tint
    return box


def shape(slide, kind, x, y, w, h, fill, alpha=None, line=None):
    item = slide.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    item.shadow.inherit = False
    item.fill.solid()
    item.fill.fore_color.rgb = fill
    if alpha is not None:
        color = item.fill._xPr.find(qn("a:solidFill"))[0]
        node = color.makeelement(qn("a:alpha"), {"val": str(int(alpha * 100000))})
        color.append(node)
    if line is None:
        item.line.fill.background()
    else:
        item.line.color.rgb = line
        item.line.width = Pt(3)
    return item


def new_slide(deck, background, notes):
    slide = deck.slides.add_slide(deck.slide_layouts[6])
    slide.shapes.add_picture(str(background), 0, 0, deck.slide_width, deck.slide_height)
    slide.notes_slide.notes_text_frame.text = notes
    return slide


def fit(value, size, limit):
    """Steps the size down for the longer translations."""
    return size if len(value) <= limit else int(size * max(0.78, limit / len(value)))


def build(lang, copy, backgrounds, target):
    deck = Presentation()
    deck.slide_width, deck.slide_height = Inches(13.333), Inches(7.5)

    # 1. the problem: one frame, few words
    s = copy["s1"]
    slide = new_slide(deck, backgrounds["s1"], s["notes"])
    text(slide, 0.8, 0.75, 7.2, 2.0, s["title"], 60, bold=True, spacing=0.95)
    text(slide, 0.8, 2.85, 6.3, 1.3, s["body"], 26, MIST, spacing=1.05)
    # the request sinks under the noise
    for i, (message, alpha) in enumerate(zip(reversed(s["chat"]), [0.95, 0.6, 0.28])):
        y = 4.6 + i * 0.78
        bubble = shape(slide, MSO_SHAPE.ROUNDED_RECTANGLE, 0.8, y, 6.0, 0.62, SNOW, alpha)
        bubble.adjustments[0] = 0.3
        text(slide, 1.05, y, 5.6, 0.62, message, 20, INK if i < 2 else SNOW, anchor=MSO_ANCHOR.MIDDLE)

    # 2. the solution: the brand, large
    s = copy["s2"]
    slide = new_slide(deck, backgrounds["s2"], s["notes"])
    text(slide, 0.6, 0.7, 12.13, 2.4, "Qoldau", 150, bold=True, align=PP_ALIGN.CENTER)
    text(slide, 1.0, 3.4, 11.33, 1.2, s["title"], fit(s["title"], 40, 46), align=PP_ALIGN.CENTER)
    parts = []
    for i, step in enumerate(s["chain"]):
        if i:
            parts.append(("   →   ", AMBER))
        parts.append((step, SNOW))
    total = sum(len(value) for value, _ in parts)
    shape(slide, MSO_SHAPE.RECTANGLE, 3.9, 5.05, 5.53, 0.05, AMBER)
    text(slide, 0.4, 5.45, 12.53, 0.8, parts, fit("x" * total, 32, 54), align=PP_ALIGN.CENTER)

    # 3. how it works: one path, seven stops
    s = copy["s3"]
    slide = new_slide(deck, backgrounds["s3"], s["notes"])
    text(slide, 0.8, 0.65, 11.73, 1.0, s["title"], fit(s["title"], 40, 38), bold=True)
    points = [(1.55 + i * 1.705, 3.55 if i % 2 == 0 else 4.45) for i in range(7)]
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        line = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
        line.line.color.rgb = AMBER
        line.line.width = Pt(5)
    for i, ((x, y), label) in enumerate(zip(points, s["steps"])):
        last = i == 6
        node = shape(slide, MSO_SHAPE.OVAL, x - 0.34, y - 0.34, 0.68, 0.68,
                     AMBER if last else FOREST_DEEP, line=AMBER)
        frame = node.text_frame
        frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
        paragraph = frame.paragraphs[0]
        paragraph.alignment = PP_ALIGN.CENTER
        run = paragraph.add_run()
        run.text = "✓" if last else str(i + 1)
        run.font.name, run.font.size, run.font.bold = FONT, Pt(22), True
        run.font.color.rgb = INK if last else SNOW
        above = i % 2 == 0
        text(slide, x - 1.35, y - 1.65 if above else y + 0.55, 2.7, 1.1, label, 26,
             align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.BOTTOM if above else MSO_ANCHOR.TOP, spacing=0.95)
    text(slide, 0.8, 6.45, 11.73, 0.6, s["langs"], 28, MIST, align=PP_ALIGN.CENTER)

    # 4. impact and next
    s = copy["s4"]
    slide = new_slide(deck, backgrounds["s4"], s["notes"])
    text(slide, 0.8, 0.65, 6.6, 2.2, s["slogan"], 54, bold=True, spacing=0.95)
    for i, (label, line_text) in enumerate(s["lines"]):
        y = 3.05 + i * 1.38
        shape(slide, MSO_SHAPE.RECTANGLE, 0.8, y + 0.04, 0.07, 1.14, AMBER)
        text(slide, 1.1, y, 6.3, 0.38, label, 22, AMBER, bold=True)
        text(slide, 1.1, y + 0.42, 6.0, 0.8, line_text, fit(line_text, 26, 40), spacing=0.92)

    deck.save(target)


def export_pdf(files):
    import win32com.client

    app = win32com.client.DispatchEx("PowerPoint.Application")
    try:
        for source in files:
            presentation = app.Presentations.Open(str(source), ReadOnly=True, WithWindow=False)
            presentation.SaveAs(str(source.with_suffix(".pdf")), 32)  # ppSaveAsPDF
            presentation.Close()
    finally:
        if app.Presentations.Count == 0:
            app.Quit()


def main():
    render_stills()
    backgrounds = {
        "s1": scrim("s1", left=0.72, right=0.0),
        "s2": scrim("s2", base=0.62, left=0.62, right=0.62),
        "s3": scrim("s3", base=0.55, left=0.55, right=0.55),
        "s4": scrim("s4", left=0.88, right=0.05),
    }
    strings = json.loads((SRC / "strings.json").read_text(encoding="utf-8"))
    files = []
    for lang in ("ru", "kk", "en", "tr"):
        suffix = "" if lang == "ru" else f"-{lang}"
        target = PITCH / f"Qoldau-pitch{suffix}.pptx"
        build(lang, strings[lang]["deck"], backgrounds, target)
        files.append(target)
    export_pdf(files)
    for path in files:
        print(path.name, os.path.getsize(path) // 1024, "KB |", path.with_suffix(".pdf").name,
              os.path.getsize(path.with_suffix(".pdf")) // 1024, "KB")
    for name in FRAMES:
        (STILLS / f"{name}-slide.jpg").unlink()


if __name__ == "__main__":
    main()
