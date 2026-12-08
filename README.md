# Rekod Jualan – Sistem Rekod Hasil Jualan

Aplikasi web untuk merekod hasil jualan, mengurus produk/stok, pelanggan dan perbelanjaan, serta menjana laporan. Ia berjalan terus dalam pelayar tanpa server, pangkalan data atau pemasangan.

## Cara Guna

1. Buka fail `index.html` dalam pelayar (Chrome, Edge, Firefox, Safari).
2. Pergi ke **Tetapan** dan isi maklumat perniagaan anda.
3. Tambah produk di **Produk & Stok**, kemudian mula rekod di **Jualan Baru**.
4. Jika mahu mencuba dahulu, klik **Tetapan → Masukkan Data Contoh**.

> Untuk guna di telefon, hos folder ini di mana-mana hosting statik (contohnya GitHub Pages atau Netlify) dan buka pautannya.

## Fungsi

| Modul | Fungsi |
|---|---|
| **Papan Pemuka** | Jualan hari ini dan bulan ini, untung kasar dan bersih, carta 30 hari, produk terlaris, jualan terkini, amaran stok rendah |
| **Jualan Baru** | No. invois automatik, banyak item setiap jualan, item manual, diskaun, cukai/caj (%), kaedah bayaran, status dibayar atau hutang, nota. Stok dikemas kini secara automatik |
| **Senarai Jualan** | Carian, tapis ikut tarikh, kaedah bayaran dan status. Lihat, edit dan padam (stok dipulangkan). Tanda sebagai dibayar, eksport CSV |
| **Invois & Resit** | Tiga dokumen untuk setiap jualan: **Resit Ringkas** (gaya mesin resit 80mm), **Invois A4** (logo, maklumat pelanggan, tarikh akhir bayaran, butiran bank, cop DIBAYAR/BELUM BAYAR) dan **Resit Rasmi A4** (jumlah dalam perkataan, ruang tandatangan; hanya untuk jualan yang telah dibayar). **Kongsi PDF** atau **Kongsi Gambar** terus ke WhatsApp, Telegram, emel dan lain-lain melalui menu kongsi peranti (di komputer, fail dimuat turun). Boleh juga dicetak, atau ringkasan teks dihantar melalui WhatsApp |
| **Produk & Stok** | Tambah, edit dan padam produk. SKU, kategori, harga kos dan harga jual, margin, tambah stok (boleh direkod sebagai perbelanjaan), produk tanpa stok (perkhidmatan), eksport CSV |
| **Pelanggan** | Senarai pelanggan (dengan alamat untuk invois), jumlah belian, baki hutang, sejarah transaksi |
| **Perbelanjaan** | Rekod kos operasi ikut kategori dan bulan |
| **Laporan** | Hari ini, semalam, minggu ini, bulan ini, bulan lepas, tahun ini atau tarikh pilihan. Dikumpul ikut hari, minggu atau bulan. Ringkasan (jualan, transaksi, purata, unit, kos, untung kasar, perbelanjaan, untung bersih), carta trend, jualan ikut produk, kategori, kaedah bayaran dan pelanggan, perbelanjaan ikut kategori, senarai transaksi. **Eksport CSV, Excel dan Cetak/PDF** |
| **Tetapan** | Logo, nama kedai, no. SSM, alamat, emel, butiran bank, tempoh bayaran, terma invois, mata wang, awalan invois, had stok rendah, nota kaki resit, sandaran dan pemulihan data (JSON), padam semua data |

## Kiraan

- **Jumlah Jualan** = jumlah besar semua invois (termasuk cukai/caj, selepas diskaun)
- **Untung Kasar** = Jumlah Jualan − Cukai − Kos Barang
- **Untung Bersih** = Untung Kasar − Perbelanjaan

## Penyimpanan Data

Data disimpan dalam `localStorage` pelayar pada peranti yang digunakan. Maknanya:
- Data **tidak** dikongsi antara peranti atau pelayar yang berbeza.
- Membersihkan data pelayar akan memadam rekod. **Muat turun sandaran secara berkala** (Tetapan → Muat Turun Sandaran).

## Struktur Fail

```
index.html      Struktur halaman
css/style.css   Gaya paparan dan cetakan
js/app.js       Semua logik aplikasi
js/vendor/      html2canvas & jsPDF (untuk jana PDF/gambar, berfungsi tanpa internet)
sw.js           Service worker (guna tanpa internet)
manifest.json   Maklumat untuk pasang di skrin utama
```
