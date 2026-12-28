# Ular Tangga Ilmu

Permainan ular dan tangga 1 hingga 100 bertema zoo untuk kelas. Pelajar membaling dadu dan menjawab soalan: betul, token maju; salah, token kekal. Laman statik (GitHub Pages) dengan database Google Sheets melalui Apps Script.

- `index.html`: permainan (2 hingga 6 pemain, atau satu kelas satu token)
- `guru.html`: panel guru (semak jawapan pelajar, topik dan soalan, muat naik fail)
- `js/config.js`: URL database
- `js/papan.js`: kedudukan ular dan tangga (`ULAR`, `TANGGA`)
- `js/bahasa.js`: teks Melayu, Inggeris dan Arab
- `js/paparan.js`: memilih papan 3D atau 2D, dan kembali ke 2D jika peranti tidak mampu
- `js/3d/`: dunia 3D (three.js): `dunia.js` adegan, `tekstur.js` tekstur prosedural, `kesan.js` pasca-proses
- `alat/model_blender.py`: membina `assets/zoo.glb` dengan Blender (`pip install bpy==4.5.18`), kemudian dikecilkan dengan `alat/kecilkan_model.mjs`

Lihat [PANDUAN-PEMASANGAN.md](PANDUAN-PEMASANGAN.md).
