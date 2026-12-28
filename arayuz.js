const $ = id => document.getElementById(id);
const ADIMLAR = ["Ev", "Odalar", "Sistemler", "Teklif iste"], ILERI = ["Devam", "Devam", "Teklif iste"];
const HAZIR = ["1+1", "2+1", "3+1", "4+1", "5+1"];
let duzen = "4+1", alanElle = false, adim = 0, sahne = null, plan = false, bekleyen;
const d = { tip: "villa", asama: "yeni", m2: alanOner(duzenOku(duzen), "villa"), kat: 2, odalar: odaUret(duzenOku(duzen), "villa", 2), sistemler: ["isik"], fark: {}, sinif: "konfor", boru: 2 };

// --- Parçalar ---
const secim = (ad, secili, liste, etiket, sinif = "secim") => `<span class="${sinif}" role="radiogroup" aria-label="${etiket}">${liste.map(([v, b]) => `<label><input type="radio" name="${ad}" value="${v}" ${v === secili ? "checked" : ""}><span>${b}</span></label>`).join("")}</span>`;
const deger = (tur, id) => tur === "oda" ? d.odalar[id] || 0 : tur === "adet" ? adet(d, id) : d[tur];
function ata(tur, id, n) {
  n = sinirla(n, SINIR[tur]);
  if (tur === "oda") d.odalar[id] = n;
  else if (tur === "adet") d.fark[id] = n - varsayilan(d, id);
  else d[tur] = n;
  if (tur === "m2") alanElle = true;
}
const sayi = (tur, id, ek = "") => `<input type="number" inputmode="numeric" id="${tur}-${id}" data-tur="${tur}" data-id="${id}" min="${SINIR[tur][0]}" max="${SINIR[tur][1]}" value="${deger(tur, id)}" ${ek}>`;
const sayac = (tur, id, ad) => `<span class="sayac">${sayi(tur, id)}<button type="button" data-yon="-1" aria-label="${ad}: azalt"><svg viewBox="0 0 16 16"><path d="M3.5 8h9"/></svg></button><button type="button" data-yon="1" aria-label="${ad}: artır"><svg viewBox="0 0 16 16"><path d="M3.5 8h9M8 3.5v9"/></svg></button></span>`;
const alan = (ad, ic, { id = "", not = "", icin = "" } = {}) => `<div class="kutu ${id}"><p class="ust">${icin ? `<label for="${icin}">${ad}</label>` : `<span>${ad}</span>`}${not}</p>${ic}</div>`;
const sistemler = suz => Object.entries(SISTEMLER).filter(([, x]) => suz(x)).map(([s, x]) => `<div class="sis">
    <label><input type="checkbox" data-sistem="${s}" aria-describedby="n-${s}" ${d.sistemler.includes(s) ? "checked" : ""}><span><svg viewBox="0 0 24 24" aria-hidden="true">${IKON[s]}</svg><b>${x.ad}</b><i></i></span><span class="gizli" id="n-${s}">${x.not}</span></label>
    <div class="adetler" data-grup="${s}">${s === "fancoil" ? alan("Boru sistemi", secim("boru", String(d.boru), Object.entries(BORU), "Boru sistemi")) : ""}${Object.entries(x.adetler).map(([id, ad]) => alan(adi(d, ad), sayac("adet", id, adi(d, ad)), { icin: `adet-${id}` })).join("")}</div></div>`).join("");
const ekran = (soru, not, yanit, ek = "") => `<div class="soru"><h1 tabindex="-1">${soru}</h1><p id="not" aria-live="polite">${not}</p></div><div class="yanit">${yanit}</div><div class="ek">${ek}</div>`;
const secilenler = () => d.sistemler.filter(s => s !== "uygulama" && sistemOzeti(d, s));
const IKON = {
  isik: '<path d="M12 2.5V8M5 15a7 7 0 0 1 14 0zM9.8 18a2.3 2.3 0 0 0 4.4 0"/>', perde: '<path d="M3 4h18M5 4c.3 6 .4 11-1.2 16h5.4c1-5 .9-11 .6-16M19 4c-.3 6-.4 11 1.2 16h-5.4c-1-5-.9-11-.6-16"/>',
  isitma: '<path d="M10 13.7V5a2 2 0 0 1 4 0v8.7a4 4 0 1 1-4 0zM12 9v8"/>', fancoil: '<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4c-3.4-2.6-2.6-7 .6-7 2.8 0 2.9 4-.6 7zM13.6 12c2.6-3.4 7-2.6 7 .6 0 2.8-4 2.9-7-.6zM12 13.6c3.4 2.6 2.6 7-.6 7-2.8 0-2.9-4 .6-7zM10.4 12c-2.6 3.4-7 2.6-7-.6 0-2.8 4-2.9 7 .6z"/>',
  klima: '<rect x="2.5" y="5" width="19" height="7.5" rx="1.5"/><path d="M6 9.5h12M7.5 15.5c0 2-1.5 2-1.5 4M12 15.5v4M16.5 15.5c0 2 1.5 2 1.5 4"/>', guvenlik: '<circle cx="12" cy="12" r="2"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
  diafon: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><circle cx="12" cy="7.5" r="2.2"/><path d="M10 12.5h4M10 14.5h4M12 18v.01"/>',
  su: '<path d="M12 3.2c3.7 4.3 5.8 7.2 5.8 10.2a5.8 5.8 0 0 1-11.6 0c0-3 2.1-5.9 5.8-10.2zM9 14a3 3 0 0 0 2.5 2.9"/>', kilit: '<rect x="5" y="10.5" width="14" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.5V17"/>',
  garaj: '<path d="M3 21V9l9-5.5L21 9v12M6.5 21V11.5h11V21M6.5 14.5h11M6.5 17.5h11"/>', sulama: '<path d="M12 21v-9M9 21h6M12 12c0-4-2.5-6.5-6-7M12 12c0-4 2.5-6.5 6-7M12 12c-1-2.5-3.5-3.5-6.5-3M12 12c1-2.5 3.5-3.5 6.5-3"/>',
  tente: '<path d="M3 4h18M4 4l-1 7c0 2.4 3 2.4 3 0 0 2.4 4 2.4 4 0 0 2.4 4 2.4 4 0 0 2.4 4 2.4 4 0 0 2.4 3 2.4 3 0l-1-7M5.5 13v8M18.5 13v8"/>', priz: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="12" cy="12" r="5"/><path d="M10 12v.01M14 12v.01"/>',
  hava: '<path d="M3 9h10.5a2.7 2.7 0 1 0-2.7-2.7M3 13h15a2.7 2.7 0 1 1-2.7 2.7M3 17h7.5a2.2 2.2 0 1 1-2.2 2.2"/>', kumanda: '<rect x="7.5" y="2.5" width="9" height="19" rx="2.5"/><circle cx="12" cy="7.5" r="1.8"/><path d="M10.5 13v.01M13.5 13v.01M10.5 16.5v.01M13.5 16.5v.01"/>', uygulama: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.7 18.5h2.6"/>',
};

const EKRAN = [
  () => ekran("Eviniz tek dokunuşla hazır", 'Evinizi tarif edin, akıllı ev teklifinizi hazırlayalım. <span class="ucb">Yukarıdaki düğmelerle evi deneyebilirsiniz.</span>', `<div class="alanlar">
    ${alan("Ev tipi", secim("tip", d.tip, [["daire", "Daire"], ["villa", "Villa / müstakil"]], "Ev tipi"), { id: "k-tip" })}
    ${alan("Oda düzeni", `<div class="duzen">${secim("duzen", duzen, HAZIR.map(h => [h, h]), "Oda düzeni")}<input id="duzenYazi" aria-label="Başka oda düzeni yazın, örneğin 1+2" aria-describedby="duzenNot" placeholder="Elle yazın" maxlength="7" autocomplete="off"></div>`, { id: "k-duzen", not: '<small id="duzenNot" aria-live="polite"></small>' })}
    ${alan("Toplam alan", `<label class="birim">${sayi("m2", "m2")}<span>m²</span></label>`, { id: "k-m2", icin: "m2-m2" })}
    ${alan("Kat sayısı", sayac("kat", "kat", "Kat sayısı"), { id: "k-kat", icin: "kat-kat" })}
    ${alan("Evin durumu", secim("asama", d.asama, Object.entries(ASAMA).map(([v, [ad]]) => [v, ad]), "Evin durumu"), { id: "k-asama", not: '<small id="asamaNot"></small>' })}</div>`),
  () => ekran("Odaları kontrol edin", "Oda düzeninize göre hazırladık, dilediğinizi değiştirin.", `<div class="odalar">${Object.entries(ODALAR).map(([id, o]) => alan(o.ad, sayac("oda", id, o.ad), { icin: `oda-${id}` })).join("")}</div>`),
  () => ekran("Neleri akıllı yapalım?", "Seçtiğiniz sistemin evde nasıl çalıştığını yukarıda görürsünüz.", `
    <div class="tuslar">${sistemler(x => !x.ek)}</div>
    <details id="fazla" ${d.sistemler.some(s => SISTEMLER[s].ek) ? "open" : ""}><summary>Daha fazla seçenek</summary><div class="tuslar">${sistemler(x => x.ek)}</div></details>`,
    alan("Donanım seviyesi", secim("sinif", d.sinif, Object.entries(SINIF).map(([v, [ad]]) => [v, ad]), "Donanım seviyesi"), { id: "k-sinif", not: '<small id="sinifNot"></small>' })),
  () => {
    if (!secilenler().length) return ekran("Henüz bir sistem seçmediniz", "Teklif isteyebilmek için aydınlatma, perde veya ısıtma gibi en az bir sistem açın.", `<button type="button" class="isikli" data-adim="2">Sistemleri seç</button>`);
    return ekran("İletişim bilgileriniz", 'Projenizi inceler, fiyat teklifini WhatsApp veya <span class="bir">e-posta</span> ile göndeririz.', `<form id="form">
        <label>Ad soyad<input name="ad" autocomplete="name" required maxlength="80"></label>
        <label>Telefon<input name="tel" type="tel" autocomplete="tel" required pattern="[0-9+\\(\\) ]{10,20}" title="En az 10 haneli telefon numarası"></label>
        <label>İl ve ilçe<input name="yer" required maxlength="80"></label>
        <label>E-posta (isteğe bağlı)<input name="eposta" type="email" autocomplete="email" maxlength="120"></label>
        <div class="gonder"><button class="isikli" value="whatsapp">WhatsApp ile teklif iste</button><button class="tus" value="eposta">E-posta ile teklif iste</button></div>
        <p id="sonuc" role="status">Hazır mesaj açılır, gönderdiğinizde bize ulaşır. Varsa mimari projenizi de mesaja ekleyin. Bilgileriniz bu sitede saklanmaz.</p>
      </form>`, `<dl>${[["Ev", evOzeti(d)], ["Odalar", odaOzeti(d)], ["Sistemler", d.sistemler.map(s => SISTEMLER[s].ad).join(", ")], ["Donanım", SINIF[d.sinif][0]]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`);
  },
];

const mesaj = f => ["Merhaba, akıllı ev projem için fiyat teklifi istiyorum.", "",
  `Ad soyad: ${f.get("ad")}`, `Telefon: ${f.get("tel")}`, ...(f.get("eposta") ? [`E-posta: ${f.get("eposta")}`] : []), `Yer: ${f.get("yer")}`, "",
  `Ev: ${evOzeti(d)}`, `Odalar: ${odaOzeti(d)}`, `Sistemler: ${d.sistemler.map(s => SISTEMLER[s].ad).join(", ")}`, "", `Proje kodu: ${kodYaz(d)}`].join("\n");

const SEMBOL = { // mimari plandaki semboller
  isik: '<circle cx="12" cy="12" r="7"/><path d="M7 7l10 10M17 7L7 17"/>', perde: '<path d="M2 9l4 6 4-6 4 6 4-6 4 6"/>',
  ...Object.fromEntries(Object.entries(HARFLER).map(([s, h]) => [s, `<circle cx="12" cy="12" r="8"/><text x="12" y="15.5">${h}</text>`])), guvenlik: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>',
  diafon: '<rect x="8" y="4" width="8" height="16"/>', kilit: '<circle cx="12" cy="12" r="5"/>', su: '<path d="M12 3q10 13 0 17q-10-4 0-17"/>', uygulama: '<path d="M4 11a11 11 0 0 1 16 0M8 15a6 6 0 0 1 8 0"/><circle cx="12" cy="19" r="1.2"/>',
};

// --- Ekranı duruma eşitleme ---
let cizilen = "";
function evCiz(odak) { // yalnız oda, alan, kat ya da tip değişince; yazarken her tuşta kurma
  const anahtar = JSON.stringify([d.odalar, d.m2, d.kat, d.tip]);
  if (anahtar !== cizilen) { cizilen = anahtar; $("plan").innerHTML = planSvg(d); clearTimeout(bekleyen); bekleyen = setTimeout(() => { senaryoBitir(); sahne?.kur(d, odak); }, 200); }
  const n = $("plan").querySelectorAll("figure").length;
  $("plan").className = d.sistemler.map(s => "v-" + s).join(" ") + ` kat${n}`;
  $("lejant").innerHTML = d.sistemler.filter(s => SEMBOL[s]).map(s => `<li><svg viewBox="0 0 24 24" aria-hidden="true"><g class="katman k-${s}">${SEMBOL[s]}</g></svg>${SISTEMLER[s].ad}</li>`).join("");
}
function esitle(yazilan, odak) { // yazılmakta olan alana dokunmaz
  for (const i of $("icerik").querySelectorAll("[data-tur]")) if (i !== yazilan) i.value = deger(i.dataset.tur, i.dataset.id);
  const not = $("duzenNot"), sn = $("sinifNot"), x = duzenOku(duzen);
  if (not) {
    if (!not.classList.contains("hata")) { not.textContent = `${x.oda} oda, ${x.salon ? x.salon + " salon" : "salon yok"}`; if (yazilan !== $("duzenYazi")) $("duzenYazi").value = HAZIR.includes(duzen) ? "" : duzen; }
    for (const r of document.getElementsByName("duzen")) r.checked = r.value === duzen; $("asamaNot").textContent = ASAMA[d.asama][1];
  }
  if (sn) { sn.textContent = SINIF[d.sinif][1]; for (const g of document.querySelectorAll("[data-grup]")) g.hidden = !d.sistemler.includes(g.dataset.grup); }
  evCiz(odak);
}
function duzenUygula() { const x = duzenOku(duzen); d.odalar = odaUret(x, d.tip, d.kat); if (!alanElle) d.m2 = alanOner(x, d.tip); }
function git(i, odakla = true) {
  $("icerik").style.setProperty("--yon", i < adim ? "-1.5rem" : "1.5rem"); adim = i; if (i > 1) senaryoBitir(); $("senaryo").hidden = !sahne || plan || i > 1; $("icerik").innerHTML = EKRAN[adim]();
  $("adimlar").innerHTML = ADIMLAR.map((a, i) => `<li><button type="button" data-adim="${i}" ${i === adim ? 'aria-current="step"' : ""}>${a}</button></li>`).join("");
  $("geri").hidden = !adim; $("ileri").hidden = adim === ADIMLAR.length - 1; $("ileri").textContent = ILERI[adim]; $("zemin").scrollTop = 0; esitle();
  if (odakla) document.querySelector("h1").focus({ preventScroll: true });
}
function goster() { // 3B ev ya da mimari plan
  $("planKart").hidden = !plan; $("senaryo").hidden = !sahne || plan || adim > 1; $("planDugme").setAttribute("aria-pressed", plan); document.body.classList.toggle("plan", plan); sahne?.dur(plan);
}
const yerlestir = () => { const ust = $("zemin").offsetTop; sahne?.alan({ x: 0, y: 44, w: innerWidth, h: Math.max(140, ust - 44), zemin: ust }); };

$("geri").onclick = () => git(adim - 1);
$("ileri").onclick = () => git(adim + 1);
$("zemin").addEventListener("click", e => {
  const a = e.target.closest("[data-adim]"), b = e.target.closest("[data-yon]"); if (a) return git(+a.dataset.adim); if (!b) return;
  const { tur, id } = b.parentElement.querySelector("input").dataset, n = deger(tur, id); ata(tur, id, n + +b.dataset.yon); esitle(null, tur === "oda" && deger(tur, id) > n ? (id === "hol" ? ["hol", "antre"] : id) : undefined);
});
$("planDugme").onclick = () => { plan = !plan; goster(); };
const SAATLER = { gunduz: 0, aksam: .48, gece: .95 }; // doga.js'teki SAAT tablosunda t
const saatSec = s => { document.documentElement.dataset.saat = s; $("saat").querySelector(`[value=${s}]`).checked = true; sahne?.saat(SAATLER[s]); };
$("saat").onchange = e => saatSec(e.target.value);
// Senaryolar: tek düğmeyle bütün ev. Sırası: düğmenin adı, günün saati, anlatımı, simgesi
const SENARYOLAR = {
  gunaydin: ["Günaydın", "gunduz", "perdeler sırayla açılır, ışıklar yumuşakça yanar.", '<path d="M7 16a5 5 0 0 1 10 0M2.5 16h19M6 20h12M12 4.5v3M4.8 8.3l1.9 1.9M19.2 8.3l-1.9 1.9"/>'],
  cik: ["Evden çıkıyorum", "", "ışıklar söner, perdeler kapanır, kapı kilitlenir, alarm kurulur.", '<path d="M13 3.5H5.5v17H13M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>'],
  eve: ["Eve geldim", "aksam", "kapı açılır, ışıklar yanar, ev sizi hazır karşılar.", '<path d="M3.5 11.5 12 4l8.5 7.5M6 9.5V20h12V9.5M10 20v-5.5h4V20"/>'],
  film: ["Film gecesi", "gece", "salon kararır, perdeler kapanır, televizyon açılır.", '<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8 20h8M10.5 8v5l4-2.5z"/>'],
};
let senaryo = "";
$("senaryo").innerHTML = Object.entries(SENARYOLAR).map(([s, [ad, , , ikon]]) => `<button type="button" data-senaryo="${s}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">${ikon}</svg><span>${ad}</span></button>`).join("");
function senaryoSec(s) { senaryo = s; for (const b of $("senaryo").children) b.setAttribute("aria-pressed", b.dataset.senaryo === s); }
function oyna(s) { const saat = SENARYOLAR[s][1]; senaryoSec(s); if (saat) saatSec(saat); sahne.senaryo(s); }
function senaryoBitir() { if (senaryo) { senaryoSec(""); sahne?.sistem(d.sistemler); } } // ev, seçili sistemlerin olağan hâline döner
$("senaryo").onclick = e => { const s = e.target.closest("button")?.dataset.senaryo; if (s) { oyna(s); $("not").textContent = `${SENARYOLAR[s][0]}: ${SENARYOLAR[s][2]}`; } };
$("icerik").addEventListener("input", e => {
  const t = e.target;
  if (t.id === "duzenYazi") {
    const bos = !t.value.trim(), x = duzenOku(t.value); $("duzenNot").classList.toggle("hata", !bos && !x);
    if (!bos && !x) return void ($("duzenNot").textContent = "Örneğin 1+2 veya 6+1 yazın");
    if (x) { duzen = t.value.replace(/\s/g, ""); duzenUygula(); }
    esitle(t);
  } else if (t.dataset.tur && t.value !== "") {
    const n = +t.value, [az, cok] = SINIR[t.dataset.tur];
    if (n >= az && n <= cok) { ata(t.dataset.tur, t.dataset.id, n); esitle(t); } // yarım yazılan sayı bekler, çıkışta sınırlanır
  }
});
$("icerik").addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.tur) { if (t.value !== "" && +t.value !== deger(t.dataset.tur, t.dataset.id)) ata(t.dataset.tur, t.dataset.id, +t.value); }
  else if (t.dataset.sistem) {
    const s = t.dataset.sistem; d.sistemler = Object.keys(SISTEMLER).filter(x => x === s ? t.checked : d.sistemler.includes(x));
    $("not").textContent = `${SISTEMLER[s].ad}: ${t.checked ? SISTEMLER[s].not[0].toLocaleLowerCase("tr") + SISTEMLER[s].not.slice(1) : "teklife eklenmeyecek"}.`; sahne?.sistem(d.sistemler, t.checked && s);
  } else if (t.name === "duzen") { duzen = t.value; $("duzenNot").classList.remove("hata"); duzenUygula(); }
  else if (t.name === "tip") { d.tip = t.value; d.kat = t.value === "villa" ? 2 : 1; duzenUygula(); }
  else if (t.name === "boru") d.boru = +t.value;
  else if (t.type === "radio") d[t.name] = t.value;
  else return;
  esitle();
});
$("icerik").addEventListener("focusin", e => { if (e.target.matches(".alanlar input:not([type=radio]), .sayac input")) e.target.select?.(); });
$("icerik").addEventListener("submit", e => {
  e.preventDefault();
  const yazi = mesaj(new FormData(e.target)), m = encodeURIComponent(yazi), posta = e.submitter?.value === "eposta";
  const adres = posta ? `mailto:${FIRMA.eposta}?subject=${encodeURIComponent("Akıllı ev teklif talebi")}&body=${m}` : `https://wa.me/${FIRMA.whatsapp}?text=${m}`;
  if (posta) location.href = adres; else open(adres, "_blank", "noopener");
  // Bazı tarayıcılar ve gömülü sayfalar pencere açtırmaz: bağlantı ve kopyalama yedek yoldur
  $("sonuc").innerHTML = `Hazır mesajı ${posta ? "e-posta uygulamanızdan" : "WhatsApp'tan"} gönderdiğinizde projeniz bize ulaşır. Açılmadıysa <a target="_blank" rel="noopener">buradan açın</a> veya <button type="button">mesajı kopyalayın</button>.`;
  $("sonuc").querySelector("a").href = adres;
  $("sonuc").querySelector("button").onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText(yazi); b.textContent = "mesaj kopyalandı"; } catch { const t = document.createElement("textarea"); t.readOnly = true; t.value = yazi; t.rows = 6; t.setAttribute("aria-label", "Hazır mesaj"); $("sonuc").append(t); t.select(); } };
});

// --- Açılış: ilk gelişte ev "Eve geldim" senaryosunu kendiliğinden oynar ---
let gosteri = true;
async function basla() {
  try {
    sahne = null; $("sahne").replaceChildren(); $("etiketler").replaceChildren(); const s = await sahneKur($("sahne"), $("etiketler")); sahne = s; yerlestir(); await s.kur(d); s.sistem(d.sistemler); s.saat(SAATLER[document.documentElement.dataset.saat]);
    document.body.classList.add("hazir"); $("araclar").hidden = false; goster(); if (gosteri && adim === 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) oyna("eve"); gosteri = false; $("sahne").firstChild.addEventListener("webglcontextlost", () => { sahne?.dur(true); basla(); }, { once: true });
  } catch (e) { // WebGL ya da bağlantı yoksa mimari plan gösterilir
    console.warn("3B görünüm açılamadı, mimari plan gösteriliyor", e); sahne = null; plan = true; document.body.classList.remove("hazir"); $("araclar").hidden = true; goster();
  }
  $("yukleniyor").hidden = true;
}
// Paylaşılan sayfa yeni sürüme geçerken ziyaretçinin girdikleri korunur
const sicak = window.claude?.hot;
function ac(s) {
  if (s?.d) { gosteri = false; Object.assign(d, s.d); ({ duzen, alanElle } = s); }
  $("firma").textContent = FIRMA.ad; git(s?.adim || 0, false); for (const [ad, x] of s?.form || []) if ($("form")?.[ad]) $("form")[ad].value = x;
  new ResizeObserver(yerlestir).observe($("zemin")); addEventListener("resize", yerlestir); basla();
}
sicak?.snapshot?.(() => ({ d, duzen, alanElle, adim, form: $("form") ? [...new FormData($("form"))] : [] }));
sicak?.ready ? sicak.ready(ac) : ac(sicak?.data);
