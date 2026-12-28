// Evin çevresi: gökyüzü ve bulutlar, güneş, ağaçlar, çim, çiçekler, göl kıyısı, ormanlı tepeler. sahne.js kullanır.
const DOGA = (() => {
  // Bütün gölgelendiricilerin paylaştığı değişkenler ve yardımcılar
  const ORTAK = /* glsl */`
    uniform sampler2D uGur, uGokDoku, uBulut; uniform highp sampler2DArray uDoku, uYap, uEgim; uniform highp sampler2D uMal; uniform highp sampler2DShadow uGolge, uUst;
    uniform mat4 uGolgeM, uUstM; uniform vec2 uGolgeR; uniform float uOku; uniform vec3 uGunesD, uGunesR, uBulutI; uniform float uAksam;
    uniform vec3 uTepe, uOrta, uUfuk, uKarsi, uParla, uGokI; uniform vec2 uGunes; uniform float uT, uEsinti, uGece, uSis;
    const float PI = 3.14159265;
    float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float fb(vec2 p){ return dot(textureLod(uGur,p,0.),vec4(.53,.27,.13,.07)); }
    float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
    // piksel başına dönüş: az okumayla yumuşak gölge
    float titre(vec2 p){ return 6.2832*fract(52.9829*fract(dot(p,vec2(.06711,.00584)))); }
    vec3 gokTaban(vec3 d){
      float h = max(d.y,0.), a = dot(normalize(d.xz+1e-5),uGunes)*.5+.5;
      vec3 c = mix(uTepe,uOrta,exp(-h*2.7)); c = mix(c,mix(uKarsi,uUfuk,smoothstep(.3,1.,a)),exp(-h*8.));
      return c + uParla*pow(a,14.)*exp(-h*11.);
    }
    vec3 gokOku(vec3 d){ return textureLod(uGokDoku,vec2(atan(d.x,d.z)/(2.*PI)+.5,asin(clamp(d.y,0.,1.))/(PI*.5)),0.).rgb; }
    // Gezen esinti: geniş dalgalar rüzgâr yönünde ilerler, üstüne küçük oynamalar biner
    vec2 ruzgar(vec3 p){ float g = textureLod(uGur,p.xz*.0055-uT*vec2(.021,.005),0.).r, k = textureLod(uGur,p.xz*.021-uT*vec2(.052,.013),0.).g; return vec2(1.,.22)*uEsinti*(smoothstep(.3,.85,g)*1.25+(k-.35)*.55); }
    vec3 sisle(vec3 c, vec3 p){ vec3 v = p-cameraPosition; float m = length(v); return mix(c,gokTaban(normalize(vec3(v.x/m,.035,v.z/m)))*.82,1.-exp(-max(0.,m-42.)*uSis)); }
    // Güneş (gece ay) görünüyor mu: gölge haritasından yumuşak okuma. a: piksel başına dönüş
    float gunesli(vec3 p, float a){ if (uGunesR.g<2e-5) return 0.; vec3 q = (uGolgeM*vec4(p,1.)).xyz; if (any(greaterThan(abs(q-.5),vec3(.495)))) return 1.; float t = 0.; for (float f=0.;f<uOku;f++){ float r = sqrt((f+.5)/uOku); t += textureLod(uGolge,vec3(q.xy+r*uGolgeR.x*vec2(cos(a+f*2.4),sin(a+f*2.4)),q.z),0.); } return t/uOku; }
    float gunesli1(vec3 p){ vec3 q = (uGolgeM*vec4(p,1.)).xyz; return uGunesR.g<2e-5 ? 0. : any(greaterThan(abs(q-.5),vec3(.495))) ? 1. : textureLod(uGolge,q,0.); } // köşe başına: tek okuma
    // Göğün ne kadarı açık: tepeden bakan haritayı geniş yarıçapla okur; saçak ve ağaç altı koyulaşır
    float acik(vec3 p, float a){ vec3 q = (uUstM*vec4(p,1.)).xyz; if (any(greaterThan(abs(q-.5),vec3(.495)))) return 1.; float t = 0.; for (float f=0.;f<uOku;f++){ float r = sqrt((f+.5)/uOku); t += textureLod(uUst,vec3(q.xy+r*uGolgeR.y*vec2(cos(a+f*2.4),sin(a+f*2.4)),q.z),0.); } return t/uOku; }
    // Dışarıdaki bir yüzeye gelen ışık: gök, güneş, yerden seken
    vec3 disIsik(vec3 p, vec3 n, float a){
      vec3 yer = uGunesR*vec3(.095,.105,.055)+uGokI*.12, yan = uGokI*.5+yer*.55, c = n.y>0. ? mix(yan,uTepe*.6+uOrta*.6,n.y) : mix(yan,yer,-n.y);
      float nl = dot(n,uGunesD);
      return c*mix(.26,1.,acik(p+n*.35+vec3(0.,.04,0.),a))+(nl>0. ? uGunesR*nl*gunesli(p+n*.045,a) : vec3(0.))+uParla*.06*max(0.,dot(n,vec3(uGunes.x,.1,uGunes.y)))*uAksam;
    }
  `;

  const GOK = /* glsl */`
    vec3 gok(vec3 d){
      vec3 c = gokTaban(d); if (d.y < .002) return c;
      vec2 bu = vec2(atan(d.x,-d.z)/1.7+.5+uT*.00035,min(asin(min(d.y,1.))/.56,.995)), bk = vec2(.00045,.0014); vec4 b = (textureLod(uBulut,bu+bk,0.)+textureLod(uBulut,bu-bk,0.)+textureLod(uBulut,bu+bk*vec2(1.,-1.),0.)+textureLod(uBulut,bu+bk*vec2(-1.,1.),0.))*.25; b = mix(vec4(1.,0.,0.,0.),b,1.-smoothstep(.40,.53,d.y));
      vec2 s = vec2(atan(d.x,d.z)*95.,d.y*150.), h = floor(s); float q = h21(h), l = length(fract(s)-vec2(.2+.6*h21(h+7.),.2+.6*h21(h+3.)));
      c += step(.965,q)*smoothstep(.09,.0,l)*uGece*uGece*smoothstep(.05,.35,d.y)*(.55+.45*sin(uT*(1.+3.*q)+q*90.))*(q-.96)*22.*vec3(.8,.9,1.);
      return c*b.r+uBulutI*mix(b.g,b.b,uAksam)+(uOrta*.75+uTepe*.35+uKarsi*.25)*b.a;
    }
  `;

  // --- Bulutlar: açılışta bir kez hesaplanır. r: arkası görünen pay, g: gündüz güneşi, b: akşam güneşi, a: gök ışığı ---
  const GUR3 = /* glsl */`uniform float uZ; 
    vec3 h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
    float hucre(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p); float m = 1.; for (int x=-1;x<2;x++) for (int y=-1;y<2;y++) for (int z=-1;z<2;z++){ vec3 o = vec3(x,y,z), q = o+h3(mod(i+o,n)+n)-f; m = min(m,dot(q,q)); } return 1.-min(1.,sqrt(m)); }
    float per(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.); float t = 0.; for (int k=0;k<8;k++){ vec3 o = vec3(k&1,(k>>1)&1,(k>>2)&1), w = mix(1.-u,u,o); t += w.x*w.y*w.z*dot(h3(mod(i+o,n)+n*7.)*2.-1.,f-o); } return t; }
    void main(){ vec3 p = vec3(v,uZ); float a = per(p,4.)+.5*per(p,8.)+.25*per(p,16.), w = hucre(p,4.)*.625+hucre(p,8.)*.25+hucre(p,16.)*.125, d = hucre(p,6.)*.6+hucre(p,12.)*.28+hucre(p,24.)*.12; gl_FragColor = vec4(clamp((a*.9+.5)*.45+w*.75-.08,0.,1.),d,0.,1.); }`;
  const BULUT = /* glsl */`uniform highp sampler3D uN3; uniform vec3 uS1, uS2; uniform float uAdim;
    float yog(vec3 p){ float h = (p.y-1.15)/1.25; if (h<0.||h>1.) return 0.; float k = smoothstep(.40,.66,fb(p.xz*.0125+vec2(.31,.66)));
      float s = textureLod(uN3,p*.21,0.).r, y = smoothstep(0.,.06,h)*(1.-smoothstep(.12+.62*k,.42+.62*k,h)), d = s*(.35+.65*y)-(1.-.50*k*y); if (d<-.05) return 0.; d -= (1.-textureLod(uN3,p*vec3(.95,1.1,.95)+.3,0.).g)*.17; return clamp(d*7.,0.,1.); }
    float isik(vec3 p, vec3 s){ float t = 0., a = .035; for (int i=0;i<6;i++){ p += s*a; t += yog(p)*a; a *= 1.55; } t *= 13.; return .62*exp(-t)+.38*exp(-t*.22); }
    void main(){ float el = v.y*.56, az = (v.x-.5)*1.7; vec3 d = vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); gl_FragColor = vec4(1.,0.,0.,0.); if (d.y<.018) return;
      float a = 1.15/d.y, b = min(2.4/d.y,a+11.), n = (b-a)/uAdim, t = a+n*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))), T = 1.; vec3 c = vec3(0.);
      for (float i=0.;i<uAdim;i++){ vec3 p = d*t; float y = yog(p); if (y>.003) { float g = exp(-y*n*11.), w = T*(1.-g); c += w*vec3(isik(p,uS1),isik(p,uS2),.35+.65*clamp((p.y-1.15)/1.,0.,1.)); T *= g; if (T<.02) break; } t += n; }
      float pus = exp(-a*.030); gl_FragColor = vec4(mix(1.,T,pus),c*pus); }`;

  // --- Bitki dokuları: gerçek yaprakların taramasından arac/bitki.py ile pişirilir (Poly Haven, CC0). Katman sırası budur ---
  const BITKI = ["ihlamur", "hus", "zeytin", "cali", "cicek", "cim", "cimust", "kabuk", "kabukacik"], KAT = Object.fromEntries(BITKI.map((a, i) => [a, i]));
  // Dosyada yan yana üç kare var: renk | örtü | r, g: eğim, b: çiçek
  const KOPYA = /* glsl */`uniform sampler2D uResim; uniform int uKare; vec3 kare(float k, vec2 p){ return textureLod(uResim,vec2((k+clamp(p.x,.0005,.9995))/3.,1.-p.y),0.).rgb; }
    void main(){ if (uKare==0) gl_FragColor = vec4(kare(0.,v),kare(1.,v).r); else if (uKare==1) gl_FragColor = vec4(kare(2.,v),1.);
      else { vec3 c = pow(kare(0.,v.yx),vec3(2.2)); float k = lum(c)/.060; gl_FragColor = vec4(clamp(k*mix(vec3(1.),c/vec3(.167,.034,.004)/max(k,.05),.10)*.5,0.,1.),.5); } }`; // 2: ahşap, tonu malzemeden gelsin diye ortalamaya bölünür

  // Günün saatleri. Renkler doğrusal ışık değerleridir. a, e: güneşin (gece ayın) yönü ve yüksekliği, derece; a=0 evin önü, eksi sol
  const SAAT = [
    { t: 0, tepe: [.040, .108, .290], orta: [.105, .205, .385], ufuk: [.34, .405, .465], karsi: [.29, .38, .475], parla: [.20, .19, .16], gokI: [.235, .280, .345], gunes: [1.42, 1.30, 1.08], bulut: [.92, .88, .82], sis: .0014, gece: 0, aksam: 0, a: -40, e: 33 },
    { t: .30, tepe: [.050, .098, .200], orta: [.135, .178, .250], ufuk: [.52, .37, .23], karsi: [.21, .23, .30], parla: [.90, .50, .20], gokI: [.125, .140, .170], gunes: [1.30, .92, .55], bulut: [.92, .70, .48], sis: .0018, gece: 0, aksam: .4, a: -60, e: 20 },
    { t: .48, tepe: [.062, .112, .215], orta: [.190, .205, .250], ufuk: [.62, .33, .165], karsi: [.26, .215, .24], parla: [1.5, .66, .22], gokI: [.200, .185, .200], gunes: [1.00, .50, .19], bulut: [.95, .50, .27], sis: .0020, gece: 0, aksam: 1, a: -74, e: 10 },
    { t: .66, tepe: [.0110, .0240, .064], orta: [.040, .056, .102], ufuk: [.235, .104, .058], karsi: [.052, .052, .092], parla: [.62, .205, .050], gokI: [.044, .049, .064], gunes: [1e-5, 1e-5, 1e-5], bulut: [.22, .088, .052], sis: .0030, gece: .15, aksam: 1, a: -160, e: 2 },
    { t: .84, tepe: [.0062, .0145, .043], orta: [.0170, .0320, .076], ufuk: [.054, .044, .062], karsi: [.024, .032, .066], parla: [.105, .037, .016], gokI: [.0270, .0340, .0520], gunes: [.0340, .0450, .0640], bulut: [.034, .036, .050], sis: .0022, gece: .65, aksam: .6, a: 38, e: 42 },
    { t: 1, tepe: [.0066, .0145, .0420], orta: [.0150, .0275, .0640], ufuk: [.0260, .0330, .0560], karsi: [.0180, .0260, .0520], parla: [.0090, .0056, .0046], gokI: [.0350, .0450, .0680], gunes: [.1100, .1420, .1950], bulut: [.0420, .0520, .0740], sis: .0020, gece: 1, aksam: 0, a: 38, e: 42 },
  ];
  const yon = (a, e) => [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)], DER = Math.PI / 180;
  function saat(U, t) {
    const i = Math.min(SAAT.length - 2, SAAT.findIndex((s, i) => t <= (SAAT[i + 1]?.t ?? 1))), a = SAAT[i], b = SAAT[i + 1], k = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), d = x => a[x] + (b[x] - a[x]) * k;
    for (const [u, ad] of [["uTepe", "tepe"], ["uOrta", "orta"], ["uUfuk", "ufuk"], ["uKarsi", "karsi"], ["uParla", "parla"], ["uGokI", "gokI"], ["uGunesR", "gunes"], ["uBulutI", "bulut"]]) U[u].value.set(...a[ad].map((x, e) => Math.exp(Math.log(x) * (1 - k) + Math.log(b[ad][e]) * k)));
    U.uGece.value = d("gece"); U.uAksam.value = d("aksam"); U.uSis.value = d("sis"); const g = yon(d("a") * DER, Math.max(2, d("e")) * DER); U.uGunesD.value.set(...g); U.uGunes.value.set(g[0], g[2]).normalize();
  }

  // --- Ağaç üretici: taç, üst üste binen yaprak kümelerinden oluşur ---
  const birim = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, top = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), carp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, uzak = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // boy: ağaç boyu. taç: yarıçap/boy ve basıklık. lob: küme sayısı. govde: yarıçap. kart: dal sayısı ve ölçüsü. ton, kabuk: fotoğrafın rengini çarpan
  const TUR = {
    ihlamur: { boy: [9.5, 11], tac: [.34, .92], lob: 15, govde: .22, kart: 5200, olcu: [.75, 1.10], doku: KAT.ihlamur, ton: [.56, .62, .70], kabuk: [1.2, 1.25, 1.3], kabukK: KAT.kabuk },
    hus: { boy: [9, 10.5], tac: [.185, 1.95], lob: 17, govde: .10, kart: 3300, olcu: [.65, 1.0], doku: KAT.hus, ton: [.84, .86, .95], kabuk: [.95, 1.02, 1.18], kabukK: KAT.kabukacik },
    zeytin: { boy: [4.6, 5.2], tac: [.42, .74], lob: 11, govde: .17, kart: 3000, olcu: [.62, .92], doku: KAT.zeytin, ton: [1.0, 1.05, 1.3], kabuk: [1.5, 1.7, 1.8], kabukK: KAT.kabuk },
    cali: { boy: [1.25, 1.5], tac: [.62, .72], lob: 7, govde: 0, kart: 620, olcu: [.34, .50], doku: KAT.cali, ton: [.52, .74, .52], kabuk: [1, 1, 1], kabukK: KAT.kabuk },
    cicek: { boy: [.85, 1.05], tac: [.66, .70], lob: 7, govde: 0, kart: 420, olcu: [.34, .48], doku: KAT.cicek, ton: [1.0, 1.25, 1.1], kabuk: [1, 1, 1], kabukK: KAT.kabuk },
  };
  // Her köşe: konum, normal, u = [doku x, y, katman (-1 kabuk)], e = [esneklik, salınım fazı, açıklık]
  function agac(tur, tohum, sik = 1) {
    const S = TUR[tur], r = MODEL.tohumla(tohum * 7907 + 13), A = (a, b) => a + (b - a) * r(), P = [], N = [], U = [], E = [], I = [], Kart = []; let faz = 0;
    const kose = (p, n, u, e, ao) => { P.push(...p); N.push(...n); U.push(...u); E.push(e, faz, ao); return P.length / 3 - 1; };
    const rast3 = () => { const z = A(-1, 1), f = A(0, 2 * Math.PI), q = Math.sqrt(1 - z * z); return [q * Math.cos(f), z, q * Math.sin(f)]; };
    const boru = (nok, r0, r1, e0, e1, kes) => {
      let x = Math.abs(birim(top(nok[1], nok[0], -1))[1]) > .9 ? [1, 0, 0] : [0, 1, 0], uz = 0; const b0 = P.length / 3;
      nok.forEach((p, i) => { const t = birim(top(nok[Math.min(nok.length - 1, i + 1)], nok[Math.max(0, i - 1)], -1)), a = birim(carp(t, x)); x = carp(a, t); const k = i / (nok.length - 1), R = r0 + (r1 - r0) * k; if (i) uz += uzak(p, nok[i - 1]);
        for (let j = 0; j <= kes; j++) { const q = 2 * Math.PI * j / kes, n = a.map((c, e) => c * Math.cos(q) + x[e] * Math.sin(q)); kose(top(p, n, R * (i || e0 ? 1 : 1.7)), n, [j / kes, uz, -1], e0 + (e1 - e0) * k, .95 - .55 * e1); } });
      for (let i = 0; i < nok.length - 1; i++) for (let j = 0; j < kes; j++) { const a = b0 + i * (kes + 1) + j, b = a + kes + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    };
    const kart = (p, n, boy, ao, e, doku) => { const b = birim(top(rast3(), n, A(.1, 1))), a = birim(carp(b, rast3())), c = [[-1, -.35], [1, -.35], [1, .65], [-1, .65]].map(([s, t], i) => kose(top(top(p, a, s * boy / 2), b, t * boy), n, [s / 2 + .5, t + .35, doku], e * (i > 1 ? 1 : .8), ao)); Kart.push([c[0], c[1], c[2], c[0], c[2], c[3]]); };

    const boy = A(...S.boy), R = boy * S.tac[0], Ry = R * S.tac[1], m = [S.govde ? A(-.3, .3) : 0, boy - Ry, S.govde ? A(-.3, .3) : 0], lob = [];
    for (let i = 0; i < S.lob; i++) { const y = 1 - 2 * (i + .5) / S.lob, f = i * 2.39996 + A(-.5, .5), q = Math.sqrt(1 - y * y), k = A(.50, .70), c = [m[0] + q * Math.cos(f) * R * k, m[1] + y * Ry * k, m[2] + q * Math.sin(f) * R * k]; lob.push({ c, r: R * A(.38, .56) * (Ry > R ? 1.05 : 1), faz: r() }); }
    lob.push({ c: m, r: R * .55, faz: .5 });
    if (S.govde) { // gövde ve taca giren dallar
      const kol = tur === "zeytin" ? 3 : 1, orta = Array.from({ length: 6 }, (_, i) => [m[0] * (i / 5) ** 2 + A(-.05, .05) * i * .5, -.25 + (m[1] + .25) * i / 5, m[2] * (i / 5) ** 2 + A(-.05, .05) * i * .5]);
      if (kol === 1) boru(orta, S.govde, S.govde * .42, 0, .18, 10); else for (let k = 0; k < kol; k++) { const f = k * 2.1 + .4; boru(orta.map((p, i) => [p[0] + Math.cos(f) * (.05 + i * .11) + A(-.05, .05), p[1], p[2] + Math.sin(f) * (.05 + i * .11) + A(-.05, .05)]), S.govde * .72, S.govde * .34, 0, .18, 8); }
      for (const l of lob) { faz = l.faz; const k = Math.min(4, 2 + Math.floor(r() * 3)), a = orta[k], n = Array.from({ length: 5 }, (_, i) => { const t = i / 4; return [a[0] + (l.c[0] - a[0]) * t, a[1] + (l.c[1] - a[1]) * t ** .8, a[2] + (l.c[2] - a[2]) * t]; }); boru(n, S.govde * .34, S.govde * .10, .12, .45, 5); }
    }
    const alanT = lob.reduce((s, l) => s + l.r ** 2, 0), buyut = Math.min(3, 1 / Math.sqrt(sik));
    for (const l of lob) for (let i = 0, n = Math.round(S.kart * sik * l.r ** 2 / alanT); i < n; i++) {
      const v = rast3(), p = top(l.c, v, l.r * A(.72, 1.10)); let en = 9; for (const o of lob) if (o !== l) en = Math.min(en, uzak(p, o.c) / o.r); if (en < .68) continue; // başka kümenin içinde kalan görünmez
      const c = [(p[0] - m[0]) / R, (p[1] - m[1]) / Ry, (p[2] - m[2]) / R], k = Math.hypot(...c), ao = (.16 + .84 * yumusak(.50, 1.08, k)) * (.66 + .34 * (v[1] * .5 + .5)) * (.55 + .45 * yumusak(.68, 1.25, en)), n3 = birim(top(top(v, birim(c), .75), [0, .25, 0])); faz = l.faz + v[0] * .1;
      if (p[1] < .05) continue; kart(p, n3, A(...S.olcu) * buyut, ao, S.govde ? .35 + .55 * k : .25 + .35 * k, S.doku);
    }
    for (let i = Kart.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [Kart[i], Kart[j]] = [Kart[j], Kart[i]]; } // karışık sıra: baştan alınan her parça bütün taca yayılır, yansımada azaltılır
    return { p: new Float32Array(P), n: new Float32Array(N), u: new Float32Array(U), e: new Float32Array(E), i: new Uint32Array(I.concat(Kart.flat())), dal: I.length, boy };
  }

  // --- Yerleşim ---
  const kiyi = x => 8.6 + .9 * Math.sin(x * .13 + 1) + .45 * Math.sin(x * .33) + .012 * Math.abs(x);
  const zemin = (x, z) => { const d = kiyi(x) - z; return -.55 + 1.02 * yumusak(-1.6, 2.6, d) + .10 * Math.sin(x * .21 + z * .1) * yumusak(12, 24, d) + Math.max(0, d - 34) * .055 + .5 * yumusak(20, 60, Math.abs(x)) * yumusak(1, 12, d); };
  function kur({ THREE, golge, ekle, PENCERE, az }) {
    const nit = (G, ad, v, n) => G.setAttribute(ad, new THREE.BufferAttribute(v, n));
    // Çim ve kıyı
    const nx = 170, nz = 110, P = new Float32Array((nx + 1) * (nz + 1) * 3), Ky = new Float32Array((nx + 1) * (nz + 1)), I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const a = 2 * i / nx - 1, x = Math.sign(a) * Math.abs(a) ** 1.7 * 260, z = 13 - (j / nz) ** 2 * 200, k = j * (nx + 1) + i; P.set([x, zemin(x, z), z], k * 3); Ky[k] = kiyi(x) - z; if (i < nx && j < nz) I.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
    const T = new THREE.BufferGeometry(); nit(T, "position", P, 3); nit(T, "aK", Ky, 1); T.setIndex(I);
    const CIM = /* glsl */`vec3 cim(vec2 p){ float a = fb(p*.031), b = texture(uGur,p*.17).g; vec3 f = mix(pow(texture(uYap,vec3(p/1.6,6.)).rgb,vec3(2.2)),pow(texture(uYap,vec3(mat2(.8,.6,-.6,.8)*p/2.3,6.)).rgb,vec3(2.2)),smoothstep(.4,.6,texture(uGur,p*.09).r)); return f*mix(vec3(2.3,3.2,4.6),vec3(3.7,4.3,7.0),smoothstep(.25,.75,a*.6+b*.4)); }`;
    ekle(T, golge(PENCERE + "attribute float aK; varying vec3 vD, vI; varying float vK; void main(){ vD = position; vK = aK; vI = pencereNokta(position); gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }", CIM + /* glsl */`varying vec3 vD, vI; varying float vK;
      void main(){ vec2 p = vD.xz; float n = dot(texture(uGur,p*.9),vec4(.2,.3,.3,.2)), t = texture(uGur,p*3.1).b; vec3 c = cim(p), tas = mix(vec3(.17,.155,.13),vec3(.36,.33,.28),t)*(.6+.8*n), N = normalize(vec3((texture(uGur,p*.7).b-.5)*.5,1.,(texture(uGur,p*.7+.4).b-.5)*.5));
        c = mix(tas,c,smoothstep(.40,1.0,vK*.9+(n-.5)*1.3)); c *= mix(.42,1.,smoothstep(-.1,.45,vK*.55-.15)); gl_FragColor = vec4(sisle(c*(disIsik(vD,N,titre(gl_FragCoord.xy))+vI),vD),1.); }`));

    // Ağaçlar
    const agacVS = PENCERE + /* glsl */`attribute vec3 aU, aE; uniform float uBoy; varying vec3 vD, vI, vN, vU, vG; varying float vS; flat varying float vR;
      void main(){ mat4 M = modelMatrix*instanceMatrix; vec3 kok = M[3].xyz; vec4 w = M*vec4(position,1.); float s = length(M[1].xyz), y = max(position.y,0.)/uBoy, f = aE.y*6.2832+kok.x*.7; vec2 q = ruzgar(w.xyz);
        vec2 k = q*y*y*.030*uBoy*s+q*aE.x*.11*s*(1.+.5*sin(uT*1.7+f)+.32*sin(uT*2.9+f*2.3)); w.xz += k; w.y -= dot(k,k)/(uBoy*s);
        if (aU.z>-.5) w.xyz += .022*s*aU.y*(.22+length(q))*vec3(sin(uT*5.1+f*7.+position.x*5.),sin(uT*6.3+f*5.+position.z*4.),cos(uT*4.2+f*9.));
        vD = w.xyz; vU = aU; vR = h21(kok.xz*.37); vN = mat3(M)*normal/s; vec3 b = abs(vN.y)<.9 ? vec3(0.,1.,0.) : vec3(1.,0.,0.); vG = vec3(aE.z,0.,0.); vS = 0.; vI = vec3(0.);
        #ifndef GOLGEDE
        vS = 1.; if (kok.z>-20.) { vS = gunesli1(w.xyz+vN*.18*s); if (uAksam+uGece>.02) vI = pencereNokta(w.xyz)+vec3(1.,.64,.32)*1.7*uGece*exp(-max(0.,w.y-.8)*.34)*(.62-.38*vN.y)*(uBoy>2. ? 1. : .16); }
        #endif
        gl_Position = projectionMatrix*viewMatrix*w; }`;
    const ORTU = /* glsl */`uniform float uSert; float ortu(vec3 u, out vec4 t){ if (u.z<-.5) { t = vec4(0.); return 1.; } t = texture(uYap,u); vec2 q = fwidth(u.xy)*float(textureSize(uYap,0).x); float l = max(0.,log2(max(q.x,q.y))), a = t.a*(1.+.22*l); return uSert>.5 ? step(.45,a) : clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.); }`;
    const agacFS = ORTU + /* glsl */`uniform vec3 uTon, uKab; uniform float uKabK; varying vec3 vD, vI, vN, vU, vG; varying float vS; flat varying float vR;
      void main(){ vec4 t; float a = ortu(vU,t); if (a<.06) discard; vec3 N = normalize(vN), V = normalize(cameraPosition-vD), c; float ao = vG.x;
        vec3 yer = uGunesR*vec3(.07,.09,.04)+uGokI*.10;
        if (vU.z<-.5) { vec3 e = texture(uYap,vec3(vU.x,vU.y*.7+vR,uKabK)).rgb; e = pow(e,vec3(2.2))*uKab; if (uKabK>7.5) e *= mix(.13,1.,smoothstep(.33,.39,fb(vec2(vU.x,vU.y*2.6+vR))));  c = e*(mix(yer,uTepe*.5+uOrta*.6,N.y*.5+.5)*ao+uGunesR*max(0.,dot(N,uGunesD))*vS+vI*.8); }
        else { vec3 X = normalize(cross(N,vec3(.31,.9,.29))), L; vec3 eg = texture(uEgim,vU).rgb; L = normalize(N+(X*(eg.x-.5)+cross(N,X)*(eg.y-.5))*1.7); if (dot(L,V)<0.) L = normalize(L+V*.4); float tac = vU.z==4. ? eg.b/max(t.a,.3) : 0.;
          vec3 alb = pow(t.rgb,vec3(2.2))*uTon*mix(vec3(.88,.95,.92),vec3(1.16,1.04,.94),vR), gec = alb*vec3(1.35,1.40,.55); vec3 cic = (vR<.4 ? vec3(.74,.71,.64) : vR<.7 ? vec3(.42,.30,.55) : vec3(.66,.24,.34)); tac = min(1.,tac); alb = mix(alb,cic,tac); gec = mix(gec,cic*.4,tac);
          float nl = dot(L,uGunesD), g = vS*mix(.45,1.,ao), dif = max(0.,nl*.86+.14), arka = max(0.,-nl*.60+.12)*(.45+.75*pow(max(0.,dot(-V,uGunesD)),3.)), h = pow(max(0.,dot(L,normalize(V+uGunesD))),22.);
          c = alb*(mix(yer,uTepe*.62+uOrta*.72,L.y*.5+.5)*1.25*ao+uGokI*.35*ao+uGunesR*g*dif+vI*.75)+gec*uGunesR*g*arka+(uGunesR*g*h*.055+uOrta*.020*ao*pow(1.-max(0.,dot(L,V)),3.)); }
        gl_FragColor = vec4(sisle(c,vD),a); }`;
    const cins = {}, sert = { value: 0 }, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (const [ad, tur, t, sik, uzakta] of [["ihlamur1", "ihlamur", 1, 1], ["ihlamur2", "ihlamur", 5, 1], ["hus1", "hus", 2, 1], ["zeytin1", "zeytin", 3, 1], ["cali1", "cali", 1, 1], ["cali2", "cali", 3, 1], ["cicek1", "cicek", 2, 1], ["uIhlamur", "ihlamur", 2, .085, 1], ["uHus", "hus", 4, .11, 1]]) {
      const a = agac(tur, t, az ? sik * .5 : sik), S = TUR[tur], G = new THREE.BufferGeometry(); nit(G, "position", a.p, 3); nit(G, "normal", a.n, 3); nit(G, "aU", a.u, 3); nit(G, "aE", a.e, 3); G.setIndex(new THREE.BufferAttribute(a.i, 1));
      const u = { uBoy: { value: a.boy }, uSert: sert, uTon: { value: S.ton }, uKab: { value: S.kabuk }, uKabK: { value: S.kabukK } }, m = new THREE.InstancedMesh(G, golge(agacVS, agacFS, u, { side: THREE.DoubleSide, alphaToCoverage: true }), uzakta ? 130 : 40); m.count = 0; ekle(m); cins[ad] = m;
      m.userData.az = a.dal + Math.floor((a.i.length - a.dal) / 6 * .5) * 6; if (!uzakta) m.userData.golge = golge(agacVS, ORTU + "varying vec3 vU; void main(){ vec4 t; if (ortu(vU,t)<.5) discard; gl_FragColor = vec4(1.); }", u, { side: THREE.DoubleSide, defines: { GOLGEDE: 1 } });
    }
    const dik = (ad, x, z, olcek = 1, don = x * 7.3) => { const m = cins[ad]; if (m.count >= m.instanceMatrix.count) return; m.setMatrixAt(m.count++, M4.compose(new THREE.Vector3(x, zemin(x, z) - .03, z), Q.setFromAxisAngle(Y, don), new THREE.Vector3(olcek, olcek, olcek))); m.instanceMatrix.needsUpdate = true; };

    // Çim öbekleri ve kıyıdaki uzun otlar: her öbek ayrı eğilir. Karışık sıra: baştan alınan parça her yere yayılır
    const OT = az ? 6000 : 20000, B = new THREE.InstancedBufferGeometry(); nit(B, "position", new Float32Array([0, 1, 2, 3].flatMap(i => [-1, i / 3, 0, 1, i / 3, 0])), 3); B.setIndex([0, 1, 2].flatMap(i => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]));
    const yerA = new THREE.InstancedBufferAttribute(new Float32Array(OT * 4), 4), bicA = new THREE.InstancedBufferAttribute(new Float32Array(OT * 4), 4); B.setAttribute("aYer", yerA); B.setAttribute("aBic", bicA);
    ekle(B, golge(PENCERE + /* glsl */`attribute vec4 aYer, aBic; varying vec3 vD, vI, vU; varying float vT, vS, vR;
      void main(){ float t = position.y, b = aYer.w; vec2 q = ruzgar(aYer.xyz)*.62*(.8+.3*sin(uT*(2.+aBic.y)+aBic.y*40.))+vec2(cos(aBic.x),sin(aBic.x))*aBic.w; vec3 p = aYer.xyz; p.xz += q*t*t*b*.6; p.y += b*t*(1.-.3*min(1.,dot(q,q))*t);
        vec3 s = normalize(cross(vec3(0.,1.,0.),cameraPosition-p)); s = normalize(s+cross(vec3(0.,1.,0.),s)*(aBic.y-.5)*1.4); p += s*position.x*aBic.z; vU = vec3((aBic.y>.5 ? 1. : -1.)*position.x*.5+.5,t*.985,5.); vD = p; vT = t; vR = aBic.y; vS = gunesli1(aYer.xyz+vec3(0.,.1+b*.5,0.)); vI = uAksam+uGece>.02 ? pencereNokta(p) : vec3(0.); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
      ORTU + `varying vec3 vD, vI, vU; varying float vT, vS, vR; void main(){ vec4 q; float a = ortu(vU,q); if (a<.06) discard; float k = smoothstep(.25,.75,fb(vD.xz*.031)*.6+texture(uGur,vD.xz*.17).g*.4); vec3 c = pow(q.rgb,vec3(2.2))*mix(vec3(1.35,2.0,2.5),vec3(2.15,2.7,3.7),k)*mix(.9,1.14,vR)*(.78+.45*vT); gl_FragColor = vec4(sisle(c*(uTepe*.6+uOrta*.6+uGunesR*vS*(.62+.35*vT)+vI),vD),a); }`, { uSert: sert }, { side: THREE.DoubleSide, alphaToCoverage: true }));

    // Uzak tepeler: ormanla kaplı üç kat, her biri biraz daha pusa karışır
    const tepeMal = golge("attribute vec2 aT; varying vec3 vD; varying vec2 vT; void main(){ vD = position; vT = aT; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }", /* glsl */`varying vec3 vD; varying vec2 vT;
      void main(){ vec2 p = vT*vec2(.030,.085); float n = dot(texture(uGur,p),vec4(.2,.3,.3,.2)), m = dot(texture(uGur,p+vec2(.004,-.012)),vec4(.2,.3,.3,.2)), y = fb(vT*vec2(.0021,.006)+.2), l = clamp(.55+(n-m)*5.,0.,1.); vec3 c = mix(vec3(.022,.040,.014),vec3(.052,.072,.026),n); c = mix(c,vec3(.115,.128,.046),smoothstep(.56,.66,y)*.8); gl_FragColor = vec4(sisle(c*(uGunesR*(.25+.75*l)+uGokI*1.1),vD),1.); }`, {}, { side: THREE.DoubleSide });
    [[230, 9, 11, .55, 3], [430, 22, 26, .22, 8], [820, 44, 58, .05, 15]].forEach(([R, taban, gen, tuy, t]) => {
      const r = MODEL.tohumla(t * 991), n = 1400, p = [], u = [], i = [], d = Array.from({ length: 11 }, (_, k) => [2.2 * 1.62 ** k, r() * 6.28, .62 ** k]);
      for (let k = 0; k <= n; k++) { const a = -2.1 + 4.2 * k / n, f = d.reduce((s, [q, z, g]) => s + g * Math.sin(a * q + z), 0) / 2.2, y = Math.max(2, taban + gen * f * .8 + tuy * (Math.abs(Math.sin(a * 760 + Math.sin(a * 97) * 4)) * .8 + r() * .9)); p.push(R * Math.sin(a), -2, -R * Math.cos(a), R * Math.sin(a), y, -R * Math.cos(a)); u.push(R * a, -2, R * a, y); if (k < n) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); }
      const G = new THREE.BufferGeometry(); nit(G, "position", new Float32Array(p), 3); nit(G, "aT", new Float32Array(u), 2); G.setIndex(i); ekle(G, tepeMal);
    });

    // Evin genişliğine göre bahçeyi diker
    function yerles({ x0, x1 }, villa) {
      for (const k in cins) cins[k].count = 0; const r = MODEL.tohumla(4242), A = (a, b) => a + (b - a) * r(), o = (x0 + x1) / 2, g = x1 - x0;
      if (villa) {
        dik("ihlamur1", x0 - 5.4, -4.5, .98); dik("ihlamur2", x0 + g * .16, -14, .94, 1); dik("hus1", x0 + g * .30, -11, 1.0, 3); dik("ihlamur1", x0 + g * .80, -15, 1.0, 2.2); dik("ihlamur2", x1 + 11, -9, 1.02);
        dik("hus1", x1 + 3.4, -5.6, .92); dik("hus1", x1 + 5.4, -7.4, 1.04, 2); dik("hus1", x0 - 5.6, 6.4, .86, 1); dik("zeytin1", x1 + 3.6, 3.4, .92, 1.2); dik("zeytin1", x0 - 3.4, 1.4, .74, 4);
      } else { // apartmanda arkadaki ağaçlar çatıya yaklaşır, öndekiler köşeleri örter
        for (const [a, c, z, b, d] of [[-.36, "ihlamur1", -13, 1.42], [.04, "ihlamur2", -17, 1.5], [.36, "ihlamur1", -14, 1.38, 2.4], [-.78, "ihlamur2", -15, 1.4, 1]]) dik(c, o + a * g, z, b, d);
        dik("hus1", x1 + 3.2, -3, 1.42); dik("hus1", x1 + 5.4, -6, 1.55, 2); dik("ihlamur2", x0 - 4.6, 3, 1.16); dik("ihlamur1", x0 - 10, 1, 1.25); dik("ihlamur1", x1 + 9.5, 2, 1.2);
      }
      for (let i = 0; i < 10; i++) { dik(i % 2 ? "cali1" : "cali2", x0 - A(1.6, 9.5), A(-6, -.4), A(.8, 1.35)); dik(i % 2 ? "cali2" : "cali1", x1 + A(1.6, 12), A(-7, -.8), A(.8, 1.35)); }
      for (let i = 0; i < 9; i++) { dik("cicek1", x0 - A(1.3, 6.5), A(.4, 3.6), A(.7, 1.05), A(0, 6)); dik("cicek1", x1 + A(1.2, 7), A(.6, 4.2), A(.7, 1.05), A(0, 6)); }
      if (villa) for (const [a, n] of [[-.6, 7], [g * .245, 4], [g * .585, 4], [g - 2.6, 7]]) for (let i = 0; i < n; i++) dik(i % 3 ? "cicek1" : "cali1", x0 + a + i * A(.45, .62), A(3.8, 4.5), i % 3 ? A(.38, .58) : A(.28, .40), A(0, 6)); // terasın önünde öbek öbek tarh
      for (let i = 0; i < 150; i++) dik(r() < .72 ? "uIhlamur" : "uHus", A(-105, 105), -24 - 72 * r() ** 1.3, A(.75, 1.2));
      for (let i = 0; i < OT; i++) {
        const saz = r() < .10; let x = A(-1, 1); x = Math.sign(x) * Math.abs(x) ** 1.2 * 40 + o; let z = kiyi(x) + (saz ? A(-.7, .5) : -.8 - r() * 9); if (x > x0 - 1.6 && x < x1 + 1.6 && z < 3.7) z = A(3.7, kiyi(x) - .8);
        const kume = Math.max(0, Math.sin(x * .9 + 2) * Math.sin(x * .37 + 1)) * yumusak(.30, .62, Math.abs(x - o) / g); yerA.setXYZW(i, x, zemin(x, z) - .03, z, saz ? .18 + A(.5, .95) * kume : A(.09, .17)); bicA.setXYZW(i, A(0, 6.28), r(), saz ? A(.22, .34) : A(.20, .32), A(.02, .22));
      }
      yerA.needsUpdate = bicA.needsUpdate = true;
    }
    // Yansımada ve gölgede seyrek yaprak yeter; orada kenar yumuşatma olmadığı için örtü serttir
    const sade = (a, golgede) => { sert.value = a ? 1 : 0; cins.uIhlamur.visible = cins.uHus.visible = !a; for (const k in cins) cins[k].geometry.setDrawRange(0, a && !golgede ? cins[k].userData.az : Infinity); B.instanceCount = a ? OT * .3 : OT; };
    return { yerles, sade };
  }

  return { ORTAK, GOK, GUR3, BULUT, BITKI, KOPYA, SAAT, yon, saat, agac, kur };
})();
