"""Cuts the area of the page #crosscountry out of the FAA sectional chart and writes public/charts/mather.webp.

The FAA publishes a new San Francisco Sectional every 56 days. To renew the chart:
  1. Download "San Francisco", GEO-TIFF, from https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/vfr/
     and unpack it.
  2. pip install rasterio pillow
  3. python3 make-chart.py "San Francisco SEC.tif"
  4. Enter the new dates in public/crosscountry.js: `chart`, from and to.
  5. Compare the lists `airports`, `stations`, `space` and the heights in `marks` with the new chart.
"""
import sys
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image
from rasterio.transform import Affine
from rasterio.warp import Resampling, reproject

# The same numbers stand in public/crosscountry.js: geo() and `chart`.
LON, LAT, EAST, NORTH = -121.9, 38.03, 47.102, 59.938   # lower left corner, and nautical miles in one degree
LEFT, RIGHT, BOTTOM, TOP = -5, 63, -4, 61               # edges of the picture, in nautical miles from that corner
SCALE = 46                                              # pixels for 1 NM. The FAA file has about 44


def main(source, target):
    with rasterio.open(source) as sheet:
        colours = np.zeros((256, 3), 'uint8')
        for number, colour in sheet.colormap(1).items():
            colours[number] = colour[:3]
        picture = np.moveaxis(colours[sheet.read(1)], 2, 0)
        width, height = (RIGHT - LEFT) * SCALE, (TOP - BOTTOM) * SCALE
        out = np.zeros((3, height, width), 'uint8')
        reproject(picture, out, src_transform=sheet.transform, src_crs=sheet.crs, dst_crs='EPSG:4269',
                  dst_transform=Affine(1 / SCALE / EAST, 0, LON + LEFT / EAST, 0, -1 / SCALE / NORTH, LAT + TOP / NORTH),
                  resampling=Resampling.lanczos, num_threads=4)
    target.parent.mkdir(exist_ok=True)
    Image.fromarray(np.moveaxis(out, 0, 2)).save(target, quality=72, method=6)
    print(f'{target}: {width} x {height}, {target.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main(sys.argv[1], Path(__file__).parent / 'public' / 'charts' / 'mather.webp')
