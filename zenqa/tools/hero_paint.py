import numpy as np, random
from PIL import Image, ImageDraw, ImageFilter
T = 'src/Textures/'; rng = np.random.default_rng(7)
# ---------------- body: black tracksuit, white stripes, open jacket over a white tee, chain
im = Image.open(T + 'm024_body_color.tga').convert('RGB'); a = np.asarray(im).astype('f4')
r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = 0.3 * r + 0.59 * g + 0.11 * b
red = (r > g * 1.45) & (r > b * 1.45) & (r > 50) & (g < b * 1.3)
skin = (r > g * 1.08) & (g > b * 1.25) & (r > 120) & ~red & (np.arange(a.shape[0])[:, None] > 1650)
out = a.copy()
k = np.clip(lum / 110.0, 0, 1.6)
for c, base in enumerate((30, 30, 33)): out[..., c] = np.where(red, base * k + 4, out[..., c])
for c, f in enumerate((0.80, 0.72, 0.64)): out[..., c] = np.where(skin, out[..., c] * f, out[..., c])
im = Image.fromarray(np.clip(out, 0, 255).astype('u1')); d = ImageDraw.Draw(im, 'RGBA')
for x in (292, 1760):                                    # two white stripes down each trouser leg
    for dx in (-9, 9): d.line([(x + dx, 6), (x + dx, 800)], fill=(232, 228, 218, 255), width=6)
# tee showing in the open jacket
tee = Image.new('RGBA', im.size, (0, 0, 0, 0)); td = ImageDraw.Draw(tee)
td.polygon([(972, 1010), (1068, 1010), (1058, 1668), (982, 1668)], fill=(226, 221, 210, 255))
td.pieslice([956, 960, 1084, 1090], 0, 180, fill=(226, 221, 210, 255))
tee = tee.filter(ImageFilter.GaussianBlur(2)); im.paste(tee, (0, 0), tee); d = ImageDraw.Draw(im, 'RGBA')
for x in (975, 1065): d.line([(x, 1040), (x + (7 if x < 1000 else -7), 1668)], fill=(120, 116, 104, 255), width=4)   # zip edges
for y in range(1100, 1660, 60): d.line([(990, y), (1050, y + 8)], fill=(200, 195, 184, 120), width=3)                 # soft folds
for t in np.linspace(0.12, 0.88, 26):                     # chain
    ang = np.pi * t; x = 1020 - 46 * np.cos(ang); y = 1030 + 78 * np.sin(ang)
    d.ellipse([x - 6, y - 5, x + 6, y + 5], fill=(205, 208, 214, 255), outline=(90, 92, 98, 255))
im.save(T + 'm024_body_color.tga')
# ---------------- head: darker tan, black hair, moustache and goatee, heavier brows
im = Image.open(T + 'm024_head_color.tga').convert('RGB'); a = np.asarray(im).astype('f4')
r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = 0.3 * r + 0.59 * g + 0.11 * b; H = a.shape[0]
top = (np.arange(H)[:, None] < 1420)
skin = top & (r > g * 1.05) & (g > b * 1.05) & (lum > 85)
hair = top & (lum < 85)
out = a.copy()
for c, f in enumerate((0.84, 0.76, 0.68)): out[..., c] = np.where(skin, out[..., c] * f, out[..., c])
for c, f in enumerate((0.42, 0.40, 0.42)): out[..., c] = np.where(hair, out[..., c] * f, out[..., c])
im = Image.fromarray(np.clip(out, 0, 255).astype('u1'))
m = Image.new('L', im.size, 0); md = ImageDraw.Draw(m)
md.ellipse([640, 700, 1400, 1010], fill=34)                                                                                                      # light stubble
md.polygon([(924, 778), (960, 762), (1020, 758), (1084, 762), (1120, 778), (1112, 800), (1060, 786), (1020, 784), (980, 786), (932, 800)], fill=215)   # moustache
md.line([(926, 790), (912, 850)], fill=170, width=16); md.line([(1118, 790), (1132, 850)], fill=170, width=16)                                   # down to the chin
md.ellipse([930, 862, 1110, 990], fill=215); md.ellipse([996, 838, 1044, 872], fill=200)                                                         # goatee, soul patch
md.ellipse([800, 500, 962, 532], fill=120); md.ellipse([1080, 500, 1240, 532], fill=120)                                                         # brows
md.ellipse([930, 800, 1110, 850], fill=0)                                                                                                        # keep the lips
m = m.filter(ImageFilter.GaussianBlur(7)); n = (rng.random((H, im.size[0])) * 0.5 + 0.6); m = Image.fromarray(np.clip(np.asarray(m) * n, 0, 255).astype('u1'))
im.paste(Image.new('RGB', im.size, (22, 17, 14)), (0, 0), m)
im.save(T + 'm024_head_color.tga'); im.resize((700, 700)).save('head_new.jpg'); Image.open(T + 'm024_body_color.tga').resize((700, 700)).save('body_new.jpg')
