// Firma bilgileri, oda ve sistem tanımları. Burada fiyat yoktur.
const FIRMA = {
  ad: "narvanscreen",
  whatsapp: "",  // ör. "905321234567" (boşsa WhatsApp kişi seçtirir)
  eposta: "",    // ör. "teklif@firmaniz.com"
};
const TIP = { daire: "Daire", villa: "Villa veya müstakil" };
const ASAMA = {
  yeni: ["Yeni inşaat", "Kablolar henüz çekilmedi"],
  tadilat: ["Tadilat", "Duvarlar açılacak"],
  oturulan: ["Oturulan ev", "Kablo durumuna keşifte bakılır"],
};
const SINIF = { temel: ["Temel", "Sade ve işlevsel"], konfor: ["Konfor", "Şık ve kullanışlı"], premium: ["Premium", "En seçkin donanım"] };

// Oda başına varsayılan ihtiyaçlar. m2 plandaki büyüklüğü belirler.
const ODALAR = {
  salon:   { ad: "Salon", m2: 32, isik: 5, perde: 2, isitma: 1, fancoil: 1, klima: 1, kontak: 2, priz: 1 },
  mutfak:  { ad: "Mutfak", m2: 14, isik: 3, perde: 1, isitma: 1, kontak: 1, su: 1, priz: 1, hava: 1 },
  yatak:   { ad: "Yatak odası", m2: 16, isik: 3, perde: 1, isitma: 1, fancoil: 1, klima: 1, kontak: 1, priz: 1 },
  calisma: { ad: "Çalışma odası", m2: 11, isik: 2, perde: 1, isitma: 1, kontak: 1, priz: 1 },
  banyo:   { ad: "Banyo", m2: 7, isik: 2, isitma: 1, hareket: 1, su: 1, hava: 1 },
  hol:     { ad: "Hol", m2: 9, isik: 1, hareket: 1, kontak: 1 },
  teras:   { ad: "Teras veya bahçe", m2: 18, isik: 2, dis: true },
};

// adetler: müşterinin değiştirebildiği sayılar; başlangıç değeri odalardan hesaplanır.
// ek: "Daha fazla seçenek" altında durur.
const SISTEMLER = {
  isik:     { ad: "Aydınlatma", not: "Tek dokunuşla tüm ışıklar ve senaryolar", adetler: { isik: "aydınlatma hattı" } },
  perde:    { ad: "Perde ve panjur", not: "Saate veya güneşe göre açılıp kapanır", adetler: { perde: "motorlu perde", panjur: "motorlu panjur" } },
  isitma:   { ad: "Isıtma", not: "Yerden ısıtma veya petek, her odanın sıcaklığı ayrı ayarlanır", adetler: { isitma: "ısıtma bölgesi" } },
  fancoil:  { ad: "Fancoil", not: "Sıcaklık ve fan hızı her odada ayrı ayarlanır", adetler: { fancoil: "fancoil ünitesi" } },
  klima:    { ad: "Klima", not: "Duvardan ayarlanır, Daikin ve Mitsubishi Electric klimalarla çalışır", adetler: { klima: "Daikin klima", klimaMe: "Mitsubishi Electric klima" } },
  diafon:   { ad: "Diafon", not: "Kapıdaki görüntü evdeki dokunmatik ekrana gelir", adetler: { diafon: { daire: "apartman tipi kapı paneli", villa: "villa tipi kapı paneli" } } },
  guvenlik: { ad: "Hareket ve alarm", not: "Işıklar harekete göre yanar, kapı veya pencere açılınca haber verir", adetler: { hareket: "hareket sensörü", kontak: "alarmlı kapı ve pencere" } },
  uygulama: { ad: "Telefon ve ekran", not: "Seçtiğiniz tüm sistemleri telefondan, ekrandan veya sesle yönetin", adetler: { ekran10: "büyük ekran (10 inç)", ekran4: "küçük ekran (4 inç)" } },
  su:       { ad: "Su vanası", not: "Su kaçağında vanayı kendiliğinden kapatır", ek: true, adetler: { vana: "su vanası", su: "su kaçak sensörü" } },
  kilit:    { ad: "Akıllı kilit", not: "Kapı telefonla, istenirse parmak iziyle açılır", ek: true, adetler: { kilit: "akıllı kilit", parmak: "parmak izi okuyucu" } },
  garaj:    { ad: "Garaj ve bahçe kapısı", not: "Motorlu kapılar telefondan veya duvardan açılır", ek: true, adetler: { garaj: "motorlu kapı" } },
  sulama:   { ad: "Bahçe sulama", not: "Bölgeler saate göre sırayla sulanır", ek: true, adetler: { sulama: "sulama bölgesi" } },
  tente:    { ad: "Tente ve pergola", not: "Tek tuşla açılır, senaryolara katılır", ek: true, adetler: { tente: "motorlu tente" } },
  priz:     { ad: "Priz kontrolü", not: "Evden çıkarken seçtiğiniz prizlerin elektriği kesilir", ek: true, adetler: { priz: "kontrollü priz hattı" } },
  hava:     { ad: "Havalandırma", not: "Banyo ve mutfak aspiratörleri kendiliğinden çalışır", ek: true, adetler: { hava: "aspiratör" } },
  kumanda:  { ad: "Kablosuz kumanda", not: "Koltuktan veya yataktan ışık, perde ve senaryo", ek: true, adetler: { kumanda: "kumanda" } },
};
