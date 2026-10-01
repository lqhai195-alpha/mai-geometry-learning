"""Add exact textbook measurements to the reviewed ImageGen base diagrams."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "assets/question-bank/imagegen-bases"
OUTPUT = ROOT / "public/question-bank/visual"
FONT = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
NAVY = "#113763"


def canvas(name):
    image = Image.open(INPUT / f"{name}-draft.png").convert("RGB")
    return image, ImageDraw.Draw(image)


def label(draw, xy, text, size=46):
    font = ImageFont.truetype(FONT, size)
    box = draw.textbbox(xy, text, font=font, anchor="mm")
    draw.rounded_rectangle(
        (box[0] - 12, box[1] - 7, box[2] + 12, box[3] + 9),
        radius=12,
        fill="white",
        outline="#d7e5f1",
        width=2,
    )
    draw.text(xy, text, fill=NAVY, font=font, anchor="mm")


def dimension(draw, start, end, text, text_at):
    draw.line([start, end], fill=NAVY, width=5)
    draw.circle(start, 8, fill=NAVY)
    draw.circle(end, 8, fill=NAVY)
    label(draw, text_at, text)


def save(image, directory, filename):
    path = OUTPUT / directory / filename
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "WEBP", quality=93, method=6)
    print(path.relative_to(ROOT))


image, draw = canvas("tent")
dimension(draw, (158, 907), (744, 907), "3,2 m", (450, 949))
dimension(draw, (499, 407), (499, 850), "1,2 m", (560, 694))
dimension(draw, (787, 861), (1401, 497), "5 m", (1124, 704))
label(draw, (249, 591), "2 m")
save(image, "triangular_prism", "camp-tent-diagram-v2.webp")

image, draw = canvas("bin")
dimension(draw, (451, 330), (721, 330), "11 cm", (580, 290))
dimension(draw, (809, 437), (809, 1067), "30 cm", (894, 752))
save(image, "cylinder", "painted-trash-bin-v2.webp")

image, draw = canvas("globe")
label(draw, (558, 102), "Cực Bắc", 41)
label(draw, (1008, 529), "Xích đạo", 43)
save(image, "sphere", "earth-globe-v2.webp")

image, draw = canvas("spherical-end-tank")
dimension(draw, (278, 299), (1054, 299), "3,6 m", (666, 250))
dimension(draw, (1325, 356), (1325, 733), "1,8 m", (1443, 540))
save(image, "sphere", "spherical-end-tank-v2.webp")
