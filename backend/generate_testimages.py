"""
generate_test_images.py
------------------------
Generates sample low-resolution test images and saves them to ./test_images/

Run:
    python generate_test_images.py
"""

import os
import numpy as np
import cv2

OUT_DIR = "test_images"
os.makedirs(OUT_DIR, exist_ok=True)

def save(name, img):
    path = os.path.join(OUT_DIR, name)
    cv2.imwrite(path, img)
    print(f"  Saved: {path}  {img.shape[1]}x{img.shape[0]}")


# ── 1. Checkerboard ────────────────────────────────────────────────────────────
def checkerboard(size=128, tile=8):
    img = np.zeros((size, size, 3), dtype=np.uint8)
    for i in range(0, size, tile):
        for j in range(0, size, tile):
            color = 240 if (i // tile + j // tile) % 2 == 0 else 40
            img[i:i+tile, j:j+tile] = color
    return img

# ── 2. Gradient (smooth color sweep) ──────────────────────────────────────────
def gradient(size=128):
    img = np.zeros((size, size, 3), dtype=np.uint8)
    for x in range(size):
        for y in range(size):
            img[y, x] = [int(x*2), int(y*2), 128]
    return img

# ── 3. Concentric circles ─────────────────────────────────────────────────────
def circles(size=128):
    img = np.ones((size, size, 3), dtype=np.uint8) * 240
    cx, cy = size // 2, size // 2
    for r in range(4, size // 2, 8):
        cv2.circle(img, (cx, cy), r, (40, 80, 160), 1)
    return img

# ── 4. Diagonal stripes ────────────────────────────────────────────────────────
def stripes(size=128):
    img = np.zeros((size, size, 3), dtype=np.uint8)
    for i in range(size):
        for j in range(size):
            img[i, j] = 220 if (i + j) % 12 < 6 else 40
    return img

# ── 5. Text-like grid (simulates document LR) ─────────────────────────────────
def text_grid(size=128):
    img = np.ones((size, size, 3), dtype=np.uint8) * 255
    # horizontal lines simulating text rows
    for y in range(10, size - 10, 10):
        width = np.random.randint(40, size - 20)
        cv2.line(img, (10, y), (10 + width, y), (40, 40, 40), 1)
    # vertical margin line
    cv2.line(img, (8, 8), (8, size - 8), (180, 80, 80), 1)
    return img

# ── 6. Synthetic building facade ──────────────────────────────────────────────
def building(size=128):
    img = np.ones((size, size, 3), dtype=np.uint8) * 180
    # sky
    img[:size//3, :] = [200, 160, 100]
    # building body
    cv2.rectangle(img, (20, size//3), (size-20, size), (140, 130, 120), -1)
    # windows
    for row in range(size//3 + 6, size - 10, 14):
        for col in range(26, size - 26, 12):
            cv2.rectangle(img, (col, row), (col+7, row+8), (80, 120, 160), -1)
    # ground
    cv2.rectangle(img, (0, size-12), (size, size), (100, 110, 100), -1)
    return img

# ── 7. Natural texture (noise + blur = fabric-like) ───────────────────────────
def texture(size=128):
    noise = np.random.randint(80, 200, (size, size, 3), dtype=np.uint8)
    blurred = cv2.GaussianBlur(noise, (5, 5), 2)
    # add fine grain back
    grain = np.random.randint(-15, 15, blurred.shape, dtype=np.int16)
    out = np.clip(blurred.astype(np.int16) + grain, 0, 255).astype(np.uint8)
    return out

# ── 8. Downscaled real-look image (from a larger synthetic scene) ──────────────
def downscaled_scene(size=128):
    big = 512
    scene = np.ones((big, big, 3), dtype=np.uint8) * 200
    # sky gradient
    for y in range(big // 3):
        v = int(160 + y * 0.2)
        scene[y, :] = [v, int(v * 0.85), 120]
    # ground
    scene[big//3*2:, :] = [80, 110, 70]
    # tree trunks
    for x in [100, 200, 350, 430]:
        cv2.rectangle(scene, (x, big//3), (x+18, big//3*2), (60, 40, 30), -1)
        cv2.circle(scene, (x+9, big//3), 40, (40, 110, 50), -1)
    # house
    pts = np.array([[200, big//3], [310, big//3], [255, big//3 - 60]], np.int32)
    cv2.fillPoly(scene, [pts], (160, 60, 50))
    cv2.rectangle(scene, (210, big//3), (300, big//3*2 - 20), (220, 200, 180), -1)
    # downscale to LR
    lr = cv2.resize(scene, (size, size), interpolation=cv2.INTER_AREA)
    return lr


print(f"\nGenerating test images → ./{OUT_DIR}/\n")

save("01_checkerboard_128.png",  checkerboard(128))
save("02_gradient_128.png",      gradient(128))
save("03_circles_128.png",       circles(128))
save("04_stripes_128.png",       stripes(128))
save("05_text_grid_128.png",     text_grid(128))
save("06_building_128.png",      building(128))
save("07_texture_128.png",       texture(128))
save("08_scene_128.png",         downscaled_scene(128))

# Also generate some smaller ones (64×64) for a stronger test
save("09_checkerboard_64.png",   checkerboard(64, tile=4))
save("10_building_64.png",       building(64))
save("11_scene_64.png",          downscaled_scene(64))

print(f"\nDone! {len(os.listdir(OUT_DIR))} images saved to ./{OUT_DIR}/")
print("Upload any of these to the frontend to test super-resolution.\n")