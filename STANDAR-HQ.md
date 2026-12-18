# Standar Render HQ — @rumusdibalikgame (19 Des 2026, disetujui plain)

## Kapan dipakai
- Episode three.js (jalur khusus maks ~1/bank, mulai bank 5): **selalu HQ**.
- Preview/iterasi scene: standard (lebih cepat buat cek komposisi).
- fframes tetap tulang punggung episode harian; standar ini khusus lane three.js.

## Setting preset `quality=hq`
- Supersampling 2x: render 2160x3840 (pixelRatio 2 + deviceScaleFactor 2),
  downscale lanczos ke 1080x1920 saat merge.
- Shadow map 2048 (standard 1024), anisotropy tekstur maksimum.
- Frame JPEG quality 95 (standard 92).
- Encode libx264 crf 16 preset slow (standard crf 18 medium).
- Bloom postprocessing TIDAK dipakai: modul EffectComposer tidak ter-vendor
  dan SwiftShader CPU; glow sprite aditif yang ada tetap dipakai.
  (Bisa ditambah nanti bila vendor modulnya — keputusan terpisah.)

## Cara jalanin
gh workflow run render.yml -R ululazq/rumus-render \
  -f scene=<scene> -f duration=60 -f fps=30 -f chunks=16 -f quality=hq
Artifact: render-<scene>-hq (mp4 bisu 1080x1920) -> mux VO/subtitle/
backsound + QA lokal seperti biasa sebelum jadwal.

## Anggaran waktu (terukur 19 Des 2026)
- Test dunia-vekto 16 dtk HQ chunks=16: run total 3 mnt 20 dtk
  (standard 16 dtk chunks=8: 2 mnt 1 dtk; lokal VM: ±16 mnt).
- Estimasi episode 60 dtk HQ chunks=16: ±10-13 mnt wall time.
  Produksi tetap dijadwalkan lebih awal, bukan pagi yang sama.
- Ukuran file test 16 dtk: 10,7 MB (mirip standard 11 MB; crf lebih
  rendah terkompensasi supersampling yang lebih bersih).
