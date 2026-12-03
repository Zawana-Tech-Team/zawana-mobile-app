"""Generate native assets from the supplied official logo; no generated/repainted artwork.
Requires Pillow: python -m pip install Pillow
"""
from pathlib import Path
from PIL import Image
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets/zawana logo png.png'
OUT = ROOT / 'assets/brand/android'
OUT.mkdir(parents=True, exist_ok=True)
source = Image.open(SOURCE).convert('RGBA')
art = source.crop(source.getbbox())

def centered(artwork, size, height, background=(0, 0, 0, 0)):
    resized = artwork.copy()
    resized.thumbnail((height, height), Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', (size, size), background)
    canvas.alpha_composite(resized, ((size-resized.width)//2, (size-resized.height)//2))
    return canvas

centered(art, 1024, 800, 'white').convert('RGB').save(OUT / 'icon.png')
foreground = centered(art, 1024, 530)
foreground.save(OUT / 'adaptive-foreground.png')
# Alpha-only silhouettes are required by Android themed icons and notification icons.
monochrome = Image.new('RGBA', (1024, 1024), 'white')
monochrome.putalpha(foreground.getchannel('A'))
monochrome.save(OUT / 'adaptive-monochrome.png')
centered(art, 1024, 800).save(OUT / 'splash.png')
# Crown/lion symbol from the same official source, above the separated wordmark.
# The original logo's lion occupies y=109..2008; retain all of that artwork.
lion = source.crop((553, 109, 2447, 2010))
notification = centered(lion.crop(lion.getbbox()), 96, 80)
mask = Image.new('RGBA', (96, 96), 'white')
mask.putalpha(notification.getchannel('A'))
mask.save(OUT / 'notification.png')
# Android's adaptive safe zone is a central 66/108-diameter circle.
alpha = foreground.getchannel('A')
limit = 1024 * 66 / 108 / 2
for y in range(1024):
    for x in range(1024):
        if alpha.getpixel((x, y)) > 16:
            assert ((x-511.5)**2 + (y-511.5)**2)**.5 <= limit, 'Logo exceeds adaptive safe zone'
manifest = {
    'source': str(SOURCE.relative_to(ROOT)),
    'sourceSha256': hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
    'guideline': 'assets/Brand Guideline Arena.pdf, pages 3–6',
    'background': '#FFFFFF',
    'nativeAccent': '#161442',
    'adaptiveSafeZoneDiameter': 66/108,
    'assets': {p.name: {'size': list(Image.open(p).size), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in sorted(OUT.glob('*.png'))},
}
(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n')
print('Generated official ZAWANA native assets; adaptive safe-zone verification passed.')
