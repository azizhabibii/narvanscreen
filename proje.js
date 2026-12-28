// Müşteri sitesi ve firma sayfası ortak kullanır: varsayılan sayılar ve proje kodu.
const topla = (d, alan) => Object.entries(d.odalar).reduce((t, [oda, n]) => t + n * (ODALAR[oda][alan] || 0), 0);

function varsayilan(d, id) {
  if (id === "ekran4") return d.kat - 1; // girişte büyük ekran, diğer katlarda küçük
  return { vana: 1, diafon: 1, kilit: 1, garaj: 1, sulama: 2, tente: 1, kumanda: 1, ekran10: 1 }[id] ?? topla(d, id);
}
// d.fark: müşterinin varsayılana göre yaptığı artırma/azaltma
const adet = (d, id) => Math.max(0, varsayilan(d, id) + (d.fark[id] || 0));

// "3+1" gibi yazımı çözer. Sıra önemli değil: büyük sayı oda, küçük sayı salon ("1+2" = 2 oda 1 salon).
function duzenOku(yazi) {
  const m = yazi.trim().match(/^(\d{1,2})\s*\+\s*(\d)$/);
  if (!m) return null;
  const oda = Math.max(+m[1], +m[2]), salon = Math.min(+m[1], +m[2]);
  return oda >= 1 && oda <= 12 ? { oda, salon } : null;
}
function odaUret({ oda, salon }, tip, kat) {
  const calisma = oda >= 4 ? 1 : 0;
  return { salon, mutfak: 1, yatak: oda - calisma, calisma, banyo: oda <= 2 ? 1 : oda <= 4 ? 2 : 3, hol: kat, teras: tip === "villa" ? 1 : 0 };
}
const alanOner = ({ oda }, tip) => Math.round((30 + 35 * oda) * (tip === "villa" ? 1.6 : 1) / 5) * 5;

const adi = (d, ad) => ad[d.tip] || ad; // ev tipine göre değişen adlar

const BORU = { 2: "2 pipe", 4: "4 pipe" };
const SINIR = { m2: [20, 2000], kat: [1, 4], oda: [0, 12], adet: [0, 200] };
const sinirla = (n, [az, cok]) => Math.min(cok, Math.max(az, Math.round(n) || 0));
const ADETLER = Object.values(SISTEMLER).flatMap(s => Object.keys(s.adetler));

// Kod, katalogdaki sıraya bağlıdır: oda veya sistem ekleyip çıkarırsanız eski kodlar açılmaz.
function kodYaz(d) {
  const sira = (o, k) => Object.keys(o).indexOf(k);
  return "NS" + [sira(TIP, d.tip), sira(ASAMA, d.asama), sira(SINIF, d.sinif), d.boru, d.m2, d.kat,
    ...Object.keys(ODALAR).map(o => d.odalar[o] || 0),
    ...Object.keys(SISTEMLER).map(s => +d.sistemler.includes(s)),
    ...ADETLER.map(id => adet(d, id))].join(".");
}
function kodOku(metin) {
  const s = metin.match(/NS(\d+(?:\.\d+)+)/)?.[1].split(".").map(Number);
  const odalar = Object.keys(ODALAR), sistemler = Object.keys(SISTEMLER);
  if (s?.length !== 6 + odalar.length + sistemler.length + ADETLER.length) return null;
  const [tip, asama, sinif, boru, m2, kat] = s;
  const d = { tip: Object.keys(TIP)[tip], asama: Object.keys(ASAMA)[asama], sinif: Object.keys(SINIF)[sinif], boru: BORU[boru] ? boru : 2,
    m2: sinirla(m2, SINIR.m2), kat: sinirla(kat, SINIR.kat), fark: {} };
  if (!d.tip || !d.asama || !d.sinif) return null;
  let i = 6;
  d.odalar = Object.fromEntries(odalar.map(o => [o, sinirla(s[i++], SINIR.oda)]));
  d.sistemler = sistemler.filter(() => s[i++]);
  for (const id of ADETLER) d.fark[id] = sinirla(s[i++], SINIR.adet) - varsayilan(d, id);
  return d;
}
const evOzeti = d => `${TIP[d.tip]}, ${d.m2} m², ${d.kat} kat, ${ASAMA[d.asama][0].toLocaleLowerCase("tr")}`;
const odaOzeti = d => Object.keys(ODALAR).filter(o => d.odalar[o]).map(o => `${d.odalar[o]} ${ODALAR[o].ad.toLocaleLowerCase("tr")}`).join(", ");
// Bir sistemin seçilen sayıları: "3 hareket sensörü, 7 alarmlı kapı ve pencere"
const sistemOzeti = (d, s) => Object.entries(SISTEMLER[s].adetler).filter(([id]) => adet(d, id)).map(([id, ad]) => `${adet(d, id)} ${adi(d, ad)}${id === "fancoil" ? ` (${BORU[d.boru]})` : ""}`).join(", ");
