"""Generate deterministic social cards for Proxy Euchre.

These are intentionally flat, typographic brand assets—not generated imagery.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

PAPER = "#F2EFE6"
PAPER_LIGHT = "#FAF8F1"
INK = "#242622"
MOSS = "#3F5134"
GREEN_BROWN = "#29382B"
CLAY = "#A47758"
LAKE = "#46666A"
LAKE_DEEP = "#314D51"
LINE = "#C9C1B2"

FONT_DIR = Path(r"C:\Windows\Fonts")
DISPLAY = FONT_DIR / "georgia.ttf"
DISPLAY_ITALIC = FONT_DIR / "georgiai.ttf"
SANS = FONT_DIR / "arial.ttf"
SANS_BOLD = FONT_DIR / "arialbd.ttf"


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(path), size)


def tracking(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, face, fill: str, gap: int) -> None:
    x, y = xy
    for char in text:
        draw.text((x, y), char, font=face, fill=fill)
        x += int(draw.textlength(char, font=face)) + gap


def make_card(width: int, height: int, destination: Path) -> None:
    image = Image.new("RGB", (width, height), PAPER)
    draw = ImageDraw.Draw(image)

    grid = max(30, width // 40)
    for x in range(0, width, grid):
        draw.line((x, 0, x, height), fill="#E3DFD3", width=1)
    for y in range(0, height, grid):
        draw.line((0, y, width, y), fill="#E3DFD3", width=1)

    margin = int(width * 0.055)
    field_x = int(width * 0.58)
    draw.rectangle((field_x, 0, width, height), fill=LAKE)
    draw.rectangle((field_x + 22, 22, width - 22, height - 22), outline=LAKE_DEEP, width=3)
    draw.line((margin, 62, width - margin, 62), fill=LINE, width=2)

    tracking(draw, (margin, 25), "PROXY EUCHRE / GREAT LAKES CARD ROOM", font(SANS_BOLD, 16), MOSS, 2)

    headline_size = max(58, int(height * 0.13))
    draw.text((margin, int(height * 0.20)), "Call trump.", font=font(DISPLAY, headline_size), fill=INK)
    draw.text((margin, int(height * 0.34)), "Mind the", font=font(DISPLAY_ITALIC, headline_size), fill=LAKE)
    draw.text((margin, int(height * 0.48)), "bowers.", font=font(DISPLAY_ITALIC, headline_size), fill=LAKE)

    deck_y = int(height * 0.76)
    draw.line((margin, deck_y - 25, field_x - 42, deck_y - 25), fill=LINE, width=2)
    tracking(draw, (margin, deck_y), "24 CARDS  /  2 TEAMS  /  FIRST TO 10", font(SANS_BOLD, 14), CLAY, 1)

    card_w = int(width * 0.19)
    card_h = int(height * 0.55)
    card_x = int(width * 0.695)
    card_y = int(height * 0.20)
    draw.rectangle((card_x + 10, card_y + 12, card_x + card_w + 10, card_y + card_h + 12), fill=GREEN_BROWN)
    draw.rounded_rectangle((card_x, card_y, card_x + card_w, card_y + card_h), radius=8, fill=PAPER_LIGHT, outline=GREEN_BROWN, width=3)
    draw.text((card_x + 21, card_y + 17), "J", font=font(SANS_BOLD, int(height * 0.09)), fill=CLAY)
    draw.text((card_x + 27, card_y + 74), "♥", font=font(SANS, int(height * 0.06)), fill=CLAY)
    center = "RIGHT\nBOWER"
    box = draw.multiline_textbbox((0, 0), center, font=font(SANS_BOLD, int(height * 0.033)), spacing=9, align="center")
    cx = card_x + card_w // 2 - (box[2] - box[0]) // 2
    cy = card_y + card_h // 2 - (box[3] - box[1]) // 2
    draw.multiline_text((cx, cy), center, font=font(SANS_BOLD, int(height * 0.033)), fill=INK, spacing=9, align="center")

    draw.text((width - margin, height - 38), "euchre.proxypoker.lol", anchor="ra", font=font(SANS, 16), fill=PAPER)
    image.save(destination, format="PNG", optimize=True)


make_card(1200, 630, PUBLIC / "og.png")
make_card(1200, 600, PUBLIC / "x-banner.png")
