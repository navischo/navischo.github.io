"""Set the PDF page boxes and validate the disposable Chromium exports."""

import json
from pathlib import Path
import shutil
import subprocess
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter
import pdfplumber
from pypdf import PdfReader, PdfWriter, Transformation
from pypdf.generic import NameObject, RectangleObject


def pt(mm):
    return mm * 72 / 25.4


def require(condition, message):
    if not condition:
        raise ValueError(message)


def embedded_fonts(page):
    names = set()

    def walk(resources):
        for ref in resources.get("/Font", {}).values():
            font = ref.get_object()
            descendent = font["/DescendantFonts"][0].get_object() if "/DescendantFonts" in font else font
            descriptor = descendent["/FontDescriptor"].get_object()
            require(any(key in descriptor for key in ("/FontFile", "/FontFile2", "/FontFile3")), font["/BaseFont"])
            names.add(str(font["/BaseFont"]).split("+")[-1])
        if "/XObject" in resources:
            for ref in resources["/XObject"].values():
                obj = ref.get_object()
                if obj.get("/Subtype") == "/Form" and "/Resources" in obj:
                    walk(obj["/Resources"])

    walk(page["/Resources"])
    require(names == {"PressStart2P-Regular", "JetBrainsMono-Regular"}, f"Unexpected PDF fonts: {names}")
    return names


def set_boxes(source, destination, entry):
    reader = PdfReader(source)
    require(len(reader.pages) == 1, f"{source.name}: expected one page")
    writer = PdfWriter()
    page = writer.add_page(reader.pages[0])
    width, height = pt(60), pt(90)
    require(abs(float(page.mediabox.width) - width) < 1, source.name)
    require(abs(float(page.mediabox.height) - height) < 1, source.name)
    # Chromium rounds both the media box and its print origin. Register the
    # unchanged art to the measured browser cover, not to the rounded page.
    anchors = [annotation["/Rect"] for annotation in
               (ref.get_object() for ref in page.get("/Annots", []))
               if annotation.get("/A", {}).get("/URI") == "https://example.invalid/dne-pdf-registration"]
    require(len(anchors) == 1, f"{source.name}: missing vector registration anchor")
    left, bottom, right, top = map(float, anchors[0])
    x, y, w, h = entry["coverPosition"]
    require(abs(right - left - pt(w)) < 0.8 and abs(top - bottom - pt(h)) < 0.8,
            f"{source.name}: cover geometry differs from the browser")
    dx = pt(2 + x + w / 2) - (left + right) / 2
    dy = pt(88 - entry["trimInsetY"] - y - h / 2) - (bottom + top) / 2
    page.add_transformation(Transformation().translate(dx, dy))
    page.pop(NameObject("/Annots"), None)
    # Cover even the fractional strip added by the exact millimetre boxes.
    contents = page.get_contents()
    backdrop = f"q 0 g 0 0 {width:.8f} {height:.8f} re f Q\n".encode("ascii")
    contents.set_data(backdrop + contents.get_data())
    page.replace_contents(contents)
    page.mediabox = RectangleObject((0, 0, width, height))
    page.cropbox = RectangleObject((0, 0, width, height))
    page.bleedbox = RectangleObject((0, 0, width, height))
    page.trimbox = RectangleObject((pt(2), pt(2), width - pt(2), height - pt(2)))
    # Preserve even the tags that the browser clips in its existing layout.
    writer.add_metadata({"/DNECardId": entry["id"], "/DNEGenres": ", ".join(entry["genres"]),
                         "/DNENominal": entry["nominal"], "/DNETopIndex": entry["deck"],
                         "/DNEBottomIndex": entry["bottom"]})
    writer.write(destination)


def check_bleed(pdf, renderer, work):
    image_prefix = work / "edge"
    subprocess.run(
        [renderer, "-r", "254", "-singlefile", "-png", str(pdf), str(image_prefix)],
        check=True, capture_output=True
    )
    with Image.open(image_prefix.with_suffix(".png")) as rendered:
        image = rendered.convert("RGB")
        width, height = image.size
        # At 254 dpi, the 2 mm bleed is 20 pixels. Leave the interior frame
        # alone here: the approved indices intentionally extend into it.
        depth = 19
        strips = [
            (1, 1, width - 1, depth), (1, height - depth, width - 1, height - 1),
            (1, 1, depth, height - 1), (width - depth, 1, width - 1, height - 1)
        ]
        for strip in strips:
            require(max(high for _, high in image.crop(strip).getextrema()) <= 10, f"{pdf.name}: bleed at {strip}")
        trim = image.crop((20, 20, 580, 880))
        for side in (trim, trim.transpose(Image.Transpose.ROTATE_180)):
            gray = side.convert("L")
            scale = gray.width / 300
            for seam in ((280, 7, 281.5, 8.5), (291, 19.5, 293, 20.5)):
                sample = gray.crop(tuple(round(value * scale) for value in seam))
                require(sample.getextrema()[1] < 45, f"{pdf.name}: white corner seam")
            for frame in ((293, 3, 298, 19), (281, 2, 297, 7)):
                sample = gray.crop(tuple(round(value * scale) for value in frame))
                require(sum(sample.histogram()[200:]) >= 2, f"{pdf.name}: index clipped at the frame")


def validate_card(file, entry):
    reader = PdfReader(file)
    require(len(reader.pages) == 1, file.name)
    page = reader.pages[0]
    require(reader.metadata["/DNEGenres"] == ", ".join(entry["genres"]), file.name)
    for box in (page.mediabox, page.cropbox, page.bleedbox):
        require(all(abs(float(value) - expected) < 0.001
                    for value, expected in zip(box, (0, 0, pt(60), pt(90)))), file.name)
    require(all(abs(float(value) - expected) < 0.001
                for value, expected in zip(page.trimbox, (pt(2), pt(2), pt(58), pt(88)))), file.name)
    fonts = embedded_fonts(page)
    text = "".join(page.extract_text().upper().split())
    for label in entry["text"]:
        require("".join(label.split()) in text or label in entry["sourceClipping"],
                f"{file.name}: missing vector text {label!r}")
    require(text.count("$") == sum(label.count("$") for label in entry["text"]), f"{file.name}: dollar indices")
    with pdfplumber.open(file) as pdf:
        parsed = pdf.pages[0]
        require(len(parsed.images) == 1, f"{file.name}: expected one original cover, got "
                f"{[image['srcsize'] for image in parsed.images]}")
        cover = parsed.images[0]
        pdf_dpi = image_dpi(cover)
        top_index, bottom_index = [], []
        for char in parsed.chars:
            # The corner glyphs are rotated, unlike the adjacent large numerals.
            if abs(char["matrix"][1]) < 0.1:
                continue
            x = (char["x0"] + char["x1"]) / 2
            y = (char["top"] + char["bottom"]) / 2
            if x > pt(51) and y < pt(9):
                if "PressStart2P" not in char["fontname"]:
                    raise ValueError(f"{file.name}: unexpected font at the top index: {char['fontname']}")
                top_index.append(char["text"])
            if x < pt(9) and y > pt(81):
                if "PressStart2P" not in char["fontname"]:
                    raise ValueError(f"{file.name}: unexpected font at the bottom index: {char['fontname']}")
                bottom_index.append(char["text"])
        require(top_index == [entry["deck"]] and bottom_index == [entry["bottom"]],
                f"{file.name}: indices {top_index}, {bottom_index}")
    return min(pdf_dpi, entry["sourceDpi"]), fonts


def image_dpi(cover):
    pixel_width, pixel_height = cover["srcsize"]
    return min(72 * pixel_width / cover["width"], 72 * pixel_height / cover["height"])


def compare_trim(pdf, entry, renderer, work, output):
    name = entry["id"]
    rendered = work / (name + "-full")
    subprocess.run([renderer, "-r", "254", "-singlefile", "-png", str(pdf), str(rendered)],
                   check=True, capture_output=True)
    with Image.open(rendered.with_suffix(".png")) as source:
        # At 254 dpi: 10 pixels per millimetre, with exactly 20 pixels of bleed.
        trim = source.convert("RGB").crop((20, 20, 580, 880))
    with Image.open(work / (name + "-browser.png")) as source:
        source = source.convert("RGB")
        proportional = source.resize((560, round(860 - 20 * entry["trimInsetY"])), Image.Resampling.LANCZOS)
        browser = Image.new("RGB", trim.size, "black")
        browser.paste(proportional, (0, (860 - proportional.height) // 2))
    upper = browser.filter(ImageFilter.GaussianBlur(0.8)).convert("L")
    lower = trim.filter(ImageFilter.GaussianBlur(0.8)).convert("L")
    delta = ImageChops.difference(upper, lower)
    error = sum(index * count for index, count in enumerate(delta.histogram())) / (560 * 860)
    overlay = Image.merge("RGB", (upper, lower, lower))
    panel = Image.new("RGB", (3 * 560 + 32, 896), "#ddd")
    draw = ImageDraw.Draw(panel)
    for index, (label, image) in enumerate((("Browser", browser), ("PDF TrimBox", trim), ("Overlay", overlay))):
        x = 8 + index * 568
        draw.text((x, 8), label, fill="#000")
        panel.paste(image, (x, 28))
    output.mkdir(parents=True, exist_ok=True)
    panel.save(output / (name + ".png"))
    print(f"{name}: mean absolute grayscale difference {error:.2f}/255")
    require(error < 12, f"{name}: browser and PDF trim look different ({error:.2f}/255)")


def pilot_trim(pdf, renderer, work, samples):
    prefix = work / "pilot-render"
    subprocess.run([renderer, "-r", str(254 * samples), "-singlefile", "-png", str(pdf), str(prefix)],
                   check=True, capture_output=True)
    with Image.open(prefix.with_suffix(".png")) as image:
        return image.convert("RGB").crop(tuple(value * samples for value in (20, 20, 580, 880)))


def pilot_measure(trim):
    scale = trim.width / 300
    measurements = []
    for image in (trim, trim.transpose(Image.Transpose.ROTATE_180)):
        gray = image.convert("L")
        for rect in ((280, 7, 281.5, 8.5), (291, 19.5, 293, 20.5)):
            x0, y0, x1, y1 = (round(value * scale) for value in rect)
            region = gray.crop((x0, y0, max(x0 + 1, x1), max(y0 + 1, y1)))
            require(region.getextrema()[1] < 45, f"White seam at the corner join {rect}")
        left, right = 8, 292
        values = gray.load()
        y_bounds = (round(13 * scale), round(64 * scale))
        def ink_columns(x0, x1):
            return [x / scale for x in range(round(x0 * scale), round(x1 * scale))
                    if sum(values[x, y] < 95 and x - y < 269 * scale
                           for y in range(*y_bounds)) >= round(2.5 * scale)]
        genres = ink_columns(9, 197)
        bonuses = ink_columns(213, 291)
        require(genres and bonuses, "Genres or bonuses are missing from the pilot image")
        measurements.append([round(min(genres) - left, 2), round(right - max(bonuses) - 1 / scale, 2)])
    return measurements


def write_weval_corners(pdf, renderer, work, destination):
    trim = pilot_trim(pdf, renderer, work, 2)
    panel = Image.new("RGB", (740, 306), "#eee")
    labels = ImageDraw.Draw(panel)
    for x, title, crop in (
        (8, "WEVAL / Upper corner", (760, 0, 1120, 280)),
        (372, "WEVAL / Lower corner", (0, 1440, 360, 1720)),
    ):
        labels.text((x, 5), title, fill="#111")
        panel.paste(trim.crop(crop), (x, 20))
    panel.save(destination)


def build_pilot(staged, output, data, renderer, work):
    final = output / "pilot"
    final.mkdir(parents=True, exist_ok=True)
    tiles, checks, sample = [], [], None
    for entry in data["cards"]:
        deck, filename, card_id = entry["deck"], entry["name"], entry["id"]
        pdf = staged / deck / filename
        small = pilot_trim(pdf, renderer, work, 1)
        large = pilot_trim(pdf, renderer, work, 2)
        with Image.open(work / (card_id + "-browser.png")) as source:
            browser = source.convert("RGB")
        with Image.open(work / (card_id + "-browser-1x.png")) as source:
            browser_1x = source.convert("RGB")
        observations = {
            "browser_1x": pilot_measure(browser_1x),
            "browser_2x": pilot_measure(browser),
            "pdf_254dpi": pilot_measure(small),
            "pdf_508dpi": pilot_measure(large)
        }
        for medium, margins in observations.items():
            require(all(abs(left - right) <= 1.25 for left, right in margins),
                    f"{card_id}: unbalanced visible margins in {medium}: {margins}")
        checks.append({"id": card_id, "deck": deck, "indices": [deck, entry["bottom"]],
                       "visible_insets_css_px": observations})
        tiles.append((card_id, small))
        if card_id == "vinyl-weval":
            sample = small
    require(len(tiles) == 9 and sample is not None, "The pilot must contain nine cards and WEVAL")
    overview = Image.new("RGB", (900, 1400), "#eee")
    labels = ImageDraw.Draw(overview)
    for index, (card_id, image) in enumerate(tiles):
        x, y = 14 + 300 * (index % 3), 10 + 462 * (index // 3)
        labels.text((x, y), "DNE"[index // 3] + " · " + card_id, fill="#111")
        overview.paste(image.resize((272, 418), Image.Resampling.LANCZOS), (x, y + 20))
    overview.save(final / "overview.png")
    original = output / "N" / "02_vinyl-weval.pdf"
    require(original.is_file(), "Missing approved WEVAL PDF for before/after comparison")
    before = pilot_trim(original, renderer, work, 1)
    comparison = Image.new("RGB", (1156, 906), "#eee")
    labels = ImageDraw.Draw(comparison)
    for x, label, image in ((12, "Before", before), (584, "Pilot", sample)):
        labels.text((x, 6), "WEVAL / " + label, fill="#111")
        comparison.paste(image, (x, 26))
    comparison.save(final / "weval-before-after.png")
    weval = next(entry for entry in data["cards"] if entry["id"] == "vinyl-weval")
    write_weval_corners(staged / weval["deck"] / weval["name"], renderer, work, final / "corner-details.png")
    for entry in data["cards"]:
        shutil.copyfile(staged / entry["deck"] / entry["name"], final / entry["name"])
    (final / "verification.json").write_text(json.dumps(checks, indent=2) + "\n", encoding="utf-8")
    print("Saved nine pilot PDFs, visual comparisons and inset measurements.")


def main(work, output, poppler):
    data = json.loads((work / "manifest.json").read_text(encoding="utf-8"))
    renderer = next((str(poppler / name) for name in ("pdftoppm.exe", "pdftoppm")
                     if (poppler / name).is_file()), None) or shutil.which("pdftoppm")
    require(renderer, "Install Poppler or pass --poppler with the path to its bin folder")
    staged = work / "verified"
    for folder in ("D", "N", "E", "sheets"):
        (staged / folder).mkdir(parents=True, exist_ok=True)
    dpi, sheet_dpi = [], []
    all_fonts = set()
    for entry in data["cards"]:
        name, deck = entry["name"], entry["deck"]
        result = staged / deck / name
        set_boxes(work / name, result, entry)
        effective, fonts = validate_card(result, entry)
        all_fonts.update(fonts)
        check_bleed(result, renderer, work)
        if data.get("preview"):
            compare_trim(result, entry, renderer, work, output / "comparison")
        dpi.append({"file": f"{deck}/{name}", "dpi": round(effective, 1), "below300": effective < 300,
                    "source_pixels": entry["cover"]})
    if data.get("preview"):
        print("Comparison previews saved. Production PDFs were not changed.")
        return
    if data.get("pilot"):
        build_pilot(staged, output, data, renderer, work)
        return
    for index, sheet in enumerate(data["sheets"]):
        reader = PdfReader(work / sheet)
        require(len(reader.pages) == 1, sheet)
        page = reader.pages[0]
        require(abs(float(page.mediabox.width) - pt(297)) < 1 and
                abs(float(page.mediabox.height) - pt(420)) < 1, sheet)
        all_fonts.update(embedded_fonts(page))
        with pdfplumber.open(work / sheet) as pdf:
            images = pdf.pages[0].images
            require(len(images) == (6 if sheet.endswith("11.pdf") else 9), sheet)
            for entry, image in zip(data["cards"][index * 9:(index + 1) * 9], images):
                effective = image_dpi(image)
                sheet_dpi.append({"sheet": sheet, "id": entry["id"], "dpi": round(effective, 1),
                                  "below300": effective < 300})
        shutil.copyfile(work / sheet, staged / "sheets" / sheet)
    require(len(dpi) == 96 and len(data["sheets"]) == 11, "Expected 96 cards and 11 sheets")
    for folder in ("D", "N", "E", "sheets"):
        destination = output / folder
        destination.mkdir(parents=True, exist_ok=True)
        filenames = {file.name for file in (staged / folder).glob("*.pdf")}
        require(not ({file.name for file in destination.glob("*.pdf")} - filenames),
                f"{destination}: unrelated or obsolete PDFs already exist")
        for name in sorted(filenames):
            shutil.copyfile(staged / folder / name, destination / name)
    below = [item for item in dpi if item["below300"]]
    sheet_below = [item for item in sheet_dpi if item["below300"]]
    report = {"cards": 96, "sheets": 11, "embedded_fonts": sorted(all_fonts),
              "cards_below_300_dpi": below, "sheet_images_below_300_dpi": sheet_below,
              "card_image_dpi": dpi, "sheet_image_dpi": sheet_dpi,
              "preserved_elements_within_3_mm_of_trim": [
                  {"id": entry["id"], "deck": entry["deck"], "elements": entry["nearTrim"]}
                  for entry in data["cards"] if entry["nearTrim"]
              ], "text_already_clipped_in_browser": [
                  {"id": entry["id"], "labels": entry["sourceClipping"]}
                  for entry in data["cards"] if entry["sourceClipping"]
              ]}
    (output / "verification.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(f"Verified and saved 96 single cards and 11 A3 sheets. "
          f"Below 300 dpi: {len(below)} individual covers, {len(sheet_below)} sheet covers.")


if __name__ == "__main__":
    main(*(Path(value) for value in sys.argv[1:]))
