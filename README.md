# Render Paralel GitHub Actions

Render video dipecah ke banyak mesin GitHub sekaligus, lalu digabung jadi satu MP4.

## Cara pakai
1. Buat repo baru di GitHub (publik = menit Actions gratis tanpa batas).
2. Upload isi folder ini ke repo (termasuk folder `.github`).
3. Buka tab **Actions** -> **Render Paralel** -> **Run workflow**.
4. Isi total frame dan jumlah mesin paralel, klik Run.
5. Setelah selesai, unduh artifact **hasil-render** (MP4-nya di dalam).

## Ganti scene
Ganti `scene_pov.py` dengan script scene Blender lain. Script harus menyimpan file `.blend`
dan mengatur frame_start/frame_end, resolusi, dan fps sendiri.
Untuk proyek three.js/HyperFrames, ganti langkah "Bangun scene" + "Render frame"
di `.github/workflows/render.yml` dengan perintah render proyek itu yang menerima
rentang frame awal-akhir.

## Catatan
- Mesin GitHub 4 CPU, sama seperti mesin lokal: kecepatannya dari paralel, bukan per frame.
- Maksimal 20 mesin paralel per workflow, satu job maksimal 6 jam.
- Artifact tersimpan 90 hari (repo publik).
