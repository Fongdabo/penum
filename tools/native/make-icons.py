#!/usr/bin/env python3
"""Icons for the installed PENUM apps (Android app in android/, Windows program in desktop/).

The site's own icon (shared/icons/icon-512.png, the red P) gets a coloured badge over its arrow that names the
program, so PENUM PM, PENUM MEP and PENUM BIM can be told apart on a phone's home screen and on the Windows desktop.
Run it again only when shared/icons changes or a badge colour changes; its output is committed.

Usage: python3 tools/native/make-icons.py            (needs Pillow; the badge font is Inter ExtraBold, or DejaVu Sans Bold)
"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'shared', 'icons', 'icon-512.png')
AND = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
WIN = os.path.join(ROOT, 'desktop', 'src-tauri', 'icons')

# program -> (badge text, badge colour); the colours are bright enough to read on the dark tile at launcher size
APPS = {
    'pm': ('PM', (14, 159, 110)),     # green: projects and money
    'mep': ('MEP', (37, 99, 235)),    # blue: systems design
    'bim': ('BIM', (234, 88, 12)),    # orange: the drawing program
}
MASK_BG = (27, 32, 40, 255)           # the background of shared/icons/icon-maskable-512.png


def font(size):
    for f in ('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def badge(base, text, colour):
    """The 512 px icon with a rounded badge over the arrow at the bottom right."""
    im = base.copy()
    S = 4  # draw 4x larger, then shrink, for smooth edges
    lay = Image.new('RGBA', (512 * S, 512 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    x0, y0, x1, y1 = 236, 340, 486, 462
    # soft shadow under the badge
    sh = Image.new('RGBA', lay.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([(x0 + 4) * S, (y0 + 10) * S, (x1 + 4) * S, (y1 + 10) * S], radius=34 * S, fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(10 * S))
    lay = Image.alpha_composite(lay, sh)
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], radius=34 * S, fill=(10, 13, 18, 255))
    b = 7
    top = tuple(min(255, int(c * 1.18 + 18)) for c in colour)
    d.rounded_rectangle([(x0 + b) * S, (y0 + b) * S, (x1 - b) * S, (y1 - b) * S], radius=(34 - b) * S, fill=colour + (255,))
    # a lighter top half, like the glossy tile
    gl = Image.new('RGBA', lay.size, (0, 0, 0, 0))
    ImageDraw.Draw(gl).rounded_rectangle([(x0 + b) * S, (y0 + b) * S, (x1 - b) * S, ((y0 + y1) // 2) * S], radius=(34 - b) * S, fill=top + (90,))
    lay = Image.alpha_composite(lay, gl)
    d = ImageDraw.Draw(lay)
    # the name, as large as fits
    w, h = (x1 - x0 - 2 * b - 24) * S, (y1 - y0 - 2 * b - 22) * S
    size = 200 * S
    while size > 10:
        f = font(size)
        l, t, r, bt = d.textbbox((0, 0), text, font=f)
        if r - l <= w and bt - t <= h:
            break
        size -= 2 * S
    cx, cy = (x0 + x1) / 2 * S, (y0 + y1) / 2 * S
    d.text((cx - (l + r) / 2 + 3 * S, cy - (t + bt) / 2 + 4 * S), text, font=f, fill=(0, 0, 0, 120))
    d.text((cx - (l + r) / 2, cy - (t + bt) / 2), text, font=f, fill=(255, 255, 255, 255))
    lay = lay.resize((512, 512), Image.LANCZOS)
    return Image.alpha_composite(im, lay)


def maskable(icon):
    """Android adaptive icon foreground: the tile inside the safe zone on the maskable background."""
    out = Image.new('RGBA', (512, 512), MASK_BG)
    k = 0.72
    small = icon.resize((round(512 * k), round(512 * k)), Image.LANCZOS)
    o = round((512 - small.width) / 2)
    out.alpha_composite(small, (o, o))
    return out


def save_png(im, path, size):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.resize((size, size), Image.LANCZOS).save(path, optimize=True)


def main():
    base = Image.open(SRC).convert('RGBA')
    icons = {k: badge(base, t, c) for k, (t, c) in APPS.items()}

    # ---- Android: one launcher icon per program (legacy square + adaptive foreground) and its splash picture
    dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    for k, im in icons.items():
        fg = maskable(im)
        for d, m in dens.items():
            save_png(im, os.path.join(AND, f'mipmap-{d}', f'ic_{k}.png'), round(48 * m))
            save_png(fg, os.path.join(AND, f'mipmap-{d}', f'ic_{k}_fg.png'), round(108 * m))
            save_png(im, os.path.join(AND, f'drawable-{d}', f'splash_{k}.png'), round(144 * m))
        os.makedirs(os.path.join(AND, 'mipmap-anydpi-v26'), exist_ok=True)
        with open(os.path.join(AND, 'mipmap-anydpi-v26', f'ic_{k}.xml'), 'w') as fh:
            fh.write('<?xml version="1.0" encoding="utf-8"?>\n'
                     '<!-- made by tools/native/make-icons.py -->\n'
                     '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                     '    <background android:drawable="@color/iconBackground" />\n'
                     f'    <foreground android:drawable="@mipmap/ic_{k}_fg" />\n'
                     '</adaptive-icon>\n')
    # the app's own icon (Settings › Apps, Play Store listing): the plain PENUM icon
    for d, m in dens.items():
        save_png(base, os.path.join(AND, f'mipmap-{d}', 'ic_launcher.png'), round(48 * m))
        save_png(maskable(base), os.path.join(AND, f'mipmap-{d}', 'ic_launcher_fg.png'), round(108 * m))
    with open(os.path.join(AND, 'mipmap-anydpi-v26', 'ic_launcher.xml'), 'w') as fh:
        fh.write('<?xml version="1.0" encoding="utf-8"?>\n'
                 '<!-- made by tools/native/make-icons.py -->\n'
                 '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                 '    <background android:drawable="@color/iconBackground" />\n'
                 '    <foreground android:drawable="@mipmap/ic_launcher_fg" />\n'
                 '</adaptive-icon>\n')
    # notification icon (white on transparent): the shape of the red P
    px = base.load()
    note = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
    nx = note.load()
    for y in range(512):
        for x in range(512):
            r, g, b, a = px[x, y]
            if a > 128 and r > 140 and r > g + 60 and r > b + 60:
                nx[x, y] = (255, 255, 255, 255)
    bb = note.getbbox()
    side_ = max(bb[2] - bb[0], bb[3] - bb[1])
    sq = Image.new('RGBA', (side_, side_), (0, 0, 0, 0))
    sq.alpha_composite(note.crop(bb), ((side_ - (bb[2] - bb[0])) // 2, (side_ - (bb[3] - bb[1])) // 2))
    pad = Image.new('RGBA', (round(side_ * 1.25), round(side_ * 1.25)), (0, 0, 0, 0))
    pad.alpha_composite(sq, ((pad.width - side_) // 2, (pad.height - side_) // 2))
    for d, m in dens.items():
        save_png(pad, os.path.join(AND, f'drawable-{d}', 'ic_notification.png'), round(24 * m))
    # Play Store listing icon (512 x 512, 32-bit PNG)
    save_png(base, os.path.join(ROOT, 'android', 'store', 'icon-512.png'), 512)

    # ---- Windows: the program's icon (plain PENUM) and one per shortcut (PM, MEP, BIM)
    os.makedirs(WIN, exist_ok=True)
    save_png(base, os.path.join(WIN, '32x32.png'), 32)
    save_png(base, os.path.join(WIN, '128x128.png'), 128)
    save_png(base, os.path.join(WIN, '128x128@2x.png'), 256)
    save_png(base, os.path.join(WIN, 'icon.png'), 512)
    sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    base.save(os.path.join(WIN, 'icon.ico'), sizes=sizes)
    for k, im in icons.items():
        im.save(os.path.join(WIN, f'{k}.ico'), sizes=sizes)
        save_png(im, os.path.join(WIN, f'{k}.png'), 256)

    # ---- Windows installer pictures (NSIS: header 150x57, side panel 164x314, 24-bit BMP)
    hdr = Image.new('RGB', (150, 57), (255, 255, 255))
    hdr.paste(base.resize((48, 48), Image.LANCZOS), (96, 4), base.resize((48, 48), Image.LANCZOS))
    hdr.save(os.path.join(WIN, 'nsis-header.bmp'))
    side = Image.new('RGB', (164, 314), (18, 58, 66))
    g = ImageDraw.Draw(side)
    for y in range(314):  # dark teal to the BIM tile colour
        t = y / 313
        g.line([(0, y), (163, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip((18, 58, 66), (27, 32, 40))))
    logo = base.resize((112, 112), Image.LANCZOS)
    side.paste(logo, (26, 40), logo)
    f = font(30)
    l, t, r, b = g.textbbox((0, 0), 'PENUM', font=f)
    g.text(((164 - (r - l)) / 2 - l, 172), 'PENUM', font=f, fill=(255, 255, 255))
    f2 = font(13)
    for i, (k, (txt, c)) in enumerate(APPS.items()):
        y = 224 + i * 24
        g.rounded_rectangle([34, y, 130, y + 19], radius=6, fill=c)
        l, t, r, b = g.textbbox((0, 0), 'PENUM ' + txt, font=f2)
        g.text((82 - (r - l) / 2 - l, y + 10 - (b + t) / 2), 'PENUM ' + txt, font=f2, fill=(255, 255, 255))
    side.save(os.path.join(WIN, 'nsis-sidebar.bmp'))
    print('icons written to', os.path.relpath(AND, ROOT), 'and', os.path.relpath(WIN, ROOT))


if __name__ == '__main__':
    main()
