"""Create the original layered sample. Requires psd-tools and Pillow."""

import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw
from psd_tools import PSDImage


def main(destination):
    size = (312, 420)
    randomizer = random.Random(20261124)
    background = Image.new("RGBA", size)
    grain = (randomizer.randrange(-4, 5) for _ in range(size[0] * size[1]))
    background.putdata([(34 + noise, 39 + noise, 36 + noise, 255) for noise in grain])
    canvas = ImageDraw.Draw(background)
    canvas.rectangle((13, 13, 298, 406), outline=(92, 99, 84), width=2)
    canvas.rectangle((23, 22, 288, 375), fill=(19, 23, 22))

    mask = Image.new("L", (252, 336), 0)
    draw_mask = ImageDraw.Draw(mask)
    draw_mask.rounded_rectangle((0, 0, 251, 335), radius=7, fill=255)
    draw_mask.line((0, 334, 251, 334), fill=120, width=1)

    frame = Image.new("RGBA", size)
    draw_frame = ImageDraw.Draw(frame)
    draw_frame.rectangle((26, 25, 285, 370), outline=(154, 143, 103, 230), width=2)
    draw_frame.line((26, 387, 232, 387), fill=(132, 138, 116, 255), width=2)
    draw_frame.line((246, 387, 285, 387), fill=(165, 152, 112, 255), width=2)

    selection = Image.new("RGBA", size)
    ImageDraw.Draw(selection).rectangle((11, 11, 300, 408), outline=(183, 177, 118, 255), width=3)

    psd = PSDImage.new("RGB", size)
    psd.create_pixel_layer(background, "Archive background")
    photo = psd.create_pixel_layer(Image.new("RGB", (252, 336), (255, 255, 255)), "Photo slot", top=30, left=30)
    photo.create_mask(mask, top=30, left=30)
    psd.create_pixel_layer(frame, "Archive frame")
    psd.create_pixel_layer(selection, "Selected radio frame")
    psd.save(destination)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
