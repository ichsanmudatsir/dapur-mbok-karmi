# Dapur Mbok Karmi · Website Pemesanan

Website statis (HTML + CSS + JavaScript) untuk pesan makanan Dapur Mbok Karmi di Sakarya.
Pesanan dikirim ke WhatsApp admin. Tanpa backend, tanpa database, tanpa build step.

## Mengubah menu, harga, ongkir, jam buka, nomor WA

Semua ada di **`config.js`**. Buka file itu di GitHub → klik ikon pensil → ubah → **Commit changes**.
Website ikut berubah dalam 1-2 menit.

| Mau apa | Ubah di `config.js` |
|---|---|
| Ganti harga | angka `harga` di menu tersebut |
| Menu habis | `habis: false` → `habis: true` (kembalikan ke `false` kalau sudah ada) |
| Tambah/ganti foto | taruh file WebP di `img/menu/`, lalu isi `foto: "img/menu/nama-file.webp"` |
| Ongkir / area | bagian `area` (`ongkir: null` = dikonfirmasi admin) |
| Jam buka | `jamBuka` dan `jamTutup` (waktu Turki) |
| Nomor WhatsApp | `whatsapp` (format 62..., tanpa + dan spasi) |

Menu yang `foto`-nya kosong otomatis memakai ilustrasi.

## Struktur

```
index.html        halaman utama
config.js         SEMUA data yang bisa berubah
css/style.css     tampilan
js/app.js         logika keranjang, ongkir, status buka, pesan WA
js/ilustrasi.js   ilustrasi untuk menu tanpa foto
img/              logo, ornamen, foto menu (WebP)
```

---

*Ordering website for an Indonesian home-cooking business in Sakarya, Türkiye. Built with plain HTML, CSS and JavaScript, no backend.*

Live site: https://warungmbokkarmi.github.io

Built by [A. Ichsan Mudatsir Lukman](https://github.com/ichsanmudatsir) · [LinkedIn](https://www.linkedin.com/in/ichsan-mudatsir-0a2302284)
