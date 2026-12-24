#!/usr/bin/env python3
"""뉴젠365 라이브 스코어 런처 아이콘 생성 (적응형 + 레거시 PNG)."""
from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "app", "src", "main", "res")

NAVY = (7, 79, 126)      # #074f7e
BLUE = (29, 126, 192)    # #1d7ec0
YELLOW = (250, 204, 21)  # #facc15
WHITE = (255, 255, 255)
GREEN = (22, 163, 74)    # #16a34a

FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"


def vertical_gradient(size, top, bottom):
    img = Image.new("RGB", (size, size), top)
    px = img.load()
    for y in range(size):
        t = y / max(1, size - 1)
        c = tuple(int(round(top[i] + (bottom[i] - top[i]) * t)) for i in range(3))
        for x in range(size):
            px[x, y] = c
    return img


def draw_artwork(canvas, scale_to):
    """투명 512 캔버스의 중앙에 로고(깃발 + 골프공)를 그린다."""
    S = 512
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # --- 골프 그린 (부드러운 타원) ---
    d.ellipse((108, 350, 404, 414), fill=GREEN + (255,))

    # --- 골프공 ---
    ball_c = (204, 352)
    ball_r = 44
    d.ellipse((ball_c[0] - ball_r, ball_c[1] - ball_r, ball_c[0] + ball_r, ball_c[1] + ball_r), fill=WHITE + (255,))
    for dx, dy in [(-16, -10), (12, -14), (0, 12), (-20, 14), (20, 10), (24, -6), (-6, -26), (8, 28), (-30, -4)]:
        d.ellipse((ball_c[0] + dx - 4, ball_c[1] + dy - 4, ball_c[0] + dx + 4, ball_c[1] + dy + 4), fill=(191, 205, 222, 255))

    # --- 깃발 기둥 ---
    pole_x = 336
    d.rounded_rectangle((pole_x - 11, 112, pole_x + 11, 384), radius=11, fill=WHITE + (255,))
    # --- 깃발 천 (왼쪽으로 펄럭이는 페넌트) ---
    flag = [(pole_x - 8, 150), (pole_x - 8, 268), (pole_x - 150, 214), (pole_x - 122, 192), (pole_x - 150, 170)]
    d.polygon(flag, fill=YELLOW + (255,))
    # 깃발의 작은 스트라이프
    d.line([(pole_x - 18, 208), (pole_x - 116, 205)], fill=NAVY + (255,), width=8)
    # --- 기둥 꼭대기 ---
    d.ellipse((pole_x - 24, 86, pole_x + 24, 134), fill=YELLOW + (255,))
    d.ellipse((pole_x - 10, 100, pole_x + 10, 120), fill=WHITE + (255,))

    # 중앙 66% 안전영역에 맞춰 축소
    art = layer.crop((96, 96, 416, 416)).resize((scale_to, scale_to), Image.LANCZOS)
    out = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    off = (canvas.size[0] - scale_to) // 2
    out.paste(art, (off, off), art)
    return out


def make_legacy(size, round_icon=False):
    bg = vertical_gradient(size, NAVY, BLUE).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    md = ImageDraw.Draw(mask)
    if round_icon:
        md.ellipse((0, 0, size - 1, size - 1), fill=255)
    else:
        md.rounded_rectangle((0, 0, size - 1, size - 1), radius=int(size * 0.22), fill=255)
    bg.putalpha(mask)
    # 살짝 밝은 하이라이트 링
    ring = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    inset = max(2, int(size * 0.045))
    if round_icon:
        rd.ellipse((inset, inset, size - inset, size - inset), outline=(255, 255, 255, 46), width=max(1, int(size * 0.022)))
    else:
        rd.rounded_rectangle((inset, inset, size - inset, size - inset), radius=int(size * 0.19), outline=(255, 255, 255, 46), width=max(1, int(size * 0.022)))
    bg = Image.alpha_composite(bg, ring)
    art = draw_artwork(Image.new("RGBA", (size, size), (0, 0, 0, 0)), int(size * 0.86))
    bg = Image.alpha_composite(bg, art)
    # 둥근 아이콘은 모서리 밖 잘라내기
    if round_icon:
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        out.paste(bg, (0, 0), mask)
        bg = out
    return bg


def make_foreground(size):
    # 적응형 전경: 108dp 캔버스 중 중앙 66dp(≈61%) 안에 로고
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    return Image.alpha_composite(canvas, draw_artwork(canvas, int(size * 0.60)))


LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FG = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}

for dpi, px in LEGACY.items():
    d = os.path.join(ROOT, f"mipmap-{dpi}")
    os.makedirs(d, exist_ok=True)
    make_legacy(px).save(os.path.join(d, "ic_launcher.png"))
    make_legacy(px, round_icon=True).save(os.path.join(d, "ic_launcher_round.png"))

for dpi, px in FG.items():
    d = os.path.join(ROOT, f"mipmap-{dpi}")
    os.makedirs(d, exist_ok=True)
    make_foreground(px).save(os.path.join(d, "ic_launcher_foreground.png"))

# play store / preview용 512
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs"), exist_ok=True)
make_legacy(512).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "icon-512.png"))
print("icons done")
