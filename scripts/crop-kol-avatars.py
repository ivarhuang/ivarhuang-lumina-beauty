from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


REGION_ROWS = {
    "TW": (77, 194),
    "CN": (372, 489),
    "JP": (665, 782),
}
AVATAR_COLUMNS = (419, 566, 713, 860, 1007, 1154, 1301, 1448, 1595)
CROP_SIZE = 110
OUTPUT_SIZE = 256


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
        Path("C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size=size)
    return ImageFont.load_default()


def make_placeholder(region: str, index: int) -> Image.Image:
    image = Image.new("RGB", (OUTPUT_SIZE, OUTPUT_SIZE), "#d9c9d9")
    draw = ImageDraw.Draw(image)
    for y in range(OUTPUT_SIZE):
        t = y / (OUTPUT_SIZE - 1)
        color = (
            round(221 + 18 * t),
            round(207 - 8 * t),
            round(224 + 8 * t),
        )
        draw.line((0, y, OUTPUT_SIZE, y), fill=color)
    draw.ellipse((70, 38, 186, 154), outline="#ffffff", width=4)
    draw.ellipse((102, 70, 154, 122), fill="#ffffff80")
    draw.arc((78, 104, 178, 220), 195, 345, fill="#ffffff", width=5)
    draw.text((OUTPUT_SIZE / 2, 170), "DEMO", font=font(25, True), fill="#4e3c51", anchor="mm")
    draw.text(
        (OUTPUT_SIZE / 2, 204),
        "PLACEHOLDER",
        font=font(15, True),
        fill="#4e3c51",
        anchor="mm",
    )
    draw.text(
        (OUTPUT_SIZE / 2, 230),
        f"{region}_{index:02d}",
        font=font(14),
        fill="#69576c",
        anchor="mm",
    )
    return image


def crop_avatars(source_path: Path, output_dir: Path) -> None:
    source = Image.open(source_path).convert("RGB")
    if source.size != (1774, 887):
        raise ValueError(f"Unexpected source size {source.size}; expected 1774x887")

    output_dir.mkdir(parents=True, exist_ok=True)
    previews: list[tuple[str, Image.Image]] = []
    half = CROP_SIZE // 2

    for region, rows in REGION_ROWS.items():
        index = 1
        for center_y in rows:
            for center_x in AVATAR_COLUMNS:
                crop = source.crop(
                    (center_x - half, center_y - half, center_x + half, center_y + half)
                ).resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.Resampling.LANCZOS)
                name = f"{region}_{index:02d}"
                crop.save(output_dir / f"{name}.webp", "WEBP", quality=92, method=6)
                previews.append((name, crop.copy()))
                index += 1

        for missing_index in (19, 20):
            name = f"{region}_{missing_index:02d}"
            placeholder = make_placeholder(region, missing_index)
            placeholder.save(output_dir / f"{name}.webp", "WEBP", quality=92, method=6)
            previews.append((name, placeholder.copy()))

    expected = {f"{region}_{index:02d}.webp" for region in REGION_ROWS for index in range(1, 21)}
    actual = {path.name for path in output_dir.glob("*.webp")}
    if actual != expected:
        missing = sorted(expected - actual)
        extra = sorted(actual - expected)
        raise RuntimeError(f"Avatar count mismatch. Missing={missing}, extra={extra}")

    cell = 128
    label_height = 24
    sheet = Image.new("RGB", (cell * 10, (cell + label_height) * 6), "#f1e9ef")
    draw = ImageDraw.Draw(sheet)
    small_font = font(13, True)
    for position, (name, avatar) in enumerate(previews):
        row, column = divmod(position, 10)
        x, y = column * cell, row * (cell + label_height)
        sheet.paste(avatar.resize((cell, cell), Image.Resampling.LANCZOS), (x, y))
        draw.text((x + cell / 2, y + cell + 12), name, font=small_font, fill="#463747", anchor="mm")
    sheet.save(output_dir / "avatar-contact-sheet.jpg", "JPEG", quality=92)

    print(f"Created {len(actual)} avatars and avatar-contact-sheet.jpg in {output_dir}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Crop the LUMINA KOL avatar source grid.")
    parser.add_argument(
        "--source",
        type=Path,
        default=Path("assets/experience/kol-avatar-grid.png"),
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("public/experience/avatars"),
    )
    args = parser.parse_args()
    crop_avatars(args.source, args.output)


if __name__ == "__main__":
    main()
