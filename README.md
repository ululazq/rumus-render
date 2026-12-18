# rumus-render

Pipeline render three.js untuk @rumusdibalikgame di GitHub Actions.
Repo publik (menit Actions gratis); isinya hanya kode scene + sprite Vekto
milik sendiri, tanpa rahasia/data pribadi.

## Cara pakai

Trigger manual dari tab Actions → "Render three.js" → Run workflow, atau:

```bash
gh workflow run render.yml -R ululazq/rumus-render \
  -f scene=dunia-vekto -f duration=16 -f fps=30 -f chunks=8
gh run watch -R ululazq/rumus-render
gh run download -R ululazq/rumus-render -n render-dunia-vekto
```

Alur: frame dipecah ke `chunks` job paralel (headless Chrome + SwiftShader,
1080×1920), lalu job merge menggabung JPEG jadi mp4 (ffmpeg) dan
mengunggahnya sebagai artifact `render-<scene>` (retensi 14 hari).

## Scene baru

1. Buat `scenes/<nama>/scene.html` — wajib mengekspos `window.renderFrame(t)`
   (t detik, deterministik) dan `window.__ready = true` setelah aset termuat.
2. Aset lokal (sprite dll) taruh di folder scene yang sama, path relatif.
3. three.js r160 vendored di scenes/_lib/ (tanpa CDN, deterministik).

## Catatan produksi

- Render lokal VM (1,5 core): sample 16 dtk ≈ 16 menit. Actions memparalelkan
  frame ke banyak runner 4-core.
- Hasil mp4 dari sini masih bisu: VO Helio, subtitle, backsound, dan QA gate
  tetap di pipeline produksi lokal sebelum posting.
- Episode three.js bank 5: trigger workflow ini lebih awal, unduh artifact,
  lanjut mux lokal seperti biasa.
