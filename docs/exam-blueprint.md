# Blueprint simulasi ASK

Bank latihan berisi 210 soal (30 per bab). Bank simulasi akhir berisi 35 soal tambahan (5 per bab). Materi I Putu Santikayasa menjadi acuan 120 soal latihan dan 20 simulasi. Materi Bambang Dwi Dasanto menjadi acuan 90 soal latihan dan 15 simulasi. Soal disusun sebagai simulasi akademik berdasarkan kompetensi pada materi kuliah.

| Bab | Tugas latihan utama | Fokus soal simulasi akhir |
|---|---|---|
| Pemodelan Spasial | Memilih jenis model, menyusun mask dan bobot, menghitung RUSLE, menalar transisi sel | Kriteria Boolean, redundansi indikator, agregasi erosi, kandidat transisi, konektivitas habitat |
| Spatial Autocorrelation | Membaca pola grid dan semivariogram, menghitung Moran dan Geary, mendiagnosis tren dan dependensi | Semivarians pasangan baru, permutasi, invariansi skala bobot, perbandingan dua ukuran, transfer antar-DAS |
| Kualitas Data Spasial | Mengidentifikasi sumber galat, menilai resolusi dan metadata, menghitung confusion matrix dan Kappa | Skala jarak, keandalan label, OA vs Kappa, validitas temporal, galat registrasi pada transisi |
| Statistik Spasial I | Menangani skala data, hujan efektif, DRO, R², Weibull, peluang dan peta banjir | Prediksi dari jendela hujan, peluang multiyear, overlap genangan, evaluasi ekor dan kalibrasi |
| Statistik Spasial II | Membuat target transisi, menghitung logit dan odds, menilai prediktor dan validasi ruang-waktu | Logit dan ambang, konversi satuan, arus dua arah, akurasi lokasi, penggabungan skenario dengan HEC-HMS |
| Hidrologi dan HEC-HMS | Memilih komponen basin dan forcing, menalar loss, UH, baseflow, routing, storage dan kalibrasi | Debit total, neraca storage, isolasi skenario, sinkronisasi puncak, lokasi perubahan lahan |
| Risiko Perubahan Iklim | Membaca peran AR4/AR5, menyusun impact chain, mengorientasikan dan mengagregasi indikator | Neraca sektoral, perubahan kapasitas, paparan terhadap bahaya baru, ambang indeks, propagasi omission |

Bobot perhatian akademik berasal dari rangkaian yang diberi tahapan, rumus, dan contoh aplikasi dalam materi. Proyek ini tidak memakai pola ujian terdahulu karena sumber tersebut belum tersedia.

Skor relevansi internal dicatat pada matriks cakupan. Enam dimensi dinilai per konsep pada rentang 0–4, dari tanpa dasar sampai mendapat penekanan kuat. Bobotnya penekanan sumber (25), kompetensi (20), contoh hitung (20), studi kasus (15), miskonsepsi (10), dan hubungan antarmateri (10). Pada soal dengan rujukan lintas bab, dimensi hubungan antarmateri menggunakan nilai maksimum. Skor berfungsi sebagai peta prioritas belajar. Soal dasar yang penting tetap dicakup meskipun dimensi hitungnya rendah.

## Sebaran dan pemeriksaan

- Setiap bab latihan terdiri dari 3 dasar, 9 menengah, 12 sulit, dan 6 sangat sulit. Setiap bagian simulasi per bab terdiri dari 1 menengah, 3 sulit, dan 1 sangat sulit.
- Klasifikasi kognitif keseluruhan adalah C1 21, C2 28, C3 67, C4 99, dan C5 30. C3–C4 mencakup 166 dari 245 soal. Penetapan mengikuti tuntutan soal sehingga proporsi C2 dan C4 berbeda dari target awal.
- Ada 160 soal dalam bahasa Indonesia dan 85 dalam bahasa Inggris. Pembahasan seluruh soal menggunakan bahasa Indonesia.
- 76 soal pada audit memiliki fixture hitungan numerik yang menguji angka kunci secara independen. Soal lain dapat mengandung angka sebagai konteks, tugas interpretasi, atau aljabar kualitatif.
- 49 soal (20%) menggunakan visual yang dirender aplikasi, termasuk confusion matrix, grid, tabel, hidrograf, dan semivariogram. Angka latihan dan visual merupakan skenario yang ditulis untuk proyek.
- [Matriks cakupan](coverage.csv) berisi ID, bab, pengajar acuan, konsep, tingkat kesulitan, level kognitif, bahasa, rujukan, dan status fixture hitungan.
