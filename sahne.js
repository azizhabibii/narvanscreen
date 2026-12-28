// 3B sahne: ev, ışık, hareket, kamera. Odaların geometrisi model.js'ten, ışığı varlik/isik.json'dan, çevresi doga.js'ten gelir.
async function sahneKur(kap, etiketKap) {
  const THREE = await import("three"), { ODA, DERIN, TAVAN, MALZEME, yer, kutu, levha, silindir } = MODEL, PI = Math.PI;
  const az = matchMedia("(pointer: coarse), (max-width: 900px)").matches; // telefon: daha seyrek ağaç, daha küçük yansıma
  const resim = Promise.all([...[...DOGA.BITKI, "deck"].map(a => "bitki/" + a), "insan"].map(a => new THREE.ImageBitmapLoader().setOptions({ colorSpaceConversion: "none" }).loadAsync(`varlik/${a}.webp`))), paket = async a => { const y = await fetch(`varlik/${a}.json`); if (!y.ok) throw new Error(`${a} dosyası açılamadı`); return Uint8Array.from(atob(await y.json()), c => c.charCodeAt(0)).buffer; };
  const [isikBin, insanBin] = await Promise.all([paket("isik"), paket("insan")]), resimler = await resim, insanResim = resimler.pop(), bekle = () => new Promise(t => setTimeout(t));

  const r = new THREE.WebGLRenderer({ antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
  r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; kap.append(r.domElement);
  const PEN = 20, NOK = 10, v3 = (...a) => ({ value: new THREE.Vector3(...a) }), dizi = (n, T) => ({ value: Array.from({ length: n }, () => new T()) });
  const U = {
    uGur: { value: null }, uGokDoku: { value: null }, uDoku: { value: null }, uMal: { value: null }, uTepe: v3(), uOrta: v3(), uUfuk: v3(), uKarsi: v3(), uParla: v3(), uGokI: v3(),
    uBulut: { value: null }, uYap: { value: null }, uEgim: { value: null }, uGolge: { value: null }, uUst: { value: null }, uGolgeM: { value: new THREE.Matrix4() }, uUstM: { value: new THREE.Matrix4() }, uGolgeR: { value: new THREE.Vector2() }, uGunesD: v3(0, 1, 0), uGunesR: v3(), uBulutI: v3(), uAksam: { value: 0 }, uOku: { value: 8 },
    uGunes: { value: new THREE.Vector2(-.34, -.94).normalize() }, uT: { value: 0 }, uEsinti: { value: 1 }, uGece: { value: 0 }, uSis: { value: .0030 },
    uPen: dizi(PEN, THREE.Vector4), uPenR: dizi(PEN, THREE.Vector3), uPenN: { value: 0 }, uNok: dizi(NOK, THREE.Vector4),
  };
  const golge = (vs, fs, u = {}, s = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: DOGA.ORTAK + vs, fragmentShader: DOGA.ORTAK + fs, ...s });

  // --- Tam ekran geçiş ---
  const tam = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))), duz = new THREE.Camera(); tam.frustumCulled = false;
  const gecis = (fs, u = {}, s = {}) => golge("varying vec2 v; void main(){ v = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }", "varying vec2 v;\n" + fs, u, { depthTest: false, depthWrite: false, ...s });
  const pas = (mal, hedef, kat = 0) => { tam.material = mal; r.setRenderTarget(hedef, kat); r.render(tam, duz); };

  const harita = n => { const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }); Object.assign(t.depthTexture, { compareFunction: THREE.LessEqualCompare, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); r.setRenderTarget(t); r.clear(); return t; };
  const gunRT = harita(az ? 2048 : 4096), ustRT = harita(az ? 256 : 384); U.uGolge.value = gunRT.depthTexture; U.uUst.value = ustRT.depthTexture;

  // --- Dokular: bir kez ekran kartında çizilir ---
  const gur = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  pas(gecis(/* glsl */`
    float hs(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
    float G(vec2 i, vec2 f, vec2 o, float n, float s){ vec3 q = vec3(mod(i+o,n),s); float a = hs(q)*2.*PI; return dot(vec2(cos(a),sin(a)),f-o); }
    float gn(float n, float s){ vec2 p = v*n, i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.); return clamp(.5+.72*mix(mix(G(i,f,vec2(0,0),n,s),G(i,f,vec2(1,0),n,s),u.x),mix(G(i,f,vec2(0,1),n,s),G(i,f,vec2(1,1),n,s),u.x),u.y),0.,1.); }
    void main(){ gl_FragColor = vec4(gn(8.,1.),gn(16.,2.),gn(32.,3.),gn(64.,4.)); }`), gur);
  U.uGur.value = gur.texture;

  const DOKU = { siva: 3, cita: 1.2, lata: .48, parke: 2.16, tas: 2.4, damar: 1.2, mermer: 2.4, kumas: .5, hali: 1, beton: 3, cini: 1, deck: 1.7 }, dAd = Object.keys(DOKU);
  const dok = new THREE.WebGLArrayRenderTarget(512, 512, dAd.length, { depthBuffer: false });
  Object.assign(dok.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, type: THREE.UnsignedByteType, format: THREE.RGBAFormat });
  const dokMal = gecis(/* glsl */`uniform int uKat;
    float n(vec2 p){ return dot(texture(uGur,p),vec4(.53,.27,.13,.07)); } float h(float a){ return h21(vec2(a,a*1.7+3.1)); }
    float ahsap(vec2 p, float s){ float a = n(vec2(p.x*24.,p.y+s)), b = n(vec2(p.x*6.,p.y+s*1.7)), k = sin(2.*PI*(p.x*7.+b*3.+s)); return .72+.38*a+.10*k*(b+.2)+.14*(b-.5); }
    void main(){ vec3 c = vec3(1.); float p = .5;
      if (uKat==0) c *= .93+.14*n(v*2.)*(.9+.2*n(v*7.));
      else if (uKat==1) { float x = v.x*12., q = h(floor(x)), f = min(fract(x),1.-fract(x))*.1; c *= (.74+.42*q)*ahsap(vec2(v.x*2.,v.y),q); c = mix(c,c*vec3(1.14,.95,.78),q); c *= smoothstep(.0012,.0055,f)*.94+.06; }
      else if (uKat==2) { float x = v.x*8., q = h(floor(x)), f = fract(x), s = smoothstep(0.,.05,f)*smoothstep(.70,.65,f); c *= mix(.07,(.84+.3*q)*ahsap(vec2(v.x,v.y),q)*(1.12-.55*abs(f-.35)),s); }
      else if (uKat==3) { float x = v.x*12., i = floor(x), q = h(i), y = fract(v.y+q), f = min(min(fract(x),1.-fract(x))*.18,min(y,1.-y)*2.16); float t = h(i*3.+step(.5,y)*7.); c *= (.80+.36*t)*ahsap(vec2(v.x,v.y),q); c = mix(c,c*vec3(1.10,.97,.86),t); c *= smoothstep(.0004,.0022,f)*.7+.3; p += .10*(n(v*5.)-.5); }
      else if (uKat==4) { vec2 t = v*2., i = floor(t), f = min(fract(t),1.-fract(t))*1.2; float q = h(i.x*2.+i.y*5.+1.), a = n(v*vec2(1.,5.)+q), b = n(v*vec2(3.,17.)+a*.12), d = n(v*31.); c *= (.93+.10*q)*(.84+.20*a+.14*b)*(.97+.06*d); c = mix(c,c*vec3(1.07,.98,.88),smoothstep(.45,.7,b)); c *= smoothstep(.0005,.0024,min(f.x,f.y))*.55+.45; p += .16*(b-.5); }
      else if (uKat==5) c *= ahsap(v.yx,.37)*(.94+.12*n(v*vec2(2.,5.)));
      else if (uKat==6) { float w = n(v*2.), d = abs(n(v*vec2(1.,2.)+w*.42)-.5), e = abs(n(v*vec2(3.,2.)+w*.3+.4)-.5); c *= .97+.07*w; c = mix(c,vec3(.50,.47,.44),smoothstep(.034,.0,d)*.75*smoothstep(.35,.6,w)); c = mix(c,vec3(.72,.62,.48),smoothstep(.016,.0,e)*.5); }
      else if (uKat==7) { vec2 q = v*vec2(96.); float o = .5+.5*sin(q.x*2.*PI)*sin(q.y*2.*PI); c *= .84+.20*n(v*21.)+.12*n(v*5.)+.06*o; }
      else if (uKat==8) c *= (.70+.56*n(v*37.))*(.88+.24*n(v*4.));
      else if (uKat==9) { float y = v.y*15., q = h(floor(y)), f = min(fract(y),1.-fract(y))*.2; c *= (.92+.14*q)*(.86+.28*n(v*vec2(2.,3.)))*(.96+.08*n(v*vec2(5.,60.))); c *= smoothstep(.0,.004,f)*.2+.8; vec2 g = (fract(v*vec2(3.,2.))-.5)*vec2(1.,1.5); c *= smoothstep(.012,.017,length(g))*.6+.4; }
      else { vec2 t = v*10., i = floor(t), f = min(fract(t),1.-fract(t))*.1; float q = h(i.x+i.y*13.); c *= (.74+.52*q)*(.88+.24*n(v*9.+q)); c = mix(vec3(1.6,1.55,1.5),c,smoothstep(.0012,.0028,min(f.x,f.y))); p += .12*(h(q*91.)-.5); }
      gl_FragColor = vec4(c*.5,p); }`, { uKat: { value: 0 } });
  dAd.forEach((_, i) => { dokMal.uniforms.uKat.value = i; pas(dokMal, dok, i); }); U.uDoku.value = dok.texture;

  // Fotoğraftan pişmiş yaprak, çim, kabuk ve teras ahşabı kendi katmanlarına kopyalanır; bulutlar bir kez çizilir
  {
    const kopya = gecis(DOGA.KOPYA, { uResim: { value: null }, uKare: { value: 0 } }), katman = n => { const t = new THREE.WebGLArrayRenderTarget(n, n, DOGA.BITKI.length, { depthBuffer: false }); Object.assign(t.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); return t; };
    const yap = katman(az ? 512 : 1024), eg = katman(az ? 256 : 512), ciz = (k, hedef, i) => { kopya.uniforms.uKare.value = k; pas(kopya, hedef, i); };
    resimler.forEach((b, i) => { const t = kopya.uniforms.uResim.value = new THREE.Texture(b); t.needsUpdate = true; if (i < DOGA.BITKI.length) { ciz(0, yap, i); ciz(1, eg, i); } else ciz(2, dok, dAd.indexOf("deck")); t.dispose(); b.close(); });
    U.uYap.value = yap.texture; U.uEgim.value = eg.texture;
  }
  {
    const n3 = new THREE.WebGL3DRenderTarget(64, 64, 64, { depthBuffer: false }), m3 = gecis(DOGA.GUR3, { uZ: { value: 0 } }), w = az ? 1280 : 2560, h = az ? 384 : 768, PAR = 8;
    Object.assign(n3.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    for (let i = 0; i < 64; i++) { m3.uniforms.uZ.value = (i + .5) / 64; pas(m3, n3, i); }
    const b = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.MirroredRepeatWrapping }), S = i => ({ value: new THREE.Vector3(...DOGA.yon(DOGA.SAAT[i].a * PI / 180, (DOGA.SAAT[i].e + 4) * PI / 180)) }), mal = gecis(DOGA.BULUT, { uN3: { value: n3.texture }, uS1: S(0), uS2: S(2), uAdim: { value: az ? 40 : 64 } });
    b.scissorTest = true; for (let i = 0; i < PAR; i++) { b.scissor.set(w * i / PAR, 0, w / PAR, h); pas(mal, b); await bekle(); } // parça parça: ekran kartı takılmaz
    U.uBulut.value = b.texture; n3.dispose();
  }

  const mAd = Object.keys(MALZEME), tablo = new Float32Array(mAd.length * 8);
  mAd.forEach((m, i) => { const x = MALZEME[m]; tablo.set([...x.renk, x.pur ?? 1], i * 4); tablo.set([x.yay || 0, x.metal || 0, x.doku ? dAd.indexOf(x.doku) : -1, x.doku ? 1 / DOKU[x.doku] : 1], (mAd.length + i) * 4); });
  const tab = new THREE.DataTexture(tablo, mAd.length, 2, THREE.RGBAFormat, THREE.FloatType); tab.needsUpdate = true; U.uMal.value = tab;

  // --- Işık parçaları ---
  // Pencereler dikdörtgen ışık kaynağıdır: Lambert'in çokgen formülü. Sonuç, beyaz yüzeyin göreceği parlaklık.
  const PENCERE = /* glsl */`uniform vec4 uPen[${PEN}]; uniform vec3 uPenR[${PEN}]; uniform int uPenN; uniform vec4 uNok[${NOK}];
    vec3 lambalar(vec3 p, vec3 n){ float t = 0.; for (int i=0;i<${NOK};i++){ if (uNok[i].w<=0.) continue; vec3 d = uNok[i].xyz-p; float m = dot(d,d)+.03; t += uNok[i].w*max(0.,dot(n,d)/sqrt(m)*.9+.1)/m; } return t*vec3(1.,.70,.42); }
    vec3 icIsik(vec3 p, vec3 n){ for (int i=0;i<uPenN;i++){ vec4 q = uPen[i]; if (p.x>q.x-.02&&p.x<q.y+.02&&p.y>q.z-.05&&p.y<q.w+.05) return uPenR[i]*(1.1+.4*n.y-.3*n.z)*(p.z<-5.24 ? .4 : 1.); } return vec3(0.); }
    float kenar(vec3 a, vec3 b, vec3 n){ vec3 k = cross(a,b); float s = length(k); return s<1e-5 ? 0. : acos(clamp(dot(a,b),-1.,1.))*dot(k/s,n); }
    vec3 pencereIsigi(vec3 p, vec3 n){ vec3 t = vec3(0.); p.z = max(p.z,.02);
      for (int i=0;i<uPenN;i++){ vec4 q = uPen[i]; vec3 a = normalize(vec3(q.x,q.z,0.)-p), b = normalize(vec3(q.y,q.z,0.)-p), c = normalize(vec3(q.y,q.w,0.)-p), d = normalize(vec3(q.x,q.w,0.)-p); t += uPenR[i]*max(0.,-(kenar(a,b,n)+kenar(b,c,n)+kenar(c,d,n)+kenar(d,a,n)))/(2.*PI); }
      return t+lambalar(p,n); }
    vec3 pencereNokta(vec3 p){ vec3 t = vec3(0.); for (int i=0;i<uPenN;i++){ vec4 q = uPen[i]; vec3 d = p-vec3((q.x+q.y)*.5,(q.z+q.w)*.5,0.); float m = dot(d,d)+3.; t += uPenR[i]*(q.y-q.x)*(q.w-q.z)*clamp(d.z/sqrt(m)+.12,0.,1.)/(PI*m); } return t+lambalar(p,vec3(0.,1.,0.)); }`;

  // --- Oda içi: hesaplanmış ışık + yerel yansıma ---
  const bosKup = new THREE.WebGLCubeRenderTarget(4); const kup = {}, odaGeo = {}, camIsik = {};
  // centroid: ışık, üçgenin dışına taşan kenar pikselinde patlamasın
  const icVS = /* glsl */`attribute vec4 aIsik, aGok; centroid varying vec3 vL, vG, vP, vN, vV, vW, vH; centroid varying vec2 vU; flat varying int vM;
    void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vH = mat3(modelMatrix)*normal; vL = aIsik.rgb*aIsik.rgb*aIsik.rgb*8.; vG = aGok.rgb*aGok.rgb*aGok.rgb*8.; vM = int(aIsik.a*255.+.5); vU = uv; vP = position; vN = normal; vV = (cameraPosition-w.xyz)*mat3(modelMatrix); gl_Position = projectionMatrix*viewMatrix*w; }`;
  const icFS = /* glsl */`uniform samplerCube uKup; uniform vec3 uLamba, uFilm; uniform float uEn; centroid varying vec3 vL, vG, vP, vN, vV, vW, vH; centroid varying vec2 vU; flat varying int vM;
    void main(){
      vec4 a = texelFetch(uMal,ivec2(vM,0),0), b = texelFetch(uMal,ivec2(vM,1),0); vec3 alb = a.rgb; float pur = a.a;
      if (b.z>-.5) { vec4 t = texture(uDoku,vec3(vU*b.w,b.z)); alb *= t.rgb*2.; pur = clamp(pur+t.a-.5,.03,1.); }
      vec3 yon = normalize(vH), E = vL*uLamba+vG*(uGokI*1.4+uGunesR*.22), N = normalize(vN), V = normalize(vV), R = reflect(-V,N); float nv = clamp(dot(N,V),.02,1.);
      vec3 F0 = mix(vec3(.04),alb,b.y), F = F0+(max(vec3(1.-pur),F0)-F0)*pow(1.-nv,5.);
      vec3 k = max((vec3(uEn,2.7,0.)-vP)/R,(vec3(0.,0.,-5.2)-vP)/R); float t = min(k.x,min(k.y,k.z)); vec3 u = vP+R*t, y;
      float lod = sqrt(pur)*5.2*smoothstep(-.6,2.4,t+pur);
      if (u.z>-.03 && R.z>0.) { y = gokOku(vec3(R.x,abs(R.y)*.7+.05,R.z)); y = mix(vec3(lum(y)),y,.55)*mix(.12,.9,smoothstep(-.015,.02,R.y-.05-.035*fb(vec2(R.x*.35,.2))))+textureLod(uKup,vec3(u.x-uEn*.5,u.y-1.35,-2.6),lod+.4).rgb*uLamba*.16*step(.05,pur); } else y = textureLod(uKup,u-vec3(uEn*.5,1.35,-2.6),lod).rgb*uLamba+uGokI*.10;
      float gn = dot(yon,uGunesD); if (gn>0.) E += uGunesR*.82*gn*gunesli(vW+yon*.03,titre(gl_FragCoord.xy));
      vec3 tv = vec3(7.15,1.47,-2.95)-vP; float tu = dot(tv,tv); E += uFilm*max(0.,dot(yon,tv))*max(0.,tv.x)/(tu*tu+.6); // salonun sağ duvarındaki televizyon
      float so = clamp(lum(E)/(.16*lum(uLamba)+.12*lum(uGokI)+1e-4),0.,1.);
      vec3 c = alb*(1.-b.y)*E+y*F*mix(so,1.,b.y*.6)+b.x*vec3(1.,.70,.40)*uLamba;
      gl_FragColor = vec4(c,1.); }`;
  const icMal = (tur, lamba, film = new THREE.Vector3()) => golge(icVS, icFS, { uKup: { value: kup[tur]?.texture || bosKup.texture }, uLamba: { value: lamba }, uFilm: { value: film }, uEn: { value: ODA[tur].en } });
  {
    const turler = Object.keys(ODA), toplam = []; let k = turler.length * 24;
    for (const tur of turler) {
      const o = MODEL.oda(tur), nv = o.parcalar.reduce((a, p) => a + p.p.length / 3, 0), ni = o.parcalar.reduce((a, p) => a + p.i.length, 0);
      if (k + nv * 6 > isikBin.byteLength) throw new Error("ışık dosyası modelle uyuşmuyor: node arac/pisir.js");
      const p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), u = new Float32Array(nv * 2), l = new Uint8Array(nv * 4), g = new Uint8Array(nv * 4), i = new Uint32Array(ni), B = new Uint8Array(isikBin, k, nv * 6); let v = 0, q = 0;
      for (const c of o.parcalar) { const m = mAd.indexOf(c.mal), s = c.p.length / 3; p.set(c.p, v * 3); u.set(c.u, v * 2); for (let e = 0; e < s; e++) { for (let f = 0; f < 3; f++) n[(v + e) * 4 + f] = Math.round(c.n[e * 3 + f] * 127); l[(v + e) * 4 + 3] = m; } for (const e of c.i) i[q++] = e + v; v += s; }
      for (let e = 0; e < nv; e++) for (let f = 0; f < 3; f++) { l[e * 4 + f] = B[e * 6 + f]; g[e * 4 + f] = B[e * 6 + 3 + f]; }
      k += nv * 6; const G = odaGeo[tur] = new THREE.BufferGeometry();
      G.setAttribute("position", new THREE.BufferAttribute(p, 3)); G.setAttribute("normal", new THREE.BufferAttribute(n, 4, true)); G.setAttribute("uv", new THREE.BufferAttribute(u, 2)); G.setAttribute("aIsik", new THREE.BufferAttribute(l, 4, true)); G.setAttribute("aGok", new THREE.BufferAttribute(g, 4, true)); G.setIndex(new THREE.BufferAttribute(i, 1));
      G.boundingSphere = new THREE.Sphere(new THREE.Vector3(o.en / 2, 1.4, -2.6), 5.5); const f = new Float32Array(isikBin, turler.indexOf(tur) * 24, 6); camIsik[tur] = { lamba: new THREE.Vector3(...f.slice(0, 3)), gok: new THREE.Vector3(...f.slice(3)) };
      // Odanın içinden çekilen küp: taş, mermer, cam ve metalde oda görünür
      const m = new THREE.Mesh(G, icMal(tur, new THREE.Vector3(1, 1, 1))), kr = new THREE.WebGLCubeRenderTarget(az ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), kk = new THREE.CubeCamera(.05, 30, kr);
      kk.position.set(o.en / 2, 1.35, -DERIN / 2); kk.updateMatrixWorld(true); m.updateMatrixWorld(true); r.autoClear = true; kk.update(r, m); r.autoClear = false; kup[tur] = kr; m.material.dispose();
      await bekle();
    }
    if (k !== isikBin.byteLength) throw new Error("ışık dosyası modelle uyuşmuyor: node arac/pisir.js");
  }

  // --- Sahne ---
  const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(28, 1, .3, 1600), ayna = new THREE.PerspectiveCamera(); sahne.matrixWorldAutoUpdate = true; ayna.matrixWorldAutoUpdate = false;
  const ekle = (geo, mal, ust = sahne, sira = 0) => { const m = geo.isObject3D ? geo : new THREE.Mesh(geo, mal); m.frustumCulled = false; m.renderOrder = sira; ust.add(m); return m; };
  const gokMal = golge("varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position = p.xyww; }", DOGA.GOK + "varying vec3 v; void main(){ gl_FragColor = vec4(gok(normalize(v)),1.); }", {}, { side: THREE.BackSide, depthWrite: false });
  ekle(new THREE.SphereGeometry(100, 48, 32), gokMal, sahne, 1); // en son: yalnız görünen gök boyanır
  const gokRT = new THREE.WebGLRenderTarget(az ? 256 : 512, az ? 64 : 128, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping }), gokPano = gecis(DOGA.GOK + "void main(){ float a = (v.x-.5)*2.*PI, e = v.y*PI*.5; vec3 d = vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e)), c = gok(d); float k = .055+.10*fb(vec2(a*.32,.3))+.03*fb(vec2(a*2.6,.7)); c = mix(c,vec3(.040,.066,.022)*(uGunesR*.45+uGokI)*(.6+.8*fb(vec2(a*1.9,e*3.))),smoothstep(.01,-.01,e-k)*smoothstep(-.2,.1,d.z)); gl_FragColor = vec4(c,1.); }"); U.uGokDoku.value = gokRT.texture;

  // Dış yüzeyler: gökten, pencerelerden gelen ışık
  const disMal = golge(PENCERE + /* glsl */`attribute float aMal; varying vec3 vE, vD, vN; varying vec2 vU; flat varying int vM; flat varying float vIc;
    void main(){ vec4 w = modelMatrix*vec4(position,1.); vec3 n = normalize(mat3(modelMatrix)*normal); vM = int(aMal+.5); vU = uv; vD = w.xyz; vN = n;
      vec3 ic = w.z<-.06 ? icIsik(w.xyz,n) : vec3(0.); vIc = step(1e-6,ic.x); vE = ic.x>0. ? ic : pencereIsigi(w.xyz,n); gl_Position = projectionMatrix*viewMatrix*w; }`,
    PENCERE + /* glsl */`uniform float uLed; varying vec3 vE, vD, vN; varying vec2 vU; flat varying int vM; flat varying float vIc;
    void main(){ vec4 a = texelFetch(uMal,ivec2(vM,0),0), b = texelFetch(uMal,ivec2(vM,1),0); vec3 alb = a.rgb; float pur = a.a; if (b.z>-.5) { vec4 t = texture(uDoku,vec3(vU*b.w,b.z)); alb *= t.rgb*2.; pur += t.a-.5; }
      vec3 V = normalize(cameraPosition-vD), N = normalize(vN), R = reflect(-V,N); float nv = clamp(dot(N,V),.02,1.), don = titre(gl_FragCoord.xy); vec3 F0 = mix(vec3(.04),alb,b.y), F = F0+(max(vec3(1.-pur),F0)-F0)*pow(1.-nv,5.), y = gokOku(vec3(R.x,abs(R.y),R.z))*.35;
      vec3 E = vE+(vIc>.5 ? uGunesR*.82*max(0.,dot(N,uGunesD))*gunesli(vD+N*.04,don) : disIsik(vD,N,don));
      if (R.z<0. && vD.z>0.) { vec3 h = vD+R*(vD.z/-R.z); float s = .05+pur*vD.z*.5; for (int i=0;i<uPenN;i++){ vec4 q = uPen[i]; y += uPenR[i]*1.3*smoothstep(-s,s,h.x-q.x)*smoothstep(-s,s,q.y-h.x)*smoothstep(-s,s,h.y-q.z)*smoothstep(-s,s,q.w-h.y); } }
      gl_FragColor = vec4(sisle(alb*(1.-b.y)*E+y*F+b.x*uLed*vec3(1.,.72,.42),vD),1.); }`, { uLed: { value: 0 } });
  const disGeo = fn => { // MODEL parçasını tek geometriye toplar
    const P = MODEL.parca(fn), ad = Object.keys(P), nv = ad.reduce((a, m) => a + P[m].p.length / 3, 0), p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), u = new Float32Array(nv * 2), a = new Float32Array(nv), i = []; let v = 0;
    for (const m of ad) { const c = P[m]; p.set(c.p, v * 3); n.set(c.n, v * 3); u.set(c.u, v * 2); a.fill(mAd.indexOf(m), v, v + c.p.length / 3); for (const e of c.i) i.push(e + v); v += c.p.length / 3; }
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.BufferAttribute(p, 3)); G.setAttribute("normal", new THREE.BufferAttribute(n, 3)); G.setAttribute("uv", new THREE.BufferAttribute(u, 2)); G.setAttribute("aMal", new THREE.BufferAttribute(a, 1)); G.setIndex(i); return G;
  };
  const camMal = golge("varying vec3 vD; void main(){ vec4 w = modelMatrix*vec4(position,1.); vD = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }", /* glsl */`varying vec3 vD;
    void main(){ vec3 V = normalize(cameraPosition-vD); float pn = floor(vD.x/1.4); vec3 N = normalize(vec3((h21(vec2(pn,3.))-.5)*.012,(h21(vec2(pn,8.))-.5)*.012,1.)); float nv = clamp(dot(N,V),0.,1.), F = .075+.925*pow(1.-nv,5.); vec3 R = reflect(-V,N);
      gl_FragColor = vec4(gokOku(vec3(R.x,abs(R.y)+.02,R.z))*F,F); }`, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });

  // --- Gölge haritaları: biri güneşten, biri tepeden (göğün açıklığı). userData.golge taşıyan her şey gölge düşürür ---
  const bosFS = "void main(){ gl_FragColor = vec4(1.); }", derinMal = golge("void main(){ gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }", bosFS, {}, { side: THREE.DoubleSide });
  const gunKam = new THREE.OrthographicCamera(), ustKam = new THREE.OrthographicCamera(), YARI = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); ustKam.up.set(0, 0, -1);
  function golgeCiz(kam, rt, M, yon) {
    const R = Math.max(22, (cevre.x1 - cevre.x0) / 2 + 10), c = new THREE.Vector3((cevre.x0 + cevre.x1) / 2, villa ? 3 : cevre.y0, -1), geri = [];
    Object.assign(kam, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 5 * R }); kam.position.copy(c).addScaledVector(yon, 2.5 * R); kam.lookAt(c); kam.updateMatrixWorld(); kam.updateProjectionMatrix(); U.uGolgeR.value.set(.022 / R, .95 / R);
    M.multiplyMatrices(YARI, kam.projectionMatrix).multiply(kam.matrixWorldInverse);
    sahne.traverse(m => { if (!m.isMesh) return; geri.push([m, m.visible, m.material]); if (m.userData.golge) m.material = m.userData.golge; else m.visible = false; });
    doga.sade(true, true); r.setRenderTarget(rt); r.clear(); r.render(sahne, kam); doga.sade(false); for (const [m, v, mal] of geri) { m.visible = v; m.material = mal; }
  }
  const YUKARI = new THREE.Vector3(0, 1, 0); let golgeEski = 2; // 2: iki harita da, 1: yalnız güneş yeniden çizilecek

  // --- Ev ---
  const KAT = TAVAN + .42, ARA = .16, SACAK = 1.5, ALTKAT = 3, ev = new THREE.Group(), lambaYer = []; sahne.add(ev);
  const yasam = YASAM.kur({ THREE, golge, ekle, U, disGeo, disMal, PENCERE, odaIsigi: camIsik, az, bosFS, derinMal, insan: { bin: insanBin, doku: insanResim } }), doga = DOGA.kur({ THREE, golge, ekle, PENCERE, az });
  let proje = null, odalar = [], komsular = [], cevre = null, villa = true;
  function diz(d) { // projeyi kat kat oda modüllerine çevirir
    const y0 = villa ? .62 : ALTKAT * KAT + .62, sira = ["mutfak", "salon", "hol", "antre", "calisma", "yatak", "banyo", "yatak2"], bol = katlaraBol(d), hol = d.odalar.hol || 0; let yatak = 0;
    return bol.map((liste, k) => {
      let L = liste.map(t => t === "yatak" && yatak++ % 2 ? "yatak2" : t);
      for (let i = 0, n = Math.floor(hol / bol.length) + (k < hol % bol.length); i < n; i++) L.push(villa && !k && !i ? "hol" : "antre"); // plan.js'teki dağılımla aynı
      const kova = sira.map(t => L.filter(x => x === t)); L = []; while (kova.some(b => b.length)) for (const b of kova) if (b.length) L.push(b.shift()); // aynı tür odalar yan yana gelmesin
      const w = L.reduce((a, t) => a + ODA[t].en + ARA, -ARA); let x = -w / 2;
      const m = L.map((t, i) => { const o = { tur: t, kat: k, x, y: y0 + k * KAT, en: ODA[t].en, ters: i % 2 === 1 && t !== "salon" }; x += ODA[t].en + ARA; return o; });
      if (!k && d.odalar.teras) m.push({ tur: "teras", kat: 0, x: x + .3, y: y0, en: ODA.teras.en, ters: false });
      return { y: y0 + k * KAT, x0: -w / 2, x1: w / 2, m };
    });
  }
  // Daire en üst kattadır; alttaki komşuların çoğu perdeli ya da karanlık, birkaçı loş
  function komsuKat(k, x0, x1, r) {
    const n = Math.max(1, Math.round((x1 - x0) / 4)), en = (x1 - x0 - ARA * (n - 1)) / n, y = .62 + k * KAT, tur = ["yatak", "yatak2", "mutfak", "calisma"];
    return { y, x0, x1, komsu: true, m: Array.from({ length: n }, (_, i) => { const z = r(); return { tur: z < .26 && !az && k ? tur[Math.floor(r() * 4)] : z < .80 ? "perde" : "bos", x: x0 + i * (en + ARA), y, en, komsu: true, ters: r() < .5, acik: r() < .74 ? .40 + r() * .26 : 0 }; }) };
  }
  // Işığı sönük komşu odası: arkada açık kalmış bir koridor ışığı, yanlarda toplanmış perde
  const bosMal = golge("varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }", /* glsl */`varying vec2 v; void main(){ float k = floor(v.x), x = fract(v.x)*4., y = v.y*2.7, q = .9+2.2*h21(vec2(k,9.)), a = abs(x-q);
    vec3 c = vec3(.0018)+uGokI*.05*(.5+v.y)+step(h21(vec2(k,5.)),.6)*vec3(.17,.088,.038)*(.25+.75*min(1.,uAksam+uGece))*(smoothstep(.45,.42,a)*smoothstep(2.1,2.07,y)+.10*exp(-1.2*length(vec2(a,max(0.,y-1.3))))); c = mix(c,uGokI*.05*(.55+.45*sin(x*62.)),smoothstep(.48,.46,min(x,4.-x))); gl_FragColor = vec4(c,1.); }`);
  const panoMal = golge("varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }", /* glsl */`uniform float uAc; varying vec2 v;
    void main(){ vec2 p = v*vec2(3.,2.), f = abs(fract(p)-.5)-vec2(.36,.34); float k = 1.-smoothstep(-.03,.03,max(f.x,f.y)), h = h21(floor(p)+4.); gl_FragColor = vec4(uAc*(vec3(.05,.07,.10)+k*mix(vec3(.55,.50,.42),vec3(1.1,.62,.26),step(.55,h)))+vec3(.003),1.); }`, { uAc: { value: 0 } });
  // Televizyonda dönen film: her planda ışığın rengi değişir, oda da o renkle aydınlanır
  const PLAN = [[.95, .50, .24], [.22, .42, .85], [.95, .66, .30], [.30, .40, .78], [.90, .40, .32]], tvMal = golge("varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }", /* glsl */`uniform vec3 uRenk; uniform float uPlan; varying vec2 v;
    void main(){ vec2 p = v*vec2(1.78,1.); float x = p.x+uT*.018, a = .40+.05*sin(x*2.3+uPlan*2.)+.022*sin(x*5.7+uPlan), b = .25+.05*sin(x*3.1+uT*.03+uPlan*4.)+.018*sin(x*8.3), g = length(p-vec2(.5+.8*h21(vec2(uPlan,2.)),.62));
      vec3 c = mix(uRenk,uRenk.zyx,.45*p.y)*mix(.62,.20,smoothstep(.3,1.,p.y))+(uRenk+.12)*(.7*smoothstep(.075,.065,g)+.22*exp(-g*3.5)); c = mix(mix(uRenk,uRenk.yzx,.3)*.24,c,smoothstep(-.008,.008,p.y-a)); c = mix(mix(uRenk,uRenk.zyx,.3)*.09,c,smoothstep(-.006,.006,p.y-b)); gl_FragColor = vec4(c*step(abs(v.y-.5),.42)*.5+.002,1.); }`, { uRenk: { value: new THREE.Vector3() }, uPlan: { value: 0 } });
  let tv = null;
  function kur(d, odak) {
    if (cevre) { pas(kopya, eskiRT); erime = 1; }
    for (const m of [...ev.children]) { ev.remove(m); m.traverse(c => { if (!c.isMesh) return; if (!c.userData.ortak) c.geometry.dispose(); if (![disMal, camMal, bosMal, panoMal, tvMal].includes(c.material)) c.material.dispose(); }); }
    proje = d; villa = d.tip === "villa"; const katlar = diz(d), ilk = !cevre, once = new Map(odalar.map((o, i) => [i, o.hedef])); if (!katlar.length) { odalar = []; return; }
    const X0 = Math.min(...katlar.map(k => k.x0)), X1 = Math.max(...katlar.map(k => k.x1)), r = MODEL.tohumla(77), komsu = villa ? [] : Array.from({ length: ALTKAT }, (_, k) => komsuKat(k, X0, X1, r)), hepsi = [...komsu, ...katlar];
    odalar = katlar.flatMap(k => k.m); komsular = komsu.flatMap(k => k.m);
    [...odalar, ...komsular].forEach((o, i) => {
      o.lamba = new THREE.Vector3(); o.film = new THREE.Vector3(); o.hedef = o.komsu ? o.acik : once.get(i) ?? .82; o.seviye = ilk ? 0 : o.hedef * .4; o.gec = ilk ? .9 + (o.komsu ? r() * 6 : .5 + ((i * 7) % odalar.length) * .24) : 0;
      if (o.tur === "bos") { const G = new THREE.PlaneGeometry(o.en, TAVAN), u = G.attributes.uv; for (let q = 0; q < 4; q++) u.setX(q, i + u.getX(q) * .999); G.translate(o.x + o.en / 2, o.y + TAVAN / 2, -.1); ekle(G, bosMal, ev); return; } if (o.tur === "perde") return;
      const m = ekle(odaGeo[o.tur], icMal(o.tur, o.lamba, o.film), ev), e = o.en / ODA[o.tur].en; m.userData.ortak = true; m.userData.golge = derinMal; m.frustumCulled = true; m.position.set(o.ters ? o.x + o.en : o.x, o.y, 0); m.scale.x = o.ters ? -e : e;
    });
    const zemin = hepsi[0], ust = hepsi.at(-1), teras = katlar[0].m.find(o => o.tur === "teras"), sag = teras ? teras.x + teras.en + .3 : X1 + 1.1;
    const giris = katlar[0].m.find(o => o.tur === "hol"), kx = giris ? giris.ters ? giris.x + giris.en - 1.94 : giris.x + 1.94 : -99;
    lambaYer.length = 0; if (villa) for (let i = 0; i < 6; i++) { const x = katlar[0].x0 - .7 + (sag - katlar[0].x0 + .3) * i / 5, f = x - kx; lambaYer.push({ p: [Math.abs(f) < 1.25 ? kx + (f < 0 ? -1.25 : 1.25) : x, 1.11, 3.05], guc: .11, s: 0, h: 0 }); } // kapının önü boş kalır
    if (giris) lambaYer.push({ p: [kx, giris.y + TAVAN - .16, .95], guc: .16, s: 0, h: 1, tavan: true }); // kapı üstü spotu hep yanar
    const kabuk = ekle(disGeo(() => {
      for (const kt of hepsi) {
        const { y, x0, x1, m } = kt, W = x1 - x0, cx = (x0 + x1) / 2, D = DERIN + SACAK + .2, z = SACAK - D / 2, alt = kt === zemin, balkon = !alt || !villa;
        yer(cx, y + TAVAN + .02, z, () => kutu("cephe", W + .7, KAT - TAVAN - .04, D, { r: .008, adim: .3 })); levha("tavan", [x0 - .05, y + TAVAN + .012, .03], [W + .1, 0, 0], [0, 0, SACAK - .12], .22);
        for (const x of [x0 - .19, x1 + .19]) yer(x, y - (alt ? .3 : .02), z, () => kutu("cephe", .32, TAVAN + (alt ? .34 : .06), D - .1, { r: .008, adim: .3, don: true }));
        yer(cx, y + TAVAN - .05, 0, () => kutu("siyah", W, .07, .07, { adim: 2 })); yer(cx, y - .02, 0, () => kutu("siyah", W, .05, .07, { adim: 2 }));
        for (const o of m) if (o.tur !== "teras") { const n = Math.max(1, Math.round(o.en / 1.5)); for (let i = 0; i <= n; i++) yer(o.x + o.en * i / n, y, 0, () => kutu("siyah", i % n ? .045 : .07, TAVAN, .075, { adim: 3 })); }
        for (let i = 1; i < m.length; i++) if (m[i].tur !== "teras") yer(m[i].x - ARA / 2, y, -.03, () => kutu("siyah", ARA + .02, TAVAN, .05, { adim: 3 }));
        if (balkon) { yer(cx, y - .018, SACAK / 2 + .02, () => kutu("deck", W + .1, .03, SACAK - .12, { adim: .25 })); yer(cx, y + 1.02, SACAK - .1, () => kutu("siyah", W + .3, .035, .05, { adim: 2 })); for (let i = 0, n = Math.round(W / 1.6); i <= n; i++) yer(x0 - .1 + (W + .2) * i / n, y, SACAK - .1, () => kutu("siyah", .02, 1.03, .04, { adim: 2 })); }
        if (kt === ust) yer(cx, y + KAT, z, () => kutu("siyah", W + .5, .10, D - .3, { adim: 2 }));
      }
      yer(katlar[0].x0 + .5, katlar[0].y + TAVAN - .13, SACAK - .35, () => { yer(0, .06, 0, () => silindir("siyah", .045, .05, .07, 20)); yer(0, .05, .02, () => yer(0, -.05, 0, () => silindir("grafit", .04, .04, .15, 20), 0, PI / 2 + .35)); });
      if (!villa) return yer((X0 + X1) / 2, -.1, -1.9, () => kutu("grafit", X1 - X0 + 1.4, .68, 7.6, { adim: 1 }));
      const y = zemin.y, G = sag - zemin.x0 + 1.1, gx = (sag + zemin.x0 - 1.1) / 2; yer(gx, y - .12, 1.65, () => kutu("deck", G, .11, 3.5, { r: .004, adim: .22 })); yer(gx, y - .62, 1.2, () => kutu("grafit", G - .5, .5, 2.4, { adim: 1 })); if (teras) yer(teras.x + teras.en / 2, y - .1, -2.6, () => kutu("grafit", teras.en + .1, .09, DERIN, { adim: 1 }));
      for (const { p: [x, yy, z], tavan } of lambaYer) yer(x, tavan ? yy + .155 : yy - .5, z, () => { if (tavan) return silindir("siyah", .05, .05, .02, 18); silindir("siyah", .04, .04, .46, 14); yer(0, .46, 0, () => silindir("led", .035, .035, .03, 14)); yer(0, .49, 0, () => silindir("siyah", .058, .058, .02, 14)); });
    }), disMal, ev); kabuk.userData.golge = derinMal;
    for (const { y, m } of hepsi) { const w = m.filter(o => o.tur !== "teras"), a = w[0].x, b = w.at(-1).x + w.at(-1).en, G = new THREE.PlaneGeometry(b - a, TAVAN); G.translate((a + b) / 2, y + TAVAN / 2, .012); ekle(G, camMal, ev, 5); }
    pano = null; const p = bul("salon", "hol", "antre"); if (p) { const m = ekle(new THREE.PlaneGeometry(.30, .19), panoMal, ev), yx = p.tur === "salon" ? 2.66 : p.tur === "hol" ? 1.62 : 1.78; m.position.set(p.ters ? p.x + p.en - yx : p.x + yx, p.y + 1.46, -DERIN + .02); pano = { o: p, x: m.position.x, y: m.position.y }; }
    tv = null; const s = bul("salon"); if (s) { const m = ekle(new THREE.PlaneGeometry(1.62, .91), tvMal, ev); m.rotation.y = -PI / 2; m.position.set(s.x + 7.148, s.y + 1.47, -2.95); m.visible = false; tv = { o: s, m, x: 0, h: 0 }; }
    cevre = { x0: X0, x1: Math.max(...odalar.map(o => o.x + o.en)), y0: katlar[0].y, y1: katlar.at(-1).y + KAT };
    yasam.evKur(odalar, komsular, ev); doga.yerles(cevre, villa); golgeEski = 2; oyun = []; durus(); const yeni = odak && bul(...[].concat(odak)); yeni ? (odaya(yeni), sonra(3.2, genel)) : genel();
    if (ilk) { Object.assign(K, hedefK, { z: hedefK.z * 1.28, y: hedefK.y * .8 }); return isin(); }
  }
  // Bütün gölgelendiriciler açılışta derlenir: sayfa donmaz, insan ya da su ilk kez göründüğünde takılma olmaz
  async function isin() { const gizli = []; sahne.traverse(m => { if (!m.visible) gizli.push(m); m.visible = true; }); await r.compileAsync(sahne, kamera); r.setRenderTarget(hedef); r.render(sahne, kamera); for (const m of gizli) m.visible = false; r.setAnimationLoop(kare); }
  const bul = (...t) => { for (const x of t) { const o = odalar.find(o => o.tur === x); if (o) return o; } };
  let pano = null, erime = 0;

  // --- Kamera: her zaman yatay durur, kadraj mercek kaydırmasıyla ayarlanır (mimari fotoğraftaki gibi düşeyler dik kalır) ---
  const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches; if (azHareket) U.uEsinti.value = .3;
  let W = 1, H = 1, oran = 1, alan = null, cekim = () => genel(); const K = { x: 0, y: 2.3, z: 30, sx: 0, sy: 0 }, V = { x: 0, y: 0, z: 0, sx: 0, sy: 0 }, hedefK = { ...K }, el = { don: 0, kay: 0, hd: 0, hk: 0, sinir: 0, fx: 0 };
  function kadraj([a, b, c, e], goz) {
    const f = H / 2 / Math.tan(kamera.fov * Math.PI / 360), A = alan || { x: 0, y: 0, w: W, h: H }, uz = Math.max((b - a) * f / A.w, (e - c) * f / A.h, 5.2);
    Object.assign(hedefK, { x: (a + b) / 2, y: goz, z: uz, sx: 2 * (A.x + A.w / 2 - W / 2) / W, sy: 2 * ((H / 2 - A.y - A.h / 2) - ((c + e) / 2 - goz) * f / uz) / H }); return A.w * uz / f;
  }
  function genel() { // bütün ev; sığmıyorsa salondan başlar, sürükleyince kayar
    cekim = genel; el.hk = el.kay = 0; const A = alan || { w: W, h: H }, c = cevre.y0 - (villa ? 3.9 : 1.2), e = cevre.y1 + (villa ? 3.1 : 4.2), tum = cevre.x1 - cevre.x0 + (villa ? 4.5 : 6.5), en = Math.min(tum, Math.max(A.w / A.h * (e - c), Math.min(42, A.w / 32), 12.5)), s = bul("salon", "mutfak") || odalar[0], orta = (cevre.x0 + cevre.x1) / 2, m = Math.max(0, (tum - en) / 2), x = Math.min(orta + m, Math.max(orta - m, tum > en ? s.x + s.en / 2 : orta));
    kadraj([x - en / 2, x + en / 2, c, e], cevre.y0 + (villa ? 2.5 : 1.7)); el.sinir = [orta - m - x, orta + m - x];
  }
  function odaya(o, ek = .3) { cekim = () => odaya(o, ek); el.hk = el.hd = 0; el.sinir = [0, 0]; kadraj([o.x - ek, o.x + o.en + ek, o.y - (o.kat || !villa ? .28 : .55), o.y + TAVAN + .3], o.y + 1.42); }
  const izdus = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(kamera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

  // --- Gösterimler: seçilen sistem evde gerçekten çalışır ---
  let secili = [], oyun = [], izlenen = null, muzik = false; const etiketler = new Map(), sonra = (t, f) => oyun.push({ t, f }), var_ = s => secili.includes(s);
  function etiket(id, yazi, yer) { let e = etiketler.get(id); if (!yazi) { if (e) { etiketler.delete(id); e.el.classList.remove("acik"); setTimeout(() => e.el.remove(), 500); } return; } if (!e) { e = { el: document.createElement("p") }; etiketKap.append(e.el); etiketler.set(id, e); requestAnimationFrame(() => e.el.classList.add("acik")); } if (e.el.textContent !== yazi) { e.el.textContent = yazi; e.yari = e.el.offsetWidth / 2 + 10; } e.yer = yer; }
  const bahce = (h, s) => { for (const l of lambaYer) if (!l.tavan) { l.h = h; l.s = s ?? l.s; } }, DERECE = { salon: 22, mutfak: 21, yatak: 20.5, yatak2: 20.5, calisma: 21.5, banyo: 24 };
  function durus() { // gösterim bitince kalan hâl
    for (const o of odalar) if (o.hedef) o.hedef = var_("isik") ? 1 : .82; for (const o of odalar) o.derece = (var_("isitma") || var_("fancoil") || var_("klima")) && DERECE[o.tur] ? { x: 17.5 + Math.random(), h: DERECE[o.tur] } : null;
    if (tv) tv.h = 0; yasam.perde(var_("perde") ? .34 : 0, .12); bahce(var_("isik") || var_("guvenlik") ? 1 : 0); panoMal.uniforms.uAc.value = var_("uygulama") ? .5 : .06; muzik = false; izlenen = null; yasam.su(false); for (const id of [...etiketler.keys()]) etiket(id);
  }
  const KAPIYA = x => [[x - 1.1, 2.1], [x - .2, 1.85], [x, 1.45], [x, 1.1]]; // terastan kapıya yumuşak dönüş, sonunda kapıya bakar
  const GOSTER = {
    isik() { genel(); for (const o of odalar) o.hedef = 0; bahce(0); [...odalar].sort((a, b) => a.x - b.x).forEach((o, i) => sonra(1.5 + i * .26, () => o.hedef = 1)); lambaYer.forEach((l, i) => sonra(2.2 + odalar.length * .26 + i * .16, () => l.h = 1)); },
    perde() { const o = bul("salon", "yatak", "calisma", "mutfak"); if (!o) return; odaya(o); sonra(.9, () => yasam.perde(1, .3)); sonra(8.4, () => yasam.perde(.34, .2)); sonra(9.6, genel); },
    fancoil() { this.isitma(); }, klima() { this.isitma(); },
    isitma() { const o = bul("yatak", "salon", "yatak2", "calisma"); if (o) odaya(o); for (const q of odalar) if (q.derece) q.derece.x = 17.2; sonra(5.5, genel); },
    guvenlik() {
      const k = yasam.kapi(); if (!villa) { if (k) { odaya(k.oda); k.oda.hedef = .12; sonra(1.6, () => { k.oda.hedef = 1; etiket("g", "Hareket algılandı, telefonunuza bildirim gitti", [k.oda.x + k.oda.en / 2, k.oda.y + 2, 0]); }); sonra(6, () => { etiket("g"); genel(); }); } return; }
      bahce(0); const x = cevre.x0 - .4, y = cevre.y0; yasam.kisiYuru([x, 2.15, y], [[cevre.x1 + .6, 2.15], [cevre.x1 + 9, .6]], yasam.kisiSil); izlenen = { x, bak: true };
      sonra(1.5, () => etiket("g", "Hareket algılandı, telefonunuza bildirim gitti", () => [yasam.kisi.position.x, y + 1.95, 2.15])); sonra(8.5, () => { izlenen.bak = false; etiket("g"); genel(); });
    },
    giris() {
      const k = yasam.kapi(); if (!k) return; const { x, y } = k; odaya(k.oda, .5); const yazi = [x, y + 1.95, k.dis ? 1.2 : -DERIN];
      if (k.dis) yasam.kisiYuru([x - 4.4, 2.1, y], KAPIYA(x)); else yasam.kisiYuru([x, -8, y], [[x, -6.3]]); const v = k.dis ? 3.6 : 1.6;
      sonra(v, () => etiket("k", "Kapıda biri var", yazi)); sonra(v + 1.4, () => { etiket("k", "Kilit açıldı", yazi); yasam.kapiAc(); }); sonra(v + (k.dis ? 3.2 : 2.3), () => { etiket("k"); yasam.kisiYuru(null, k.dis ? [[x, -1.4], [x - .3, -3.3]] : [[x, -4.2], [x + .15, -2.5]]); }); sonra(v + 9.5, genel);
    },
    diafon() { this.giris(); }, kilit() { this.giris(); },
    su() { const o = bul("banyo", "mutfak"); if (!o) return; const x = o.x + o.en / 2, y = [x, o.y + 1.02, -1]; cekim = () => kadraj([x - 1.4, x + 1.4, o.y - .2, o.y + 1.5], o.y + 1.9); el.hk = el.hd = 0; el.sinir = [0, 0]; cekim(); sonra(.8, () => yasam.su(true, t => kup[t].texture)); sonra(3.4, () => etiket("s", "Su kaçağı algılandı", y)); sonra(5.4, () => { etiket("s", "Vana kapatıldı, su kesildi", y); yasam.su(false); }); sonra(9.5, () => { etiket("s"); genel(); }); },
    // ses: ürün listesinde karşılığı yok; katalog.js'e sistem eklenirse çalışır
    ses() { const o = bul("salon", "yatak", "teras"); if (!o) return; odaya(o); muzik = true; etiket("m", "Müzik çalıyor", [o.x + o.en / 2, o.y + 2.05, 0]); sonra(7, () => { muzik = false; etiket("m"); genel(); }); },
    uygulama() { if (!pano) return; const { x, y, o } = pano; cekim = () => kadraj([x - 1.7, x + 1.7, y - 1.35, y + .9], y); el.hk = 0; el.sinir = [0, 0]; cekim(); panoMal.uniforms.uAc.value = .7; sonra(1.9, () => { etiket("u", "Akşam senaryosu açıldı", [x, y + .2, -DERIN]); for (const o of odalar) o.hedef = .5; yasam.perde(.7, .2); }); sonra(3.4, () => odaya(o)); sonra(6.4, () => { etiket("u"); genel(); }); sonra(9.5, durus); },
  };
  // --- Senaryolar: tek düğmeyle bütün ev. Yazı tektir, yalnız o an değişeni söyler ---
  const yaz = (t, yazi, yer) => sonra(t, () => etiket("n", yazi, yer)), sirala = (x, uzak = 1) => [...odalar].sort((a, b) => uzak * (Math.abs(a.x + a.en / 2 - x) - Math.abs(b.x + b.en / 2 - x)));
  function bas({ isik, perde, saat, hiz }) { // sahnenin başı: ev bu hâle eriyerek geçer
    if (sayac) { pas(kopya, eskiRT); erime = 1; } for (const o of odalar) { o.gec = 0; o.elle = false; o.hedef = o.seviye = isik; } yasam.perdeKur(perde); if (saat !== undefined) { gun.x = saat; gun.hiz = hiz; }
  }
  const SENARYO = {
    gunaydin(S) {
      bas({ isik: 0, perde: 1, saat: .5, hiz: .075 }); bahce(0); genel(); sonra(1, () => yasam.perde(0, .35)); yaz(1.2, "Perdeler açılıyor", S);
      sirala(-99).forEach((o, i) => { sonra(3 + i * .3, () => o.hedef = .5); sonra(6.5, () => o.hedef = .82); }); yaz(4.6, "Işıklar yumuşakça yanıyor", S); yaz(7.6, "İçerisi 22°", S); yaz(10);
    },
    cik(S) {
      const k = yasam.kapi(), x = k ? k.x : 0; bas({ isik: 1, perde: 0 }); let t = .6; bahce(gun.h > .4 ? 1 : 0);
      if (k) {
        odaya(k.oda, .9); sonra(5, yasam.kapiKapat); t = 4.8;
        if (k.dis) { yasam.kapiAc(); yasam.kisiYuru([x - .3, -3.6, k.y], [[x, -1.4], [x, 1], [x - .7, 1.9], [x - 2.2, 2.15], [cevre.x0 - 1, 2.15], [cevre.x0 - 9, .6]], yasam.kisiSil); } // durmadan çıkar: kapı o yaklaşırken açılır
        else { yasam.kisiYuru([x + .3, -.9, k.y], [[x + .1, -2.4]]); sonra(1.3, yasam.kapiAc); sonra(1.9, () => yasam.kisiYuru(null, [[x, -4.1], [x, -6.2], [x, -8]], yasam.kisiSil)); } // sırtı dönük çıkar: kamera yaklaşana kadar bekler
      } else genel();
      sonra(t, genel); yaz(t + .4, "Işıklar sönüyor", S); sirala(x, -1).forEach((o, i) => sonra(t + .8 + i * .2, () => o.hedef = 0)); sonra(t + 2.6, () => yasam.perde(1, .15)); yaz(t + 2.8, "Perdeler kapanıyor", S);
      if (k) { if (k.dis) sonra(t + 5.6, () => odaya(k.oda, .9)); S = [k.dis ? x : k.oda.x + k.oda.en / 2, k.y + 1.95, .4]; yaz(t + 5.4); yaz(t + 7, "Kapı kilitlendi", S); } yaz(t + 9, "Alarm kuruldu", S); yaz(t + 11.4); sonra(t + 11.4, genel);
    },
    eve(S) {
      const k = yasam.kapi(), x = k ? k.x : 0; bas({ isik: 0, perde: 1, saat: 0, hiz: .06 }); bahce(0, 0); genel(); let t = .8;
      if (villa) { lambaYer.forEach((l, i) => sonra(1 + i * .16, () => l.h = 1)); yaz(1.1, "Bahçe ışıkları yandı", [S[0], cevre.y0 + 1.95, 0]); t = 2.6; }
      if (k) {
        const v = t + (k.dis ? 3.6 : 1.6), yer = [x, k.y + 1.95, k.dis ? 1.2 : -DERIN]; sonra(t, () => { odaya(k.oda, .9); if (k.dis) yasam.kisiYuru([x - 4.4, 2.1, k.y], KAPIYA(x)); else yasam.kisiYuru([x, -8, k.y], [[x, -6.3]]); });
        sonra(t + (k.dis ? 1.2 : 0), () => k.oda.hedef = 1); yaz(t + .8); if (k.dis) yaz(t + 1.7, "Işık sizi karşılıyor", yer); yaz(v, "Kilit açıldı", yer); sonra(v + .2, yasam.kapiAc); yaz(v + 2.2); sonra(v + (k.dis ? 2 : 1), () => yasam.kisiYuru(null, k.dis ? [[x, -1.4], [x - .3, -3.3]] : [[x, -4.2], [x + .15, -2.5]])); t = v + 3.6;
      }
      sonra(t, () => { genel(); yasam.perde(0, .15); }); sirala(x).forEach((o, i) => sonra(t + .5 + i * .24, () => o.hedef = 1)); yaz(t + .9, "Işıklar yandı, perdeler açılıyor", S); yaz(t + 3.8, "İçerisi 22°", S); yaz(t + 6.2);
    },
    film(S) {
      bas({ isik: 1, perde: 0 }); bahce(1); const o = tv?.o; if (o) S = [o.x + 5, o.y + 2.05, -4]; else genel();
      if (o) { cekim = () => { // salona soldan bakılır ki yan duvardaki televizyon görünsün: göz sola gider, mercek kayması kadrajı yerinde tutar
        kadraj([o.x + 2.2, o.x + 6.2, o.y + .3, o.y + 2.45], o.y + 1.42); const sol = .66 * hedefK.z; hedefK.sx -= sol * H / Math.tan(kamera.fov * PI / 360) / (hedefK.z * W); hedefK.x -= sol; }; el.hk = el.hd = 0; el.sinir = [0, 0]; cekim(); }
      sonra(1, () => yasam.perde(q => q === o ? .16 : 1, .12)); yaz(1.2, "Perdeler kapanıyor", S); for (const q of odalar) sonra(3.4, () => q.hedef = q === o ? .3 : .34); yaz(3.6, "Işıklar kısılıyor", S);
      sonra(4.6, () => { if (tv) tv.h = 1; }); yaz(5.2, o ? "Televizyon açıldı, iyi seyirler" : "İyi seyirler", S); yaz(9); sonra(14, genel);
    },
  };
  function senaryo(ad) { if (!proje || !odalar.length) return; oyun = []; yasam.kisiSil(); durus(); const s = bul("salon", "mutfak") || odalar[0]; SENARYO[ad]([s.x + s.en / 2, s.y + 2.05, 0]); }
  function sistem(liste, yeni) { secili = [...liste]; if (!proje || !odalar.length) return; oyun = []; yasam.kisiSil(); for (const o of odalar) if (!o.elle) o.hedef ||= 1; durus(); yeni && GOSTER[yeni] ? GOSTER[yeni]() : genel(); }

  // --- Görüntü işleme ---
  const hedef = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: az ? 2 : 4 }), aynaRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), isilti = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
  const eskiRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), kopya = gecis("uniform sampler2D uS; void main(){ gl_FragColor = texture(uS,v); }", { uS: { value: hedef.texture } });
  const kucult = gecis(/* glsl */`uniform sampler2D uS; uniform vec2 uP; vec3 s(float x, float y){ return min(texture(uS,v+vec2(x,y)*uP).rgb,vec3(40.)); }
    void main(){ vec3 a = s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.), b = s(-2.,0.)+s(2.,0.)+s(0.,2.)+s(0.,-2.), c = s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.); gl_FragColor = vec4(a*.125+b*.0625+c*.03125+s(0.,0.)*.125,1.); }`, { uS: { value: null }, uP: { value: new THREE.Vector2() } });
  const buyult = gecis(/* glsl */`uniform sampler2D uS; uniform vec2 uP; vec3 s(float x, float y){ return texture(uS,v+vec2(x,y)*uP).rgb; }
    void main(){ gl_FragColor = vec4((s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.*(s(-1.,0.)+s(1.,0.)+s(0.,1.)+s(0.,-1.))+4.*s(0.,0.))/16.,1.); }`, { uS: { value: null }, uP: { value: new THREE.Vector2() } }, { transparent: true, blending: THREE.AdditiveBlending });
  // Parlak lambanın koyu yüzeyle sınırı HDR'de yumuşamaz: yalnız orada, ekrana çıkan renkler 3x3 ortalanır
  const sonMal = gecis(/* glsl */`#include <tonemapping_pars_fragment>
    uniform sampler2D uS, uI, uE; uniform float uErime; vec3 I, E; float K;
    vec3 al(ivec2 p){ vec3 c = texelFetch(uS,p,0).rgb*.915+I; if (uErime>0.) c = mix(c,E,uErime); c = ACESFilmicToneMapping(c*K); float l = lum(c); c = clamp(mix(vec3(l),c,mix(.70,.98,smoothstep(0.,.16,l))),0.,1.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
    void main(){ vec2 q = v-.5; K = 1.-mix(.25,.55,uGece)*dot(q,q); I = texture(uI,v).rgb*.017; E = texture(uE,v).rgb; ivec2 n = ivec2(gl_FragCoord.xy); vec3 c = vec3(0.); float b = 0.;
      for (int i=0;i<9;i++) b = max(b,lum(texelFetch(uS,n+ivec2(i%3,i/3)-1,0).rgb));
      if (b>.8+uGunesR.g*4.) { for (int i=0;i<9;i++) { ivec2 o = ivec2(i%3,i/3)-1; c += al(n+o)*exp2(-float(o.x*o.x+o.y*o.y))*.25; } } else c = al(n);
      gl_FragColor = vec4(c+(h21(gl_FragCoord.xy+fract(uT)*91.7)-.5)*.017,1.); }`, { uS: { value: hedef.texture }, uI: { value: isilti[0].texture }, uE: { value: eskiRT.texture }, uErime: { value: 0 }, toneMappingExposure: { value: 2.1 } });

  // --- Göl ---
  const suMal = golge("varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }", PENCERE + /* glsl */`uniform sampler2D uAyna; uniform vec2 uEkran; varying vec3 vD;
    void main(){ vec3 V = cameraPosition-vD; float m = length(V); V /= m; vec2 p = vD.xz; float yama = smoothstep(.28,.72,textureLod(uGur,p*.0042-uT*vec2(.0032,.0008),0.).r), uz = 1./(1.+m*.012);
      vec2 e = (texture(uGur,p*vec2(.022,.05)+uT*vec2(.006,.010)).rg-.5)*.020+(texture(uGur,p*vec2(.06,.16)-uT*vec2(.011,.019)).ba-.5)*.026*(.35+yama)+(texture(uGur,p*vec2(.21,.44)+uT*vec2(-.03,.045)).ba-.5)*.030*yama; e *= uz*(.5+.5*uEsinti);
      vec3 n = normalize(vec3(e.x*1.6,1.,e.y*1.6)); vec2 s = gl_FragCoord.xy/uEkran; s.x = 1.-s.x; vec2 o = vec2(-e.x*.55,-abs(e.y)*3.1); float b = .004+.012*yama; vec3 y = vec3(0.); float t = 0.;
      for (int i=-2;i<=2;i++){ float f = float(i), g = exp(-f*f*.35); y += g*texture(uAyna,clamp(s+o+vec2(0.,f*b*uz),vec2(.001),vec2(.999))).rgb; t += g; } y /= t;
      float F = .02+.98*pow(1.-clamp(dot(n,V),0.,1.),5.); float sig = exp(-max(0.,vD.z-8.6-.9*sin(vD.x*.13+1.)-.45*sin(vD.x*.33))*.42); vec3 c = mix((uTepe*.05+vec3(.0009,.0018,.0022))+(uGokI+uGunesR*.55)*mix(vec3(.018,.066,.070),vec3(.085,.115,.080),sig)+pencereNokta(vD)*vec3(.004,.009,.009),y,clamp(F*1.15,0.,.93)); gl_FragColor = vec4(sisle(c,vD),1.); }`, { uAyna: { value: aynaRT.texture }, uEkran: { value: new THREE.Vector2() } });
  const suGeo = new THREE.PlaneGeometry(1400, 1400); suGeo.rotateX(-Math.PI / 2); const su = ekle(suGeo, suMal, sahne, 2);

  let boyutEski = false;
  function boyut() {
    boyutEski = false;
    const k = kap.getBoundingClientRect(); if (k.width < 2 || k.height < 2) return; W = k.width; H = k.height; const p = Math.min(devicePixelRatio, 1.5) * oran, w = Math.round(W * p), h = Math.round(H * p);
    r.setSize(w, h, false); hedef.setSize(w, h); eskiRT.setSize(w >> 1, h >> 1); aynaRT.setSize(Math.round(w * .5), Math.round(h * .5)); isilti.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)));
    suMal.uniforms.uEkran.value.set(w, h); if (cevre) cekim();
  }

  // --- El ile: sürükleyince döner ya da ev boyunca kayar, dokununca odanın ışığı yanar söner ---
  let tut = null;
  kap.addEventListener("pointerdown", e => { tut = { x: e.clientX, x0: e.clientX, y0: e.clientY }; });
  addEventListener("pointermove", e => { el.fx = azHareket || e.pointerType === "touch" ? 0 : e.clientX / innerWidth - .5; if (!tut) return; const dx = e.clientX - tut.x; tut.x = e.clientX; const m = K.z * 2 * Math.tan(kamera.fov * Math.PI / 360) / H, [a, b] = el.sinir || [0, 0]; el.hk = Math.min(b, Math.max(a, el.hk - dx * m)); el.hd = Math.min(.46, Math.max(-.46, el.hd - dx * .0011)); });
  addEventListener("pointerup", e => { const t = tut; tut = null; if (!t || e.type !== "pointerup" || Math.hypot(e.clientX - t.x0, e.clientY - t.y0) > 6) return; const k = kap.getBoundingClientRect(), n = new THREE.Vector2((e.clientX - k.left) / W * 2 - 1, 1 - (e.clientY - k.top) / H * 2), i = new THREE.Raycaster(); i.setFromCamera(n, kamera); const q = i.ray.at((0 - i.ray.origin.z) / i.ray.direction.z, new THREE.Vector3()), o = odalar.find(o => q.x > o.x && q.x < o.x + o.en && q.y > o.y && q.y < o.y + TAVAN); if (o) { o.hedef = o.hedef ? 0 : 1; o.elle = !o.hedef; } });
  addEventListener("pointercancel", () => tut = null);

  let onceki = 0, sayac = 0, komsuSaat = 7, olc = { n: -120, t: [], once: 0, oran: 1, q: null, bitti: false }; const gl = r.getContext(), sayacGL = gl.getExtension("EXT_disjoint_timer_query_webgl2"); let gun = { x: 0, h: 0, hiz: .34 };
  function kare(zaman) {
    const ham = (zaman - onceki) / 1000 || .016, dt = Math.min(.05, ham); onceki = zaman; U.uT.value += dt; sayac++; if (!cevre) return;
    if (!olc.bitti) olcum(ham * 1000); if (boyutEski) boyut(); // boyut değişince tuval silinir: hep çizimden önce, yoksa bir kare boş kalır
    for (const i of [...oyun]) if (oyun.includes(i) && (i.t -= dt) <= 0) { oyun.splice(oyun.indexOf(i), 1); i.f(); }
    if ((komsuSaat -= dt) < 0 && komsular.length) { komsuSaat = 5 + Math.random() * 9; const o = komsular[Math.floor(Math.random() * komsular.length)]; o.hedef = o.hedef ? 0 : .40 + Math.random() * .26; } // komşular da ışığını yakıp söndürür
    const vurus = muzik ? .84 + .16 * Math.exp(-((U.uT.value * 1.55) % 1) * 3.2) : 1; let n = 0;
    for (const o of odalar.concat(komsular)) {
      if (o.gec > 0) o.gec -= dt; else o.seviye += (o.hedef - o.seviye) * (1 - Math.exp(-dt / (o.hedef > o.seviye ? .62 : .42)));
      const s = o.seviye ** 2 * (o.tur === "teras" ? .24 : .46) * (o.tur === "salon" || o.tur === "teras" ? vurus : 1); o.lamba.set(s, s * (.80 + .20 * o.seviye), s * (.58 + .42 * o.seviye)); // kısılan ışık ısınır
      if (n < PEN && !o.komsu && o.tur !== "teras") { U.uPen.value[n].set(o.x, o.x + o.en, o.y, o.y + TAVAN); U.uPenR.value[n].copy(camIsik[o.tur].lamba).multiply(o.lamba).multiplyScalar(1 - .72 * (o.kapali || 0)).addScaledVector(U.uGokI.value, .05); n++; }
      if (o.derece) { const q = o.derece; q.x += (q.h - q.x) * (1 - Math.exp(-dt / 1.9)); etiket("d" + o.x + o.y, `${q.x.toFixed(1).replace(".", ",")}°`, [o.x + o.en / 2, o.y + 1.86, 0]); }
    }
    if (tv) {
      tv.x += (tv.h - tv.x) * (1 - Math.exp(-dt / .3)); tv.m.visible = tv.x > .02; const T = U.uT.value / 3.4, i = Math.floor(T) % PLAN.length, c = tvMal.uniforms.uRenk.value.set(...PLAN[i]).multiplyScalar(tv.x); tvMal.uniforms.uPlan.value = i;
      tv.o.film.copy(c).multiplyScalar(tv.m.visible ? 9 + 1.4 * Math.sin(U.uT.value * 5.3) * Math.sin(U.uT.value * 2.1) : 0);
    }
    U.uPenN.value = n; for (let i = 0; i < NOK; i++) { const l = lambaYer[i]; if (!l) { U.uNok.value[i].set(0, 0, 0, 0); continue; } const yakin = izlenen && yasam.kisi.visible && Math.abs(l.p[0] - yasam.kisi.position.x) < 2.6; if (yakin) l.h = 1; l.s += (l.h - l.s) * (1 - Math.exp(-dt / .35)); U.uNok.value[i].set(...l.p, l.guc * l.s); }
    disMal.uniforms.uLed.value = Math.max(0, ...lambaYer.filter(l => !l.tavan).map(l => l.s)); yasam.kare(dt); { const f = gun.h - gun.x; gun.x += Math.sign(f) * Math.min(Math.abs(f), dt * (azHareket ? 99 : gun.hiz)); if (f) golgeEski ||= 1; } DOGA.saat(U, gun.x);
    if (izlenen?.bak) { const x = yasam.kisi.position.x, g = Math.min(1, (alan?.w ?? W) / (alan?.h ?? H) / 2); kadraj([x - 3.2 * g, x + 4.4 * g, cevre.y0 - .7, cevre.y0 + 2.6], cevre.y0 + 1.5); el.sinir = [0, 0]; }
    const w = 2.1, T = U.uT.value; for (const e in K) { if (azHareket) { K[e] = hedefK[e]; continue; } V[e] += ((hedefK[e] - K[e]) * w * w - 2 * w * V[e]) * dt; K[e] += V[e] * dt; }
    if (!tut) el.hd *= Math.exp(-dt / 9); const y = 1 - Math.exp(-dt / .22); el.don += (el.hd - el.fx * .055 - el.don) * y; el.kay += (el.hk - el.kay) * y;
    const sal = azHareket ? 0 : 1, a = el.don + sal * .010 * Math.sin(T * .13), R = K.z + 1.6; kamera.aspect = W / H; kamera.position.set(K.x + el.kay + Math.sin(a) * R, K.y + sal * .05 * Math.sin(T * .19 + 1), Math.cos(a) * R - 1.6); kamera.rotation.y = a;
    kamera.updateProjectionMatrix(); kamera.projectionMatrix.elements[8] = -K.sx; kamera.projectionMatrix.elements[9] = -K.sy; kamera.projectionMatrixInverse.copy(kamera.projectionMatrix).invert(); kamera.updateMatrixWorld();
    for (const e of etiketler.values()) { const p = izdus(...(typeof e.yer === "function" ? e.yer() : e.yer)), x = Math.max(e.yari, Math.min(W - e.yari, p[0])); e.el.style.transform = `translate(${x.toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; e.el.classList.toggle("disari", Math.abs(p[0] - x) > e.yari || p[1] < 80 || p[1] > (alan?.zemin ?? H) - 34); }
    const say = sayacGL && !olc.bitti && !olc.q && olc.n >= 0; if (say) gl.beginQuery(sayacGL.TIME_ELAPSED_EXT, olc.q = gl.createQuery());
    if (golgeEski > 1) golgeCiz(ustKam, ustRT, U.uUstM.value, YUKARI); if (golgeEski || sayac % (az ? 24 : 8) === 0) golgeCiz(gunKam, gunRT, U.uGolgeM.value, U.uGunesD.value); golgeEski = 0; // aralarda: rüzgâr, perde ve kapı
    if (sayac % 6 === 1) pas(gokPano, gokRT); const yZemin = alan ? alan.zemin : H;
    if (sayac % 2) { // iki karede bir, suyun yansıması: kameranın su altındaki eşi
      ayna.matrixWorld.copy(kamera.matrixWorld).premultiply(new THREE.Matrix4().makeScale(1, -1, 1)); ayna.matrixWorldInverse.copy(ayna.matrixWorld).invert(); ayna.projectionMatrix.copy(kamera.projectionMatrix).premultiply(new THREE.Matrix4().makeScale(-1, 1, 1)); ayna.projectionMatrixInverse.copy(ayna.projectionMatrix).invert();
      const { width: w, height: h } = aynaRT, alt = Math.max(0, h * (1 - (yZemin + 20) / H - .14)), ust = Math.min(h, h * (K.sy * .5 + .53)); // yalnız suyun gördüğü şerit
      if (ust > alt) { aynaRT.scissor.set(0, Math.floor(alt), w, Math.ceil(ust - alt)); su.visible = false; doga.sade(true); U.uOku.value = 2; r.setRenderTarget(aynaRT); r.clear(); r.render(sahne, ayna); su.visible = true; doga.sade(false); U.uOku.value = az ? 5 : 8; }
    }
    hedef.scissor.set(0, Math.max(0, Math.floor(hedef.height * (1 - (yZemin + 20) / H))), hedef.width, hedef.height); r.setRenderTarget(hedef); r.clear(); r.render(sahne, kamera); // toprağın altında kalan yer boyanmaz
    isilti.forEach((t, i) => { const s = i ? isilti[i - 1] : hedef; kucult.uniforms.uS.value = s.texture; kucult.uniforms.uP.value.set(1 / s.width, 1 / s.height); pas(kucult, t); });
    for (let i = isilti.length - 1; i > 0; i--) { buyult.uniforms.uS.value = isilti[i].texture; buyult.uniforms.uP.value.set(1 / isilti[i].width, 1 / isilti[i].height); pas(buyult, isilti[i - 1]); }
    erime = Math.max(0, erime - dt / .8); sonMal.uniforms.uErime.value = erime * erime * (3 - 2 * erime); pas(sonMal, null);
    if (say) gl.endQuery(sayacGL.TIME_ELAPSED_EXT);
  }
  // Yavaş cihazda çözünürlük düşer. Ölçü, ekran kartının gerçek süresidir; tarayıcı vermiyorsa kare aralığı. Düşürmek işe yaramadıysa geri alınır.
  function olcum(ara) {
    if (olc.n < 0) return void olc.n++;
    if (!sayacGL) { if (ara < 200) olc.t.push(ara); } else if (olc.q && gl.getQueryParameter(olc.q, gl.QUERY_RESULT_AVAILABLE)) { olc.t.push(gl.getQueryParameter(olc.q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(olc.q); olc.q = null; }
    if (olc.t.length < 40) return; const o = olc.t.sort((a, b) => a - b)[20]; olc.t = []; olc.son = o;
    if (olc.once && o > olc.once * .92) { oran = olc.oran; olc.bitti = true; boyut(); } else if (o > (sayacGL ? 15 : 24) && oran > .55) { olc.once = o; olc.oran = oran; oran *= .85; boyut(); } else olc.once = 0;
  }
  hedef.scissorTest = aynaRT.scissorTest = true; new ResizeObserver(() => boyutEski = true).observe(kap); boyut();
  return { kur, sistem, genel: () => { oyun = []; durus(); genel(); }, senaryo, saat: t => { gun.h = t; gun.hiz = .34; }, alan: a => { alan = a; if (cevre) cekim(); }, dur: d => r.setAnimationLoop(d ? null : kare) };
}
