"""Makes the two maps the wild finds page carries with it, so it works without a connection.
Plan IGN v2, (c) IGN, Licence Ouverte 2.0 (https://geoservices.ign.fr). Run: python3 scripts/garden-map.py [valley|ardeche]"""
import io, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

URL = ('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2'
       '&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}')
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'maps')

def tile(lat, lon, z):
    r = math.radians(lat)
    return (lon + 180) / 360 * 2 ** z, (1 - math.asinh(math.tan(r)) / math.pi) / 2 * 2 ** z

def make(name, z, x0, y0, x1, y1, quality):
    if sys.argv[1:] and name not in sys.argv[1:]:
        return
    sheet = Image.new('RGB', ((x1 - x0) * 256, (y1 - y0) * 256), '#fdfdfa')
    def one(p):
        for attempt in range(4):
            try:
                with urllib.request.urlopen(URL.format(z=z, x=p[0], y=p[1]), timeout=20) as r:
                    sheet.paste(Image.open(io.BytesIO(r.read())).convert('RGB'), ((p[0] - x0) * 256, (p[1] - y0) * 256))
                return
            except OSError as e:
                if attempt == 3:
                    print('no tile', p, e)
    with ThreadPoolExecutor(12) as pool:
        list(pool.map(one, [(x, y) for x in range(x0, x1) for y in range(y0, y1)]))
    path = os.path.join(OUT, name + '.webp')
    sheet.save(path, quality=quality, method=6)
    print(name, dict(z=z, x0=x0, y0=y0, x1=x1, y1=y1), sheet.size, os.path.getsize(path) // 1024, 'KB')

os.makedirs(OUT, exist_ok=True)
cx, cy = (int(v) for v in tile(44.7812, 4.5180, 15))
make('valley', 15, cx - 6, cy - 6, cx + 7, cy + 7, 60)
(ax, ay), (bx, by) = tile(45.37, 3.86, 12), tile(44.26, 4.89, 12)
make('ardeche', 12, int(ax), int(ay), int(bx) + 1, int(by) + 1, 50)
