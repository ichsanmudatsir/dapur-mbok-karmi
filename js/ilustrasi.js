/*
 * Ilustrasi menu (tampak atas) untuk menu yang belum punya foto.
 * Dipakai otomatis kalau "foto" di config.js kosong.
 */
(function () {
  "use strict";

  function rng(seed) {
    var h = 1779033703 ^ seed.length;
    for (var i = 0; i < seed.length; i++) {
      h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }
  function f(v) { return Math.round(v * 10) / 10; }

  // Bentuk organik (blob) halus
  function blob(r, cx, cy, rx, ry, rot, jit, n) {
    n = n || 14; rot = rot || 0;
    var pts = [], c = Math.cos(rot), s = Math.sin(rot), i;
    for (i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2, k = 1 + (r() - 0.5) * 2 * jit;
      var x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
      pts.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
    var z = pts[n - 1], d = "M" + f((z[0] + pts[0][0]) / 2) + " " + f((z[1] + pts[0][1]) / 2);
    for (i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n];
      d += "Q" + f(p[0]) + " " + f(p[1]) + " " + f((p[0] + q[0]) / 2) + " " + f((p[1] + q[1]) / 2);
    }
    return d + "Z";
  }
  function big(sc, inner) { return '<g transform="translate(100 100) scale(' + sc + ') translate(-100 -100)">' + inner + '</g>'; }
  function path(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || "") + "/>"; }
  function circle(cx, cy, r, fill, extra) {
    return '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(r) + '" fill="' + fill + '"' + (extra || "") + "/>";
  }
  // titik acak di dalam lingkaran
  function scatter(r, cx, cy, rad, n, fn) {
    var out = "";
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad;
      out += fn(cx + Math.cos(a) * d, cy + Math.sin(a) * d, i);
    }
    return out;
  }

  /* ---------- wadah ---------- */
  function plate() {
    return circle(101, 104, 88, "#5b4a33", ' opacity=".07"') +
      circle(100, 100, 88, "#fff", ' stroke="#ECE5D8" stroke-width="1.5"') +
      circle(100, 100, 70, "none", ' stroke="#F2EDE4" stroke-width="2"');
  }
  function bowl(r, inner) {
    return circle(101, 104, 88, "#5b4a33", ' opacity=".08"') +
      circle(100, 100, 88, "#fff", ' stroke="#E8E0D2" stroke-width="1.5"') +
      circle(100, 100, 73, inner || "url(#kuah)") +
      circle(100, 100, 73, "none", ' stroke="#000" stroke-opacity=".06" stroke-width="3"');
  }

  /* ---------- komponen makanan ---------- */
  function rice(r, cx, cy, R) {
    var g = path(blob(r, cx + 2, cy + 3, R, R * 0.92, 0, 0.06, 16), "#5b4a33", ' opacity=".09"') + path(blob(r, cx, cy, R, R * 0.92, 0, 0.06, 16), "#FFFFFF", ' stroke="#D9D1C2" stroke-width="1.5"');
    g += path(blob(r, cx - R * 0.12, cy - R * 0.14, R * 0.62, R * 0.55, 0, 0.08, 12), "#F7F5F0");
    g += scatter(r, cx, cy, R * 0.85, Math.round(R * 1.4), function (x, y) {
      return '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="2.4" ry="1" transform="rotate(' + Math.round(r() * 180) + " " + f(x) + " " + f(y) + ')" fill="#DDD6C8"/>';
    });
    return g;
  }
  function chicken(r, cx, cy, rx, ry, rot) {
    var g = path(blob(r, cx, cy, rx, ry, rot, 0.16, 18), "#C98431");
    g += path(blob(r, cx - 2, cy - 2, rx * 0.9, ry * 0.86, rot, 0.14, 16), "#DFA046");
    g += path(blob(r, cx - rx * 0.15, cy - ry * 0.2, rx * 0.55, ry * 0.45, rot, 0.2, 12), "#E9B45E");
    g += scatter(r, cx, cy, Math.min(rx, ry) * 0.95, 26, function (x, y) {
      return circle(x, y, 0.8 + r() * 1.6, r() > 0.5 ? "#B46F24" : "#F0C46F");
    });
    return g;
  }
  function sambalTop(r, cx, cy, rad, n) {
    return scatter(r, cx, cy, rad, n || 14, function (x, y) {
      return path(blob(r, x, y, 3 + r() * 5, 2.5 + r() * 4, r() * 3, 0.3, 8), r() > 0.4 ? "#C8202F" : "#E2432C");
    }) + scatter(r, cx, cy, rad, 14, function (x, y) { return circle(x, y, 0.9, "#F6C445"); });
  }
  function bbqTop(r, cx, cy, rx, ry) {
    return path(blob(r, cx, cy, rx, ry, 0.3, 0.22, 14), "#6E2C14", ' opacity=".92"') +
      path(blob(r, cx - 4, cy - 4, rx * 0.5, ry * 0.35, 0.3, 0.3, 10), "#9A4520", ' opacity=".8"') +
      scatter(r, cx, cy, Math.min(rx, ry) * 0.9, 16, function (x, y) {
        return '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="1.6" ry=".9" fill="#F6E7C6" transform="rotate(' + Math.round(r() * 180) + " " + f(x) + " " + f(y) + ')"/>';
      });
  }
  function kejuTop(r, cx, cy, rx, ry) {
    return path(blob(r, cx, cy, rx, ry, -0.2, 0.25, 14), "#F2C14E") +
      path(blob(r, cx, cy - 2, rx * 0.8, ry * 0.75, -0.2, 0.25, 12), "#F8D772") +
      path(blob(r, cx - 5, cy - 5, rx * 0.35, ry * 0.25, 0, 0.3, 10), "#FCE9A8") +
      sambalTop(r, cx + rx * 0.35, cy + ry * 0.2, 7, 4);
  }
  function cucumber(r, cx, cy, n, ang) {
    var g = "";
    for (var i = 0; i < n; i++) {
      var x = cx + Math.cos(ang) * i * 12, y = cy + Math.sin(ang) * i * 12;
      g += circle(x, y, 10, "#4F8A35") + circle(x, y, 8.4, "#CFE6AE") + circle(x, y, 4.5, "#E4F1CF");
      g += scatter(r, x, y, 3.5, 5, function (a, b) { return circle(a, b, 0.7, "#B9D88E"); });
    }
    return g;
  }
  function lettuce(r, cx, cy) {
    return path(blob(r, cx, cy, 20, 15, 0.5, 0.3, 14), "#7DB356") +
      path(blob(r, cx + 2, cy, 13, 9, 0.5, 0.3, 12), "#9CCB6B") +
      '<path d="M' + (cx - 14) + " " + (cy + 8) + "L" + (cx + 12) + " " + (cy - 8) + '" stroke="#C9E6A4" stroke-width="1.5"/>';
  }
  function leaf(r, cx, cy, len, w, ang, col) {
    var c = Math.cos(ang), s = Math.sin(ang);
    var tip = [cx + c * len, cy + s * len];
    return path(blob(r, cx + c * len * 0.55, cy + s * len * 0.55, len * 0.5, w, ang, 0.18, 12), col) +
      '<path d="M' + f(cx) + " " + f(cy) + "L" + f(tip[0]) + " " + f(tip[1]) + '" stroke="#8DBF63" stroke-width="2.2" stroke-linecap="round"/>';
  }
  function kailan(r, cx, cy, sc) {
    sc = sc || 1;
    var g = "", cols = ["#2D6A34", "#3A7E3E", "#2F7438", "#44884A", "#336F38"];
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2 + (r() - 0.5) * 0.4;
      g += leaf(r, cx + Math.cos(a) * 3 * sc, cy + Math.sin(a) * 3 * sc, (24 + r() * 8) * sc, 10 * sc, a, cols[i % cols.length]);
    }
    g += scatter(r, cx, cy, 16 * sc, 6, function (x, y) { return circle(x, y, 1.6, "#E9D9A6"); });
    return g;
  }
  function atiAmpela(r, cx, cy, sc) {
    sc = sc || 1;
    return scatter(r, cx, cy, 16 * sc, 6, function (x, y, i) {
      var col = i % 2 ? "#6B321E" : "#82422A";
      return path(blob(r, x, y, (7 + r() * 4) * sc, (5 + r() * 3) * sc, r() * 3, 0.25, 10), col) +
        path(blob(r, x - 2, y - 2, 3 * sc, 2 * sc, 0, 0.3, 8), "#A15A3A", ' opacity=".8"');
    });
  }
  function chili(r, cx, cy, rad, n, col) {
    return scatter(r, cx, cy, rad, n, function (x, y) {
      return circle(x, y, 2.8 + r(), "none", ' stroke="' + (col || "#D3261E") + '" stroke-width="1.8"');
    });
  }
  function kerupuk(r, cx, cy, rad, n) {
    return scatter(r, cx, cy, rad, n, function (x, y) {
      return path(blob(r, x, y, 8 + r() * 5, 5 + r() * 3, r() * 3, 0.35, 10), "#F2D9A2", ' stroke="#DDBD7C" stroke-width=".8"');
    });
  }
  function egg(r, cx, cy) {
    return path(blob(r, cx, cy, 15, 11, 0.4, 0.3, 12), "#FFFDF6") +
      path(blob(r, cx + 2, cy, 6, 5, 0, 0.3, 8), "#F6B42B");
  }
  function eggHalf(cx, cy, rr) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rr + '" ry="' + rr * 0.78 + '" fill="#FFFFFF" stroke="#EDE6D6"/>' +
      circle(cx, cy, rr * 0.48, "#F4B42E") + circle(cx - 1.5, cy - 1.5, rr * 0.2, "#F9CF66");
  }
  function greens(r, cx, cy, rad, n) {
    var g = "";
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad;
      g += leaf(r, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 16, 6, r() * 6.28, r() > 0.5 ? "#3F8A3F" : "#2F7436");
    }
    return g;
  }
  function seblakBase(r, extra) {
    return bowl(r) + kerupuk(r, 100, 100, 54, 20) + (extra || "") + egg(r, 112, 86) +
      greens(r, 84, 118, 16, 3) + chili(r, 100, 100, 55, 9);
  }

  /* ---------- minuman (gelas tampak atas) ---------- */
  function glass(liquid, inner) {
    return circle(102, 105, 68, "#5b4a33", ' opacity=".08"') +
      circle(100, 100, 68, "#F4F8F9", ' stroke="#DCE6E9" stroke-width="2"') +
      circle(100, 100, 60, liquid) +
      (inner || "") +
      '<path d="M58 78 A48 48 0 0 1 92 50" stroke="#fff" stroke-opacity=".75" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      circle(100, 100, 60, "none", ' stroke="#fff" stroke-opacity=".55" stroke-width="3"');
  }
  function ice(r, n) {
    var g = "";
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.28 + r() * 0.6, d = 14 + r() * 20;
      var x = 100 + Math.cos(a) * d, y = 100 + Math.sin(a) * d;
      g += '<rect x="' + f(x - 11) + '" y="' + f(y - 11) + '" width="22" height="22" rx="5" fill="#fff" fill-opacity=".38" stroke="#fff" stroke-opacity=".75" stroke-width="1.5" transform="rotate(' + Math.round(r() * 90) + " " + f(x) + " " + f(y) + ')"/>';
    }
    return g;
  }
  function citrus(cx, cy, rr, peel, flesh) {
    var g = circle(cx, cy, rr, peel) + circle(cx, cy, rr - 2.5, "#FFF6D8") + circle(cx, cy, rr - 4, flesh);
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * 6.28;
      g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f(cx + Math.cos(a) * (rr - 4)) + '" y2="' + f(cy + Math.sin(a) * (rr - 4)) + '" stroke="#FFF6D8" stroke-width="1.3"/>';
    }
    return g + circle(cx, cy, 2, "#FFF6D8");
  }
  function straw(cx, cy) {
    return circle(cx, cy, 6, "#fff", ' stroke="#C8202F" stroke-width="3"');
  }

  var defs =
    '<defs><radialGradient id="kuah" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#EE7A3B"/><stop offset="1" stop-color="#C33E1C"/></radialGradient>' +
    '<radialGradient id="kacang" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#B8763A"/><stop offset="1" stop-color="#8C511F"/></radialGradient></defs>';

  var dishes = {
    "gepuk-komplit": function (r) {
      return plate() + big(1.3, rice(r, 82, 76, 24) + kailan(r, 130, 84, 0.7) + atiAmpela(r, 66, 112, 0.7) +
        chicken(r, 110, 122, 32, 21, 0.15) + sambalTop(r, 110, 120, 17, 10));
    },
    "geprek-bbq": function (r) {
      return plate() + big(1.3, rice(r, 82, 80, 23) + cucumber(r, 128, 70, 3, 1.6) + chicken(r, 102, 120, 35, 23, -0.2) + bbqTop(r, 102, 118, 26, 16));
    },
    "geprek-keju": function (r) {
      return plate() + big(1.3, rice(r, 82, 80, 23) + cucumber(r, 128, 70, 3, 1.6) + chicken(r, 102, 120, 35, 23, -0.2) + kejuTop(r, 102, 118, 26, 17));
    },
    "siomay": function (r) {
      var g = plate();
      var pos = [[72, 72], [100, 64], [128, 74], [70, 102]];
      pos.forEach(function (p) {
        g += circle(p[0], p[1], 14, "#E9D4AC", ' stroke="#CFB585" stroke-width="1.2"') + circle(p[0], p[1], 6, "#F1C79C") + circle(p[0] - 2, p[1] - 2, 2.5, "#F8DDBE");
      });
      g += path(blob(r, 132, 106, 18, 13, 0.5, 0.15, 12), "#CFE3A3", ' stroke="#A9C77A" stroke-width="1"') +
        '<path d="M120 100 Q132 96 144 104 M122 108 Q134 104 145 112" stroke="#A9C77A" stroke-width="1.4" fill="none"/>';
      g += path(blob(r, 82, 134, 15, 10, 0.2, 0.12, 12), "#F2D27E", ' stroke="#DDB65A" stroke-width="1"');
      g += eggHalf(118, 136, 14);
      g += '<path d="M56 92 C80 84 96 118 120 96 S150 88 150 118 M68 126 C88 112 104 146 128 124" stroke="#8B4E1E" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>';
      g += '<path d="M62 80 C86 96 110 70 138 90" stroke="#3B2314" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".7"/>';
      g += citrus(146, 146, 9, "#5E9E35", "#B8DB7A");
      return g;
    },
    "seblak-original": function (r) { return seblakBase(r); },
    "seblak-aci": function (r) {
      return seblakBase(r, scatter(r, 100, 100, 44, 10, function (x, y) {
        return circle(x, y, 5.5 + r() * 2, "#F6F0E3", ' stroke="#E0D3BB" stroke-width="1"');
      }));
    },
    "seblak-tulang": function (r) {
      return seblakBase(r, scatter(r, 100, 100, 40, 4, function (x, y) {
        var a = r() * 180;
        return '<g transform="rotate(' + Math.round(a) + " " + f(x) + " " + f(y) + ')">' +
          '<rect x="' + f(x - 14) + '" y="' + f(y - 3.5) + '" width="28" height="7" rx="3.5" fill="#EBD9BA"/>' +
          circle(x - 14, y - 3, 4, "#EBD9BA") + circle(x - 14, y + 3, 4, "#EBD9BA") +
          circle(x + 14, y - 3, 4, "#EBD9BA") + circle(x + 14, y + 3, 4, "#EBD9BA") +
          path(blob(r, x, y, 9, 6, 0, 0.3, 10), "#A8643A") + "</g>";
      }));
    },
    "seblak-spesial": function (r) {
      return seblakBase(r,
        scatter(r, 100, 100, 46, 6, function (x, y) { return circle(x, y, 7, "#C2543B") + circle(x, y, 5, "#D9785C"); }) +
        scatter(r, 100, 100, 46, 5, function (x, y) { return circle(x, y, 7.5, "#B59B7E") + circle(x - 2, y - 2, 2.5, "#CDB79C"); }) +
        scatter(r, 100, 100, 40, 6, function (x, y) { return '<path d="M' + f(x - 5) + " " + f(y) + ' a5 5 0 0 1 10 0" fill="none" stroke="#F3DA93" stroke-width="3.5"/>'; }));
    },
    "oseng-jamur": function (r) {
      var g = plate();
      g += scatter(r, 100, 100, 44, 15, function (x, y) {
        var a = r() * 360;
        return '<g transform="rotate(' + Math.round(a) + " " + f(x) + " " + f(y) + ')">' +
          path(blob(r, x, y, 20, 13, 0, 0.15, 12), "#CDB591", ' stroke="#A88B62" stroke-width="1"') +
          '<path d="M' + f(x - 10) + " " + f(y) + "L" + f(x + 10) + " " + f(y) + "M" + f(x - 8) + " " + f(y - 5) + "L" + f(x + 8) + " " + f(y + 5) + '" stroke="#A88B62" stroke-width=".8"/></g>';
      });
      g += chili(r, 100, 100, 46, 8) + chili(r, 100, 100, 44, 5, "#4C9A3A");
      g += scatter(r, 100, 100, 40, 10, function (x, y) { return circle(x, y, 1.8, "#F5EBD3"); });
      return g;
    },
    "capcay": function (r) {
      var g = plate() + circle(100, 100, 56, "#F1E4C0", ' opacity=".55"');
      g += scatter(r, 100, 100, 44, 6, function (x, y) { return path(blob(r, x, y, 13, 9, r() * 3, 0.3, 10), "#D3E6A9"); });
      g += scatter(r, 100, 100, 42, 5, function (x, y) {
        return circle(x, y, 7, "#F4EBD3") + circle(x + 5, y + 3, 5, "#EFE3C5") + circle(x - 4, y + 4, 4.5, "#F7F0DC");
      });
      g += scatter(r, 100, 100, 44, 6, function (x, y) {
        return circle(x, y, 6.5, "#3E7D3A") + circle(x + 5, y - 3, 5, "#4E9346") + circle(x - 4, y - 4, 4.5, "#356F33");
      });
      g += scatter(r, 100, 100, 46, 9, function (x, y) { return circle(x, y, 6, "#EB842A") + circle(x, y, 3.5, "#F6A65B"); });
      g += scatter(r, 100, 100, 40, 4, function (x, y) { return circle(x, y, 6.5, "#E4D2B6", ' stroke="#CDB58F"'); });
      return g;
    },
    "kailan-goreng": function (r) { return plate() + big(1.25, kailan(r, 100, 104, 1.35)); },
    "ati-ampela": function (r) { return plate() + big(1.2, lettuce(r, 128, 128) + atiAmpela(r, 98, 98, 1.9)); },
    "nasi-putih": function (r) { return plate() + rice(r, 100, 100, 54); },
    "sambal": function (r) {
      var g = plate() + circle(100, 100, 40, "#fff", ' stroke="#E3DACB" stroke-width="2"') + circle(100, 100, 31, "#B8241B");
      g += scatter(r, 100, 100, 26, 18, function (x, y) { return path(blob(r, x, y, 4, 3, r() * 3, 0.4, 8), r() > 0.5 ? "#D6352A" : "#9E1D16"); });
      g += scatter(r, 100, 100, 26, 22, function (x, y) { return circle(x, y, 1, "#F3C547"); });
      g += '<path d="M138 140 q14 -6 22 -26" stroke="#C8202F" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M160 114 l4 -6" stroke="#4C8A2E" stroke-width="3" stroke-linecap="round"/>';
      g += '<path d="M50 148 q16 6 30 -2" stroke="#D93A2B" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M80 146 l6 -2" stroke="#4C8A2E" stroke-width="3" stroke-linecap="round"/>';
      return g;
    },
    "es-teh": function (r) { return glass("#B0621F", ice(r, 5)); },
    "teh-hangat": function () {
      return circle(101, 104, 88, "#5b4a33", ' opacity=".07"') + circle(100, 100, 88, "#fff", ' stroke="#ECE5D8" stroke-width="1.5"') +
        glass("#8E3F12", circle(100, 100, 50, "#A24D16", ' opacity=".6"')) +
        '<path d="M86 92 q-8 -10 0 -20 t0 -20 M104 96 q-8 -10 0 -20 t0 -20 M120 92 q-8 -10 0 -20 t0 -20" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>';
    },
    "lemon-tea": function (r) { return glass("#D49A2E", ice(r, 4) + citrus(112, 92, 19, "#E9C53A", "#F8E37A")); },
    "pop-ice": function (r) {
      var g = circle(100, 100, 58, "#8A5434");
      g += scatter(r, 100, 100, 52, 40, function (x, y) { return circle(x, y, 1.2 + r() * 1.5, r() > 0.5 ? "#A16A47" : "#74432A"); });
      g += '<path d="M70 96 C80 70 122 70 128 96 S100 132 84 112 S100 84 112 98" stroke="#4A2614" stroke-width="4" fill="none" stroke-linecap="round"/>';
      return glass("#8A5434", g + straw(128, 78));
    },
    "tea-jus": function (r) {
      return glass("#E0A83C", ice(r, 4) +
        '<path d="M96 76 a26 26 0 1 0 30 30 a20 20 0 1 1 -30 -30z" fill="#F5F1CF" stroke="#7DB043" stroke-width="3"/>' +
        circle(118, 98, 2, "#5A3A1E") + circle(112, 108, 2, "#5A3A1E"));
    },
    "nutrisari": function (r) { return glass("#F28C1E", ice(r, 4) + citrus(110, 92, 19, "#EE7F15", "#F9AE45") + straw(76, 120)); },
    "su": function () {
      return glass("#E6F3F8", circle(100, 100, 44, "#D6EBF3") + circle(100, 100, 28, "#E9F5FA") +
        '<path d="M120 70 A36 36 0 0 1 134 108" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>');
    }
  };

  // Ilustrasi umum bila id belum terdaftar
  var umum = {
    ayam: function (r) { return plate() + rice(r, 76, 74, 30) + chicken(r, 104, 124, 46, 30, -0.2) + sambalTop(r, 104, 122, 24, 10); },
    seblak: function (r) { return seblakBase(r); },
    sayur: function (r) { return plate() + kailan(r, 100, 104, 1.2); },
    minuman: function (r) { return glass("#D49A2E", ice(r, 4)); }
  };

  window.MK_ILUSTRASI = function (id, kategori, label) {
    var fn = dishes[id] || umum[kategori] || umum.ayam;
    var r = rng(id);
    return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
      (label || "Ilustrasi menu") + '"><rect width="200" height="200" fill="#fff"/>' + defs + fn(r) + "</svg>";
  };
})();
