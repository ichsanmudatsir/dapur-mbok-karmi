/*
 * =====================================================================
 *  KONFIGURASI DAPUR MBOK KARMI
 *  Semua data yang bisa berubah ada di file ini saja.
 *  - Ganti harga: ubah angka "harga".
 *  - Menu habis: ubah  habis: false  menjadi  habis: true
 *  - Ganti foto: isi "foto" dengan path gambar WebP (misal "img/menu/capcay.webp").
 *    Kalau "foto" kosong (""), kartu memakai ilustrasi otomatis.
 *  - Setelah mengubah, simpan lalu upload/push ke GitHub.
 * =====================================================================
 */
window.MK_CONFIG = {
  brand: "Dapur Mbok Karmi",
  tagline: "Masakan rumahan Indonesia di Sakarya",
  kota: "Sakarya, Türkiye",

  // Nomor WhatsApp admin, format internasional tanpa tanda + dan tanpa spasi
  whatsapp: "6281319155219",

  // Jam buka memakai zona waktu Turki (bukan jam HP pembeli)
  zonaWaktu: "Europe/Istanbul",
  jamBuka: "14:00",
  jamTutup: "23:00",

  mataUang: "TL",

  // Area antar & ongkir
  //  ongkir: angka dalam TL, atau null kalau belum pasti (dikonfirmasi admin)
  //  transportPP: true kalau ada tambahan ongkos dolmuş/transport pulang-pergi
  area: [
    { id: "mavidurak",  nama: "Mavidurak",  ongkir: 40,   transportPP: false },
    { id: "karakol",    nama: "Karakol",    ongkir: 40,   transportPP: false },
    { id: "carsi",      nama: "Çarşı",      ongkir: 65,   transportPP: true },
    { id: "orman-park", nama: "Orman Park", ongkir: 65,   transportPP: true },
    { id: "lain",       nama: "Area lain",  ongkir: null, transportPP: false }
  ],

  kategori: [
    { id: "ayam",    nama: "Menu Ayam",        ikon: "ayam" },
    { id: "seblak",  nama: "Siomay & Seblak",  ikon: "seblak" },
    { id: "sayur",   nama: "Sayuran & Lauk",   ikon: "sayur" },
    { id: "minuman", nama: "Minuman",          ikon: "minuman" }
  ],

  // levelPedas: true  -> muncul pilihan level pedas 0-5
  menu: [
    // ---------- MENU AYAM ----------
    { id: "ayam-oblok", kategori: "ayam", nama: "Ayam Oblok", harga: 210, habis: false,
      deskripsi: "Ayam goreng dibalur sambal oblok merah yang medok, plus nasi dan lalapan segar.",
      foto: "img/menu/ayam-oblok.webp" },
    { id: "gepuk-a", kategori: "ayam", nama: "Ayam Gepuk Paket A", harga: 215, habis: false,
      deskripsi: "Ayam goreng digepuk dengan sambal bawang pedas gurih, nasi putih, dan lalapan.",
      foto: "img/menu/gepuk-a.webp" },
    { id: "gepuk-b", kategori: "ayam", nama: "Ayam Gepuk Paket B", harga: 230, habis: false,
      deskripsi: "Ayam gepuk + kailan goreng renyah, lengkap dengan nasi putih.",
      foto: "img/menu/gepuk-b.webp" },
    { id: "gepuk-c", kategori: "ayam", nama: "Ayam Gepuk Paket C", harga: 235, habis: false,
      deskripsi: "Ayam gepuk + ati ampela goreng, lengkap dengan nasi putih.",
      foto: "img/menu/gepuk-c.webp" },
    { id: "gepuk-komplit", kategori: "ayam", nama: "Ayam Gepuk Paket Komplit", harga: 250, habis: false,
      deskripsi: "Paling puas: ayam gepuk + kailan goreng + ati ampela, dengan nasi putih.",
      foto: "img/menu/gepuk-komplit.webp" },
    { id: "geprek-sambal", kategori: "ayam", nama: "Ayam Geprek Sambal", harga: 215, habis: false,
      deskripsi: "Ayam crispy digeprek, disiram sambal merah segar. Pedasnya nampol.",
      foto: "img/menu/geprek-sambal.webp" },
    { id: "geprek-bbq", kategori: "ayam", nama: "Ayam Geprek BBQ", harga: 230, habis: false,
      deskripsi: "Ayam crispy digeprek dengan saus barbeque manis-smoky.",
      foto: "img/menu/geprek-bbq.webp" },
    { id: "geprek-keju", kategori: "ayam", nama: "Ayam Geprek Keju", harga: 245, habis: false,
      deskripsi: "Ayam crispy digeprek, ditutup keju leleh dan sedikit sambal.",
      foto: "img/menu/geprek-keju.webp" },

    // ---------- SIOMAY & SEBLAK ----------
    { id: "siomay", kategori: "seblak", nama: "Siomay Komplit", harga: 155, habis: false,
      deskripsi: "Siomay, kol, kentang, dan telur, disiram bumbu kacang kental.",
      foto: "img/menu/siomay.webp" },
    { id: "seblak-original", kategori: "seblak", nama: "Seblak Original", harga: 150, habis: false, levelPedas: true,
      deskripsi: "Kerupuk basah kuah kencur pedas gurih, telur, dan sayuran.",
      foto: "img/menu/seblak-original.webp" },
    { id: "seblak-aci", kategori: "seblak", nama: "Seblak Aci", harga: 175, habis: false, levelPedas: true,
      deskripsi: "Seblak kuah kencur dengan aci kenyal yang bikin nagih.",
      foto: "img/menu/seblak-aci.webp" },
    { id: "seblak-tulang", kategori: "seblak", nama: "Seblak Tulang", harga: 165, habis: false, levelPedas: true,
      deskripsi: "Seblak kuah kencur dengan tulang ayam berdaging yang empuk.",
      foto: "img/menu/seblak-tulang.webp" },
    { id: "seblak-spesial", kategori: "seblak", nama: "Seblak Spesial", harga: 190, habis: false, levelPedas: true,
      deskripsi: "Seblak isi lengkap: kerupuk, sosis, bakso, ceker, telur, dan sayur.",
      foto: "img/menu/seblak-spesial.webp" },

    // ---------- SAYURAN & LAUK ----------
    { id: "oseng-jamur", kategori: "sayur", nama: "Tumis Oseng Jamur", harga: 120, habis: false,
      deskripsi: "Jamur tiram ditumis cabai dan bawang, gurih pedas.",
      foto: "img/menu/oseng-jamur.webp" },
    { id: "capcay", kategori: "sayur", nama: "Capcay", harga: 120, habis: false,
      deskripsi: "Tumis aneka sayur segar dengan kuah gurih yang ringan.",
      foto: "img/menu/capcay.webp" },
    { id: "kailan-goreng", kategori: "sayur", nama: "Kailan Goreng", harga: 35, habis: false,
      deskripsi: "Daun kailan digoreng renyah dengan bawang putih.",
      foto: "img/menu/kailan-goreng.webp" },
    { id: "ati-ampela", kategori: "sayur", nama: "Ati Ampela", harga: 50, habis: false,
      deskripsi: "Ati ampela ayam goreng bumbu, gurih dan empuk.",
      foto: "img/menu/ati-ampela.webp" },
    { id: "nasi-putih", kategori: "sayur", nama: "Nasi Putih", harga: 30, habis: false,
      deskripsi: "Seporsi nasi putih hangat yang pulen.",
      foto: "img/menu/nasi-putih.webp" },
    { id: "sambal", kategori: "sayur", nama: "Sambal", harga: 30, habis: false,
      deskripsi: "Sambal merah ulek khas Mbok Karmi, tambahan biar makin mantap.",
      foto: "img/menu/sambal.webp" },

    // ---------- MINUMAN ----------
    { id: "es-teh", kategori: "minuman", nama: "Es Teh Manis", harga: 40, habis: false,
      deskripsi: "Teh manis dingin dengan es batu, segar.", foto: "img/menu/es-teh.webp" },
    { id: "teh-hangat", kategori: "minuman", nama: "Teh Manis Hangat", harga: 35, habis: false,
      deskripsi: "Teh manis hangat, teman makan paling pas.", foto: "img/menu/teh-hangat.webp" },
    { id: "lemon-tea", kategori: "minuman", nama: "Lemon Tea", harga: 45, habis: false,
      deskripsi: "Teh lemon dingin, asam manis menyegarkan.", foto: "img/menu/lemon-tea.webp" },
    { id: "pop-ice", kategori: "minuman", nama: "Pop Ice", harga: 65, habis: false,
      deskripsi: "Minuman es blender. Tulis rasa pilihanmu di catatan.", foto: "img/menu/pop-ice.webp" },
    { id: "tea-jus", kategori: "minuman", nama: "Tea Jus", harga: 45, habis: false,
      deskripsi: "Teh rasa buah, dingin dan segar.", foto: "img/menu/tea-jus.webp" },
    { id: "nutrisari", kategori: "minuman", nama: "NutriSari", harga: 50, habis: false,
      deskripsi: "Minuman rasa jeruk dingin.", foto: "img/menu/nutrisari.webp" },
    { id: "su", kategori: "minuman", nama: "Su (air mineral)", harga: 15, habis: false,
      deskripsi: "Air mineral botol.", foto: "img/menu/su.webp" }
  ]
};
