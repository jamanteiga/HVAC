# Reduce las capturas de public/ayuda/ a 128 colores (tras node scripts/ayuda_img.mjs).
import glob
from PIL import Image
for f in sorted(glob.glob('public/ayuda/**/*.png', recursive=True)):
    Image.open(f).convert('RGB').quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(f, optimize=True)
