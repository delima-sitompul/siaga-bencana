# Siaga Bencana

Prediksi tingkat siaga bencana hidrometeorologi untuk kota dan kabupaten di Indonesia. Ini versi **bangun ulang** dari proyek capstone Coding Camp powered by DBS Foundation (Dicoding): tampilan baru, alur pemakaian yang jelas, validasi masukan, dan penjelasan hasil. Model AI-nya sama dengan versi asli.

**Demo langsung:** https://siaga-bencana-phi.vercel.app

## Yang berubah dari versi asli

- **Dasbor** (halaman utama): peta Indonesia per provinsi, peringkat 10 kota tertinggi, dan kurva risiko 12 bulan per kota, semuanya dihitung dari keluaran model sungguhan. Pada aplikasi asli, grafik dasbor dan peta memakai data contoh.
- Pilih provinsi lalu kota dari daftar; nilai cuaca terisi otomatis dari rata-rata historis kota dan bulan itu.
- Hasil berupa tiga tingkat (Normal, Waspada, Siaga tinggi), probabilitas, pengukur visual, dan faktor yang menggeser angka.
- Halaman **Tentang model**: asal data dan label, angka akurasi dibanding tebakan buta, batasan, dan daftar tim.
- Mode gelap dan terang (mengikuti sistem, bisa diganti, pilihan diingat browser).
- Laporan lapangan disimpan di browser dengan teks yang di-escape, pakai dialog konfirmasi biasa.
- Model dijalankan ulang di JavaScript **langsung di browser** (tanpa TensorFlow dan tanpa server), jadi aplikasi cukup disajikan dari hosting statis. Folder `api/` tetap ada sebagai fungsi serverless opsional dengan logika yang sama (`shared/`). Hasilnya dicocokkan dengan 25 prediksi versi asli (selisih maksimum 0,00005); lihat `tests/`.

## Batasan yang perlu diketahui

- Pada data uji model asli hanya menangkap sekitar 14% kejadian High Alert (ambang 0,48). Karena itu ada tingkat Waspada pada ambang 0,19 (menangkap sekitar 63%, dengan banyak alarm palsu). Rincian ada di halaman "Tentang model".
- Keluaran model lebih ditentukan kota, bulan, dan kelembaban daripada curah hujan.
- Tidak ada cuaca real-time dan tidak ada data kejadian aktif. Laporan hanya tersimpan di browser pengguna.
- Alat belajar, bukan sistem peringatan dini resmi.

## Menjalankan

```bash
npm install
npm run dev     # http://localhost:5173
npm test
npm run build
```

Deploy: `npx vercel --prod` (hosting statis; framework Vite, output `dist`, tanpa environment variable).

## Deploy ke Vercel

Import repositori ini di Vercel. Framework: Vite, build `npm run build`, output `dist`. Aplikasi berjalan penuh di browser; folder `api/` hanya fungsi serverless opsional. Tidak ada variabel lingkungan yang dibutuhkan. Catatan: paket Hobby Vercel hanya untuk penggunaan non-komersial.

## Menyusun ulang data

`scripts/build-data.py` membaca repositori asli (`ai-service/` berisi model Keras dan dataset) dan menulis `public/data/model.json` (bobot) serta `public/data/regions.json` (ringkasan wilayah). Lalu `npm run data:dash` menghitung `dashboard.json` (peluang per kota dan bulan) dan `peta.json` (bentuk provinsi, paket svg-maps/indonesia, CC BY 4.0). Butuh Python dengan numpy dan pandas. Notebook dan skrip latih asli ada di `scripts/`.

## Kredit

Proyek capstone asli: [naththexplorer/SmartPredictionSystemDicodingxDBS](https://github.com/naththexplorer/SmartPredictionSystemDicodingxDBS), dikerjakan tim (kontributor GitHub: syhanif1453, naththexplorer, firdausbudiman1101). Peran Tua Delima Sitompul dalam capstone: data science, yaitu pembersihan dan pra-pemrosesan data sebelum pemodelan. Antarmuka dan lapisan aplikasi versi ini dibangun ulang oleh Tua Delima Sitompul.

Repositori asli belum mencantumkan lisensi. Model dan dataset berasal dari sana; sebelum dipublikasikan luas, minta persetujuan rekan tim dan tambahkan lisensi yang disepakati.
