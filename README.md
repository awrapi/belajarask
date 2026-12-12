# ASK · Persiapan UAS

Aplikasi latihan Analisis Spasial Kebumian untuk materi pasca-UTS GFM IPB. Ada 210 soal latihan dalam tujuh bab dan 35 soal simulasi akhir. Setiap soal punya empat opsi, satu kunci, pembahasan tiap opsi, serta rujukan halaman materi kuliah.

## Jalankan

Siapkan Node.js 22.12 atau lebih baru. Dari folder ini jalankan:

```sh
npm ci
npm run dev
```

Buka alamat yang dicetak Vite, biasanya `http://127.0.0.1:5173`. Setelah dependensi terpasang, server lokal dan kuis dapat digunakan tanpa internet. Aplikasi memakai React, TypeScript, Vite, CSS, dan penyimpanan lokal browser. Progres disimpan per alamat aplikasi dan profil browser. Ekspor dan impor JSON memungkinkan pemindahan progres.

```sh
npm run audit
npm test
npm run build
npm run preview
```

Build menghasilkan situs statis di `dist/`. Unggah folder proyek ini sebagai akar repo GitHub. Untuk hosting statis, publikasikan isi `dist/` setelah build. File sumber pengajaran, file sementara, paket terpasang, hasil build, dan hasil tes browser tidak perlu dikomit.

### Tes browser

Bangun aplikasi terlebih dahulu. Pada Windows dengan Microsoft Edge terpasang:

```powershell
$env:ASK_BROWSER_CHANNEL = 'msedge'
npm run test:browser
```

Untuk Chromium bawaan Playwright, instal browser dengan `npx playwright install chromium` lalu jalankan `npm run test:browser` dengan `ASK_BROWSER_CHANNEL` kosong.

## Mode belajar

- **Latihan bab** mengacak 30 soal, menyimpan urutan selama sesi, dan memberi pembahasan segera setelah jawaban dikunci.
- **Latihan campuran** memberi prioritas pada soal yang belum dicoba dengan rotasi antarbab. **Penguatan materi** memberi prioritas pada kesalahan berulang, keyakinan, dan soal sejenis.
- **Simulasi akhir** memakai bank tersendiri, dengan lima soal per bab dan durasi yang bisa disetel. Timer mengikuti timestamp yang tersimpan, termasuk saat halaman dimuat ulang. Skor awal dipertahankan saat simulasi diulang.
- **Review kesalahan dan penanda** menampilkan pembahasan serta menyediakan uji ulang soal latihan. Riwayat percobaan pertama dan jawaban pengulangan tetap tersimpan.

**Waktu per soal** mencatat durasi saat soal aktif di tab yang digunakan. Waktu dijumlahkan saat kembali ke soal dan berhenti setelah jawaban latihan dikunci atau simulasi dikumpulkan. Durasi yang tercatat tampil pada pembahasan hasil sesi.

Beberapa orang dapat memakai URL yang sama secara bersamaan. Progres tersimpan di profil browser masing-masing. Dua tab pada URL yang sama dalam satu profil browser berbagi progres yang sama.

Akurasi latihan memakai jumlah benar dibagi jawaban terkunci. Cakupan memakai soal unik yang dicoba dibagi total soal latihan. Skor simulasi menghitung jawaban kosong sebagai nol. Indikasi kesiapan mengikuti ambang belajar yang ditampilkan di dashboard. Ambang tersebut bukan kebijakan penilaian IPB.

## Materi dan bank soal

- [Inventaris sumber dan profil akademik](docs/source-inventory.md)
- [Peta pengetahuan](docs/knowledge-map.md)
- [Konvensi saat sumber berbeda](docs/source-conflicts.md)
- [Blueprint dan distribusi](docs/exam-blueprint.md)
- [Matriks cakupan per soal](docs/coverage.csv)
- [Laporan validasi](docs/validation-report.md)

`data/practice` dan `data/holdout` memiliki satu file per bab. Setiap baris berisi rujukan, konsep, tingkat, pertanyaan, kunci, tiga distraktor, dan pembahasan utama. File yang sejajar di `data/feedback` memuat alasan tiga distraktor sesuai urutan opsi sumber, 30 baris latihan disusul 5 baris simulasi. Parser di `src/catalog.ts` mengubahnya menjadi record bertipe. Urutan sumber menentukan ID, jadi jangan memindah baris yang sudah dirilis jika riwayat lama masih dipakai. Urutan yang terlihat saat kuis diacak. Jalankan `npm run audit -- --write-coverage` setelah penyuntingan.

Simulasi akhir disembunyikan dari alur latihan. Distribusi statis mengemas bank dan kunci sebagai aset publik bagi siapa pun yang membuka kode atau bundle. Proyek cocok untuk belajar mandiri.
