"""Export selected PSD layers and a native XIAPACK image style declaration."""

import argparse
import json
import re
import tempfile
from pathlib import Path

from PIL import Image, ImageChops
from psd_tools import PSDImage


SIZES = json.loads((Path(__file__).resolve().parents[1] / "schemas/xiapack/image-editor-slots.json").read_text(encoding="utf-8"))


def list_layers(group, prefix=""):
    for index, layer in enumerate(group):
        path = f"{prefix}{index}"
        mask = " [mask]" if layer.has_mask() or layer.has_vector_mask() else ""
        print(f"{path}\t{layer.name}{mask}")
        if layer.is_group():
            list_layers(layer, f"{path}/")


def selected_layer(psd, path):
    if not re.fullmatch(r"\d+(?:/\d+)*", path):
        raise ValueError(f"Select a numeric layer path from --list-layers: {path}")
    layer = psd
    try:
        for index in path.split("/"):
            layer = layer[int(index)]
    except (IndexError, TypeError) as error:
        raise ValueError(f"Layer path does not exist: {path}") from error
    return layer


def layer_pixels(layer, viewbox):
    result = layer.composite(viewport=viewbox, alpha=0.0, force=True,
                             layer_filter=lambda candidate: candidate is layer or candidate.visible)
    if result is None:
        raise ValueError(f"Layer has no pixels: {layer.name}")
    return result.convert("RGBA")


def mask_pixels(layer, viewbox, mode):
    mask = layer.mask
    if mode in {"auto", "layer-mask"} and mask is not None and not mask.disabled:
        pixels = mask.topil(real=True)
        if pixels is not None:
            left, top, right, bottom = viewbox
            coverage = Image.new("L", (right - left, bottom - top), mask.background_color)
            coverage.paste(pixels.convert("L"), (mask.left - left, mask.top - top))
            return coverage
    if mode == "layer-mask":
        raise ValueError(f"Layer has no enabled pixel mask: {layer.name}")
    pixels = layer_pixels(layer, viewbox)
    alpha = pixels.getchannel("A")
    if mode == "luminance":
        return ImageChops.multiply(pixels.convert("L"), alpha)
    return alpha


def validate_options(args, manifest):
    if manifest.get("schema") != "xia.extension.package.v1":
        raise ValueError("The package directory must contain a XIAPACK manifest.json")
    if not args.id or not re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,79}", args.id):
        raise ValueError("Supply --id made of lowercase letters, digits, dots, underscores or hyphens")
    if not args.target or not all(label and 0 < len(label.strip()) <= 120 for label in (args.zh, args.en)):
        raise ValueError("Supply --target, --zh and --en")
    if not any((args.background, args.mask, args.overlay)):
        raise ValueError("Select at least one background, mask or overlay layer")
    if args.selected_overlay and args.target != "radio":
        raise ValueError("--selected-overlay applies to radio styles")
    size = SIZES[args.target]
    x, y, width, height = args.photo_rect or (0, 0, *size)
    if min(x, y) < 0 or min(width, height) <= 0 or x + width > size[0] or y + height > size[1]:
        raise ValueError("--photo-rect must fit the target image")
    return size, (x, y, width, height)


def compile_style(psd, package, args):
    package = package.resolve(strict=True)
    manifest_file = package / "manifest.json"
    if manifest_file.resolve(strict=True).parent != package:
        raise ValueError("manifest.json must be inside the package")
    manifest = json.loads(manifest_file.read_text(encoding="utf-8-sig"))
    size, (x, y, width, height) = validate_options(args, manifest)
    styles = manifest.setdefault("contributes", {}).setdefault("imageTemplates", [])
    if len(styles) >= 32 or any(style["id"] == args.id for style in styles):
        raise ValueError("The style ID must be new and a package can contain up to 32 styles")
    relative = Path("assets", "image-styles", args.id)
    output = package / relative
    if output.exists() or not output.resolve().is_relative_to(package):
        raise ValueError(f"Choose an unused style directory inside the package: {relative}")
    frame = {}
    frames = [frame]
    entry = {"id": args.id, "editorSlot": args.target, "labels": {"zh-CN": args.zh, "en-US": args.en},
             "outputs": [{"id": args.id, "size": size, "format": "tga" if args.target == "flag" else "dds", "frames": frames}]}
    if args.photo_rect:
        frame["photoRect"] = args.photo_rect
    with tempfile.TemporaryDirectory(dir=package, prefix=".image-style-") as staging:
        temporary = Path(staging)
        images = temporary / "images"
        images.mkdir()
        for key, path in [("background", args.background), ("mask", args.mask),
                          ("overlay", args.overlay), ("selectedOverlay", args.selected_overlay)]:
            if path is None:
                continue
            layer = selected_layer(psd, path)
            if key == "mask":
                coverage = mask_pixels(layer, psd.viewbox, args.mask_mode).resize(size, Image.Resampling.LANCZOS)
                pixels = Image.new("RGBA", (width, height), (255, 255, 255, 255))
                pixels.putalpha(coverage.crop((x, y, x + width, y + height)))
            else:
                pixels = layer_pixels(layer, psd.viewbox).resize(size, Image.Resampling.LANCZOS)
            name = f"{key}.png"
            pixels.save(images / name)
            asset = (relative / name).as_posix()
            if key == "selectedOverlay":
                frames.append({**frame, "wear": {"asset": asset, "opacity": 1}})
            else:
                frame[key] = asset
        styles.append(entry)
        update = temporary / "manifest.json"
        update.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        output.parent.mkdir(parents=True, exist_ok=True)
        images.rename(output)
        try:
            update.replace(manifest_file)
        except OSError:
            output.rename(images)
            raise
    print(json.dumps(entry, ensure_ascii=True))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("psd", type=Path)
    parser.add_argument("package", type=Path, nargs="?")
    parser.add_argument("--list-layers", action="store_true")
    parser.add_argument("--id")
    parser.add_argument("--target", choices=SIZES)
    parser.add_argument("--zh")
    parser.add_argument("--en")
    parser.add_argument("--background")
    parser.add_argument("--mask")
    parser.add_argument("--mask-mode", default="auto", choices=["auto", "layer-mask", "alpha", "luminance"])
    parser.add_argument("--overlay")
    parser.add_argument("--selected-overlay")
    parser.add_argument("--photo-rect", nargs=4, type=int, metavar=("X", "Y", "WIDTH", "HEIGHT"))
    args = parser.parse_args()
    try:
        psd = PSDImage.open(args.psd)
        if args.list_layers:
            list_layers(psd)
        elif args.package is not None:
            compile_style(psd, args.package, args)
        else:
            parser.error("Supply the package directory or use --list-layers")
    except (OSError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
