"""
SwinIR Super-Resolution — FastAPI Backend
==========================================
Project layout (everything next to main.py):

    backend/
    ├── main.py                   ← this file
    ├── requirements.txt
    ├── swinir_epoch_120.pth      ← your trained checkpoint — drop it right here
    └── SwinIR/                   ← git clone https://github.com/JingyunLiang/SwinIR.git
        └── models/
            └── network_swinir.py

Start the server:
    pip install -r requirements.txt
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload

Swagger UI:  http://localhost:8000/docs
"""

import os, io, sys, time, base64, logging
import numpy as np
import cv2
import torch
import torch.nn.functional as F
from PIL import Image
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from typing import Optional

# ── Logging ────────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")
log = logging.getLogger("swinir_api")

# ── App ────────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="SwinIR Super-Resolution API",
    version="1.0.0",
    description="4× image super-resolution using SwinIR fine-tuned on DIV2K.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # tighten to ["http://localhost:5173"] in production
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Paths ── edit only if your filenames differ ────────────────────────────────
BASE_DIR    = os.path.dirname(os.path.abspath(__file__))
SWINIR_PATH = os.path.join(BASE_DIR, "SwinIR")               # cloned repo
CHECKPOINT  = os.path.join(BASE_DIR, "swinir_epoch_120.pth") # your .pth file

# ── Runtime constants ──────────────────────────────────────────────────────────
DEVICE       = "cuda" if torch.cuda.is_available() else "cpu"
SCALE        = 4
WINDOW_SIZE  = 8
MAX_SIDE     = 512               # max pixels on either LR side (prevents OOM)
MAX_BYTES    = 10 * 1024 * 1024  # 10 MB upload cap
ALLOWED_MIME = {"image/png", "image/jpeg", "image/webp", "image/bmp"}

MODEL: Optional[torch.nn.Module] = None


# ── Model loading ──────────────────────────────────────────────────────────────
def load_model():
    global MODEL

    if SWINIR_PATH not in sys.path:
        sys.path.insert(0, SWINIR_PATH)

    try:
        from models.network_swinir import SwinIR  # type: ignore
    except ModuleNotFoundError:
        log.error(
            "Cannot import SwinIR.\n"
            "  Run: git clone https://github.com/JingyunLiang/SwinIR.git\n"
            f"  Expected at: {SWINIR_PATH}"
        )
        return

    # Must exactly match the architecture used during training
    m = SwinIR(
        upscale=SCALE,
        in_chans=3,
        img_size=48,
        window_size=WINDOW_SIZE,
        img_range=1.0,
        depths=[6, 6, 6, 6, 6, 6],
        embed_dim=180,
        num_heads=[6, 6, 6, 6, 6, 6],
        mlp_ratio=2,
        upsampler="pixelshuffle",
        resi_connection="1conv",
    )

    if not os.path.isfile(CHECKPOINT):
        log.error(
            f"Checkpoint not found: {CHECKPOINT}\n"
            "  Drop swinir_epoch_120.pth next to main.py and restart."
        )
        return

    log.info(f"Loading  →  {CHECKPOINT}")
    ckpt = torch.load(CHECKPOINT, map_location=DEVICE)

    # Supports both raw state_dict and {"params": state_dict} formats
    state_dict = ckpt.get("params", ckpt)
    missing, unexpected = m.load_state_dict(state_dict, strict=False)
    if missing:
        log.warning(f"Missing keys ({len(missing)}): {missing[:5]}")
    if unexpected:
        log.warning(f"Unexpected keys ({len(unexpected)}): {unexpected[:5]}")

    MODEL = m.to(DEVICE).eval()
    log.info(f"SwinIR ready on [{DEVICE.upper()}] ✓")


from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app):
    load_model()
    yield

app.router.lifespan_context = lifespan


# ── Helpers ────────────────────────────────────────────────────────────────────
def _to_b64(arr: np.ndarray) -> str:
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


def _bicubic(img: np.ndarray) -> np.ndarray:
    h, w = img.shape[:2]
    return cv2.resize(img, (w * SCALE, h * SCALE), interpolation=cv2.INTER_CUBIC)


def _psnr(a: np.ndarray, b: np.ndarray) -> float:
    mse = np.mean((a.astype(np.float64) - b.astype(np.float64)) ** 2)
    return float("inf") if mse == 0 else 20 * np.log10(255.0 / np.sqrt(mse))


def _ssim_channel(a: np.ndarray, b: np.ndarray) -> float:
    C1, C2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    a, b   = a.astype(np.float64), b.astype(np.float64)
    mu1    = cv2.GaussianBlur(a, (11, 11), 1.5)
    mu2    = cv2.GaussianBlur(b, (11, 11), 1.5)
    mu1_sq, mu2_sq, mu12 = mu1**2, mu2**2, mu1 * mu2
    s1  = cv2.GaussianBlur(a * a, (11, 11), 1.5) - mu1_sq
    s2  = cv2.GaussianBlur(b * b, (11, 11), 1.5) - mu2_sq
    s12 = cv2.GaussianBlur(a * b, (11, 11), 1.5) - mu12
    return float(np.mean(
        ((2 * mu12 + C1) * (2 * s12 + C2)) /
        ((mu1_sq + mu2_sq + C1) * (s1 + s2 + C2))
    ))


def _ssim(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.mean([_ssim_channel(a[:, :, c], b[:, :, c]) for c in range(3)]))


def _run_swinir(lr_np: np.ndarray) -> np.ndarray:
    """Pad → inference → unpad → uint8 RGB ndarray."""
    t = (torch.from_numpy(lr_np)
         .permute(2, 0, 1).float().div(255.0).unsqueeze(0).to(DEVICE))
    _, _, h, w = t.shape
    ph = (WINDOW_SIZE - h % WINDOW_SIZE) % WINDOW_SIZE
    pw = (WINDOW_SIZE - w % WINDOW_SIZE) % WINDOW_SIZE
    if ph or pw:
        t = F.pad(t, (0, pw, 0, ph), "reflect")
    with torch.no_grad():
        sr = MODEL(t)
    sr = sr[:, :, : h * SCALE, : w * SCALE]
    return sr.squeeze(0).permute(1, 2, 0).clamp(0, 1).mul(255).byte().cpu().numpy()


# ── Routes ─────────────────────────────────────────────────────────────────────

@app.get("/health", summary="Server & model status")
async def health():
    return {
        "status":       "ok",
        "device":       DEVICE,
        "model_loaded": MODEL is not None,
        "checkpoint":   os.path.basename(CHECKPOINT),
        "scale":        SCALE,
    }


@app.post("/upscale", summary="Upscale image 4× with SwinIR")
async def upscale(
    image: UploadFile = File(
        ...,
        description="LR input image — PNG / JPEG / WEBP / BMP, max 10 MB, max 512×512 px"
    )
):
    # 1 · MIME check
    if image.content_type not in ALLOWED_MIME:
        raise HTTPException(
            415,
            detail=f"Unsupported type '{image.content_type}'. Accepted: {', '.join(sorted(ALLOWED_MIME))}",
        )

    # 2 · File-size check
    raw = await image.read()
    if len(raw) > MAX_BYTES:
        raise HTTPException(
            413,
            detail=f"File too large ({len(raw)//1024} KB). Maximum: {MAX_BYTES//(1024*1024)} MB.",
        )

    # 3 · Decode
    try:
        bgr   = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
        if bgr is None:
            raise ValueError("cv2 returned None — file may be corrupted")
        lr_np = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    except Exception as exc:
        raise HTTPException(422, detail=f"Cannot decode image: {exc}")

    h, w = lr_np.shape[:2]

    # 4 · Dimension checks
    if h < 4 or w < 4:
        raise HTTPException(422, detail=f"Image too small ({w}×{h} px). Minimum: 4×4.")
    if h > MAX_SIDE or w > MAX_SIDE:
        raise HTTPException(
            422,
            detail=f"Image too large ({w}×{h} px). Maximum input side: {MAX_SIDE} px.",
        )

    # 5 · Model check
    if MODEL is None:
        raise HTTPException(
            503,
            detail="Model not loaded — check server logs (checkpoint or SwinIR import failed).",
        )

    # 6 · Inference
    bicubic_np = _bicubic(lr_np)
    t0         = time.perf_counter()
    sr_np      = _run_swinir(lr_np)
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)

    # 7 · Quality metrics (SR vs Bicubic — no GT required)
    psnr_val = round(_psnr(sr_np, bicubic_np), 2)
    ssim_val = round(_ssim(sr_np, bicubic_np), 4)

    return JSONResponse({
        "lr_image":      _to_b64(lr_np),
        "bicubic_image": _to_b64(bicubic_np),
        "sr_image":      _to_b64(sr_np),
        "metadata": {
            "filename":           image.filename,
            "input_size":         {"width": w,         "height": h},
            "output_size":        {"width": w * SCALE,  "height": h * SCALE},
            "scale":              SCALE,
            "device":             DEVICE,
            "inference_ms":       elapsed_ms,
            "psnr_sr_vs_bicubic": psnr_val,
            "ssim_sr_vs_bicubic": ssim_val,
        },
    })


@app.post("/upscale/download", summary="Upscale and download SR image as PNG")
async def upscale_download(image: UploadFile = File(...)):
    """Same as /upscale but streams the SR result as a downloadable PNG file."""
    import json
    resp    = await upscale(image)
    payload = json.loads(resp.body)
    png     = base64.b64decode(payload["sr_image"])
    stem    = os.path.splitext(payload["metadata"]["filename"])[0]
    return StreamingResponse(
        io.BytesIO(png),
        media_type="image/png",
        headers={"Content-Disposition": f'attachment; filename="{stem}_4x_SwinIR.png"'},
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)