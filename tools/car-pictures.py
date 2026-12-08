# Makes the garage car's pictures: python tools/car-pictures.py <picture.png> <name> [clearance]
#
# The picture is a car seen from behind, its tail on the left and its right flank running off to the right, on a flat
# green or magenta backdrop, 2048 px square, framed like the sedan and the SUV (tail about 1150 px wide). Writes
#   src/cars/<name>.webp         the car, backdrop keyed out, 2 px a card unit, cut at the garage's right jamb
#   src/cars/<name>-shadow.webp  its floor shadow, black with soft alpha, 1 px a card unit, unsheared
# and prints the two <image> elements for #ef-car in src/energy-flow.svg (build.mjs inlines the files).
#
# Placing: every source pixel is U card units, the tail's left edge goes to x 69 and the lowest pixel (the tyre on
# the floor, just behind the right jamb) to y 984; a vertical shear K tips the tail to the doorway's slope. The shadow
# is traced from the car's lower edge (diffuser fins smoothed away): a soft fall-off on the floor, the dark floor under
# the body, `clearance` units deep at the tail (0.18 m is about 19), none where the tyre stands, and a tighter core.
# Needs Pillow (pip install pillow).
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

U, K, X0, FLOOR, CUT, PPU = 0.12996, 0.12, 69, 984, 236, 2
src, name = sys.argv[1], sys.argv[2]
clearance = float(sys.argv[3]) if len(sys.argv) > 3 else 19

im = Image.open(src).convert("RGB")
W, H = im.size
px = list(im.getdata())
r0, g0, b0 = px[0]
green = g0 > r0 and g0 > b0
D = [max(0, (g - max(r, b)) if green else (min(r, b) - g)) for r, g, b in px]
dm = Image.new("L", (W, H)); dm.putdata(D)
mask = dm.point(lambda v: 255 if v > 110 else 0)
for c in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]:
    if mask.getpixel(c) == 255: ImageDraw.floodfill(mask, c, 128)
bg = mask.point(lambda v: 255 if v == 128 else 0)
band = bg.filter(ImageFilter.MaxFilter(9))
bgd, bandd = list(bg.getdata()), list(band.getdata())
out = []
for i, (r, g, b) in enumerate(px):
    a = 0 if bgd[i] else (max(0, min(255, 255 - D[i] * 255 // 200)) if bandd[i] else 255)
    if green: g = min(g, max(r, b))  # the backdrop seen through the glass turns grey
    else:
        spill = min(r, b) - g
        if spill > 0: r -= spill; b -= spill
    out.append((r, g, b, a))
car = Image.new("RGBA", (W, H)); car.putdata(out)
left, top, right, bottom = car.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
A = car.getchannel("A")
low_x = max(range(left, right), key=lambda x: next((y for y in range(bottom - 1, top - 1, -1) if A.getpixel((x, y)) > 128), 0))
Y0 = FLOOR - (bottom - top) * U - K * (low_x - left) * U
crop_w = min(right - left, round((CUT - X0) / U))
car = car.crop((left, top, left + crop_w, bottom))
w, h = round(crop_w * U * PPU), round((bottom - top) * U * PPU)
car = car.resize((w, h), Image.LANCZOS)
car.save(f"src/cars/{name}.webp", "WEBP", quality=88, alpha_quality=85, method=6)

# the lower edge in card units, every 2 units
A = car.getchannel("A")
xs, ys = [], []
for xu in range(0, int(w / PPU) + 1, 2):
    x = min(w - 1, xu * PPU)
    col = [y for y in range(h) if A.getpixel((x, y)) > 128]
    if col: xs.append(X0 + xu); ys.append(Y0 + K * xu + max(col) / PPU)
n = len(ys)
mx = [max(ys[max(0, i - 2):i + 3]) for i in range(n)]
sm = [sum(mx[max(0, i - 2):i + 3]) / len(mx[max(0, i - 2):i + 3]) for i in range(n)]
def drop(x):
    d = clearance if x <= 200 else max(1.5, clearance - (x - 200) * ((clearance - 1.5) / 35))
    if x < 84: d *= max(0.15, (x - 68) / 16)  # the left corner: the shadow tucks in under it
    return d
layers = [  # (top offset, depth, opacity, blur) in card units
    (-4, lambda x: drop(x) * 2.1 + 6 * min(1, (x - 68) / 20), 0.6, 8),
    (-3, lambda x: drop(x) * 1.05, 0.9, 3),
    (-2.5, lambda x: drop(x) * 0.6, 0.85, 1.5),
]
sx0, sx1 = 52, 244
sy0 = min(sm) - 22
sy1 = max(y + layers[0][1](x) for x, y in zip(xs, sm)) + 22
SW, SH = round((sx1 - sx0) * PPU), round((sy1 - sy0) * PPU)
P = lambda x, y: ((x - sx0) * PPU, (y - sy0) * PPU)
inv = Image.new("L", (SW, SH), 255)
for off, depth, opacity, blur in layers:
    lay = Image.new("L", (SW, SH), 0)
    pts = [P(x, y + off) for x, y in zip(xs, sm) if x >= 70] + [P(CUT + 2, sm[-1] + off)]
    pts += [P(CUT + 2, sm[-1] + depth(xs[-1]))] + [P(x, y + depth(x)) for x, y in reversed(list(zip(xs, sm))) if x >= 70]
    ImageDraw.Draw(lay).polygon(pts, fill=round(255 * opacity))
    lay = lay.filter(ImageFilter.GaussianBlur(blur * PPU))
    inv = ImageChops.multiply(inv, ImageChops.invert(lay))
tyre = Image.new("L", (SW, SH), 0)
cx, cy = P(232, FLOOR - 1.2)
ImageDraw.Draw(tyre).ellipse((cx - 9 * PPU, cy - 2.2 * PPU, cx + 9 * PPU, cy + 2.2 * PPU), fill=230)
inv = ImageChops.multiply(inv, ImageChops.invert(tyre.filter(ImageFilter.GaussianBlur(PPU))))
shadow = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
shadow.putalpha(ImageChops.invert(inv))
shadow = shadow.resize((round(SW / PPU), round(SH / PPU)), Image.LANCZOS)  # it is all soft: 1 px a unit is plenty
shadow.save(f"src/cars/{name}-shadow.webp", "WEBP", quality=80, alpha_quality=100, method=6)

f = lambda v: f"{v:.2f}".rstrip("0").rstrip(".")
print(f'<image class="ef-car-shadow" href="{name}-shadow.webp" x="{f(sx0)}" y="{f(sy0)}" width="{f(SW / PPU)}" height="{f(SH / PPU)}"/>')
print(f'<image class="ef-car-pic" href="{name}.webp" width="{w}" height="{h}" transform="matrix({f(1 / PPU)} {f(K / PPU)} 0 {f(1 / PPU)} {X0} {f(Y0)})"/>')
print(f"lower edge at x 69..: {', '.join(f(y) for y in sm[:4])} ... tyre side {', '.join(f(y) for y in sm[-4:])}", file=sys.stderr)
