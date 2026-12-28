// Projeden mimari kat planı (SVG) çizer. Ölçüler metre cinsindendir, OLCEK ile piksele çevrilir.
const OLCEK = 46;
const px = m => +(m * OLCEK).toFixed(1);
const R = (x, y, w, h, ek = "") => `<rect x="${px(x)}" y="${px(y)}" width="${px(w)}" height="${px(h)}" ${ek}/>`;
const L = (x1, y1, x2, y2, ek = "") => `<line x1="${px(x1)}" y1="${px(y1)}" x2="${px(x2)}" y2="${px(y2)}" ${ek}/>`;
const C = (x, y, r, ek = "") => `<circle cx="${px(x)}" cy="${px(y)}" r="${px(r)}" ${ek}/>`;
const yaz = (x, y, m, s) => `<text x="${px(x)}" y="${px(y)}" class="${s}">${m}</text>`;

const HARFLER = { isitma: "T", fancoil: "F", klima: "K", priz: "P", hava: "H" }; // plandaki harfli semboller

// Mobilyalar: y=0 dış duvar. w ve h odanın ölçüsü.
const MOBILYA = {
  yatak: (w, h) => { const b = Math.min(1.6, h * .4), u = Math.min(2, w * .6), y = .35;
    return R(.15, y, u, b) + R(.22, y + .1, .4, b / 2 - .15, 'rx="4"') + R(.22, y + b / 2 + .05, .4, b / 2 - .15, 'rx="4"') + L(.8, y, .8, y + b) + (w > 3 ? R(w - .65, .3, .55, Math.min(1.8, h * .4)) + L(w - .38, .3, w - .38, .3 + Math.min(1.8, h * .4)) : ""); },
  salon: (w, h) => { const u = Math.min(2.6, w * .45), y = .45;
    return R(.2, y, u, .85, 'rx="5"') + R(.2, y + .85, .85, Math.min(1.1, h * .2), 'rx="5"') + L(.2 + u / 2, y + .2, .2 + u / 2, y + .85) + L(.2, y + .2, .2 + u, y + .2) + R(1.4, y + 1.15, Math.min(1, w * .2), .5, 'rx="3"') +
      (w > 4.5 ? C(w - 1.35, 1.25, .55) + [0, 90, 180, 270].map(a => { const r = a * Math.PI / 180; return C(w - 1.35 + .8 * Math.cos(r), 1.25 + .8 * Math.sin(r), .19); }).join("") : ""); },
  mutfak: (w, h) => R(.12, .12, w - .24, .6) + R(w * .5 - .3, .2, .6, .42, 'rx="4"') + (w > 2.2 ? [[.35, .28], [.7, .28], [.35, .55], [.7, .55]].map(([x, y]) => C(x, y, .11)).join("") : "") + (h > 3 && w > 2.4 ? R(w / 2 - .6, 1.3, 1.2, .6, 'rx="3"') : ""),
  calisma: (w) => R(.3, .3, Math.min(1.5, w * .6), .65) + C(.3 + Math.min(1.5, w * .6) / 2, 1.2, .24) + (w > 2.6 ? R(w - .5, .2, .35, 1.4) : ""),
  banyo: (w) => { const s = Math.min(.9, w * .45); return R(.12, .12, s, s) + L(.12, .12, .12 + s, .12 + s) + L(.12 + s, .12, .12, .12 + s) + R(w - .62, .12, .42, .2) + `<ellipse cx="${px(w - .41)}" cy="${px(.56)}" rx="${px(.18)}" ry="${px(.25)}"/>` + R(w - .5, 1.25, .38, .5, 'rx="5"') + C(w - .31, 1.5, .11); },
};

function katlaraBol(d) {
  const liste = ["salon", "mutfak", "calisma", "banyo", "yatak"].flatMap(id => Array.from({ length: d.odalar[id] || 0 }, () => id));
  // Üst kata da banyo düşsün: ilk banyo dışındakiler yataklardan sonra dağıtılır
  if (d.kat > 1 && d.odalar.banyo > 1) { liste.splice(liste.indexOf("banyo"), d.odalar.banyo - 1); liste.push(...Array(d.odalar.banyo - 1).fill("banyo")); }
  const toplam = liste.reduce((t, o) => t + ODALAR[o].m2, 0), katlar = Array.from({ length: d.kat }, () => []);
  let t = 0;
  for (const o of liste) { katlar[Math.min(d.kat - 1, Math.floor((t + ODALAR[o].m2 / 2) / toplam * d.kat))].push(o); t += ODALAR[o].m2; }
  return katlar.filter(k => k.length);
}

// Odaları koridorun iki yanına, alanları dengeli olacak şekilde yerleştirir. 2B plan ve 3B sahne ortak kullanır.
function yerlesim(odalar, alan, oran) {
  const agirlik = o => Math.max(8, ODALAR[o].m2), top = l => l.reduce((t, o) => t + agirlik(o), 0);
  const ust = [], alt = [];
  for (const o of [...odalar].sort((a, b) => agirlik(b) - agirlik(a))) (top(ust) <= top(alt) ? ust : alt).push(o);
  const tek = !alt.length;
  const W = Math.sqrt(alan * oran), H = alan / W, K = Math.min(1.4, H * .2);
  const hu = tek ? H - K : (H - K) * Math.min(.6, Math.max(.4, top(ust) / (top(ust) + top(alt)))), ha = H - K - hu;
  const diz = (liste, y, h, ters) => {
    let x = 0;
    return liste.map(tur => { const w = W * agirlik(tur) / top(liste), oda = { tur, x, y, w, h, ters }; x += w; return oda; });
  };
  return { W, H, K, hu, ha, tek, ust: diz(ust, 0, hu, false), alt: diz(alt, hu + K, ha, true) };
}
const kapiEni = w => Math.min(.8, w * .4); // kapı, odanın solundan .25 m içeride
const camEni = (tur, w) => tur === "banyo" ? .6 : Math.min(2.2, w * .5);

function katlar(d) {
  const bol = katlaraBol(d), oran = Math.max(0, ...bol.map(k => k.length)) > 5 ? 1.9 : 1.45, hol = d.odalar.hol || 0;
  return bol.map((odalar, i) => ({
    ad: i ? `${i}. kat` : bol.length > 1 ? "Zemin kat" : "Kat planı", ustKat: i > 0, merdiven: bol.length > 1,
    hol: Math.floor(hol / bol.length) + (i < hol % bol.length ? 1 : 0), teras: i === 0 && d.odalar.teras > 0,
    ...yerlesim(odalar, d.m2 / bol.length, oran),
  }));
}

function katCiz({ ad, ustKat, merdiven, hol, teras, W, H, K, hu, ha, tek, ust, alt }) {
  const sag = W + (teras ? Math.min(3, W * .28) : 0), f = px(sag + 2.3) / 40; // f: çizim küçüldükçe büyüyen yazı boyu
  let ince = "", kalin = "", mobilya = "", yazi = "", kapi = "", cam = "";
  const s = Object.fromEntries(Object.keys(SISTEMLER).map(k => [k, ""]));

  const bant = (liste, y, h, ters) => {
    liste.forEach(({ tur: o, x, w }, i) => {
      const oda = ODALAR[o];
      const Y = v => ters ? y + h - v : y + v; // v: dış duvardan uzaklık
      if (i) ince += L(x, y, x, y + h);
      mobilya += `<g transform="translate(${px(x)} ${px(ters ? y + h : y)}) scale(1 ${ters ? -1 : 1})">${MOBILYA[o](w, h)}</g>`;
      // Kapı: koridor duvarında boşluk, kanat ve açılış yayı
      const k = kapiEni(w), kx = x + .25, iy = Y(h), yon = ters ? 1 : -1;
      kapi += L(kx, iy, kx + k, iy, 'class="bosluk"') + L(kx, iy, kx, iy + yon * k) + `<path d="M${px(kx)} ${px(iy + yon * k)}A${px(k)} ${px(k)} 0 0 ${ters ? 0 : 1} ${px(kx + k)} ${px(iy)}"/>`;
      const p = camEni(o, w), pm = x + w / 2, py = Y(0);
      cam += R(pm - p / 2, py - .11, p, .22) + L(pm - p / 2, py, pm + p / 2, py);
      const ty = Y(h - Math.min(1.25, h * .3));
      yazi += yaz(x + w / 2, ty, px(w) < oda.ad.length * f * .56 ? oda.ad.split(" ")[0] : oda.ad, "ad") + yaz(x + w / 2, ty + f / OLCEK, `${(w * h).toFixed(1).replace(".", ",")} m²`, "olcu");

      const isik = Math.min(w > 5 ? 2 : 1, oda.isik);
      for (let j = 1; j <= isik; j++) { const cx = x + w * j / (isik + 1), cy = Y(h * .5), r = .17;
        s.isik += C(cx, cy, Math.min(1.5, w * .48), 'class="hale"') + C(cx, cy, r) + L(cx - .12, cy - .12, cx + .12, cy + .12) + L(cx - .12, cy + .12, cx + .12, cy - .12); }
      if (oda.perde) s.perde += `<path d="M${px(pm - p / 2)} ${px(Y(.22))}${Array.from({ length: 12 }, (_, j) => `l${px(p / 12)} ${j % 2 ? -7 : 7}`).join("")}"/>`;
      if (w > 1.5) Object.entries(HARFLER).filter(([id]) => oda[id]).forEach(([id, harf], j) => { s[id] += C(x + w - .3, Y(h - .35 - j * .42), .17) + yaz(x + w - .3, Y(h - .35 - j * .42) + .08, harf, "harf"); });
      if (oda.su) s.su += `<path d="M${px(x + w / 2)} ${px(Y(1.35)) - 9}q9 12 0 16q-9 -4 0 -16"/>`;
      if (oda.hareket) s.guvenlik += C(x + w / 2, Y(h * .32), .07) + C(x + w / 2, Y(h * .32), .2);
      if (oda.kontak) s.guvenlik += R(pm + p / 2 + .06, py - .1, .2, .2);
    });
    ince += L(0, ters ? y : y + h, W, ters ? y : y + h);
  };
  bant(ust, 0, hu, false);
  if (!tek) bant(alt, hu + K, ha, true);

  // Koridor ve ana giriş (soldaki dış duvarda)
  const g = Math.min(.95, K * .75), gy = hu + (K - g) / 2;
  if (!ustKat) {
    kapi += L(0, gy, 0, gy + g, 'class="bosluk"') + L(0, gy, g, gy) + `<path d="M${px(g)} ${px(gy)}A${px(g)} ${px(g)} 0 0 1 0 ${px(gy + g)}"/>`;
    s.diafon += R(-.62, gy + g / 2 - .2, .28, .4);
    s.kilit += C(0, gy + g, .13);
  }
  if (merdiven) {
    const x0 = W - 2.8;
    mobilya += Array.from({ length: 10 }, (_, i) => L(x0 + i * .28, hu + .06, x0 + i * .28, hu + K - .06)).join("") + L(x0 + .1, hu + K / 2, W - .3, hu + K / 2) + `<path d="M${px(W - .5)} ${px(hu + K / 2) - 5}l9 5-9 5"/>`;
  }
  if (hol) {
    yazi += yaz(W / 2, hu + K / 2 + .08, hol > 1 ? `${hol} hol` : "Hol", "ad");
    s.isik += C(W * .3, hu + K / 2, .17) + L(W * .3 - .12, hu + K / 2 - .12, W * .3 + .12, hu + K / 2 + .12) + L(W * .3 - .12, hu + K / 2 + .12, W * .3 + .12, hu + K / 2 - .12);
  }
  s.uygulama = `<g transform="translate(${px(W * .64)} ${px(hu + K / 2) + 5})"><path d="M-10 -5a14 14 0 0 1 20 0M-5.5 -.5a8 8 0 0 1 11 0"/><circle r="1.8" cy="4"/></g>`;
  if (hol) s.guvenlik += C(W * .22, hu + K / 2, .07) + C(W * .22, hu + K / 2, .2);
  kalin = R(0, 0, W, H);

  if (teras) {
    const tw = sag - W;
    ince += `<g class="teras">${R(W, 0, tw, H)}${Array.from({ length: Math.floor(H / .5) }, (_, i) => L(W, (i + 1) * .5, W + tw, (i + 1) * .5)).join("")}</g>`;
    yazi += R(W + tw / 2 - .75, H / 2 - .25, 1.5, .5, 'class="zemin"') + yaz(W + tw / 2, H / 2 + .08, "Teras", "ad");
    s.isik += C(W + tw / 2, 1, .9, 'class="hale"') + C(W + tw / 2, 1, .17);
  }
  // Ölçü çizgileri
  const m = v => v.toFixed(2).replace(".", ","), oy = H + .75, ox = -1;
  const olcu = `<g class="olcuCizgi">${L(0, oy, W, oy)}${L(-.1, oy + .1, .1, oy - .1)}${L(W - .1, oy + .1, W + .1, oy - .1)}${L(ox, 0, ox, H)}${L(ox - .1, .1, ox + .1, -.1)}${L(ox - .1, H + .1, ox + .1, H - .1)}</g>
    ${yaz(W / 2, oy + .15 + f * .8 / OLCEK, m(W) + " m", "olcu")}<text class="olcu" transform="translate(${px(ox) - 7} ${px(H / 2)}) rotate(-90)">${m(H)} m</text>`;
  return `<figure><svg style="--f:${f.toFixed(1)}px" viewBox="${px(-1.6)} ${px(-.8)} ${px(sag + 2.3)} ${px(H + 2.2)}" role="img" aria-label="${ad}: temsili mimari plan">
    <g class="mobilya">${mobilya}</g><g class="ince">${ince}</g><g class="kalin">${kalin}</g><g class="kapi">${kapi}</g><g class="cam">${cam}</g>
    ${Object.entries(s).map(([k, v]) => `<g class="katman k-${k}">${v}</g>`).join("")}<g>${yazi}</g>${olcu}</svg><figcaption>${ad}</figcaption></figure>`;
}

function planSvg(d) {
  return katlar(d).map(katCiz).join("") || "<p>Planı görmek için en az bir oda ekleyin.</p>";
}
