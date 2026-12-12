# Hasil validasi

## Sumber dan authoring

- Lima dokumen diperiksa, mencakup 231 halaman PDF dan 157 slide PPTX yang dipadankan ke PDF. Peta halaman, pengajar dan temuan konvensi dicatat di inventaris serta catatan konflik.
- 245 soal terbagi menjadi 210 latihan dan 35 simulasi akhir. Setiap record punya empat opsi, satu kunci, pembahasan utama, tiga alasan distraktor, dan rujukan halaman materi.
- 63 soal mengalami perubahan pada stem, opsi, atau penempatan data dalam revisi setelah draf bank. Penjelasan per distraktor ditambahkan untuk seluruh bank.
- Sebaran materi, level kognitif, bahasa, jumlah visual, dan heuristik relevansi tercatat pada blueprint. Keputusan akademik mengikuti materi dan konteks studi kedua pengajar.

## Audit otomatis

| Pemeriksaan | Hasil |
|---|---|
| Skema bank, jumlah per bab, ID, kunci, pembahasan, rujukan dan placeholder | 245/245 lulus |
| Rekalkulasi numerik, termasuk Kappa dan orientasi confusion matrix | 76/76 fixture lulus |
| Stem identik setelah normalisasi | 0 |
| Kemiripan stem trigram dengan Jaccard ≥0,35 | 0 pasangan |
| Panjang kunci melebihi 1,6× rerata tiga distraktor | 0 soal |
| Acak posisi kunci | 20.000 pengocokan reproducible lulus uji keseimbangan |
| Build produksi dan pemeriksaan tipe | Lulus |
| Tes unit Node | 6/6 lulus |
| Tes browser Edge | 4/4 lulus |

Tes browser mencakup latihan, kestabilan urutan dan progres setelah reload, penguncian dan review, penanda, timer simulasi dengan jam yang dipercepat, auto-submit, grid navigasi, semivariogram dan tabel pada layar 390 px, pemisahan bank, batas sesi campuran, serta ekspor dan impor progres. Tampilan dashboard desktop dan grafik seluler juga diperiksa dari tangkapan layar.

Audit numerik menguji nilai kunci terhadap perhitungan tersendiri. Pemeriksaan kemiripan mendeteksi pengulangan teks. Penilaian kualitas pedagogis, ketepatan konteks, dan kesulitan tetap bersifat editorial. Belum ada validasi oleh dosen atau hasil uji butir dari pengguna.
