// Evin odaları ve eşyaları. three.js ve DOM kullanmaz: tarayıcı da ışık hesabı da (arac/pisir.js) aynı geometriyi üretir.
// Burada bir köşe bile değişirse ışık yeniden hesaplanmalı: node arac/pisir.js
// Birim metre. Oda: x soldan sağa 0..en, y yukarı, z=0 cam cephe, z=-DERIN arka duvar.
const MODEL = (() => {
  const DERIN = 5.2, TAVAN = 2.7, PI = Math.PI;
  const SICAK = [1, .66, .36], ILIK = [1, .76, .5];

  // renk: doğrusal yansıtma. pur: pürüzlülük. doku: sahne.js'teki doku adı. yay: lambayla birlikte parlayan yüzey.
  const MALZEME = {
    siva: { renk: [.70, .67, .62], pur: .95, doku: "siva" }, kil: { renk: [.46, .31, .21], pur: .95, doku: "siva" }, ada: { renk: [.23, .27, .20], pur: .95, doku: "siva" },
    tavan: { renk: [.44, .27, .145], pur: .6, doku: "cita" }, lata: { renk: [.21, .115, .06], pur: .55, doku: "lata" },
    parke: { renk: [.40, .255, .145], pur: .32, doku: "parke" }, tas: { renk: [.47, .43, .37], pur: .22, doku: "tas" },
    ceviz: { renk: [.20, .11, .06], pur: .4, doku: "damar" }, mese: { renk: [.46, .31, .185], pur: .5, doku: "damar" },
    grafit: { renk: [.05, .056, .058], pur: .55 }, siyah: { renk: [.02, .02, .022], pur: .35 }, mermer: { renk: [.70, .68, .64], pur: .12, doku: "mermer" },
    keten: { renk: [.50, .45, .38], pur: 1, doku: "kumas" }, bukle: { renk: [.66, .61, .53], pur: 1, doku: "kumas" }, duman: { renk: [.13, .14, .15], pur: 1, doku: "kumas" },
    kiremit: { renk: [.44, .135, .05], pur: 1, doku: "kumas" }, yosun: { renk: [.13, .155, .08], pur: 1, doku: "kumas" }, hardal: { renk: [.50, .29, .07], pur: 1, doku: "kumas" },
    nevresim: { renk: [.74, .72, .68], pur: 1, doku: "kumas" }, hali: { renk: [.52, .47, .40], pur: 1, doku: "hali" }, halikoyu: { renk: [.16, .17, .18], pur: 1, doku: "hali" },
    seramik: { renk: [.76, .75, .72], pur: .14 }, comlek: { renk: [.30, .24, .19], pur: .85, doku: "siva" }, karacam: { renk: [.012, .013, .016], pur: .04 },
    pirinc: { renk: [.55, .36, .15], pur: .25, metal: 1 }, celik: { renk: [.46, .47, .48], pur: .25, metal: 1 }, ayna: { renk: [.75, .77, .78], pur: .02, metal: 1 },
    yaprak: { renk: [.055, .10, .035], pur: .45 }, zeytin: { renk: [.13, .16, .10], pur: .6 }, govde: { renk: [.13, .09, .06], pur: .9 }, toprak: { renk: [.04, .03, .02], pur: 1 },
    beton: { renk: [.33, .32, .30], pur: .85, doku: "beton" }, cini: { renk: [.25, .34, .32], pur: .26, doku: "cini" }, limon: { renk: [.72, .50, .05], pur: .5 },
    kitapA: { renk: [.60, .55, .46], pur: .9 }, kitapB: { renk: [.10, .14, .17], pur: .9 }, kitapC: { renk: [.36, .12, .06], pur: .9 }, kitapD: { renk: [.22, .24, .17], pur: .9 }, kitapE: { renk: [.48, .33, .15], pur: .9 },
    tuval: { renk: [.66, .60, .50], pur: 1, doku: "kumas" }, tuvalA: { renk: [.45, .15, .07], pur: 1 }, tuvalB: { renk: [.07, .10, .13], pur: 1 },
    cephe: { renk: [.60, .585, .55], pur: .85, doku: "siva" }, deck: { renk: [.27, .17, .10], pur: .6, doku: "deck" },
    opal: { yay: 5, renk: [.8, .8, .8] }, abajur: { yay: 1.7, renk: [.8, .75, .65] }, ampul: { yay: 9, renk: [.8, .8, .8] }, led: { yay: 6, renk: [.8, .8, .8] }, alev: { yay: 4, renk: [.8, .8, .8] },
  };

  // --- Geometri ---
  let M, KAP, BIC, ISIK, rast;
  const tohumla = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const arasi = (a, b) => a + (b - a) * rast();
  const carp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const cik = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const birim = a => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0]; };
  const sikis = (x, a, b) => Math.min(b, Math.max(a, x));

  // Yerel eksen: içerideki her şey (x,y,z)'ye taşınır, sırayla y, x, z ekseninde döner
  function yer(x, y, z, fn, ry = 0, rx = 0, rz = 0) {
    const e = M, b = BIC, [cy, sy, cx, sx, cz, sz] = [Math.cos(ry), Math.sin(ry), Math.cos(rx), Math.sin(rx), Math.cos(rz), Math.sin(rz)];
    const r = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx];
    const sat = i => [e[i] * r[0] + e[i + 1] * r[3] + e[i + 2] * r[6], e[i] * r[1] + e[i + 1] * r[4] + e[i + 2] * r[7], e[i] * r[2] + e[i + 1] * r[5] + e[i + 2] * r[8], e[i] * x + e[i + 1] * y + e[i + 2] * z + e[i + 3]];
    M = [...sat(0), ...sat(4), ...sat(8)]; BIC = null;
    fn(); M = e; BIC = b;
  }
  const dunya = ([x, y, z]) => [M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]];
  const dunyaYon = ([x, y, z]) => [M[0] * x + M[1] * y + M[2] * z, M[4] * x + M[5] * y + M[6] * z, M[8] * x + M[9] * y + M[10] * z];
  // Biçim bozma: bükme, kabartma. Normaller de birlikte dönüşür.
  const bicim = (f, fn) => { const b = BIC; BIC = f; fn(); BIC = b; };

  function kose(k, x, y, z, nx, ny, nz, s, t) {
    if (BIC) {
      const h = .002, p = BIC(x, y, z), a = cik(BIC(x + h, y, z), p), b = cik(BIC(x, y + h, z), p), c = cik(BIC(x, y, z + h), p), A = carp(b, c), B = carp(c, a), C = carp(a, b);
      if (a[0] * A[0] + a[1] * A[1] + a[2] * A[2] <= 0) throw new Error("bükme parçayı ters yüz ediyor");
      [nx, ny, nz] = birim([nx * A[0] + ny * B[0] + nz * C[0], nx * A[1] + ny * B[1] + nz * C[1], nx * A[2] + ny * B[2] + nz * C[2]]);
      [x, y, z] = p;
    }
    k.p.push(...dunya([x, y, z])); k.n.push(...birim(dunyaYon([nx, ny, nz]))); k.u.push(s, t);
  }
  // f(i, j) → [x,y,z, nx,ny,nz, u,v]. Üçgen yönü i×j; normal ters taraftaysa ters=true
  function izgara(mal, ni, nj, f, ters) {
    const k = KAP[mal] ??= { p: [], n: [], u: [], i: [] }, t = k.p.length / 3;
    for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) kose(k, ...f(i, j));
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) {
      const a = t + j * (ni + 1) + i, b = a + 1, c = a + ni + 1, e = c + 1;
      ters ? k.i.push(a, c, b, b, c, e) : k.i.push(a, b, c, b, e, c);
    }
  }
  function levha(mal, o, u, v, adim = .1) {
    const lu = Math.hypot(...u), lv = Math.hypot(...v), nu = Math.max(1, Math.round(lu / adim)), nv = Math.max(1, Math.round(lv / adim)), n = birim(carp(u, v));
    izgara(mal, nu, nv, (i, j) => { const a = i / nu, b = j / nv; return [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b, ...n, a * lu, b * lv]; });
  }
  function yuzey(mal, nu, nv, f, ters = false, olcek = 1) {
    const h = 1e-3;
    izgara(mal, nu, nv, (i, j) => {
      const u = i / nu, v = j / nv, n = birim(carp(cik(f(Math.min(1, u + h), v), f(Math.max(0, u - h), v)), cik(f(u, Math.min(1, v + h)), f(u, Math.max(0, v - h)))));
      return [...f(u, v), ...(ters ? n.map(a => -a) : n), u * olcek, v * olcek];
    }, ters);
  }
  const esit = (L, adim) => { const n = Math.max(1, Math.round(L / adim)); return Array.from({ length: n + 1 }, (_, i) => -L / 2 + L * i / n); };
  // Tabanı y=0'da, x ve z'de ortalı kutu. r: köşe yuvarlaklığı. don: ahşap damarını çevirir.
  function kutu(mal, w, h, d, { r = 0, adim = .16, don = false } = {}) {
    r = Math.min(r, w / 2.02, h / 2.02, d / 2.02);
    const ek = L => { if (!r) return esit(L, adim); const n = r > .03 ? 3 : 2, a = Array.from({ length: n }, (_, i) => r * (1 - Math.tan(PI / 4 * (1 - i / n)))); return [...a.map(q => -L / 2 + q), ...esit(L - 2 * r, adim), ...a.map(q => L / 2 - q).reverse()]; };
    const X = ek(w), Y = ek(h), Z = ek(d), I = [w / 2 - r, h / 2 - r, d / 2 - r];
    const yuz = (A, B, f, n) => izgara(mal, A.length - 1, B.length - 1, (i, j) => {
      const p = f(A[i], B[j]); let nn = n, q = p;
      if (r) { const c = p.map((a, e) => sikis(a, -I[e], I[e])); nn = birim(cik(p, c)); q = c.map((a, e) => a + nn[e] * r); }
      return [q[0], q[1] + h / 2, q[2], ...nn, ...(don ? [B[j], A[i]] : [A[i], B[j]])];
    });
    yuz(X, Y, (a, b) => [a, b, d / 2], [0, 0, 1]); yuz(X, Y, (a, b) => [-a, b, -d / 2], [0, 0, -1]);
    yuz(Z, Y, (a, b) => [w / 2, b, -a], [1, 0, 0]); yuz(Z, Y, (a, b) => [-w / 2, b, a], [-1, 0, 0]);
    yuz(X, Z, (a, b) => [a, h / 2, -b], [0, 1, 0]); yuz(X, Z, (a, b) => [a, -h / 2, b], [0, -1, 0]);
  }
  // Torna: profil [yarıçap, y] alttan üste. duz: keskin kenar
  function torna(mal, prof, { kes = 28, duz = false, ters = false } = {}) {
    const nor = prof.slice(1).map((p, i) => birim([p[1] - prof[i][1], prof[i][0] - p[0], 0]));
    const hal = (a, b, na, nb) => izgara(mal, kes, 1, (i, j) => { const t = 2 * PI * i / kes, p = j ? b : a, n = j ? nb : na, s = ters ? -1 : 1; return [p[0] * Math.sin(t), p[1], p[0] * Math.cos(t), s * n[0] * Math.sin(t), s * n[1], s * n[0] * Math.cos(t), i / kes, p[1]]; }, ters);
    for (let i = 0; i < prof.length - 1; i++) {
      const o = k => duz || !nor[k] ? nor[i] : birim([nor[i][0] + nor[k][0], nor[i][1] + nor[k][1], 0]);
      hal(prof[i], prof[i + 1], o(i - 1), o(i + 1));
    }
  }
  const silindir = (mal, r1, r2, h, kes = 20) => torna(mal, [[0, 0], [r1, 0], [r2, h], [0, h]], { kes, duz: true });
  const kure = (mal, r, kes = 20) => torna(mal, Array.from({ length: kes / 2 + 1 }, (_, i) => { const a = PI * i / (kes / 2); return [r * Math.sin(a) + 1e-5, r - r * Math.cos(a)]; }), { kes });
  // Elips ya da yuvarlak köşeli tabla. us=2 elips, büyüdükçe dikdörtgene yaklaşır
  function tabla(mal, w, d, h, { us = 2, kes = 44, halka = 5 } = {}) {
    const c = (t, s = 1) => { const a = Math.sin(t), b = Math.cos(t), e = 2 / us; return [Math.sign(a) * Math.abs(a) ** e * w / 2 * s, Math.sign(b) * Math.abs(b) ** e * d / 2 * s]; }, T = i => 2 * PI * i / kes;
    izgara(mal, kes, halka, (i, j) => { const [x, z] = c(T(i), 1 - j / halka); return [x, h, z, 0, 1, 0, x, z]; });
    izgara(mal, kes, 1, (i, j) => { const [x, z] = c(T(i), j); return [x, 0, z, 0, -1, 0, x, z]; });
    izgara(mal, kes, 1, (i, j) => { const [x, z] = c(T(i)), a = c(T(i) - .01), b = c(T(i) + .01), n = birim([a[1] - b[1], 0, b[0] - a[0]]); return [x, j * h, z, n[0], 0, n[2], i / kes * (w + d), j * h]; });
  }
  function boru(mal, nok, r, kes = 7) {
    let y = Math.abs(birim(cik(nok[1], nok[0]))[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    const cer = nok.map((p, i) => { const t = birim(cik(nok[Math.min(nok.length - 1, i + 1)], nok[Math.max(0, i - 1)])), a = birim(carp(t, y)); y = carp(a, t); return [a, y]; });
    izgara(mal, kes, nok.length - 1, (i, j) => {
      const t = 2 * PI * i / kes, [a, b] = cer[j], n = a.map((q, e) => q * Math.cos(t) + b[e] * Math.sin(t)), R = Array.isArray(r) ? r[j] : r, p = nok[j];
      return [p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R, ...n, i / kes, j * .1];
    }, true);
  }
  const egri = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const kirisik = (x, y, z) => .5 * Math.sin(9 * x + 4 * z + 2 * y) + .3 * Math.sin(17 * z - 11 * x + 1.7) + .2 * Math.sin(31 * x + 23 * y + 5 * z);
  // Minder: ortası kabarık, hafif kırışık
  const minder = (mal, w, h, d, k = .025, r = .06) => bicim((x, y, z) => { const e = (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2); return [x, y + (y / h) * (k * Math.max(0, e) + .006 * kirisik(x, y, z)), z]; }, () => kutu(mal, w, h, d, { r, adim: .085 }));

  // --- Işık kaynakları (hesap için). Görünen parlak yüzeyleri ayrıca modellenir. ---
  const renkle = (r, g) => r.map(a => a * g);
  const lambaKure = (y, r, guc, renk = SICAK) => ISIK.push({ t: "k", p: dunya([0, y, 0]), r, L: renkle(renk, guc) });
  const lambaLevha = (o, u, v, guc, renk = ILIK) => { const U = dunyaYon(u), V = dunyaYon(v), n = carp(U, V), a = Math.hypot(...n); ISIK.push({ t: "l", p: dunya(o), u: U, v: V, n: birim(n), alan: a, L: renkle(renk, guc) }); };
  const lambaSpot = (p, d, dis, ic, guc, renk = ILIK) => ISIK.push({ t: "s", p: dunya(p), d: birim(dunyaYon(d)), dis: Math.cos(dis * PI / 180), ic: Math.cos(ic * PI / 180), I: renkle(renk, guc) });
  // Tavan spotu: siyah halka, parlak göbek
  const spot = (x, z, guc = 13, dis = 38, d = [0, -1, 0]) => yer(x, TAVAN - .012, z, () => { torna("siyah", [[.034, .012], [.045, 0], [.052, .012]], { kes: 18, duz: true }); yer(0, .004, 0, () => torna("ampul", [[0, 0], [.034, 0]], { kes: 14, duz: true })); lambaSpot([0, -.01, 0], d, dis, dis * .45, guc); });
  // Gizli LED: tavanla duvar arasındaki boşluktan duvarı yıkar
  const gizliLed = (x0, x1, z = -DERIN + .07, y = TAVAN - .004, guc = 26) => { levha("led", [x0, y, z], [x1 - x0, 0, 0], [0, 0, .025], .5); for (let i = 0, n = Math.ceil((x1 - x0) / 1.2), g = (x1 - x0) / n; i < n; i++) lambaLevha([x0 + i * g, y - .004, z], [g, 0, 0], [0, 0, .025], guc); };

  // --- Eşyalar: tabanı y=0, ön yüzü +z ---
  const ayak = (x, z, h, r = .012, mal = "siyah", ax = 0, az = 0) => boru(mal, [[x + ax, 0, z + az], [x, h, z]], r, 6);
  function yastik(mal, w, h, t) {
    for (const s of [1, -1]) yuzey(mal, 12, 12, (u, v) => { const a = 2 * u - 1, b = 2 * v - 1, f = Math.max(0, (1 - a ** 4) * (1 - b ** 4)); return [w / 2 * a * (1 - .08 * (1 - b * b)), h / 2 + h / 2 * b * (1 - .08 * (1 - a * a)), s * t / 2 * f ** .5 * (1 + .1 * kirisik(a, b, s))]; }, s < 0, w);
  }
  function kanepe(L, mal, yastiklar) {
    const kol = .19, ic = L - 2 * kol, n = Math.max(2, Math.round(ic / .88)), g = ic / n;
    for (const a of [-1, 1]) for (const b of [-1, 1]) ayak(a * (L / 2 - .12), b * .36, .12, .014);
    yer(0, .11, 0, () => kutu(mal, L - .03, .2, .9, { r: .04, adim: .12 }));
    yer(0, .11, -.37, () => kutu(mal, L, .66, .19, { r: .08, adim: .11 }));
    for (const s of [-1, 1]) yer(s * (L / 2 - kol / 2), .1, 0, () => minder(mal, kol, .5, .93, .01, .075));
    for (let i = 0; i < n; i++) {
      const x = -ic / 2 + g * (i + .5);
      yer(x, .3, .08, () => minder(mal, g - .008, .19, .76, .03));
      yer(x, .46, -.19, () => minder(mal, g - .02, .45, .19, .012, .08), 0, -.2);
    }
    yastiklar.forEach(([x, m, b, d]) => yer(x, .5, -.04, () => yastik(m, b, b * .94, .17), d, -.32));
  }
  function berjer(mal) {
    const R = .37;
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; ayak(.26 * Math.sin(a), .26 * Math.cos(a), .16, .011, "siyah", .05 * Math.sin(a), .05 * Math.cos(a)); }
    yer(0, .15, 0, () => torna(mal, [[0, 0], [.30, 0], [.345, .03], [.36, .1], [.355, .2], [.32, .245], [.2, .262], [0, .265]], { kes: 32 }));
    bicim((x, y, z) => { const a = x / R, e = .9 + .1 * Math.cos(a), yy = y * (.62 + .38 * Math.cos(a / 1.25) ** 2); return [(R - z) * Math.sin(a), .16 + yy * e, -(R - z) * Math.cos(a)]; }, () => kutu(mal, 1.62, .62, .1, { r: .048, adim: .09 }));
  }
  function sandalye(mal = "keten", iskelet = "siyah") {
    for (const a of [-1, 1]) { ayak(a * .19, .18, .44, .011, iskelet, a * .02, .02); ayak(a * .19, -.18, .44, .011, iskelet, a * .02, -.03); }
    yer(0, .43, 0, () => minder(mal, .46, .055, .44, .01, .025));
    bicim((x, y, z) => { const a = x / .34; return [(.34 - z) * Math.sin(a), y + .56, -(.34 - z) * Math.cos(a) + .13 - y * .18]; }, () => kutu(mal, .56, .26, .03, { r: .014, adim: .07 }));
    for (const a of [-1, 1]) boru(iskelet, [[a * .19, .44, -.18], [a * .2, .62, -.205], [a * .19, .74, -.235]], .009, 6);
  }
  function kitaplar(L, h, d) {
    const m = ["kitapA", "kitapB", "kitapC", "kitapD", "kitapE", "kitapA", "kitapB"];
    for (let x = -L / 2 + .01; ;) { const e = arasi(.016, .042); if (x + e > L / 2) break; const b = h * arasi(.68, .97); yer(x + e / 2, 0, 0, () => kutu(m[Math.floor(rast() * m.length)], e - .0015, b, d * arasi(.78, 1), { adim: .3 }), 0, 0, 0); x += e; }
  }
  const saksi = (r, h, mal = "comlek") => { torna(mal, [[0, 0], [r * .7, 0], [r * .82, h * .3], [r, h * .85], [r * .98, h], [r * .9, h], [r * .88, h * .9]], { kes: 26 }); yer(0, h * .86, 0, () => torna("toprak", [[r * .9, 0], [0, .01]], { kes: 18, duz: true })); };
  function yaprak(mal, b, e, kiv, nu = 2, nv = 6) { // ucu +z'ye bakan, sarkan yaprak
    const f = (u, v) => { const g = e / 2 * Math.sin(PI * v ** .75) * (1 - .25 * v), a = 2 * u - 1; return [g * a, -kiv * b * v * v + .16 * g * Math.abs(a), b * v * (1 - .18 * v)]; };
    yuzey(mal, nu, nv, f, true); yer(0, -.0015, 0, () => yuzey(mal, nu, nv, f, false));
  }
  function buyukYaprakli(boy = 1.7) { // starliçe
    saksi(.21, .4);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + arasi(-.2, .2), y = boy * arasi(.55, 1), s = arasi(.10, .27), u = [s * Math.sin(a), y, s * Math.cos(a)];
      boru("yaprak", egri(6, t => [u[0] * t * t, .34 + (y - .34) * t, u[2] * t * t]), .008, 5);
      yer(...u, () => yaprak("yaprak", arasi(.40, .54), arasi(.16, .23), arasi(.35, .7), 2, 7), a, -arasi(.5, .95));
    }
  }
  function zeytin(boy = 1.9) {
    saksi(.23, .42, "beton");
    const uc = []; const dal = (p, y, L, r, k) => {
      const s = birim([y[0] + arasi(-.25, .25), y[1] + .12, y[2] + arasi(-.25, .25)]), q = p.map((a, i) => a + s[i] * L);
      boru("govde", egri(4, t => p.map((a, i) => a + (q[i] - a) * t + (i === 1 ? 0 : .03 * Math.sin(t * PI) * (i - 1)))), egri(4, t => r * (1 - .3 * t)), 6);
      if (k > 1) uc.push([p, q]); if (k < 4) for (let i = 0; i < (k ? 3 : 4); i++) { const a = arasi(0, 2 * PI), e = arasi(.35, .75); dal(q, birim([s[0] + e * Math.sin(a), s[1] + .1, s[2] + e * Math.cos(a)]), L * arasi(.5, .66), r * .6, k + 1); }
    };
    dal([0, .36, 0], [.06, 1, .02], boy * .42, .022, 0);
    for (const [p, q] of uc) for (let i = 0; i < 3; i++) { const t = rast(); yer(...p.map((a, e) => a + (q[e] - a) * t), () => yaprak("zeytin", arasi(.06, .1), .022, .2, 1, 2), arasi(0, 6.3), arasi(-1.1, .5)); }
  }
  // Lambalar
  const sarkit = (tavan, y, fn) => { boru("siyah", [[0, y, 0], [0, tavan, 0]], .0035, 5); yer(0, tavan - .025, 0, () => silindir("siyah", .05, .05, .025, 16)); yer(0, y, 0, fn); };
  const kureLamba = (r, guc) => { yer(0, -2 * r, 0, () => { kure("opal", r, 22); lambaKure(r, r, guc); }); yer(0, -.012, 0, () => silindir("pirinc", .022, .022, .03, 12)); };
  function masaLambasi(guc = 9, govde = "comlek") {
    torna(govde, [[0, 0], [.055, 0], [.085, .04], [.09, .1], [.065, .17], [.022, .21], [.014, .24]], { kes: 22 });
    yer(0, .2, 0, () => { torna("abajur", [[.135, 0], [.105, .2]], { kes: 26, duz: true }); torna("abajur", [[.105, .2], [.135, 0]].reverse(), { kes: 26, duz: true, ters: true }); });
    lambaKure(.3, .1, guc); lambaSpot([0, .3, 0], [0, 1, 0], 62, 25, 1.5, SICAK); lambaSpot([0, .28, 0], [0, -1, 0], 60, 30, 1.7, SICAK);
  }
  function kavisLamba() { // geniş kavisli lambader
    yer(0, 0, 0, () => silindir("mermer", .19, .19, .06, 30));
    const yol = egri(26, t => { const a = PI * .94 * t; return [-1.02 * (1 - Math.cos(a)) * .62, .06 + 1.98 * Math.sin(Math.min(a, PI / 2)) ** .9 - (a > PI / 2 ? .5 * (1 - Math.sin(a)) : 0), .45 * t]; });
    boru("pirinc", yol, .011, 8); const s = yol.at(-1);
    yer(s[0], s[1] - .2, s[2], () => { torna("siyah", [[.2, 0], [.19, .06], [.15, .13], [.08, .18], [.02, .2]], { kes: 32 }); torna("pirinc", [[.195, .002], [.185, .06], [.145, .125], [.075, .172], [0, .185]], { kes: 32, ters: true }); yer(0, .04, 0, () => kure("ampul", .045, 14)); lambaSpot([0, .05, 0], [0, -1, 0], 66, 30, 4.5, SICAK); });
  }
  // Tablo: çerçeve ve iki renkli soyut kompozisyon
  function tablo(w, h, tur) {
    kutu("ceviz", w + .04, h + .04, .03, { adim: .4 }); yer(0, .02, .016, () => kutu("tuval", w, h, .004, { adim: .12 }));
    const daire = (x, y, r, m, z) => yer(x, y, z, () => torna(m, [[r, 0], [0, 0]], { kes: 40, duz: true }), 0, PI / 2);
    if (tur) { daire(-w * .1, h * .62, Math.min(w, h) * .24, "tuvalA", .0215); yer(w * .12, .02 + h * .07, .021, () => kutu("tuvalB", w * .55, h * .28, .002, { adim: .3 })); }
    else { yer(0, .02 + h * .06, .021, () => kutu("tuvalB", w * .84, h * .36, .002, { adim: .3 })); daire(w * .18, h * .6, Math.min(w, h) * .2, "tuvalA", .0235); }
  }
  const vazo = (mal, o = 1) => torna(mal, [[0, 0], [.05, 0], [.085, .05], [.095, .12], [.07, .2], [.03, .25], [.026, .29], [.036, .31]].map(p => p.map(a => a * o)), { kes: 24 });
  const kase = (mal, r = .17) => { torna(mal, [[0, 0], [r * .4, 0], [r * .8, r * .25], [r, r * .55]], { kes: 28 }); torna(mal, [[r * .97, r * .55], [r * .76, r * .29], [0, r * .1]].reverse(), { kes: 28, ters: true }); };

  function kabuk(w, { zemin = "parke", arka = "siva", yan = "siva" } = {}) {
    levha(zemin, [0, 0, 0], [w, 0, 0], [0, 0, -DERIN], .07);
    levha("tavan", [0, TAVAN, -DERIN], [w, 0, 0], [0, 0, DERIN], .1);
    if (arka) levha(arka, [0, 0, -DERIN], [w, 0, 0], [0, TAVAN, 0], .065);
    levha(yan, [0, 0, 0], [0, 0, -DERIN], [0, TAVAN, 0], .075);
    levha(yan, [w, 0, -DERIN], [0, 0, DERIN], [0, TAVAN, 0], .075);
    for (const [x, z, L, a] of [[w / 2, -DERIN + .008, w, 0], [.008, -DERIN / 2, DERIN, PI / 2], [w - .008, -DERIN / 2, DERIN, PI / 2]]) yer(x, 0, z, () => kutu("siva", L, .07, .014, { adim: .3 }), a); // süpürgelik
  }

  const ORTU = { // yatak örtüsü: kenardan dökülen, kıvrımlı kumaş
    ser(mal, w, z0, z1, ust, sark, kal, ayakDok) {
      const r = .08, hw = w / 2 + kal, L1 = hw - r, L2 = PI / 2 * r;
      const kat = (s, L, R) => { const a = Math.abs(s), i = Math.sign(s); if (a < L) return [s, 0, 0]; if (a < L + PI / 2 * R) { const f = (a - L) / R; return [i * (L + R * Math.sin(f)), R * (1 - Math.cos(f)), 0]; } const q = a - L - PI / 2 * R; return [i * (L + R), R + q, q]; };
      const S = L1 + L2 + sark, T0 = z0, T1 = ayakDok ? z1 - r + L2 + sark * .9 : z1;
      yuzey(mal, 40, Math.round((T1 - T0) / .055), (u, v) => {
        const [x, dx, qx] = kat((2 * u - 1) * S, L1, r), t = T0 + (T1 - T0) * v, m = (z1 - r), [zz, dz, qz] = ayakDok && t > m ? (() => { const k = kat(t - m, 0, r); return [m + k[0], k[1], k[2]]; })() : [t, 0, 0];
        const kiv = .018 * Math.sin(zz * 12 + Math.sign(x) * 1.7) + .011 * Math.sin(zz * 27 + 2), kiv2 = .016 * Math.sin(x * 13 + 1) + .01 * Math.sin(x * 29);
        const kab = .014 * Math.sin(x * 5.3 + 1.2) * Math.sin(t * 4.7 + .4) + .007 * kirisik(x * .9, 0, t * .8);
        return [x + Math.sign(x) * qx * (.24 + kiv * 5), ust + kal + kab * (1 - Math.min(1, (dx + dz) * 6)) - dx - dz, zz + qz * (.22 + kiv2 * 5)];
      }, true, 1.6);
    },
  };
  function yatakTakimi(w, l, ortu, sal, basMal, basH = 1.05, basW = w + .3) { // baş ucu z=0
    if (basMal) yer(0, 0, .05, () => kutu(basMal, basW, basH, .1, { r: .035, adim: .09 }));
    yer(0, .07, l / 2 + .1, () => kutu("ceviz", w + .08, .2, l + .02, { r: .015, adim: .14 })); yer(0, .27, l / 2 + .1, () => kutu("nevresim", w, .23, l, { r: .06, adim: .12 }));
    const n = w > 1.3 ? 2 : 1;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; yer(x, .49, .24, () => yastik("nevresim", w / n - .1, .46, .2), 0, -.42); yer(x + (n > 1 ? 0 : .02), .5, .42, () => yastik(ortu, w / n - .24, .4, .17), i ? -.05 : .06, -.52); }
    ORTU.ser(ortu, w, .72, l + .15, .5, .3, .045, true); ORTU.ser("nevresim", w, .66, 1.02, .52, .24, .062, false);
    ORTU.ser(sal, w, l - .62, l - .02, .515, .34, .062, false);
  }
  const komodin = () => { yer(0, .22, 0, () => kutu("ceviz", .48, .24, .4, { r: .008, adim: .12 })); yer(0, .335, .201, () => kutu("siyah", .46, .004, .004)); };
  function gardirop(L, d, n, mal) { for (let i = 0; i < n; i++) yer((i + .5) * L / n - L / 2, .06, 0, () => kutu(mal, L / n - .006, TAVAN - .1, d, { r: .003, adim: .12, don: true })); yer(0, 0, -.03, () => kutu("siyah", L, .06, d - .06)); }

  // --- Odalar ---
  const ODA = {
    salon: { en: 7.2, kur(w) {
      kabuk(w, { zemin: "tas" });
      levha("lata", [2.95, 0, -DERIN + .03], [w - 2.95, 0, 0], [0, TAVAN, 0], .06); levha("lata", [2.95, 0, -DERIN], [0, 0, .03], [0, TAVAN, 0], .2);
      gizliLed(3, w - .05, -DERIN + .1); for (const x of [.75, 2.1]) spot(x, -4.75, 11, 36, [0, -1, -.12]);
      for (const [x, z] of [[4.1, -1.3], [6.3, -1.3], [3.3, -3.4]]) spot(x, z, 9);
      // Oturma
      yer(5.05, 0, -2.75, () => { yer(0, .001, 0, () => tabla("hali", 3.7, 2.5, .018, { us: 14, halka: 26, kes: 72 })); });
      yer(5.0, 0, -4.38, () => kanepe(3.1, "keten", [[-1.15, "kiremit", .48, .3], [-.78, "bukle", .42, .12], [1.12, "yosun", .48, -.3]]));
      yer(4.72, 0, -2.95, () => { tabla("mermer", 1.0, 1.0, .035, { halka: 8 }); }); // alt gölge tablası yerine üst
      yer(4.72, .035, -2.95, () => silindir("mermer", .16, .22, .27, 28)); yer(4.72, .3, -2.95, () => tabla("mermer", 1.02, 1.02, .035, { halka: 9 }));
      yer(5.5, 0, -2.55, () => { silindir("ceviz", .1, .1, .4, 22); yer(0, .4, 0, () => tabla("ceviz", .62, .62, .03, { halka: 6 })); yer(.08, .43, -.05, () => vazo("comlek", .8)); });
      yer(4.6, .335, -2.95, () => { yer(0, 0, 0, () => kutu("kitapA", .3, .03, .22), .3); yer(.01, .03, 0, () => kutu("kitapB", .26, .028, .19), .15); yer(.33, 0, .12, () => kase("seramik", .1)); });
      yer(3.45, 0, -2.2, () => berjer("bukle"), PI * .62); yer(6.55, 0, -1.95, () => berjer("yosun"), -PI * .66);
      yer(6.78, 0, -4.62, () => kavisLamba());
      yer(3.22, 0, -4.82, () => { kutu("ceviz", .23, 1.04, .27, { r: .006, adim: .09, don: true }); yer(0, .02, .134, () => kutu("siyah", .2, 1.0, .006, { r: .002, adim: .1 })); for (const [y, r] of [[.86, .072], [.68, .072], [.5, .072], [.94, .02]]) for (const [m, o, z] of [["celik", 1, .1415], ["grafit", .92, .1425], ["siyah", .36, .1435]]) yer(0, y, z, () => torna(m, [[r * o, 0], [0, 0]], { kes: 30, duz: true }), 0, PI / 2); });
      // TV duvarı
      yer(w - .03, 1.0, -2.95, () => kutu("karacam", 1.65, .94, .035, { r: .004, adim: .3 }), -PI / 2); yer(w - .2, .28, -2.95, () => kutu("ceviz", 2.3, .3, .38, { r: .006, adim: .12 }), -PI / 2);
      yer(w - .22, .58, -2.2, () => vazo("seramik", .7)); yer(w - .22, .58, -3.7, () => kutu("kitapE", .2, .05, .26));
      yer(6.4, 0, -.98, () => buyukYaprakli(1.95));
      // Yemek
      yer(1.5, 0, -2.55, () => { yer(0, .715, 0, () => tabla("ceviz", 2.15, 1.0, .035, { us: 3.2, halka: 9, kes: 56 })); for (const s of [-1, 1]) yer(s * .58, 0, 0, () => { torna("ceviz", [[.24, 0], [.24, .02], [.1, .06], [.085, .4], [.12, .715]], { kes: 26 }); });
        for (const s of [-1, 1]) for (const x of [-.62, 0, .62]) yer(x, 0, s * .68, () => sandalye(), s > 0 ? PI : 0);
        yer(-.1, .75, 0, () => { kase("comlek", .19); for (const [a, b] of [[-.05, .02], [.06, .03], [0, -.06]]) yer(a, .055, b, () => kure("limon", .038, 12)); }); });
      yer(1.5, 0, -2.55, () => sarkit(TAVAN, 1.78, () => { kutu("siyah", 1.6, .035, .05); levha("led", [-.79, -.001, -.018], [0, 0, .036], [1.58, 0, 0], .4); for (const i of [-1, 0, 1]) lambaLevha([-.26 + i * .52 - .26, -.004, -.018], [0, 0, .036], [.52, 0, 0], 60); }));
      yer(1.42, 0, -4.94, () => { yer(0, .16, 0, () => kutu("mese", 2.2, .56, .44, { r: .006, adim: .1 })); for (const x of [-.95, .95]) ayak(x, .1, .16, .014); for (const x of [-.37, .36]) yer(x, .17, .221, () => kutu("siyah", .004, .54, .003)); yer(.78, .72, 0, () => masaLambasi(11)); yer(-.72, .72, .02, () => vazo("seramik", 1.15)); yer(-.42, .72, .06, () => vazo("comlek", .75)); });
      yer(1.2, 1.12, -DERIN + .02, () => tablo(1.35, 1.05, 1));
    } },
    mutfak: { en: 4.2, kur(w) {
      kabuk(w, { zemin: "tas" }); const z = -DERIN;
      yer(.7, 0, z + .32, () => { for (const x of [-.34, .34]) yer(x, .06, 0, () => kutu("ceviz", .672, 2.6, .62, { r: .003, adim: .12, don: true })); kutu("siyah", 1.36, .06, .58); yer(.34, .95, .312, () => { kutu("karacam", .6, .6, .012, { r: .003, adim: .3 }); yer(0, .55, .03, () => kutu("celik", .5, .014, .014)); }); });
      const L = w - 1.38, cx = 1.38 + L / 2;
      yer(cx, 0, z + .32, () => { for (let i = 0; i < 4; i++) yer((i - 1.5) * L / 4, .08, 0, () => kutu("grafit", L / 4 - .005, .79, .6, { r: .003, adim: .14 })); kutu("siyah", L, .08, .52); yer(0, .87, .01, () => kutu("mermer", L, .035, .65, { r: .004, adim: .08 })); });
      levha("mermer", [1.38, .905, z + .012], [L, 0, 0], [0, .62, 0], .06);
      yer(cx, 1.52, z + .19, () => { for (let i = 0; i < 4; i++) yer((i - 1.5) * L / 4, 0, 0, () => kutu("grafit", L / 4 - .005, 1.16, .36, { r: .003, adim: .14 })); levha("led", [-L / 2 + .03, -.002, -.06], [0, 0, .02], [L - .06, 0, 0], .4); });
      for (const i of [0, 1]) lambaLevha([1.41 + i * (L - .06) / 2, 1.512, z + .13], [0, 0, .02], [(L - .06) / 2, 0, 0], 70);
      yer(3.2, .905, z + .3, () => { boru("pirinc", egri(14, t => { const a = PI * t; return [0, t < .5 ? .3 * Math.min(1, t * 2.4) + (t > .3 ? .06 * Math.sin((t - .3) * 7) : 0) : .345 - .12 * (t - .5) * 2, t < .4 ? 0 : .2 * Math.sin((t - .4) / .6 * PI / 2)]; }), .011, 8); });
      yer(1.75, .905, z + .25, () => { silindir("celik", .075, .065, .17, 20); yer(.1, .1, 0, () => 0); }); yer(2.05, .905, z + .18, () => vazo("comlek", .7)); yer(2.5, .905, z + .1, () => kutu("mese", .34, .44, .02, { r: .008 }), 0, -.12); yer(3.85, .905, z + .24, () => { saksi(.06, .1, "seramik"); for (let i = 0; i < 16; i++) yer(0, .09, 0, () => yaprak("yaprak", arasi(.1, .17), .045, .5, 1, 3), i * 2.4, -arasi(.4, 1.3)); });
      // Ada
      yer(2.25, 0, -2.75, () => {
        yer(0, .03, -.08, () => kutu("ceviz", 2.18, .84, .72, { r: .004, adim: .1 })); yer(0, .87, 0, () => kutu("mermer", 2.4, .045, 1.02, { r: .005, adim: .08 })); for (const s of [-1, 1]) yer(s * 1.178, 0, 0, () => kutu("mermer", .045, .87, 1.02, { r: .004, adim: .1 }));
        yer(-.55, .915, -.02, () => { kase("seramik", .2); for (const [a, b, y] of [[-.07, .03, .06], [.06, .05, .06], [0, -.07, .06], [.01, .01, .115]]) yer(a, y, b, () => kure("limon", .04, 12)); }); yer(.62, .915, -.1, () => vazo("yosun", .9)); yer(.28, .915, .12, () => kutu("mese", .42, .022, .26, { r: .009 }), .2);
        for (const x of [-.72, 0, .72]) yer(x, 0, .82, () => { yer(0, 0, 0, () => silindir("siyah", .2, .2, .012, 26)); boru("siyah", [[0, .01, 0], [0, .62, 0]], .02, 10); yer(0, .62, 0, () => minder("keten", .42, .07, .4, .012, .03)); bicim((a, y, c) => { const t = a / .24; return [(.24 + c) * Math.sin(t), y + .68, (.24 + c) * Math.cos(t) - .04]; }, () => kutu("keten", .56, .2, .035, { r: .016, adim: .07 })); });
        for (const x of [-.7, 0, .7]) yer(x, 0, 0, () => sarkit(TAVAN, 1.86, () => { yer(0, -.24, 0, () => { torna("siyah", [[.052, 0], [.052, .24], [.02, .255]], { kes: 24, duz: true }); torna("pirinc", [[.049, .001], [.049, .2]], { kes: 24, duz: true, ters: true }); yer(0, .05, 0, () => kure("ampul", .032, 12)); lambaSpot([0, .03, 0], [0, -1, 0], 48, 22, 7.5, SICAK); }); }));
      });
      for (const x of [.9, 2.3, 3.6]) spot(x, -3.9, 10); for (const x of [1.2, 3.2]) spot(x, -1.1, 7);
    } },
    yatak: { en: 4.2, kur(w) {
      kabuk(w, { arka: "kil" }); gizliLed(.05, w - .65);
      yer(1.78, 0, -DERIN + .035, () => { yer(0, .02, 0, () => { for (let i = 0; i < 6; i++) yer((i - 2.5) * .58, 0, 0, () => kutu("keten", .572, 1.18, .07, { r: .03, adim: .09 })); }); });
      yer(1.78, 0, -DERIN + .07, () => yatakTakimi(1.8, 2.08, "bukle", "kiremit"));
      for (const s of [-1, 1]) { yer(1.78 + s * 1.28, 0, -DERIN + .3, () => komodin()); yer(1.78 + s * 1.28, 0, -DERIN + .34, () => sarkit(TAVAN, 1.36, () => kureLamba(.085, 21))); }
      yer(.46, .46, -DERIN + .28, () => { yer(.04, 0, 0, () => kutu("kitapB", .2, .03, .15), .3); yer(.04, .03, 0, () => kutu("kitapC", .18, .025, .14), .1); }); yer(3.1, .46, -DERIN + .3, () => vazo("seramik", .55));
      yer(1.78, 0, -2.55, () => tabla("hali", 3.0, 2.3, .016, { us: 14, halka: 22, kes: 64 })); yer(1.78, 0, -2.52, () => { for (const x of [-.55, .55]) { ayak(x, .14, .36, .012); ayak(x, -.14, .36, .012); } yer(0, .36, 0, () => minder("duman", 1.35, .1, .42, .015, .035)); });
      yer(w - .31, 0, -3.6, () => gardirop(3.1, .58, 5, "mese"), -PI / 2);
      yer(.72, 0, -1.2, () => berjer("yosun"), .5); yer(3.52, 0, -.95, () => zeytin(1.85));
      for (const [x, z] of [[1.0, -3.2], [2.6, -3.2], [1.0, -1.4], [2.9, -1.4]]) spot(x, z, 7);
    } },
    yatak2: { en: 3.9, kur(w) {
      kabuk(w, { arka: "ada" });
      yer(1.25, 0, -DERIN + .02, () => yatakTakimi(1.4, 2.0, "duman", "hardal", "mese", 1.0, 1.75));
      yer(.28, 0, -DERIN + .3, () => komodin()); yer(.28, .46, -DERIN + .28, () => masaLambasi(12, "seramik"));
      yer(3.05, 0, -DERIN + .34, () => { yer(0, .72, 0, () => kutu("mese", 1.45, .03, .6, { r: .006, adim: .08 })); for (const x of [-.66, .66]) for (const q of [-.24, .24]) ayak(x, q, .72, .013); yer(.1, .75, -.05, () => { yer(0, .1, 0, () => kutu("karacam", .56, .34, .015, { r: .004, adim: .3 })); silindir("siyah", .09, .09, .01, 18); boru("siyah", [[0, 0, -.02], [0, .2, -.02]], .01, 6); }); yer(-.5, .75, -.04, () => masaLambasi(9)); yer(.05, 0, .55, () => sandalye("yosun", "mese"), PI + .35); });
      for (const y of [1.55, 1.95]) yer(3.05, y, -DERIN + .13, () => { kutu("mese", 1.45, .025, .24, { r: .003, adim: .1 }); yer(-.36, .025, 0, () => kitaplar(.66, .27, .17)); yer(.42, .025, 0, () => vazo(y > 1.7 ? "comlek" : "seramik", .7)); });
      yer(1.12, 1.35, -DERIN + .015, () => tablo(.8, .62, 0));
      yer(2.3, 0, -2.1, () => tabla("halikoyu", 2.1, 2.1, .016, { halka: 22, kes: 60 })); yer(3.12, 0, -1.2, () => buyukYaprakli(1.5));
      yer(1.95, 0, -2.5, () => sarkit(TAVAN, 2.28, () => kureLamba(.19, 14))); yer(2.75, 0, -1.9, () => torna("hardal", [[0, 0], [.24, 0], [.29, .06], [.3, .2], [.26, .32], [.12, .37], [0, .375]], { kes: 30 }));
      for (const [x, z] of [[1.0, -1.3], [2.9, -3.6]]) spot(x, z, 7);
    } },
    calisma: { en: 3.3, kur(w) {
      kabuk(w); const sut = 4, sat = 6, D = .34, g = (w - .06) / sut, H = 2.62, b = H / sat;
      yer(w / 2, 0, -DERIN + .012, () => levha("ceviz", [-w / 2, 0, 0], [w, 0, 0], [0, TAVAN, 0], .1));
      for (let i = 0; i <= sut; i++) yer(.03 + i * g, 0, -DERIN + D / 2, () => kutu("ceviz", .026, H, D, { adim: .13, don: true }));
      for (let j = 0; j <= sat; j++) { yer(w / 2, Math.max(0, j * b - .013), -DERIN + D / 2, () => kutu("ceviz", w - .06, .026, D, { adim: .1 })); if (j > 1) { levha("led", [.06, j * b - .016, -DERIN + D - .035], [0, 0, .012], [w - .12, 0, 0], .4); lambaLevha([.06, j * b - .02, -DERIN + D - .035], [0, 0, .012], [w - .12, 0, 0], 17); } }
      for (let j = 0; j < sat; j++) for (let i = 0; i < sut; i++) yer(.03 + (i + .5) * g, j * b + .014, -DERIN + D / 2 - .02, () => { const s = (i * 3 + j * 5) % 7; if (s === 2 && j) yer(0, 0, .04, () => vazo(j % 2 ? "seramik" : "comlek", 1.0)); else if (s === 5 && j) yer(0, 0, .04, () => kase("comlek", .15)); else yer(s % 2 ? -g * .12 : g * .1, 0, 0, () => kitaplar(g * (s % 2 ? .7 : .74), b - .06, .21)); });
      yer(w / 2 + .1, 0, -2.75, () => tabla("halikoyu", 2.7, 2.0, .016, { us: 14, halka: 20, kes: 60 }));
      yer(w / 2 + .1, 0, -2.6, () => { yer(0, .72, 0, () => tabla("ceviz", 1.8, .82, .035, { us: 5, halka: 9, kes: 56 })); for (const x of [-.68, .68]) for (const q of [-.28, .28]) ayak(x, q, .72, .018, "ceviz", Math.sign(x) * .06, Math.sign(q) * .03);
        yer(-.62, .755, -.08, () => masaLambasi(11, "siyah")); yer(.1, .755, 0, () => { kutu("celik", .33, .012, .23, { r: .005, adim: .2 }); yer(0, .01, .115, () => kutu("celik", .33, .22, .007, { r: .003, adim: .2 }), 0, .25); }); yer(.6, .755, .05, () => { kutu("kitapC", .22, .03, .16); yer(0, .03, 0, () => kutu("kitapA", .2, .026, .15), .2); });
        yer(.05, 0, -.72, () => { silindir("siyah", .27, .27, .03, 26); boru("celik", [[0, .03, 0], [0, .42, 0]], .024, 10); yer(0, .42, 0, () => minder("duman", .5, .08, .48, .015, .035)); bicim((x, y, z) => { const a = x / .42; return [(.42 - z) * Math.sin(a), y + .5, -(.42 - z) * Math.cos(a) + .2 - y * .14]; }, () => kutu("duman", .56, .56, .06, { r: .028, adim: .08 })); }); });
      yer(.76, 0, -.98, () => buyukYaprakli(1.6)); for (const [x, z] of [[.9, -3.9], [2.4, -3.9], [1.65, -1.4]]) spot(x, z, 7);
    } },
    banyo: { en: 2.2, kur(w) {
      kabuk(w, { zemin: "tas", arka: "cini", yan: "cini" }); gizliLed(.05, w - .05, -DERIN + .07, TAVAN - .004, 24);
      yer(w / 2, .42, -DERIN + .26, () => { kutu("ceviz", 1.5, .34, .48, { r: .006, adim: .1 }); yer(0, .34, 0, () => kutu("mermer", 1.54, .04, .5, { r: .006, adim: .08 })); yer(0, .38, .02, () => { torna("seramik", [[.12, 0], [.2, .05], [.215, .12]], { kes: 30 }); torna("seramik", [[0, .03], [.17, .05], [.207, .12]], { kes: 30, ters: true }); }); boru("pirinc", [[0, .62, -.24], [0, .62, -.1], [0, .6, -.07]], .011, 8); yer(.55, .38, -.02, () => { saksi(.05, .08, "seramik"); for (let i = 0; i < 12; i++) yer(0, .07, 0, () => yaprak("yaprak", arasi(.09, .15), .035, .5, 1, 3), i * 2.4, -arasi(.4, 1.3)); }); yer(-.55, .38, 0, () => { for (let i = 0; i < 3; i++) yer(0, i * .055, 0, () => kutu("nevresim", .3, .052, .2, { r: .024, adim: .1 })); }); });
      yer(w / 2, 1.58, -DERIN + .05, () => { torna("ayna", [[0, 0], [.44, 0]].reverse(), { kes: 48, duz: true }); }, 0, PI / 2); yer(w / 2, 1.58, -DERIN + .035, () => torna("led", [[.47, 0], [.44, 0]], { kes: 48, duz: true }), 0, PI / 2);
      for (let i = 0; i < 10; i++) { const a = i * PI / 5; yer(w / 2 + .46 * Math.cos(a), 1.58 + .46 * Math.sin(a), -DERIN + .1, () => lambaKure(0, .03, 34, ILIK)); }
      yer(w / 2, 0, -1.75, () => { const f = (e, y) => [e, y]; const k = (R, y0, y1, ters) => yuzey("seramik", 44, 8, (u, v) => { const a = 2 * PI * u, s = R * (.8 + .2 * v ** .7), y = y0 + (y1 - y0) * v + .035 * v * Math.sin(a) ** 2; return [.8 * s * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .8, y, .37 * s * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .8]; }, ters); k(1, 0, .56, false); k(.955, .14, .56, true); yer(0, .14, 0, () => tabla("seramik", 1.22, .56, .002, { us: 2.5, halka: 5 })); yuzey("seramik", 44, 1, (u, v) => { const a = 2 * PI * u, s = 1 - .045 * v; return [.8 * s * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .8, .56 + .035 * Math.sin(a) ** 2, .37 * s * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .8]; }); });
      yer(w - .3, 0, -1.7, () => { boru("pirinc", egri(16, t => t < .7 ? [0, t / .7 * .92, 0] : [-.2 * Math.sin((t - .7) / .3 * PI / 2), .92 + .06 * Math.sin((t - .7) / .3 * PI), 0]), .014, 8); });
      for (const z of [-1.7, -3.4]) spot(w / 2, z, 9, 40);
    } },
    hol: { en: 2.6, kur(w) { // müstakil ev girişi, kapı sahne.js'te hareketli
      kabuk(w, { zemin: "tas", yan: "siva", arka: "beton" }); gizliLed(.05, w - .05);
      for (let i = 0; i < 11; i++) yer(.62, .245 * (i + 1) - .03, -1.75 - i * .27, () => { kutu("mese", 1.0, .06, .3, { r: .006, adim: .09 }); levha("led", [-.42, -.001, .09], [0, 0, .012], [.84, 0, 0], .4); lambaLevha([-.42, -.005, .09], [0, 0, .012], [.84, 0, 0], 26); });
      yer(w - .22, 0, -3.1, () => { yer(0, .78, 0, () => kutu("ceviz", 1.3, .05, .34, { r: .006, adim: .1 })); for (const x of [-.6, .6]) yer(x, 0, 0, () => kutu("siyah", .02, .78, .3)); yer(-.35, .83, 0, () => masaLambasi(12)); yer(.32, .83, 0, () => vazo("seramik", 1)); }, -PI / 2);
      yer(w - .02, 1.75, -3.1, () => { torna("ayna", [[.42, 0], [0, 0]], { kes: 44, duz: true }); }, -PI / 2, PI / 2);
      yer(1.75, 0, -2.0, () => sarkit(TAVAN, 2.1, () => kureLamba(.14, 16))); yer(1.98, 0, -4.5, () => zeytin(1.7)); for (const z of [-1.0, -3.9]) spot(1.75, z, 8);
    } },
    antre: { en: 2.4, kur(w) { // daire girişi: arka duvarda daire kapısı
      kabuk(w, { zemin: "tas", arka: "siva" }); yer(1.0, 0, -DERIN + .03, () => { for (const x of [-.52, .52]) yer(x, 0, 0, () => kutu("siyah", .05, 2.36, .08)); yer(0, 2.31, 0, () => kutu("siyah", 1.09, .05, .08)); });
      yer(.2, 0, -2.6, () => { yer(0, .78, 0, () => kutu("ceviz", 1.4, .05, .34, { r: .006, adim: .1 })); for (const x of [-.65, .65]) yer(x, 0, 0, () => kutu("siyah", .02, .78, .3)); yer(.4, .83, 0, () => masaLambasi(12)); yer(-.4, .83, 0, () => vazo("seramik", 1)); }, PI / 2);
      yer(.02, 1.72, -2.6, () => torna("ayna", [[.42, 0], [0, 0]], { kes: 44, duz: true }), PI / 2, PI / 2);
      yer(1.35, 0, -2.4, () => sarkit(TAVAN, 2.1, () => kureLamba(.14, 16))); yer(1.64, 0, -.98, () => buyukYaprakli(1.7)); yer(w - .32, 0, -4.1, () => gardirop(1.8, .56, 3, "mese"), -PI / 2); for (const z of [-1.0, -4.3]) spot(1.2, z, 9);
    } },
    teras: { en: 4.6, kur(w) { // pergola altı oturma, duvarsız
      levha("deck", [0, 0, 0], [w, 0, 0], [0, 0, -DERIN], .08);
      for (const x of [.08, w - .08]) for (const z of [-.1, -DERIN + .1]) yer(x, 0, z, () => kutu("siyah", .1, 2.62, .1, { adim: .3 }));
      for (const z of [-.1, -DERIN + .1]) yer(w / 2, 2.6, z, () => kutu("siyah", w, .12, .08, { adim: .3 })); for (const x of [.08, w - .08]) yer(x, 2.6, -DERIN / 2, () => kutu("siyah", .08, .12, DERIN, { adim: .3 }));
      for (let i = 0; i < 17; i++) yer(w / 2, 2.73, -.25 - i * .295, () => kutu("mese", w, .1, .035, { adim: .2 }));
      yer(w / 2, 0, -4.1, () => kanepe(2.7, "bukle", [[-.95, "kiremit", .46, .25], [.95, "hardal", .46, -.25]])); yer(.95, 0, -2.0, () => berjer("keten"), PI * .7); yer(w - .95, 0, -2.0, () => berjer("keten"), -PI * .7);
      yer(w / 2, 0, -2.5, () => { kutu("beton", 1.25, .36, .62, { r: .012, adim: .08 }); yer(0, .355, 0, () => kutu("siyah", .8, .01, .2)); for (let i = 0; i < 9; i++) yer(-.34 + i * .085, .365, arasi(-.03, .03), () => torna("alev", [[.02, 0], [.03, .04], [.018, .1], [.002, arasi(.13, .2)]], { kes: 8 })); lambaKure(.5, .12, 13, [1, .45, .14]); });
      for (let k = 0; k < 3; k++) { const z = -.9 - k * 1.7; boru("siyah", egri(20, t => [.1 + (w - .2) * t, 2.56 - .22 * 4 * t * (1 - t), z]), .004, 4); for (let i = 1; i < 9; i++) { const t = i / 9; yer(.1 + (w - .2) * t, 2.5 - .22 * 4 * t * (1 - t), z, () => { kure("ampul", .026, 10); lambaKure(.026, .026, 26); }); } }
      yer(.5, 0, -4.7, () => zeytin(2.0)); yer(w - .76, 0, -4.45, () => buyukYaprakli(1.8));
    } },
  };

  function oda(tur) {
    M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; KAP = {}; ISIK = []; BIC = null; rast = tohumla(tur.length * 7919 + tur.charCodeAt(0) * 104729 + tur.charCodeAt(tur.length - 1));
    ODA[tur].kur(ODA[tur].en);
    return { tur, en: ODA[tur].en, isiklar: ISIK, parcalar: Object.entries(KAP).map(([mal, k]) => ({ mal, p: new Float32Array(k.p), n: new Float32Array(k.n), u: new Float32Array(k.u), i: new Uint32Array(k.i) })) };
  }
  // Tek seferlik parça (kapı, cephe, ağaç gövdesi): sahne.js kendi ışığıyla boyar
  function parca(fn, tohum = 1) {
    M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; KAP = {}; ISIK = []; BIC = null; rast = tohumla(tohum); fn();
    return Object.fromEntries(Object.entries(KAP).map(([m, k]) => [m, { p: new Float32Array(k.p), n: new Float32Array(k.n), u: new Float32Array(k.u), i: new Uint32Array(k.i) }]));
  }
  return { DERIN, TAVAN, MALZEME, ODA, oda, parca, yer, kutu, levha, silindir, torna, boru, tabla, yuzey, kure, egri, tohumla };
})();
