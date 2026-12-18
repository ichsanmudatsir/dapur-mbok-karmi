/* =========================================================
   Dapur Mbok Karmi · logika pemesanan
   Data menu, harga, ongkir, jam buka, nomor WA ada di config.js
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.MK_CONFIG;
  if (!CFG) { return; }

  var BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var LEVEL_NAMA = ["tidak pedas", "sedikit", "sedang", "pedas", "pedas banget", "super pedas"];
  var LEVEL_SINGKAT = ["Tdk", "Dikit", "Sdg", "Pds", "Bgt", "Max"];
  var K_PEMBELI = "mk_pembeli_v1";
  var K_ORDER = "mk_order_v1";

  /* ---------------- util ---------------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function rp(n) { return Number(n).toLocaleString("id-ID") + " " + CFG.mataUang; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function trim(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

  var MENU = {};
  CFG.menu.forEach(function (m) { MENU[m.id] = m; });
  var AREA = {};
  CFG.area.forEach(function (a) { AREA[a.id] = a; });

  /* ---------------- penyimpanan (localStorage + cadangan) ---------------- */
  var store = (function () {
    var mem = {};
    var ok = false;
    try {
      var t = "__mk_test";
      window.localStorage.setItem(t, "1");
      window.localStorage.removeItem(t);
      ok = true;
    } catch (e) { ok = false; }
    return {
      ok: ok,
      get: function (k) {
        try { if (ok) { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } } catch (e) { /* abaikan */ }
        return mem[k] ? JSON.parse(mem[k]) : null;
      },
      set: function (k, v) {
        var s = JSON.stringify(v);
        try { if (ok) { localStorage.setItem(k, s); return; } } catch (e) { /* penuh / diblok */ }
        mem[k] = s;
      },
      del: function (k) {
        try { if (ok) localStorage.removeItem(k); } catch (e) { /* abaikan */ }
        delete mem[k];
      }
    };
  })();

  /* ---------------- waktu Turki ---------------- */
  var jamOverride = null; // untuk pengujian: window.MK_DEBUG.setJam("22:30")
  function nowTR() {
    var d = new Date();
    var o = null;
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: CFG.zonaWaktu || "Europe/Istanbul",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hour12: false
      }).formatToParts(d);
      o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      o = { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute };
      if (isNaN(o.y) || isNaN(o.h)) o = null;
    } catch (e) { o = null; }
    if (!o) {
      // Cadangan: Turki memakai UTC+3 sepanjang tahun
      var t = new Date(d.getTime() + 3 * 3600 * 1000);
      o = { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() };
    }
    if (jamOverride) { o.h = jamOverride[0]; o.mi = jamOverride[1]; }
    return o;
  }
  function menit(hhmm) { var p = String(hhmm).split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
  function fmtJam(hhmm) { return String(hhmm).replace(":", "."); }
  var JAM_TEKS = fmtJam(CFG.jamBuka) + "–" + fmtJam(CFG.jamTutup);
  function isOpen() {
    var t = nowTR(), m = t.h * 60 + t.mi, a = menit(CFG.jamBuka), b = menit(CFG.jamTutup);
    return a < b ? (m >= a && m < b) : (m >= a || m < b);
  }

  /* ---------------- state ---------------- */
  var state = {
    lines: [],          // [{key, id, level, qty}]
    orderId: null,
    area: null,
    bayar: null,
    tab: CFG.kategori[0].id,
    level: {},          // pilihan aktif per menu (level pedas atau urutan opsi "pilihan")
    sent: false,
    tried: false
  };

  /* Pilihan per menu: levelPedas (0-5) atau "pilihan" dari config.js.
     Keduanya disimpan sebagai angka di "level", jadi tiap pilihan menjadi baris pesanan sendiri. */
  function cekPilihan(m, v) {
    if (m.levelPedas) return v == null ? 0 : v;
    if (m.pilihan) return m.pilihan.opsi[v] == null ? (m.pilihan.default || 0) : v;
    return null;
  }
  function pilihanAktif(m) { return cekPilihan(m, state.level[m.id]); }
  function namaMenu(m, level) { return m.nama + (m.pilihan ? " (" + m.pilihan.opsi[level] + ")" : ""); }

  function lineKey(id, level) { return id + "|" + (level == null ? "" : level); }
  function findLine(key) {
    for (var i = 0; i < state.lines.length; i++) if (state.lines[i].key === key) return state.lines[i];
    return null;
  }
  function qtyOf(id, level) { var l = findLine(lineKey(id, level)); return l ? l.qty : 0; }
  function qtyMenu(id) {
    return state.lines.reduce(function (s, l) { return s + (l.id === id ? l.qty : 0); }, 0);
  }
  function totalQty() { return state.lines.reduce(function (s, l) { return s + l.qty; }, 0); }
  function subtotal() { return state.lines.reduce(function (s, l) { return s + l.qty * MENU[l.id].harga; }, 0); }

  /* Nomor pesanan = NAMA-JAM, contoh BUDI-18.28.
     state.orderId menyimpan jam (HH.MM, waktu Turki) yang dikunci sekali per pesanan;
     bagian nama diambil dari isian nama saat itu, jadi ikut berubah kalau nama diubah. */
  var JAM_RE = /^\d\d\.\d\d$/;
  function newOrderId() {
    var t = nowTR();
    return pad(t.h) + "." + pad(t.mi);
  }
  var HURUF_KHUSUS = { "ı": "i", "İ": "I", "ß": "ss", "æ": "ae", "Æ": "AE", "ø": "o", "Ø": "O", "đ": "d", "Đ": "D", "ł": "l", "Ł": "L", "œ": "oe", "Œ": "OE" };
  function namaKode(nama) {
    var kata = trim(nama).split(" ")[0] || "";
    kata = kata.replace(/[ıİßæÆøØđĐłŁœŒ]/g, function (c) { return HURUF_KHUSUS[c]; });
    try { kata = kata.normalize("NFD"); } catch (e) { /* browser lama */ }
    kata = kata.replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 12);
    return kata || "PESANAN";
  }
  function orderNo() {
    if (!state.orderId) return "";
    return namaKode($("fNama") ? $("fNama").value : "") + "-" + state.orderId;
  }

  function saveOrder() {
    store.set(K_ORDER, {
      lines: state.lines.map(function (l) { return [l.id, l.level, l.qty]; }),
      orderId: state.orderId, bayar: state.bayar, sent: state.sent,
      catatan: $("fCatatan") ? $("fCatatan").value : ""
    });
  }
  function loadOrder() {
    var o = store.get(K_ORDER);
    if (!o) return;
    var dibuang = [];
    (o.lines || []).forEach(function (a) {
      var m = MENU[a[0]];
      if (!m) return;
      if (m.habis) { dibuang.push(m.nama); return; }
      var lvl = cekPilihan(m, a[1]);
      var q = Math.max(0, Math.min(99, parseInt(a[2], 10) || 0));
      if (q > 0) state.lines.push({ key: lineKey(m.id, lvl), id: m.id, level: lvl, qty: q });
    });
    state.orderId = state.lines.length ? (JAM_RE.test(o.orderId || "") ? o.orderId : newOrderId()) : null;
    state.bayar = o.bayar === "Cash" || o.bayar === "Transfer" ? o.bayar : null;
    state.sent = !!o.sent;
    if (o.catatan && $("fCatatan")) $("fCatatan").value = o.catatan;
    if (state.orderId !== (o.orderId || null)) saveOrder(); // kunci jam yang baru dibuat
    if (dibuang.length) setTimeout(function () { toast(dibuang.join(", ") + " sedang habis, dihapus dari keranjang."); }, 600);
  }

  function changeQty(id, level, delta) {
    var m = MENU[id];
    if (!m || (m.habis && delta > 0)) return;
    var key = lineKey(id, level);
    var l = findLine(key);
    if (!l && delta > 0) {
      l = { key: key, id: id, level: level, qty: 0 };
      state.lines.push(l);
    }
    if (!l) return;
    l.qty = Math.max(0, Math.min(99, l.qty + delta));
    if (l.qty === 0) state.lines = state.lines.filter(function (x) { return x !== l; });
    if (state.lines.length && !state.orderId) state.orderId = newOrderId();
    if (!state.lines.length) { state.orderId = null; state.sent = false; }
    saveOrder();
    renderAllQty();
    if (delta > 0) bumpCart();
  }

  /* ---------------- gambar menu ---------------- */
  function mediaHTML(m, lazy) {
    if (m.foto) {
      return '<img src="' + esc(m.foto) + '" alt="' + esc(m.nama) + '" width="600" height="600"' +
        (lazy ? ' loading="lazy" decoding="async"' : "") + ">";
    }
    return window.MK_ILUSTRASI ? window.MK_ILUSTRASI(m.id, m.kategori, esc(m.nama)) : "";
  }

  /* ---------------- ikon kategori ---------------- */
  var IKON = {
    ayam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.5a4.5 4.5 0 0 1 1.7 8.6l-4.6 4.6a2.2 2.2 0 1 1-3.1 3.1 2.2 2.2 0 1 1-3.1-3.1 2.2 2.2 0 1 1 3.1-3.1l.1.1 1.9-1.9a4.5 4.5 0 0 1 4-8.3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    seblak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11h18a9 9 0 0 1-18 0z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 8c0-1.5 1.5-1.5 1.5-3M12 8c0-1.5 1.5-1.5 1.5-3M16 8c0-1.5 1.5-1.5 1.5-3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    sayur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 11 5 20 4c-1 9-6 15-15 15z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M5 19l8-8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    minuman: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1.5 13a1.5 1.5 0 0 1-1.5 1.3H9a1.5 1.5 0 0 1-1.5-1.3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 7l2-5h3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7 12h10" stroke="currentColor" stroke-width="1.7"/></svg>'
  };
  var SVG_MIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  var SVG_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';

  /* ---------------- render menu ---------------- */
  function renderTabs() {
    $("tabs").innerHTML = CFG.kategori.map(function (k) {
      var sel = k.id === state.tab;
      return '<button type="button" role="tab" class="tab" id="tab-' + k.id + '" aria-controls="panel-' + k.id +
        '" aria-selected="' + sel + '" tabindex="' + (sel ? 0 : -1) + '" data-tab="' + k.id + '">' +
        (IKON[k.ikon] || "") + "<span>" + esc(k.nama) + '</span><span class="tab-count" data-count-kat="' + k.id + '" hidden>0</span></button>';
    }).join("");
  }

  function cardHTML(m) {
    var habis = !!m.habis;
    var lvl = pilihanAktif(m);
    var q = qtyOf(m.id, lvl);
    var h = '<article class="card reveal' + (habis ? " is-habis" : "") + '" data-id="' + m.id + '">';
    h += '<div class="card-media">' + (habis ? '<span class="habis-tag">Habis</span>' : "") + mediaHTML(m, true) + "</div>";
    h += '<div class="card-body"><h3>' + esc(m.nama) + '</h3><p class="card-desc">' + esc(m.deskripsi || "") + "</p>";
    h += '<div class="card-foot"><span class="price">' + rp(m.harga) + "</span>";
    h += '<div class="stepper" role="group" aria-label="Jumlah ' + esc(m.nama) + '">' +
      '<button type="button" class="minus" data-act="min" aria-label="Kurangi ' + esc(m.nama) + '"' + (q === 0 || habis ? " disabled" : "") + ">" + SVG_MIN + "</button>" +
      '<span class="qty" aria-live="polite" data-qty>' + q + "</span>" +
      '<button type="button" class="plus" data-act="plus" aria-label="Tambah ' + esc(m.nama) + '"' + (habis ? " disabled" : "") + ">" + SVG_PLUS + "</button></div>";
    h += "</div></div>";
    if (m.levelPedas) {
      h += '<div class="level"><div class="level-label"><span>Level pedas</span><span data-lvlname>' + lvl + " · " + LEVEL_NAMA[lvl] + "</span></div>";
      h += '<div class="level-seg" role="group" aria-label="Level pedas ' + esc(m.nama) + '">';
      for (var i = 0; i <= 5; i++) {
        h += '<button type="button" data-level="' + i + '" aria-pressed="' + (i === lvl) + '" aria-label="Level ' + i + ", " + LEVEL_NAMA[i] + '"' + (habis ? " disabled" : "") + ">" + i + "<small>" + LEVEL_SINGKAT[i] + "</small></button>";
      }
      h += '</div><p class="level-incart" data-incart hidden></p></div>';
    } else if (m.pilihan) {
      h += '<div class="level"><div class="level-label"><span>' + esc(m.pilihan.label) + "</span><span data-lvlname>" + esc(m.pilihan.opsi[lvl]) + "</span></div>";
      h += '<div class="level-seg is-pilihan" role="group" aria-label="' + esc(m.pilihan.label) + '">';
      h += m.pilihan.opsi.map(function (o, i) {
        return '<button type="button" data-level="' + i + '" aria-pressed="' + (i === lvl) + '"' + (habis ? " disabled" : "") + ">" + esc(o) + "</button>";
      }).join("");
      h += '</div><p class="level-incart" data-incart hidden></p></div>';
    }
    return h + "</article>";
  }

  function renderMenu() {
    $("menuPanels").innerHTML = CFG.kategori.map(function (k) {
      var items = CFG.menu.filter(function (m) { return m.kategori === k.id; });
      return '<div class="menu-grid" role="tabpanel" id="panel-' + k.id + '" aria-labelledby="tab-' + k.id + '"' +
        (k.id === state.tab ? "" : " hidden") + ">" + items.map(cardHTML).join("") + "</div>";
    }).join("");
    observeReveal($("menuPanels"));
  }

  function updateCard(card) {
    var m = MENU[card.getAttribute("data-id")];
    if (!m) return;
    var lvl = pilihanAktif(m);
    var q = qtyOf(m.id, lvl);
    card.querySelector("[data-qty]").textContent = q;
    card.querySelector("[data-act=min]").disabled = q === 0 || !!m.habis;
    card.classList.toggle("in-cart", qtyMenu(m.id) > 0);
    if (m.levelPedas || m.pilihan) {
      var btns = card.querySelectorAll("[data-level]");
      for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-pressed", String(+btns[i].getAttribute("data-level") === lvl));
      card.querySelector("[data-lvlname]").textContent = m.pilihan ? m.pilihan.opsi[lvl] : lvl + " · " + LEVEL_NAMA[lvl];
      var parts = state.lines.filter(function (l) { return l.id === m.id; }).map(function (l) {
        return "<b>" + (m.pilihan ? esc(m.pilihan.opsi[l.level]) : "Lv " + l.level) + " ×" + l.qty + "</b>";
      });
      var el = card.querySelector("[data-incart]");
      el.hidden = !parts.length;
      el.innerHTML = parts.length ? "Di keranjang: " + parts.join(", ") : "";
    }
  }

  function renderAllQty() {
    var cards = document.querySelectorAll(".card[data-id]");
    for (var i = 0; i < cards.length; i++) updateCard(cards[i]);
    CFG.kategori.forEach(function (k) {
      var n = state.lines.reduce(function (s, l) { return s + (MENU[l.id].kategori === k.id ? l.qty : 0); }, 0);
      var el = document.querySelector('[data-count-kat="' + k.id + '"]');
      if (el) { el.hidden = n === 0; el.textContent = n; }
    });
    renderCartbar();
    renderCartSheet();
    renderSummary();
  }

  function selectTab(id, focus) {
    state.tab = id;
    var tabs = document.querySelectorAll(".tab");
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-tab") === id;
      tabs[i].setAttribute("aria-selected", String(on));
      tabs[i].tabIndex = on ? 0 : -1;
      if (on) {
        if (focus) tabs[i].focus();
        if (tabs[i].scrollIntoView) {
          try { tabs[i].scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); } catch (e) { /* lama */ }
        }
      }
    }
    var panels = document.querySelectorAll("[role=tabpanel]");
    for (var j = 0; j < panels.length; j++) panels[j].hidden = panels[j].id !== "panel-" + id;
    var p = $("panel-" + id);
    if (p) {
      var rv = p.querySelectorAll(".reveal");
      for (var k = 0; k < rv.length; k++) rv[k].classList.add("is-in");
    }
  }

  /* ---------------- cart bar & sheet ---------------- */
  function renderCartbar() {
    var q = totalQty();
    var bar = $("cartbar");
    bar.hidden = q === 0;
    $("cartCount").textContent = q;
    $("cartItemsText").textContent = q + " item di keranjang";
    $("cartTotalText").textContent = rp(subtotal());
  }
  function bumpCart() {
    var bar = $("cartbar");
    bar.classList.remove("bump");
    void bar.offsetWidth;
    bar.classList.add("bump");
  }
  function lineLabel(l) {
    var m = MENU[l.id];
    return namaMenu(m, l.level) + (m.levelPedas ? " (pedas " + l.level + ")" : "");
  }
  function renderCartSheet() {
    var list = $("cartList");
    if (!state.lines.length) {
      list.innerHTML = '<p class="cart-empty">Keranjang masih kosong.<br>Yuk pilih menu dulu.</p>';
    } else {
      list.innerHTML = state.lines.map(function (l) {
        var m = MENU[l.id];
        return '<div class="cart-line" data-key="' + esc(l.key) + '">' +
          '<div class="cart-thumb">' + mediaHTML(m, false) + "</div>" +
          "<div><h3>" + esc(namaMenu(m, l.level)) + "</h3>" +
          (m.levelPedas ? '<span class="lvl">Pedas level ' + l.level + "</span>" : "") +
          "<p>" + rp(m.harga) + " × " + l.qty + " = <b>" + rp(m.harga * l.qty) + "</b></p></div>" +
          '<div class="stepper"><button type="button" data-line-act="min" aria-label="Kurangi ' + esc(lineLabel(l)) + '">' + SVG_MIN + "</button>" +
          '<span class="qty">' + l.qty + "</span>" +
          '<button type="button" class="plus" data-line-act="plus" aria-label="Tambah ' + esc(lineLabel(l)) + '">' + SVG_PLUS + "</button></div></div>";
      }).join("");
    }
    $("cartSub").textContent = rp(subtotal());
    $("btnKosongkan").hidden = !state.lines.length;
  }

  var lastFocus = null;
  function openSheet(id) {
    lastFocus = document.activeElement;
    var s = $(id);
    s.hidden = false;
    document.documentElement.style.overflow = "hidden";
    var panel = s.querySelector(".sheet-panel");
    setTimeout(function () { panel.focus(); }, 30);
  }
  function closeSheet(id) {
    $(id).hidden = true;
    if ($("cartSheet").hidden && $("ongkirSheet").hidden) document.documentElement.style.overflow = "";
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); } }
  }

  /* ---------------- area ---------------- */
  function areaInfo(a) {
    if (!a) return "";
    if (a.ongkir == null) return "Ongkir dikonfirmasi admin di WA";
    if (a.transportPP) return rp(a.ongkir) + " + ongkos dolmuş/transport PP (dikonfirmasi admin di WA)";
    return rp(a.ongkir);
  }
  function areaShort(a) {
    if (a.ongkir == null) return "Ongkir dikonfirmasi admin";
    if (a.transportPP) return rp(a.ongkir) + " + dolmuş PP";
    return "Ongkir " + rp(a.ongkir);
  }
  function renderAreas() {
    $("areaGrid").innerHTML = CFG.area.map(function (a) {
      var on = state.area === a.id;
      return '<button type="button" class="area-btn" role="radio" aria-checked="' + on + '" data-area="' + a.id + '">' +
        "<b>" + esc(a.nama) + "</b><small>" + esc(areaShort(a)) + "</small></button>";
    }).join("");
    var a = AREA[state.area];
    var note = $("areaNote");
    if (a && (a.transportPP || a.ongkir == null)) {
      note.hidden = false;
      note.textContent = a.ongkir == null
        ? "Ongkir untuk area ini dikonfirmasi admin lewat WhatsApp. Tulis alamat selengkap mungkin ya."
        : "Ongkir " + a.nama + ": " + areaInfo(a) + ".";
    } else { note.hidden = true; }
  }
  function renderOngkirTable() {
    $("ongkirBody").innerHTML = CFG.area.map(function (a) {
      var v = a.ongkir == null ? '<span class="num">Belum pasti</span><small>Dikonfirmasi admin di WA</small>'
        : '<span class="num">' + rp(a.ongkir) + "</span>" + (a.transportPP ? "<small>+ ongkos dolmuş/transport PP (dikonfirmasi admin di WA)</small>" : "");
      return "<tr><td>" + esc(a.nama) + "</td><td>" + v + "</td></tr>";
    }).join("");
    $("footArea").innerHTML = CFG.area.map(function (a) {
      return "<li><span>" + esc(a.nama) + "</span><span>" + (a.ongkir == null ? "dikonfirmasi" : rp(a.ongkir) + (a.transportPP ? " + PP" : "")) + "</span></li>";
    }).join("");
    var named = CFG.area.filter(function (a) { return a.ongkir != null; }).map(function (a) { return a.nama; });
    $("heroArea").textContent = named.join(", ");
  }

  /* ---------------- pembeli ---------------- */
  var FIELDS = { nama: "fNama", alamat: "fAlamat", gedung: "fGedung", lantai: "fLantai", pintu: "fPintu", maps: "fMaps" };
  function getForm() {
    var o = {};
    Object.keys(FIELDS).forEach(function (k) { o[k] = trim($(FIELDS[k]).value); });
    o.catatan = trim($("fCatatan").value);
    return o;
  }
  function savePembeli() {
    var f = getForm();
    store.set(K_PEMBELI, { nama: f.nama, alamat: f.alamat, gedung: f.gedung, lantai: f.lantai, pintu: f.pintu, maps: f.maps, area: state.area });
  }
  function loadPembeli() {
    var p = store.get(K_PEMBELI);
    if (!p) return;
    Object.keys(FIELDS).forEach(function (k) { if (p[k]) $(FIELDS[k]).value = p[k]; });
    if (p.area && AREA[p.area]) state.area = p.area;
    if (p.maps) { $("manualWrap").hidden = false; }
  }
  function clearPembeli() {
    store.del(K_PEMBELI);
    Object.keys(FIELDS).forEach(function (k) { $(FIELDS[k]).value = ""; });
    state.area = null;
    $("manualWrap").hidden = true;
    setLocStatus("", "");
    renderAreas();
    renderSummary();
    toast("Data nama & alamat sudah dihapus dari perangkat ini.");
  }

  /* ---------------- lokasi ---------------- */
  function setLocStatus(html, cls) {
    var el = $("locStatus");
    el.className = "loc-status" + (cls ? " " + cls : "");
    el.innerHTML = html;
  }
  function mintaLokasi() {
    var btn = $("btnLokasi");
    if (!("geolocation" in navigator)) {
      gagalLokasi("Browser ini tidak bisa membaca lokasi. Tempel link Google Maps secara manual di bawah.");
      return;
    }
    if (window.isSecureContext === false) {
      gagalLokasi("Lokasi otomatis butuh koneksi aman (https). Tempel link Google Maps secara manual di bawah.");
      return;
    }
    btn.disabled = true;
    btn.querySelector("span").textContent = "Mencari lokasi…";
    setLocStatus("Izinkan akses lokasi kalau browser bertanya.", "");
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
      var url = "https://maps.google.com/?q=" + lat + "," + lng;
      $("fMaps").value = url;
      $("manualWrap").hidden = false;
      btn.disabled = false;
      btn.querySelector("span").textContent = "Perbarui lokasi saya";
      setLocStatus('Lokasi tersimpan ✓ <a href="' + url + '" target="_blank" rel="noopener">Cek di peta</a>' +
        (pos.coords.accuracy ? " (akurasi ±" + Math.round(pos.coords.accuracy) + " m)" : ""), "ok");
      savePembeli();
      renderSummary();
    }, function (err) {
      btn.disabled = false;
      btn.querySelector("span").textContent = "Coba lagi";
      var msg = "Lokasi gagal dibaca.";
      if (err && err.code === 1) msg = "Izin lokasi ditolak. Aktifkan izin lokasi untuk browser ini, atau tempel link Google Maps secara manual di bawah.";
      else if (err && err.code === 2) msg = "Lokasi tidak ditemukan (GPS mati atau sinyal lemah). Nyalakan GPS lalu coba lagi, atau tempel link Maps manual.";
      else if (err && err.code === 3) msg = "Terlalu lama mencari lokasi. Coba lagi di dekat jendela, atau tempel link Maps manual.";
      gagalLokasi(msg);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }
  function gagalLokasi(msg) {
    setLocStatus(esc(msg), "err");
    $("manualWrap").hidden = false;
  }

  /* ---------------- ringkasan & total ---------------- */
  function hitung() {
    var sub = subtotal();
    var a = AREA[state.area];
    var r = { sub: sub, area: a, ongkir: null, total: sub, pasti: false, catatanTotal: "" };
    if (!a) { r.catatanTotal = "Total sementara (pilih area untuk ongkir)"; return r; }
    if (a.ongkir == null) { r.catatanTotal = "Total sementara (belum termasuk ongkir)"; return r; }
    r.ongkir = a.ongkir;
    r.total = sub + a.ongkir;
    r.pasti = !a.transportPP;
    if (a.transportPP) r.catatanTotal = "belum termasuk dolmuş/transport PP";
    return r;
  }

  function renderSummary() {
    var tagNo = $("sumOrderNo");
    tagNo.textContent = "No. pesanan: " + (orderNo() || "–");
    $("sumPre").hidden = isOpen();

    var items = $("sumItems");
    if (!state.lines.length) {
      items.innerHTML = '<div class="sum-empty">Belum ada menu yang dipilih.<br><a href="#menu" class="btn btn-outline">Pilih menu</a></div>';
    } else {
      items.innerHTML = state.lines.map(function (l) {
        var m = MENU[l.id];
        return '<div class="sum-line"><span class="q">' + l.qty + '×</span><span class="n">' + esc(namaMenu(m, l.level)) +
          (m.levelPedas ? "<small>Pedas level " + l.level + " · " + LEVEL_NAMA[l.level] + "</small>" : "") +
          '</span><span class="t">' + rp(m.harga * l.qty) + "</span></div>";
      }).join("");
    }

    var h = hitung();
    var t = "<div><dt>Subtotal</dt><dd>" + rp(h.sub) + "</dd></div>";
    if (!h.area) t += "<div><dt>Ongkir</dt><dd>Pilih area dulu</dd></div>";
    else if (h.area.ongkir == null) t += "<div><dt>Ongkir (" + esc(h.area.nama) + ")</dt><dd>Dikonfirmasi admin di WA</dd></div>";
    else t += "<div><dt>Ongkir (" + esc(h.area.nama) + ")</dt><dd>" + rp(h.area.ongkir) + (h.area.transportPP ? '<span class="note">+ dolmuş/transport PP (dikonfirmasi admin di WA)</span>' : "") + "</dd></div>";
    var labelTotal = (!h.area || h.area.ongkir == null) ? "Total sementara" : "Total";
    t += '<div class="grand"><dt>' + labelTotal + "</dt><dd>" + rp(h.total) +
      (h.catatanTotal ? '<span class="note">' + esc(h.area && h.area.transportPP ? h.catatanTotal : (h.area ? "belum termasuk ongkir" : "ongkir menyusul setelah pilih area")) + "</span>" : "") + "</dd></div>";
    $("sumTotals").innerHTML = t;

    var f = getForm();
    var lok = [f.gedung && "Gedung " + f.gedung, f.lantai && "Lantai " + f.lantai, f.pintu && "No. " + f.pintu].filter(Boolean).join(" · ");
    function row(label, val, empty) {
      return "<div><dt>" + label + "</dt><dd" + (val ? "" : ' class="empty"') + ">" + (val ? val : empty) + "</dd></div>";
    }
    var d = "";
    d += row("Nama", esc(f.nama), "Belum diisi");
    d += row("Area", h.area ? esc(h.area.nama) : "", "Belum dipilih");
    d += row("Alamat", f.alamat ? esc(f.alamat) + (lok ? "<br>" + esc(lok) : "") : "", "Belum diisi");
    if (f.maps) d += row("Lokasi Maps", '<a href="' + esc(safeUrl(f.maps)) + '" target="_blank" rel="noopener">' + esc(f.maps) + "</a>", "");
    d += row("Pembayaran", state.bayar ? (state.bayar === "Transfer" ? "Transfer (IBAN dikirim admin lewat WA)" : "Cash") : "", "Belum dipilih");
    if (f.catatan) d += row("Catatan", esc(f.catatan), "");
    $("sumDetail").innerHTML = d;
    $("afterSend").hidden = !state.sent || !state.lines.length;
    if (state.tried) validate();
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u) ? u : "https://" + u.replace(/^\/+/, ""); }

  /* ---------------- teks WhatsApp ---------------- */
  function waktuTeks() {
    var t = nowTR();
    return t.d + " " + BULAN[t.m - 1] + " " + t.y + ", " + pad(t.h) + "." + pad(t.mi) + " (Turki)";
  }
  function buildMessage() {
    var f = getForm(), h = hitung(), buka = isOpen(), L = [];
    L.push(buka ? "*PESANAN BARU - " + CFG.brand + "*" : "*PRE-ORDER - " + CFG.brand + "*");
    L.push("No: " + orderNo());
    L.push("Waktu: " + waktuTeks());
    if (!buka) L.push("Status: PRE-ORDER (dipesan di luar jam buka " + JAM_TEKS.replace("–", "-") + ")");
    L.push("");
    L.push("*Pesanan:*");
    state.lines.forEach(function (l) {
      var m = MENU[l.id];
      L.push("- " + l.qty + "x " + namaMenu(m, l.level) + (m.levelPedas ? " (pedas " + l.level + ")" : "") + " = " + rp(m.harga * l.qty));
    });
    L.push("");
    L.push("Subtotal: " + rp(h.sub));
    if (h.area.ongkir == null) {
      L.push("Ongkir (" + h.area.nama + "): dikonfirmasi admin");
      L.push("*TOTAL SEMENTARA: " + rp(h.total) + "* (belum termasuk ongkir)");
    } else if (h.area.transportPP) {
      L.push("Ongkir (" + h.area.nama + "): " + rp(h.area.ongkir) + " + dolmuş/transport PP (dikonfirmasi admin)");
      L.push("*TOTAL: " + rp(h.total) + "* (belum termasuk dolmuş/transport PP)");
    } else {
      L.push("Ongkir (" + h.area.nama + "): " + rp(h.area.ongkir));
      L.push("*TOTAL: " + rp(h.total) + "*");
    }
    L.push("");
    L.push("*Antar ke:*");
    L.push("Nama: " + f.nama);
    L.push("Area: " + h.area.nama);
    L.push("Alamat: " + f.alamat);
    var g = [f.gedung && "Gedung: " + f.gedung, f.lantai && "Lantai: " + f.lantai, f.pintu && "No: " + f.pintu].filter(Boolean);
    if (g.length) L.push(g.join(" | "));
    if (f.maps) L.push("Maps: " + safeUrl(f.maps));
    L.push("");
    L.push("Pembayaran: " + (state.bayar === "Transfer" ? "Transfer (mohon kirim IBAN)" : "Cash"));
    if (f.catatan) L.push("Catatan: " + f.catatan);
    return L.join("\n");
  }
  function waUrl(text) { return "https://wa.me/" + CFG.whatsapp + "?text=" + encodeURIComponent(text); }

  /* ---------------- validasi ---------------- */
  function setInvalid(id, bad) {
    var el = $(id), wrap = el.closest ? el.closest(".field") : el.parentNode;
    if (wrap) {
      wrap.classList.toggle("is-invalid", bad);
      var e = wrap.querySelector(".field-error");
      if (e) e.hidden = !bad;
    }
    el.setAttribute("aria-invalid", bad ? "true" : "false");
  }
  function validate() {
    state.tried = true;
    var f = getForm(), errs = [];
    if (!state.lines.length) errs.push({ msg: "Keranjang masih kosong. Pilih minimal 1 menu.", target: "menu" });
    var badArea = !state.area;
    $("grupArea").classList.toggle("is-invalid", badArea);
    $("errArea").hidden = !badArea;
    if (badArea) errs.push({ msg: "Area antar belum dipilih.", target: "grupArea" });
    setInvalid("fNama", !f.nama);
    if (!f.nama) errs.push({ msg: "Nama pemesan belum diisi.", target: "fNama" });
    setInvalid("fAlamat", !f.alamat);
    if (!f.alamat) errs.push({ msg: "Alamat lengkap belum diisi.", target: "fAlamat" });
    var badPay = !state.bayar;
    $("payGrid").parentNode.classList.toggle("is-invalid", badPay);
    $("errBayar").hidden = !badPay;
    if (badPay) errs.push({ msg: "Metode pembayaran belum dipilih.", target: "payGrid" });

    var box = $("errorBox");
    if (errs.length) {
      box.hidden = false;
      box.innerHTML = "<b>Pesanan belum bisa dikirim. Lengkapi dulu:</b><ul>" + errs.map(function (e) {
        return '<li><a href="#' + e.target + '" data-goto="' + e.target + '">' + esc(e.msg) + "</a></li>";
      }).join("") + "</ul>";
    } else { box.hidden = true; box.innerHTML = ""; }
    return errs;
  }
  function gotoTarget(target) {
    var el = $(target);
    if (!el) return;
    var focusEl = el;
    if (target === "grupArea") focusEl = el.querySelector(".area-btn");
    if (target === "payGrid") focusEl = el.querySelector(".pay-opt");
    if (target === "menu") focusEl = document.querySelector(".tab[aria-selected=true]");
    try { el.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { el.scrollIntoView(); }
    if (focusEl) setTimeout(function () { try { focusEl.focus({ preventScroll: true }); } catch (e) { focusEl.focus(); } }, 450);
  }

  /* ---------------- kirim & salin ---------------- */
  function kirim() {
    var errs = validate();
    if (errs.length) { gotoTarget(errs[0].target); return; }
    savePembeli();
    var url = waUrl(buildMessage());
    state.sent = true;
    saveOrder();
    renderSummary();
    toast("Membuka WhatsApp…");
    window.location.href = url;
  }
  function salin() {
    var errs = validate();
    if (errs.length) { gotoTarget(errs[0].target); return; }
    savePembeli();
    var text = buildMessage();
    var done = function () { toast("Teks pesanan disalin. Tempel di chat WhatsApp admin (+" + CFG.whatsapp + ")."); };
    var fallback = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) { /* abaikan */ }
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) done(); else window.prompt("Salin teks pesanan ini:", text);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
  }
  function pesananBaru() {
    state.lines = [];
    state.orderId = null;
    state.sent = false;
    state.bayar = null;
    state.tried = false;
    $("errorBox").hidden = true;
    $("fCatatan").value = "";
    saveOrder();
    renderPay();
    renderAllQty();
    gotoTarget("menu");
    toast("Siap untuk pesanan baru.");
  }

  /* ---------------- bayar ---------------- */
  function renderPay() {
    var opts = document.querySelectorAll(".pay-opt");
    for (var i = 0; i < opts.length; i++) opts[i].setAttribute("aria-checked", String(opts[i].getAttribute("data-pay") === state.bayar));
    $("payNote").hidden = state.bayar !== "Transfer";
  }

  /* ---------------- status buka/tutup ---------------- */
  function renderStatus() {
    var buka = isOpen();
    var b = $("badgeStatus");
    b.classList.toggle("is-open", buka);
    b.classList.toggle("is-closed", !buka);
    $("badgeStatusText").textContent = buka ? "Buka" : "Tutup";
    b.title = buka ? "Buka sampai " + fmtJam(CFG.jamTutup) + " waktu Turki" : "Buka lagi jam " + fmtJam(CFG.jamBuka) + " waktu Turki";
    $("statusStrip").hidden = buka;
    $("statusStripText").textContent = "Sedang tutup (buka " + JAM_TEKS + " waktu Turki). Pesanan tetap bisa dikirim sebagai PRE-ORDER.";
    $("sumPre").hidden = buka;
  }

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }

  /* ---------------- animasi muncul ---------------- */
  var io = null;
  function observeReveal(root) {
    var els = (root || document).querySelectorAll(".reveal:not(.is-in)");
    if (!("IntersectionObserver" in window)) {
      document.documentElement.classList.add("no-io");
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    }
    for (var i = 0; i < els.length; i++) io.observe(els[i]);
  }

  /* ---------------- event ---------------- */
  function bind() {
    $("tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-tab]");
      if (b) selectTab(b.getAttribute("data-tab"));
    });
    $("tabs").addEventListener("keydown", function (e) {
      var ids = CFG.kategori.map(function (k) { return k.id; }), i = ids.indexOf(state.tab);
      if (e.key === "ArrowRight") { selectTab(ids[(i + 1) % ids.length], true); e.preventDefault(); }
      if (e.key === "ArrowLeft") { selectTab(ids[(i - 1 + ids.length) % ids.length], true); e.preventDefault(); }
    });

    $("menuPanels").addEventListener("click", function (e) {
      var card = e.target.closest(".card");
      if (!card) return;
      var m = MENU[card.getAttribute("data-id")];
      if (!m || m.habis) return;
      var lvlBtn = e.target.closest("[data-level]");
      if (lvlBtn) {
        state.level[m.id] = +lvlBtn.getAttribute("data-level");
        updateCard(card);
        return;
      }
      var act = e.target.closest("[data-act]");
      if (!act) return;
      var lvl = pilihanAktif(m);
      changeQty(m.id, lvl, act.getAttribute("data-act") === "plus" ? 1 : -1);
      if (act.getAttribute("data-act") === "plus" && m.levelPedas) toast(m.nama + " level " + lvl + " ditambahkan");
      if (act.getAttribute("data-act") === "plus" && m.pilihan) toast(namaMenu(m, lvl) + " ditambahkan");
    });

    $("cartList").addEventListener("click", function (e) {
      var b = e.target.closest("[data-line-act]");
      if (!b) return;
      var l = findLine(b.closest(".cart-line").getAttribute("data-key"));
      if (l) changeQty(l.id, l.level, b.getAttribute("data-line-act") === "plus" ? 1 : -1);
    });

    $("cartbarBtn").addEventListener("click", function () { openSheet("cartSheet"); });
    $("btnOngkir").addEventListener("click", function () { openSheet("ongkirSheet"); });
    ["cartSheet", "ongkirSheet"].forEach(function (id) {
      $(id).addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeSheet(id); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!$("cartSheet").hidden) closeSheet("cartSheet");
        if (!$("ongkirSheet").hidden) closeSheet("ongkirSheet");
      }
    });
    $("btnLanjut").addEventListener("click", function () {
      closeSheet("cartSheet");
      setTimeout(function () { gotoTarget(state.area ? "fNama" : "grupArea"); }, 60);
    });
    $("btnKosongkan").addEventListener("click", function () {
      if (window.confirm("Kosongkan semua isi keranjang?")) {
        state.lines = []; state.orderId = null; state.sent = false;
        saveOrder(); renderAllQty();
      }
    });

    $("areaGrid").addEventListener("click", function (e) {
      var b = e.target.closest("[data-area]");
      if (!b) return;
      state.area = b.getAttribute("data-area");
      $("grupArea").classList.remove("is-invalid");
      $("errArea").hidden = true;
      renderAreas();
      savePembeli();
      renderSummary();
    });

    $("payGrid").addEventListener("click", function (e) {
      var b = e.target.closest("[data-pay]");
      if (!b) return;
      state.bayar = b.getAttribute("data-pay");
      $("payGrid").parentNode.classList.remove("is-invalid");
      $("errBayar").hidden = true;
      renderPay();
      saveOrder();
      renderSummary();
    });

    var saveTimer = null;
    ["fNama", "fAlamat", "fGedung", "fLantai", "fPintu", "fMaps", "fCatatan"].forEach(function (id) {
      $(id).addEventListener("input", function () {
        if (id === "fNama" || id === "fAlamat") { if (trim($(id).value)) setInvalid(id, false); }
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () { savePembeli(); saveOrder(); renderSummary(); }, 250);
      });
    });

    $("btnLokasi").addEventListener("click", mintaLokasi);
    $("btnManual").addEventListener("click", function () {
      $("manualWrap").hidden = false;
      $("fMaps").focus();
    });
    $("btnHapusData").addEventListener("click", function () {
      if (window.confirm("Hapus nama, alamat, dan lokasi yang tersimpan di perangkat ini?")) clearPembeli();
    });

    $("btnKirim").addEventListener("click", kirim);
    $("btnSalin").addEventListener("click", salin);
    $("btnBaru").addEventListener("click", pesananBaru);
    $("errorBox").addEventListener("click", function (e) {
      var a = e.target.closest("[data-goto]");
      if (a) { e.preventDefault(); gotoTarget(a.getAttribute("data-goto")); }
    });

    document.addEventListener("visibilitychange", function () { if (!document.hidden) { renderStatus(); renderSummary(); } });
  }

  /* ---------------- mulai ---------------- */
  function init() {
    $("heroJam").textContent = JAM_TEKS;
    $("footJam").textContent = JAM_TEKS;
    $("tahun").textContent = nowTR().y;
    $("footWa").href = waUrl("Halo " + CFG.brand + ", saya mau tanya.");
    if (!store.ok) $("savedNoteText").textContent = "Browser ini tidak mengizinkan penyimpanan, jadi data hanya tersimpan selama halaman ini terbuka.";

    loadPembeli();
    loadOrder();
    renderTabs();
    renderMenu();
    renderAreas();
    renderOngkirTable();
    renderPay();
    renderStatus();
    renderAllQty();
    bind();
    observeReveal(document);
    setInterval(renderStatus, 30000);
  }

  // Hook kecil untuk pengujian manual dari console
  window.MK_DEBUG = {
    setJam: function (hhmm) { jamOverride = hhmm ? [menit(hhmm) / 60 | 0, menit(hhmm) % 60] : null; renderStatus(); renderSummary(); return isOpen() ? "BUKA" : "TUTUP"; },
    pesan: function () { return state.lines.length ? buildMessage() : ""; },
    url: function () { return state.lines.length ? waUrl(buildMessage()) : ""; },
    state: state
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
