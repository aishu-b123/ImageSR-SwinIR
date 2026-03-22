"""
downsample.py
--------------
Workflow:
  1. Drop your HR images into the  input/  folder
  2. Run:  python downsample.py
  3. Pick up LR images from        output/  folder

That's it — no CLI args, no config edits needed.
"""

import os
import cv2

SCALE      = 4          # ← change this if you want ÷2 or ÷8 etc.
INPUT_DIR  = "testinput_images"    # drop your HR images here
OUTPUT_DIR = "testoutput_images"   # LR images appear here
SUPPORTED  = {".png", ".jpg", ".jpeg", ".bmp", ".webp", ".tiff", ".tif"}


def downsample_folder(input_dir=INPUT_DIR, output_dir=OUTPUT_DIR, scale=SCALE):
    # Create folders if they don't exist yet
    os.makedirs(input_dir,  exist_ok=True)
    os.makedirs(output_dir, exist_ok=True)

    files = [
        f for f in os.listdir(input_dir)
        if os.path.splitext(f)[1].lower() in SUPPORTED
    ]

    if not files:
        print(f"\n  No images found in '{input_dir}/'")
        print(f"  Add your HR images there and run again.\n")
        return

    print(f"\n  Found {len(files)} image(s) in '{input_dir}/'")
    print(f"  Downsampling ÷{scale}  →  '{output_dir}/'\n")
    print(f"  {'Filename':<35} {'HR size':>12}  →  {'LR size':>10}  Status")
    print("  " + "-" * 72)

    ok = skipped = 0

    for fname in sorted(files):
        in_path  = os.path.join(input_dir, fname)
        out_name = os.path.splitext(fname)[0] + "_LR.png"
        out_path = os.path.join(output_dir, out_name)

        img = cv2.imread(in_path, cv2.IMREAD_COLOR)
        if img is None:
            print(f"  {fname:<35} {'':>12}     {'':>10}  [SKIP] unreadable")
            skipped += 1
            continue

        h, w   = img.shape[:2]
        new_w  = w // scale
        new_h  = h // scale

        if new_w < 4 or new_h < 4:
            print(f"  {fname:<35} {w}x{h:>6}  →  {new_w}x{new_h:>6}  [SKIP] too small after downscale")
            skipped += 1
            continue

        lr = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_CUBIC)
        cv2.imwrite(out_path, lr)
        print(f"  {fname:<35} {w}x{h:>6}  →  {new_w}x{new_h:>6}  saved → {out_name}")
        ok += 1

    print("  " + "-" * 72)
    print(f"\n  Done.  {ok} saved  |  {skipped} skipped")
    print(f"  LR images are in '{output_dir}/'\n")


if __name__ == "__main__":
    downsample_folder()