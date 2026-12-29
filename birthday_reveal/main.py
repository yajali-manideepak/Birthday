import math
import random
import sys
from pathlib import Path

import cv2
import numpy as np
import pygame

# =========================================================================
# CONFIGURATION
# =========================================================================
WIDTH = 800
HEIGHT = 800
FPS = 60

IMAGE_PATH = "couple.png"
LINE_1 = "Happy Birthday, Stella"
LINE_2 = "I Love You"
LINE_3 = "I Had No Words, So I Built This For You."

SAVE_VIDEO = False
OUTPUT_VIDEO = "birthday_reveal.mp4"

# Colours (RGB)
BG_COLOR = (6, 5, 16)
GRADIENT_STOPS = [
    (245, 175, 220),  # Soft pink
    (220, 180, 245),  # Lavender
    (170, 205, 250),  # Baby blue
    (250, 210, 200),  # Peach
]

# Timeline (seconds)
FLASH_START, FLASH_END = 0.0, 1.6
TRACE_START, TRACE_END = 0.2, 9.0
FILL_START, FILL_END = 7.0, 13.0
SHIMMER_START, SHIMMER_END = 13.4, 16.0
TEXT_START = 14.6
FADE_OUT_START = 22.0
DURATION = 24.0

STAR_COUNT = 45
GROUND_Y = 720
ROSE_POS_OVERRIDE = None  # Set (x, y) manually if desired

BASE_DIR = Path(__file__).resolve().parent


# =========================================================================
# EASING HELPERS
# =========================================================================
def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else hi if v > hi else v


def ease_out(t: float) -> float:
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out(t: float) -> float:
    t = clamp(t)
    return 4 * t * t * t if t < 0.5 else 1 - ((-2 * t + 2) ** 3) / 2


def ease_sine(t: float) -> float:
    return math.sin(clamp(t) * math.pi * 0.5)


# =========================================================================
# ARTIFACT-FREE BLACK-BACKGROUND RGB GLOW HELPERS (NO SRCALPHA + set_alpha)
# =========================================================================
def make_rgb_radial_glow(radius: int, color_rgb, peak: float = 1.0) -> pygame.Surface:
    """Create a pure black-background RGB radial glow surface for BLEND_RGB_ADD."""
    size = radius * 2
    y, x = np.ogrid[-radius:radius, -radius:radius]
    dist = np.sqrt(x * x + y * y) / max(1.0, float(radius))
    falloff = np.clip(1.0 - dist, 0.0, 1.0) ** 2.3 * peak
    rgb = np.zeros((size, size, 3), dtype=np.uint8)
    rgb[..., 0] = np.clip(color_rgb[0] * falloff, 0, 255).astype(np.uint8)
    rgb[..., 1] = np.clip(color_rgb[1] * falloff, 0, 255).astype(np.uint8)
    rgb[..., 2] = np.clip(color_rgb[2] * falloff, 0, 255).astype(np.uint8)
    return pygame.surfarray.make_surface(rgb.swapaxes(0, 1))


def blit_glow_scaled(dest: pygame.Surface, glow_rgb: pygame.Surface, center, intensity: float) -> None:
    """Scale glow brightness on a black RGB surface using BLEND_RGB_MULT, then BLEND_RGB_ADD."""
    level = int(clamp(intensity) * 255)
    if level <= 2:
        return
    temp = glow_rgb.copy()
    temp.fill((level, level, level), special_flags=pygame.BLEND_RGB_MULT)
    dest.blit(temp, temp.get_rect(center=center), special_flags=pygame.BLEND_RGB_ADD)


# =========================================================================
# IMAGE & CONTOUR LOADING (No cartoon placeholder drawing)
# =========================================================================
def load_couple_mask(image_path: Path):
    if not image_path.exists():
        print(f"[Error] '{image_path}' not found.")
        print(f"Place your transparent or clean-background silhouette image at: {image_path}")
        sys.exit(1)

    img = cv2.imread(str(image_path), cv2.IMREAD_UNCHANGED)
    if img is None:
        print(f"[Error] OpenCV could not decode '{image_path}'.")
        sys.exit(1)

    # Support PNG with alpha channel directly, otherwise Otsu threshold (with Canny fallback for photos)
    if img.ndim == 3 and img.shape[2] == 4 and np.min(img[..., 3]) < 245:
        raw_mask = img[..., 3]
        _, mask_bin = cv2.threshold(raw_mask, 40, 255, cv2.THRESH_BINARY)
    else:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) if img.ndim == 3 else img
        border = np.concatenate([gray[0, :], gray[-1, :], gray[:, 0], gray[:, -1]])
        light_bg = float(np.mean(border)) > 127.0
        mode = cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU if light_bg else cv2.THRESH_BINARY + cv2.THRESH_OTSU
        mask_bin = cv2.threshold(cv2.GaussianBlur(gray, (3, 3), 0), 0, 255, mode)[1]
        if np.mean(mask_bin > 0) > 0.65:
            edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 55, 150)
            mask_bin = cv2.dilate(edges, np.ones((3, 3), np.uint8), iterations=1)

    ys, xs = np.where(mask_bin > 0)
    if len(xs) == 0:
        print(f"[Error] No foreground contours detected in '{image_path}'.")
        sys.exit(1)

    crop = mask_bin[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    max_w = int(WIDTH * 0.80)
    max_h = int(HEIGHT * 0.68)
    scale = min(max_w / max(1, crop.shape[1]), max_h / max(1, crop.shape[0]))
    resized = cv2.resize(crop, (max(1, int(crop.shape[1] * scale)), max(1, int(crop.shape[0] * scale))),
                         interpolation=cv2.INTER_AREA)
    _, resized = cv2.threshold(resized, 100, 255, cv2.THRESH_BINARY)

    mask = np.zeros((HEIGHT, WIDTH), dtype=np.uint8)
    rh, rw = resized.shape
    ox = (WIDTH - rw) // 2
    oy = GROUND_Y - rh
    mask[oy:oy + rh, ox:ox + rw] = resized

    contours, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    rose_pos = ROSE_POS_OVERRIDE if ROSE_POS_OVERRIDE is not None else (WIDTH // 2, oy + int(rh * 0.36))
    return mask, contours, oy, oy + rh, rose_pos


def build_vertical_gradient(top_y: int, bottom_y: int) -> np.ndarray:
    """Vertical pastel gradient: pink -> lavender -> baby blue -> peach."""
    ys = np.arange(HEIGHT, dtype=np.float32)
    t = np.clip((ys - top_y) / max(1.0, float(bottom_y - top_y)), 0.0, 1.0)
    stops = np.linspace(0.0, 1.0, len(GRADIENT_STOPS))
    row_rgb = np.stack([np.interp(t, stops, [c[i] for c in GRADIENT_STOPS]) for i in range(3)], axis=-1)
    return np.repeat(row_rgb[:, None, :], WIDTH, axis=1).astype(np.uint8)


def make_rgba_surface(rgb: np.ndarray, alpha: np.ndarray) -> pygame.Surface:
    surf = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
    pygame.surfarray.pixels3d(surf)[:] = rgb.swapaxes(0, 1)
    pygame.surfarray.pixels_alpha(surf)[:] = alpha.T
    return surf


def pick_italic_serif(size: int) -> pygame.font.Font:
    for name in ["cormorantgaramond", "garamond", "georgia", "palatinolinotype", "timesnewroman"]:
        matched = pygame.font.match_font(name, italic=True)
        if matched:
            return pygame.font.Font(matched, size)
    f = pygame.font.SysFont(None, size)
    f.set_italic(True)
    return f


# =========================================================================
# MAIN
# =========================================================================
def main():
    pygame.init()
    flags = 0 if SAVE_VIDEO else pygame.SCALED
    screen = pygame.display.set_mode((WIDTH, HEIGHT), flags)
    pygame.display.set_caption("Happy Birthday, Stella")
    clock = pygame.time.Clock()
    random.seed(12)

    mask, contours, top_y, bottom_y, rose_pos = load_couple_mask(BASE_DIR / IMAGE_PATH)
    grad_rgb = build_vertical_gradient(top_y, bottom_y)
    soft_alpha = cv2.GaussianBlur(mask, (3, 3), 0.7)
    art_surf = make_rgba_surface(grad_rgb, soft_alpha)

    # Staggered contour trace segments
    traces = []
    for cnt in contours:
        pts = cnt[:, 0]
        if len(pts) < 16:
            continue
        pts = np.vstack([pts, pts[:1]])
        step = max(1, len(pts) // 260)
        pts = pts[::step]
        for i in range(0, len(pts) - 1, 64):
            seg = pts[i:i + 65]
            if len(seg) < 2:
                continue
            col = grad_rgb[int(seg[0][1]) % HEIGHT, int(seg[0][0]) % WIDTH].tolist()
            st = random.uniform(TRACE_START, TRACE_END - 2.4)
            dur = random.uniform(1.5, 2.7)
            traces.append((seg.tolist(), st, dur, col))

    # Word-by-word centered serif italic quote (Line 1: 42px, Line 2: 32px, Line 3: 26px)
    font_1 = pick_italic_serif(42)
    font_2 = pick_italic_serif(32)
    font_3 = pick_italic_serif(26)
    words = []
    word_idx = 0
    for row, (text, font, y, col) in enumerate([
        (LINE_1, font_1, 36, GRADIENT_STOPS[0]),
        (LINE_2, font_2, 88, GRADIENT_STOPS[2]),
        (LINE_3, font_3, 132, GRADIENT_STOPS[1]),
    ]):
        total_w = font.size(text)[0]
        x = (WIDTH - total_w) // 2
        for w in text.split():
            surf = font.render(w, True, col)
            words.append((surf, (x, y), TEXT_START + word_idx * 0.34))
            x += font.size(w + " ")[0]
            word_idx += 1

    # ~45 twinkling stars
    stars = [
        (random.randrange(20, WIDTH - 20), random.randrange(20, GROUND_Y - 24),
         random.random() * math.tau, random.uniform(1.2, 2.6))
        for _ in range(STAR_COUNT)
    ]

    # Black-background RGB glow surfaces (zero square box artifacts!)
    flash_glow = make_rgb_radial_glow(320, (230, 190, 250), peak=0.38)
    head_glow = make_rgb_radial_glow(10, (255, 235, 255), peak=0.95)
    rose_glow = make_rgb_radial_glow(78, (255, 88, 145), peak=0.72)

    writer = None
    if SAVE_VIDEO:
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(str(BASE_DIR / OUTPUT_VIDEO), fourcc, FPS, (WIDTH, HEIGHT))
        print(f"[Info] Exporting MP4 to '{OUTPUT_VIDEO}'...")

    veil = pygame.Surface((WIDTH, HEIGHT))
    veil.fill(BG_COLOR)

    t = 0.0
    frame_idx = 0
    max_frames = int(DURATION * FPS)
    paused = False
    running = True

    while running:
        dt = (1.0 / FPS) if SAVE_VIDEO else min(0.05, clock.tick(FPS) / 1000.0)
        for e in pygame.event.get():
            if e.type == pygame.QUIT or (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE):
                running = False
            elif e.type == pygame.KEYDOWN:
                if e.key == pygame.K_SPACE:
                    paused = not paused
                elif e.key == pygame.K_r:
                    t = 0.0
                elif e.key == pygame.K_f:
                    pygame.display.toggle_fullscreen()

        if not paused:
            t += dt
            if t >= DURATION and not SAVE_VIDEO:
                t = 0.0

        screen.fill(BG_COLOR)

        # 1. Soft glow flash (0–1.6s) using artifact-free RGB ADD + MULT
        if FLASH_START <= t <= FLASH_END:
            fp = math.sin(ease_sine((t - FLASH_START) / (FLASH_END - FLASH_START)) * math.pi)
            blit_glow_scaled(screen, flash_glow, (WIDTH // 2, HEIGHT // 2 - 20), fp)

        # ~45 gentle twinkling stars
        for sx, sy, ph, spd in stars:
            tw = 0.25 + 0.75 * ((0.5 + 0.5 * math.sin(t * spd + ph)) ** 2)
            c = int(205 * tw)
            pygame.draw.circle(screen, (c, int(c * 0.94), min(255, int(c * 1.1))), (sx, sy), 1 if tw < 0.7 else 2)

        # 2. Animated contour tracing (0.2–9s)
        line_fade = 1.0 - ease_in_out((t - 11.0) / 2.2)
        if line_fade > 0.01 and t >= TRACE_START:
            for pts, st, dur, col in traces:
                p = ease_out((t - st) / dur)
                if p <= 0:
                    continue
                n = max(2, int(len(pts) * p))
                sub = pts[:n]
                if len(sub) >= 2:
                    lc = (int(col[0] * line_fade), int(col[1] * line_fade), int(col[2] * line_fade))
                    pygame.draw.lines(screen, lc, False, sub, 2)
                if p < 0.99:
                    blit_glow_scaled(screen, head_glow, sub[-1], line_fade)

        # 3. Bottom-to-top gradient fill (7–13s)
        if t >= FILL_START:
            fp = ease_in_out((t - FILL_START) / (FILL_END - FILL_START))
            fill_top = int(bottom_y - fp * (bottom_y - top_y))
            layer = art_surf.copy()
            a = pygame.surfarray.pixels_alpha(layer)
            ramp = np.clip((np.arange(HEIGHT) - fill_top) / 46.0 + (1.0 if fp >= 1.0 else 0.0), 0.0, 1.0)
            a[:] = (a.astype(np.float32) * ramp[None, :]).astype(np.uint8)
            del a

            # 4. Diagonal shimmer sweep (13.4–16s)
            if SHIMMER_START <= t <= SHIMMER_END:
                sp = (t - SHIMMER_START) / (SHIMMER_END - SHIMMER_START)
                rgb = pygame.surfarray.pixels3d(layer)
                xi, yi = np.ogrid[0:WIDTH, 0:HEIGHT]
                band = np.clip(1.0 - np.abs(xi + yi * 0.55 - (sp * 1500 - 200)) / 78.0, 0.0, 1.0) * 0.72
                rgb[:] = (rgb + (255 - rgb) * band[..., None]).astype(np.uint8)
                del rgb

            screen.blit(layer, (0, 0))

            # Subtle glowing ground line
            gl = ease_out(fp)
            pygame.draw.line(
                screen,
                (int(195 * gl), int(155 * gl), int(218 * gl)),
                (110, GROUND_Y),
                (WIDTH - 110, GROUND_Y),
                2,
            )

            # Rose heartbeat glow using artifact-free black RGB surface + BLEND_RGB_MULT + BLEND_RGB_ADD
            beat = math.sin(t * 4.6)
            pulse = 0.55 + 0.45 * (max(0.0, beat) ** 4)
            blit_glow_scaled(screen, rose_glow, rose_pos, ease_out((t - 8.5) / 2.0) * pulse)

        # 5. Word-by-word centered serif italic quote fade-in (14.6s+)
        if t >= TEXT_START:
            for surf, pos, st in words:
                wp = ease_out((t - st) / 1.35)
                if wp > 0.01:
                    ws = surf.copy()
                    ws.set_alpha(int(255 * wp))
                    screen.blit(ws, (pos[0], pos[1] + int((1.0 - wp) * 8)))

        # 6. Gentle fade-out (22–24s)
        if t >= FADE_OUT_START:
            fo = ease_in_out((t - FADE_OUT_START) / (DURATION - FADE_OUT_START))
            veil.set_alpha(int(255 * fo))
            screen.blit(veil, (0, 0))

        pygame.display.flip()

        if writer is not None:
            rgb_frame = pygame.surfarray.array3d(screen).swapaxes(0, 1)
            writer.write(cv2.cvtColor(rgb_frame, cv2.COLOR_RGB2BGR))
            frame_idx += 1
            if frame_idx >= max_frames:
                running = False

    if writer is not None:
        writer.release()
        print(f"[Done] Saved '{OUTPUT_VIDEO}'.")
    pygame.quit()


if __name__ == "__main__":
    main()
