# SwinIR Super-Resolution — Full Stack App

4× image super-resolution with a **FastAPI backend** and **React + Vite frontend**.

---

## Folder structure

```
swinir_app/
├── backend/
│   ├── main.py                   ← FastAPI server (all endpoints)
│   ├── requirements.txt
│   ├── swinir_epoch_120.pth      ← DROP YOUR CHECKPOINT HERE
│   └── SwinIR/                   ← git clone the repo here (see below)
│       └── models/
│           └── network_swinir.py
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        └── components/
            ├── Header.jsx
            ├── ApiConfig.jsx
            ├── UploadZone.jsx
            ├── Processing.jsx
            ├── ResultPanel.jsx
            ├── MetricsBar.jsx
            └── ErrorBanner.jsx
```

---

## Backend setup

```bash
cd backend

# 1. Clone SwinIR next to main.py
git clone https://github.com/JingyunLiang/SwinIR.git

# 2. Drop your checkpoint here (no subfolder needed)
cp /path/to/swinir_epoch_120.pth .

# 3. Install dependencies
pip install -r requirements.txt

# 4. Start the server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Swagger docs: http://localhost:8000/docs

---

## Frontend setup

```bash
cd frontend

npm install

# Point frontend at the running backend
echo "VITE_API_URL=http://localhost:8000" > .env

npm run dev
# → http://localhost:5173
```

---

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Model status, device, checkpoint name |
| POST | `/upscale` | Returns LR + Bicubic + SR as base64 JSON + metrics |
| POST | `/upscale/download` | Returns SR image as a downloadable PNG file |

### POST `/upscale` response

```json
{
  "lr_image":      "<base64 PNG>",
  "bicubic_image": "<base64 PNG>",
  "sr_image":      "<base64 PNG>",
  "metadata": {
    "filename":           "photo.jpg",
    "input_size":         { "width": 128, "height": 128 },
    "output_size":        { "width": 512, "height": 512 },
    "scale":              4,
    "device":             "cuda",
    "inference_ms":       142.3,
    "psnr_sr_vs_bicubic": 32.45,
    "ssim_sr_vs_bicubic": 0.9123
  }
}
```

### Validation rules (enforced on both client and server)

| Rule | Limit |
|------|-------|
| File types | PNG, JPEG, WEBP, BMP |
| Max file size | 10 MB |
| Max input dimensions | 512 × 512 px |
| Min input dimensions | 4 × 4 px |

---

## Frontend features

- Drag-and-drop or click-to-browse upload
- Client-side validation before any network call
- Three comparison modes: **Side-by-Side**, **Slider** (drag divider), **Toggle**
- Zoom controls: 50% – 300%
- Metrics bar: dims, inference time, PSNR, SSIM, device
- Per-image download and **Download All** (3 PNG files)
- API URL config panel with live connection test
- Dismissable error banner for all failure types
