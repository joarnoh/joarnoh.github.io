"""Voegt de sprites in src.html in en schrijft ../index.html."""
from pathlib import Path
d = Path(__file__).parent
s = (d / 'src.html').read_text().replace('/*SPR*/null', (d / 'spr.json').read_text()).replace('/*TEST*/', '')
(d.parent / 'index.html').write_text(s)
