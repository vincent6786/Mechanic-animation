"""Cuts the view outside for the page #crosscountry out of satellite pictures and writes public/charts/view/*.webp.

The pictures come from the European satellite Sentinel-2. They are free to use with the words "Contains modified
Copernicus Sentinel data" and the year. This script reads them from the open archive on Amazon S3, without an account.
The land changes slowly, so new pictures are seldom necessary. To take another day:
  1. Choose a day without clouds, for example at https://browser.dataspace.copernicus.eu
  2. pip install rasterio pillow
  3. Change DAY and SATELLITE below, then run: python3 make-view.py   (about one minute)
  4. Enter the new date in public/crosscountry.js: `outside`, day.
"""
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')

import numpy as np
import rasterio
from PIL import Image, ImageFilter
from rasterio.transform import Affine
from rasterio.warp import Resampling, reproject

DAY, SATELLITE = '20260513', 'S2C'
# The same numbers stand in public/crosscountry.js: geo() and `outside`.
LON, LAT, EAST, NORTH = -121.9, 38.03, 47.102, 59.938   # lower left corner, and nautical miles in one degree
SIDE, COUNT = 12, 5                                     # one picture is 12 NM wide and high, 5 x 5 pictures
SCALE = 120                                             # pixels for 1 NM. The satellite has 185
ARCHIVE = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/10/S'
SHEETS = 'FH', 'FJ', 'EH', 'EJ'                         # the satellite's own map sheets around Mather
TARGET = Path(__file__).parent / 'public' / 'charts' / 'view'


def read(column, row):
    size = SIDE * SCALE
    edge = Affine(1 / SCALE / EAST, 0, LON + column * SIDE / EAST, 0, -1 / SCALE / NORTH, LAT + (row + 1) * SIDE / NORTH)
    whole = np.zeros((3, size, size), 'uint8')
    for sheet in SHEETS:
        part = np.zeros_like(whole)
        name = f'{SATELLITE}_10S{sheet}_{DAY}_0_L2A'
        with rasterio.open(f'{ARCHIVE}/{sheet}/{DAY[:4]}/{int(DAY[4:6])}/{name}/TCI.tif') as source:
            reproject(rasterio.band(source, [1, 2, 3]), part, src_nodata=0, dst_nodata=0, dst_crs='EPSG:4326',
                      dst_transform=edge, resampling=Resampling.cubic)
        whole = np.where(whole.max(0) > 0, whole, part)
        if (whole.max(0) > 0).mean() > .9999:
            return np.moveaxis(whole, 0, 2)
    raise SystemExit(f'The pictures of this day do not cover {column}-{row}. Choose another day.')


def brighten(picture):
    """The satellite's colours are dark and strong. In flight the land looks brighter and paler."""
    colour = (picture.astype('float32') / 255) ** .72
    grey = (colour @ np.array([.3, .59, .11], 'float32'))[..., None]
    colour = (grey + (colour - grey) * .88) * 1.02 + .01
    return Image.fromarray((colour.clip(0, 1) * 255).astype('uint8')).filter(ImageFilter.UnsharpMask(1, 40, 0))


def write(place):
    target = TARGET / '{}-{}.webp'.format(*place)
    brighten(read(*place)).save(target, quality=60, method=6)
    return target.stat().st_size


if __name__ == '__main__':
    TARGET.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(8) as workers:
        sizes = list(workers.map(write, [(column, row) for column in range(COUNT) for row in range(COUNT)]))
    print(f'{len(sizes)} pictures, {sum(sizes) // 1024} KB')
