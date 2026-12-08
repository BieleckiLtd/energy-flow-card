# Makes the festive window's picture: python tools/festive-window.py <picture>
#
# The picture is the card's own window at night, seen as the card draws it (the wall's slope, four panes about 2.2 px
# a card unit), a lit tree behind frosted glass in the left panes, 1024 px square like the one it was made from.
# Writes src/festive/window.webp: the four panes' glass only, frame and sill highlight left out, each pane mapped onto
# the card's pane (#ef-window-panes) at 2 px a unit, transparent between them; build.mjs inlines it.
#
# The tree's bulbs are taken out of the glass (patched from the glass round them) because the svg draws its own, which
# switch on after sunset and glimmer; BULBS lists them in the picture's pixels (x, y, radius) and the script prints
# where they land in card units, for the bulbs in #ef-xmas-tree. Needs Pillow and numpy (pip install pillow numpy).
import sys
import numpy as np
from PIL import Image, ImageDraw

BULBS = [(410, 379, 5.5), (395, 422, 4.5), (423, 419, 4), (434, 430, 5), (418, 437, 4.5), (396, 454, 5), (378, 458, 5),
         (428, 465, 4), (443, 468, 5), (402, 480, 4.5), (364, 489, 5), (459, 548, 4.5), (468, 561, 5)]
CARD = {  # the card's panes (#ef-window-panes): top left, top right, bottom right, bottom left
    "LT": [(771, 744.2), (836.5, 730.1175), (836.5, 786.4175), (771, 800.5)],
    "RT": [(852.5, 726.6775), (917.5, 712.7025), (917.5, 769.0025), (852.5, 782.9775)],
    "LB": [(771, 815.5), (836.5, 801.4175), (836.5, 857.6175), (771, 871.7)],
    "RB": [(852.5, 797.9775), (917.5, 784.0025), (917.5, 840.2025), (852.5, 854.1775)],
}
SLOPE = -14.0825 / 65.5
X0, Y0, OW, OH, PPU = 766, 706, 156, 170, 2   # the picture's place in card units, px a unit
INSET = (2.5, 2.5, 2.5, 5.0)                  # left, right, top, bottom, picture px clear of the frame and the sill
GLASS = 14.0                                  # brightness between the black frame and the glass

A = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float)
H, W = A.shape[:2]
L = A @ [.299, .587, .114]


# 1. The panes in the picture: each edge where the frame turns to glass (4 bright pixels in a row), fitted as a line.
def edge(vals, i, step):
    while not all(vals[i + step * k] > GLASS for k in range(1, 5)): i += step
    a, b = vals[i], vals[i + step]
    return i + step * (GLASS - a) / (b - a) if b != a else i + step * .5


def line(pts):  # least squares, dropping outliers twice
    x, y = np.array([p[0] for p in pts]), np.array([p[1] for p in pts])
    for _ in range(3):
        m, c = np.linalg.lstsq(np.vstack([x, np.ones_like(x)]).T, y, rcond=None)[0]
        res = np.abs(y - (m * x + c)); keep = res < max(1.0, 2.5 * np.median(res))
        x, y = x[keep], y[keep]
    return m, c


def meet(h, v):  # h: y = m x + c, v: x = n y + d
    (m, c), (n, d) = h, v
    y = (m * d + c) / (1 - m * n)
    return n * y + d, y


QUADS = {}
for col, (xa, xb) in {"L": (360, 486), "R": (533, 662)}.items():
    xs = range(xa, xb, 2)
    mids = {x: int(round(np.interp(x, [360, 662], [512, 452]))) for x in xs}  # in the transom
    top = line([(x, edge(L[:, x], 300, 1)) for x in xs])
    mid_b = line([(x, edge(L[:, x], mids[x], -1)) for x in xs])
    mid_t = line([(x, edge(L[:, x], mids[x], 1)) for x in xs])
    bot = line([(x, edge(L[:, x], 690, -1)) for x in xs])
    rows = {"T": ((385, 470), (375, 460)) if col == "L" else ((360, 440), (345, 430)),
            "B": ((530, 615), (520, 600)) if col == "L" else ((500, 580), (490, 570))}
    starts = (340, 508) if col == "L" else (508, 690)
    for row, (lr, rr) in rows.items():
        left = line([(y, edge(L[y, :], starts[0], 1)) for y in range(*lr, 2)])
        right = line([(y, edge(L[y, :], starts[1], -1)) for y in range(*rr, 2)])
        t, b = (top, mid_b) if row == "T" else (mid_t, bot)
        QUADS[col + row] = [meet(t, left), meet(t, right), meet(b, right), meet(b, left)]


# 2. The bulbs out: a soft patch round each one's glow, filled from the glass round it (never the frame).
def blur(a, s):
    r = int(3 * s); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    pad = np.pad(a, ((r, r), (r, r)) + ((0, 0),) * (a.ndim - 2), mode="edge")
    t = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, pad)
    return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 1, t)


yy, xx = np.mgrid[0:H, 0:W]
patch = np.zeros((H, W))
for x, y, r in BULBS:
    patch = np.maximum(patch, np.clip((r * 2.9 - np.hypot(xx - x, yy - y)) / (r * .8), 0, 1))
glass = Image.new("L", (W, H), 0)
for q in QUADS.values():
    cx, cy = sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4
    ImageDraw.Draw(glass).polygon([(cx + (x - cx) * .965, cy + (y - cy) * .955) for x, y in q], fill=255)
known = (1 - patch) * np.asarray(glass).astype(float) / 255
fill = A.copy()
for s in (3, 5, 8):
    est = blur(fill * known[..., None], s) / np.maximum(blur(known, s), 1e-4)[..., None]
    fill = A * (1 - patch[..., None]) + est * patch[..., None]
grain = blur(np.random.default_rng(7).normal(0, 1, (H, W)), .8)[..., None] * 2.2  # the frosted glass's grain
fill = np.clip(fill + grain * patch[..., None], 0, 255)


# 3. Each card pane from its picture pane, through a homography of the inset pane corners.
def homography(src, dst):
    M, b = [], []
    for (x, y), (X, Y) in zip(src, dst):
        M += [[x, y, 1, 0, 0, 0, -X * x, -X * y], [0, 0, 0, x, y, 1, -Y * x, -Y * y]]; b += [X, Y]
    return np.append(np.linalg.solve(np.array(M), np.array(b)), 1).reshape(3, 3)


def apply(h, u, v):
    p = h @ np.array([u, v, 1.0])
    return p[0] / p[2], p[1] / p[2]


UNIT = [(0, 0), (1, 0), (1, 1), (0, 1)]
HS = {}
for k, q in QUADS.items():
    w = ((q[1][0] - q[0][0]) + (q[2][0] - q[3][0])) / 2; h = ((q[3][1] - q[0][1]) + (q[2][1] - q[1][1])) / 2
    u0, u1, v0, v1 = INSET[0] / w, 1 - INSET[1] / w, INSET[2] / h, 1 - INSET[3] / h
    full = homography(UNIT, q)
    HS[k] = homography(UNIT, [apply(full, u0, v0), apply(full, u1, v0), apply(full, u1, v1), apply(full, u0, v1)])


def sample(img, x, y):
    x = np.clip(x, 0, W - 1.001); y = np.clip(y, 0, H - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy)
            + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)


gy, gx = np.mgrid[0:OH * PPU, 0:OW * PPU]
cx, cy = X0 + (gx + .5) / PPU, Y0 + (gy + .5) / PPU
left = cx < 844.5
upper = cy < 808 + SLOPE * (cx - 771)  # the transom's middle
out = np.zeros((OH * PPU, OW * PPU, 4))
for k, ((xl, yt), (xr, _), _, (_, yb)) in CARD.items():
    sel = (left if k[0] == "L" else ~left) & (upper if k[1] == "T" else ~upper)
    top = yt + SLOPE * (cx - xl)
    u, v = np.clip((cx - xl) / (xr - xl), 0, 1), np.clip((cy - top) / (yb - yt), 0, 1)
    P = np.stack([u, v, np.ones_like(u)], -1) @ HS[k].T
    rgb = sample(fill, P[..., 0] / P[..., 2], P[..., 1] / P[..., 2])
    # opaque over the pane and 2 units round it (the light theme's panes are bigger; the svg clips it exactly)
    off = np.maximum(np.maximum(np.maximum(xl - cx, cx - xr), 0), np.maximum(np.maximum(top - cy, cy - top - (yb - yt)), 0))
    out[sel, :3] = rgb[sel]; out[sel, 3] = (np.clip((2.5 - off) / .5, 0, 1) * 255)[sel]
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA").save("src/festive/window.webp", "WEBP", quality=86, method=6, alpha_quality=60)

# 4. Where the bulbs land in card units (x, y, radius).
for x, y, r in BULBS:
    k = "LT" if y < 510 - .215 * (x - 351) else "LB"
    u, v = apply(np.linalg.inv(HS[k]), x, y)
    (xl, yt), (xr, _), _, (_, yb) = CARD[k]
    X = xl + u * (xr - xl)
    print(f"{X:.1f} {yt + SLOPE * (X - xl) + v * (yb - yt):.1f} {r / 2.18:.2f}")
