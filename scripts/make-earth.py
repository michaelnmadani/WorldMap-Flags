"""Makes the two pictures Atlas wraps round its turning Earth (src/ui/backdrop.ts).

Both start from NASA images in the public domain (Blue Marble Next Generation, and the Earth's
city lights), as packaged for map software in the npm package three-globe:

    npm pack three-globe@2.45.0 && tar xzf three-globe-2.45.0.tgz
    python3 -I scripts/make-earth.py package/example/img public/earth

earth.webp   4096x2048, the day side, with the deep sea lifted from near-black to blue
lights.webp  2048x1024, the city lights alone, on black
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

day = np.asarray(Image.open(src / "earth-blue-marble.jpg").convert("RGB")).astype(np.float32) / 255
r, g, b = day[..., 0], day[..., 1], day[..., 2]
# Sea: clearly bluer than it is red, and not bright (which is ice).
sea = np.clip((b - r - 0.02) / 0.07, 0, 1) * np.clip((0.75 - g) / 0.2, 0, 1)
# The deepest water is almost black, but still bluer than the darkest forest.
dark = np.clip((0.12 - day.max(axis=2)) / 0.05, 0, 1) * np.clip((b - np.maximum(r, g) + 0.004) / 0.008, 0, 1)
sea = np.maximum(sea, dark)
sea = np.asarray(Image.fromarray((sea * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[..., None] / 255
depth = np.clip(b / 0.5, 0, 1)[..., None]
deep, shelf = np.array([0.035, 0.16, 0.40]), np.array([0.11, 0.41, 0.70])
water = deep + (shelf - deep) * depth**1.15
# Land: a little lighter and richer, so it still reads behind the dark panels.
land = np.clip(day, 0, 1) ** 0.78
grey = land.mean(axis=2, keepdims=True)
land = np.clip(grey + (land - grey) * 1.22, 0, 1)
# Snow and ice stop short of white, so white words over them can still be read.
land = np.where(land > 0.55, 0.55 + (land - 0.55) * 0.42, land)
pic = land * (1 - sea) + water * sea
Image.fromarray((np.clip(pic, 0, 1) * 255).astype(np.uint8)).save(out / "earth.webp", quality=66, method=6)

night = np.asarray(Image.open(src / "earth-night.jpg").convert("RGB")).astype(np.float32) / 255
# City lights are the only warm thing in the night picture: redder than they are blue.
warm = np.clip((night[..., 0] - night[..., 2] * 0.5 - 0.045) * 4.5, 0, 1) * np.clip((night[..., 0] - night[..., 2] * 0.85) * 40, 0, 1)
warm = np.asarray(Image.fromarray((warm * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)).resize((2048, 1024), Image.LANCZOS)).astype(np.float32) / 255
warm = np.clip(warm * 1.7, 0, 1)
lights = np.clip(warm[..., None] * np.array([1.0, 0.8, 0.5]), 0, 1)
Image.fromarray((lights * 255).astype(np.uint8)).save(out / "lights.webp", quality=60, method=6)
for f in ("earth.webp", "lights.webp"):
    print(f, (out / f).stat().st_size // 1024, "KB")
