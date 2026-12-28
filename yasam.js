// Evdeki hareket: motorlu perde, kapı, yürüyen insan, su kaçağı, kuşlar. Süreler ve ivmeler gerçek ölçülere göre.
const YASAM = (() => {
  const DR = Math.PI / 180, sinir = (x, a, b) => Math.min(b, Math.max(a, x)), yumusak = t => { t = sinir(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
  // Motor: sabit ivmeyle hızlanır, hedefe yaklaşınca aynı ivmeyle durur
  function motor(m, dt) { const f = m.hedef - m.x, y = Math.sign(f), v0 = m.v; m.v = sinir(y * Math.min(Math.abs(m.v) + m.a * dt, m.hiz, Math.sqrt(2 * m.a * Math.abs(f)) + .001), -m.hiz, m.hiz); if (Math.abs(f) < .002 && Math.abs(m.v) < .05) { m.x = m.hedef; m.v = 0; } else m.x += m.v * dt; return (m.v - v0) / dt; }

  function kur({ THREE, golge, ekle, U, disGeo, disMal, PENCERE, odaIsigi, az, bosFS, derinMal, insan }) {
    const { yer, kutu, boru } = MODEL;

    // --- Perde: raylı arabalar sırayla çekilir, kat payları gerçek dikişteki gibi açılıp toplanır ---
    const NU = az ? 150 : 260, NV = 9, P = [], I = [];
    for (const y of [0, 1]) { const b = P.length / 3; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) P.push(i / NU, j / NV, y); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = b + j * (NU + 1) + i; I.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1); } }
    const perdeGeo = new THREE.BufferGeometry(); perdeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3)); perdeGeo.setIndex(I);
    const perdeVS = /* glsl */`uniform float uYar, uN, uUc, uYon, uSalla, uEn; varying vec3 vN, vD; varying vec2 vK; varying float vZ;
      float araba(float i){ float a = .019, b = uYar/uN; return uYon>0. ? max(i*a,uUc-(uN-i)*b) : min(i*b,uUc-(uN-i)*a); }
      void main(){ float u = position.x, v = position.y, i = u*uN, x = araba(i), s = max(.003,araba(i+.5)-araba(i-.5)), l = 1.95*uYar/uN, a = .46*sqrt(max(1e-4,l*l-s*s)), f = PI*i+(h21(vec2(floor(i*.5),3.))-.5)*.7*v;
        float z = a*cos(f)*(.86+.3*v), dz = -a*PI*sin(f); x += uSalla*pow(v,1.6)*(.25+.75*u)+(h21(vec2(floor(i),7.))-.5)*.010*v; vec3 n = normalize(vec3(-dz,0.,s)); if (position.z>.5) { x = uEn-x; n.x = -n.x; }
        vec4 w = modelMatrix*vec4(x,2.655-2.625*v,z-.17,1.); vN = n; vD = w.xyz; vK = vec2(i*.13,v); vZ = z/max(a,.01); gl_Position = projectionMatrix*viewMatrix*w; }`;
    const perdeFS = /* glsl */`uniform vec3 uLamba, uOda; varying vec3 vN, vD; varying vec2 vK; varying float vZ;
      void main(){ vec3 V = normalize(cameraPosition-vD); float nv = max(.26,abs(dot(normalize(vN),V))); vec3 t = texture(uDoku,vec3(vK*vec2(1.,5.),7.)).rgb*2.; float g = exp(-.50/nv);
        vec3 c = t*vec3(.80,.74,.66)*(uOda*uLamba*g*2.3*mix(1.25,.72,vK.y)+uGokI*.34*(.55+.45*vZ)*nv+uGunesR*(.22+.50*nv)*gunesli(vD+vec3(0.,0.,.10),titre(gl_FragCoord.xy))); gl_FragColor = vec4(c*(.74+.26*vZ),1.); }`;
    const perdeli = ["salon", "yatak", "yatak2", "calisma", "mutfak", "perde"], ODALI = { perde: "yatak" };

    // --- İnsan: Microsoft Rocketbox karakteri ve hareket yakalama kayıtları (MIT, varlik/insan-lisans.txt). Paketi arac/insan.py yazar, okuma sırası orayla aynıdır ---
    const [KN, DN, BN, ...KARE] = new Int32Array(insan.bin, 0, 7), EN = new Int32Array(insan.bin, 28, 1)[0]; let bayt = 32; const al = (T, n) => { const d = new T(insan.bin, bayt, n); bayt += d.byteLength; return d; }, BAS = KARE.reduce((l, n) => [...l, l.at(-1) + n], [0]);
    const GIDIS = al(Float32Array, BAS[4]), EKLEM = al(Float32Array, EN * 4), KEMIK = Float32Array.from(al(Int16Array, BAS[4] * BN * 12), x => x / 16384), insanGeo = new THREE.BufferGeometry();
    const nitelik = (ad, d, n, k) => insanGeo.setAttribute(ad, new THREE.BufferAttribute(d, n, k)); nitelik("position", Float32Array.from(al(Int16Array, KN * 3), x => x / 16384), 3); nitelik("uv", al(Uint16Array, KN * 2), 2, true); insanGeo.setIndex(new THREE.BufferAttribute(al(Uint16Array, DN), 1));
    nitelik("normal", al(Int8Array, KN * 3), 3, true); nitelik("aK", al(Uint8Array, KN), 1, true); nitelik("aB", al(Uint8Array, KN * 4), 4); nitelik("aW", al(Uint8Array, KN * 4), 4, true);
    const kemikDoku = new THREE.DataTexture(KEMIK, BN * 3, BAS[4], THREE.RGBAFormat, THREE.FloatType); kemikDoku.needsUpdate = true;
    const insanDoku = new THREE.Texture(insan.doku); Object.assign(insanDoku, { flipY: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4, needsUpdate: true });
    const kisi = new THREE.Group(); kisi.visible = false; ekle(kisi);
    const insanMal = golge(/* glsl */`attribute vec4 aB, aW; attribute float aK; uniform sampler2D uKemik; uniform vec3 uKare; varying vec3 vN, vD; varying vec2 vU; varying float vK;
      vec4 sat(float b, int i){ ivec2 k = ivec2(int(b+.5)*3+i,int(uKare.x)); return mix(texelFetch(uKemik,k,0),texelFetch(uKemik,ivec2(k.x,int(uKare.y)),0),uKare.z); }
      void main(){ vec4 r[3]; for (int i=0;i<3;i++) r[i] = sat(aB.x,i)*aW.x+sat(aB.y,i)*aW.y+sat(aB.z,i)*aW.z+sat(aB.w,i)*aW.w; vec4 p = vec4(position,1.), n = vec4(normal,0.);
        vN = mat3(modelMatrix)*vec3(dot(r[0],n),dot(r[1],n),dot(r[2],n)); vec4 w = modelMatrix*vec4(dot(r[0],p),dot(r[1],p),dot(r[2],p),1.); vD = w.xyz; vU = uv; vK = aK; gl_Position = projectionMatrix*viewMatrix*w; }`, PENCERE + /* glsl */`uniform sampler2D uInsan; varying vec3 vN, vD; varying vec2 vU; varying float vK;
      void main(){
        bool sac = vU.x<.25&&vU.y>.5, bas = vU.x>.5; float ortu = sac ? texture(uInsan,vU+vec2(.25,0.)).r : 1.; if (sac) ortu = clamp((ortu-.45)/max(fwidth(ortu),.08)+.5,0.,1.); if (ortu<.04) discard;
        vec3 N = normalize(vN), V = normalize(cameraPosition-vD), alb = pow(texture(uInsan,vU).rgb,vec3(2.2)); if (dot(N,V)<0.&&sac) N = -N;
        if (!sac) { vec3 e = texture(uInsan,bas ? vec2(vU.x-.5,vU.y)*.5+vec2(0.,.75) : vU+.5).xyz*2.-1., px = dFdx(vD), py = dFdy(vD); vec2 ux = dFdx(vU), uy = dFdy(vU); vec3 a = cross(py,N), b = cross(N,px), T = a*ux.x+b*uy.x, B = a*ux.y+b*uy.y; float k = inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); N = normalize(T*k*e.x-B*k*e.y+N*max(e.z,.2)); }
        float d = smoothstep(-.45,.10,vD.z), t = titre(gl_FragCoord.xy); vec3 E = mix(icIsik(vD,N)*1.7+uGunesR*.82*max(0.,dot(N,uGunesD))*gunesli(vD+N*.04,t),(disIsik(vD,N,t)+pencereIsigi(vD,N))*(1.+.7*uGece),d)*mix(.28,1.,vK); // kapıdan geçerken iç ışık dış ışığa yumuşak döner
        gl_FragColor = vec4(sisle(alb*E+pow(1.-clamp(dot(N,V),0.,1.),4.)*(bas ? .05 : .03)*vK*mix(E,pencereIsigi(vD,-V)+uOrta*.3,d),vD),ortu); }`,
      { uKemik: { value: kemikDoku }, uInsan: { value: insanDoku }, uKare: { value: new THREE.Vector3() } }, { alphaToCoverage: true, side: THREE.DoubleSide }); ekle(insanGeo, insanMal, kisi);
    // Gölge: gerçek eklemler ışık yönünde yere düşürülür. Güneşte keskin, pencere ışığında yumuşak; yerden yükseldikçe dağılır
    const golgesi = ekle(new THREE.PlaneGeometry(7, 7), golge("varying vec2 v; varying vec3 vD; void main(){ v = vec2(position.x,-position.y); vD = (modelMatrix*vec4(0.,0.,0.,1.)).xyz+vec3(v.x,.012,v.y); gl_Position = projectionMatrix*viewMatrix*vec4(vD,1.); }", /* glsl */`uniform float uIc; uniform vec3 uEk[${EN}]; varying vec2 v; varying vec3 vD;
      float kap(vec3 a, vec3 b, float r, float q, vec2 s, vec2 y){ vec2 p = a.xz+s*a.y, d = b.xz+s*b.y-p, u = v-p; float h = clamp(dot(u,d)/max(dot(d,d),1e-5),0.,1.), k = y.x+y.y*mix(a.y,b.y,h); return 1.-smoothstep(-k,k,length(u-d*h)-mix(r,q,h)); }
      void main(){ bool gun = uGunesR.g>.2; vec3 L = gun ? uGunesD : vec3(0.,.9,-1.); vec2 s = -L.xz/max(L.y,.55*length(L.xz)), y = gun ? vec2(.012,.028) : vec2(.05,.20); float d = 0., t = 0.; vec2 q = s*1.8; if (length(v-q*clamp(dot(v,q)/dot(q,q),0.,1.))>.95) discard; // gölgenin düşmediği yer hesaplanmaz
        for (int i=0;i<2;i++) { vec3 a = uEk[i], b = uEk[2+i], c = uEk[4+i]; d = max(d,max(kap(a,b,.045,.035,s,y),max(kap(a,c,.050,.062,s,y),max(kap(c,uEk[6+i],.066,.088,s,y),max(kap(uEk[8+i],uEk[10+i],.058,.048,s,y),kap(uEk[10+i],uEk[12+i],.046,.036,s,y))))));
          t = max(t,kap(a,b,.03,.02,vec2(0.),vec2(.075,0.))*smoothstep(.22,.09,a.y)); }
        d = max(d,max(kap(uEk[14],uEk[15]-vec3(0.,.10,0.),.15,.17,s,y),kap(uEk[16],uEk[16]+vec3(0.,.13,0.),.085,.09,s,y))); if (gun&&d>.01) d *= gunesli(vD+vec3(0.,.03,0.),titre(gl_FragCoord.xy));
        gl_FragColor = vec4(0.,0.,0.,max(d*.62*(1.-uIc),max(t*.6,uIc*.28*exp(-dot(v,v)*5.)))); }`, { uIc: { value: 0 }, uEk: { value: Array.from({ length: EN }, () => new THREE.Vector3()) } }, { transparent: true, depthWrite: false }), kisi, 1);

    // Yürüyüş: bekle, başla, yürü (tur tur), dur. Her kaydın sonu ötekinin başıdır; gövde kayıttaki kadar ilerler, basan ayak kaymaz
    const [, BASLA, TUR, DUR] = KARE.map((_, i) => GIDIS[BAS[i + 1] - 1]), K = { klip: 0, f: 0, yon: 0, rota: null, sirada: null, gec: 0 };
    function yola(nokta, durarak, bitince) {
      const e = new THREE.CatmullRomCurve3(nokta.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"), boy = e.getLength(), kalan = boy - DUR - (durarak ? BASLA : 0), tur = bitince ? 1e9 : Math.max(0, durarak ? Math.floor(kalan / TUR + .08) : Math.round(kalan / TUR));
      K.rota = { e, boy, bitince, tur, s: bitince || durarak ? 0 : kalan - tur * TUR }; K.f = 0; K.klip = durarak ? 1 : K.rota.tur-- > 0 ? 2 : 3; // dışarıdan gelirken başlangıç kaydırılır, evdeyken varış: adım sayısı hep tam
    }
    function yuru(dt) {
      if (!kisi.visible) return;
      if (!K.klip && K.sirada) { K.eski = BAS[0] + Math.round(K.f); K.gec = 1; yola([[kisi.position.x, kisi.position.z], ...K.sirada.yol], true, K.sirada.bitince); K.sirada = null; }
      K.f += dt * 30; K.gec = Math.max(0, K.gec - dt * 4);
      while (K.f >= KARE[K.klip] - 1) { K.f -= KARE[K.klip] - 1; if (K.klip) { K.rota.s += GIDIS[BAS[K.klip + 1] - 1]; K.klip = K.klip > 2 ? 0 : K.rota.tur-- > 0 ? 2 : 3; } }
      const i = BAS[K.klip] + Math.floor(K.f), k = K.f % 1, R = K.rota, kare = insanMal.uniforms.uKare.value; K.gec ? kare.set(K.eski, i, 1 - K.gec) : kare.set(i, i + 1, k);
      if (R) { const s = R.s + (K.klip ? GIDIS[i] + (GIDIS[i + 1] - GIDIS[i]) * k : 0), t = sinir(s / R.boy, 0, 1), p = R.e.getPointAt(t), d = R.e.getTangentAt(t), y = kisi.position.y; kisi.position.copy(p.addScaledVector(d, s - t * R.boy)).setY(y); if (K.klip) { const f = Math.atan2(d.x, d.z) - K.yon; K.yon += sinir(Math.atan2(Math.sin(f), Math.cos(f)), -2.6 * dt, 2.6 * dt); } if (R.bitince && s >= R.boy) { const b = R.bitince; R.bitince = null; b(); } }
      kisi.rotation.y = K.yon; const u = golgesi.material.uniforms, c = Math.cos(K.yon), n = Math.sin(K.yon), oku = (e, r) => { const g = j => { const q = (j * BN + EKLEM[e * 4]) * 12 + r * 4; return KEMIK[q] * EKLEM[e * 4 + 1] + KEMIK[q + 1] * EKLEM[e * 4 + 2] + KEMIK[q + 2] * EKLEM[e * 4 + 3] + KEMIK[q + 3]; }; return g(kare.x) + (g(kare.y) - g(kare.x)) * kare.z; };
      u.uIc.value = sinir(-kisi.position.z * 2, 0, 1); u.uEk.value.forEach((v, e) => { const x = oku(e, 0), z = oku(e, 2); v.set(x * c + z * n, oku(e, 1), z * c - x * n); });
    }

    // --- Kuşlar: arada bir geçen küçük sürü ---
    const kusG = new THREE.InstancedBufferGeometry(); kusG.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, .5, -.42, 0, -.05, 0, 0, -.35, -.42, 0, -.05, -1, 0, -.42, 0, 0, -.35, 0, 0, .5, 0, 0, -.35, .42, 0, -.05, .42, 0, -.05, 0, 0, -.35, 1, 0, -.42]), 3));
    kusG.setAttribute("aK", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: 11 }, (_, i) => { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2), r = Math.sin(i * 12.9) * .5; return [-k * 2.6 + r, r * 1.1, s * k * 2.1 + r, i * .37 + r]; }).flat()), 4));
    const kus = ekle(kusG, golge(/* glsl */`attribute vec4 aK; uniform float uUcus; varying vec3 vD; void main(){ float a = position.x, k = sin(uT*(8.5+aK.w)+aK.w*9.), s = smoothstep(-.2,.6,sin(uT*.9+aK.w*2.)); vec3 p = vec3(position.z,abs(a)*(.10+k*.55*s)-.10*k*s,a)*.8; p.xz *= mat2(.96,-.28,.28,.96); vec4 w = vec4(p+aK.xyz+vec3(-150.+300.*uUcus,31.+9.*uUcus+sin(uT*.35+aK.w)*.6,-105.-30.*uUcus),1.); vD = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      `varying vec3 vD; void main(){ gl_FragColor = vec4(sisle(vec3(.002)+uGokI*.25+uGunesR*.12,vD),1.); }`, { uUcus: { value: 0 } }, { side: THREE.DoubleSide })); let ucus = .30;

    // --- Su kaçağı: küvetin altından yayılan su; vana kapanınca çekilir. Üstünde küvetin ve arkadaki duvarın yansıması titrer ---
    const golMal = golge("varying vec2 v; varying vec3 vV, vD; void main(){ v = position.xy; vec4 w = modelMatrix*vec4(position.x,0.,-position.y,1.); vD = w.xyz; vV = cameraPosition-w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }", /* glsl */`uniform samplerCube uKup; uniform vec3 uLamba; uniform vec2 uKuvet; uniform float uYay; varying vec2 v; varying vec3 vV, vD;
      void main(){ float n = fb(v*.055+.21)*.62+fb(v*.16)*.2, k = uYay*1.15-length(v*vec2(.82,1.2))-(n-.4)*.9*min(1.,uYay*3.); if (k<0.) discard; vec2 e = (texture(uGur,v*.21+uT*vec2(.02,.013)).ba-.5)*.045+(texture(uGur,v*.57-uT*vec2(.03,.041)).ba-.5)*.02; vec3 V = normalize(vV), N = normalize(vec3(e.x,1.,-e.y)+vec3(normalize(v+1e-4)*vec2(1.,-1.)*smoothstep(.05,.0,k)*.45,0.).xzy), R = reflect(-V,N); R.y = abs(R.y);
        float F = .03+.97*pow(1.-max(0.,dot(N,V)),5.), t = (vD.z+1.42)/max(.05,-R.z), h = R.y*t, x = abs(vD.x+R.x*t-uKuvet.x); vec3 y = textureLod(uKup,vec3(R.x*.6,R.y*.7+.05,-abs(R.z)),.8).rgb*uLamba;
        y = mix(y,vec3(.52,.51,.47)*uLamba*(.35+1.1*h),uKuvet.y*smoothstep(.03,.0,x-.66-.24*h)*smoothstep(.60,.57,h)*smoothstep(.0,.03,h)); float o = smoothstep(0.,.02,k); gl_FragColor = vec4(y*F*o,(1.-(1.-F)*.64)*o); }`,
      { uKup: { value: null }, uLamba: { value: new THREE.Vector3() }, uKuvet: { value: new THREE.Vector2() }, uYay: { value: 0 } }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const golcuk = ekle(new THREE.PlaneGeometry(2.1, 1.7), golMal, undefined, 3); golcuk.visible = false; let suYay = 0, akAc = 9, akKapa = 9, tapa = false;
    // Musluktan inen su: düştükçe hızlanır ve incelir (v² = v0² + 2gh); vana kapanınca kopan ucu düşer
    const akMal = golge("varying vec3 vN; varying float vH; void main(){ vH = (.5-position.y)*.5; vN = normal; float r = .0088*sqrt(.7/sqrt(.49+19.6*vH)); gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position.x*r+.003*vH*sin(vH*40.-uT*33.),-vH,position.z*r,1.); }", /* glsl */`uniform vec3 uLamba; uniform vec2 uKes; varying vec3 vN; varying float vH;
      void main(){ if (vH<uKes.x||vH>uKes.y) discard; float k = abs(vN.x), p = fb(vec2(vN.x*.8,vH*1.6-uT*2.2)); gl_FragColor = vec4(uLamba*(.12+.75*k*k*k+.8*smoothstep(.55,.75,p)),.42+.45*k); }`, { uLamba: { value: new THREE.Vector3() }, uKes: { value: new THREE.Vector2() } }, { transparent: true, depthWrite: false });
    const akis = ekle(new THREE.CylinderGeometry(1, 1, 1, 12, 40, true), akMal, undefined, 3), dus = t => .7 * t + 4.9 * t * t; akis.visible = false;
    function suAdim(dt) {
      const u = golMal.uniforms.uYay; u.value += (suYay - u.value) * (1 - Math.exp(-dt * (suYay ? .55 : .7))); golcuk.visible = u.value > .03;
      akAc += dt; akKapa += dt; akMal.uniforms.uKes.value.set(suYay ? 0 : dus(akKapa), dus(akAc)); akis.visible = tapa && (suYay > 0 || dus(akKapa) < .5);
    }

    let odalar = [], kapi = null; const DERINLIK = MODEL.DERIN;
    function evKur(liste, komsular, ev) {
      odalar = liste; kapi = null; suYay = 0; golMal.uniforms.uYay.value = 0; golcuk.visible = kisi.visible = tapa = false;
      for (const o of [...odalar, ...komsular]) {
        if (perdeli.includes(o.tur)) {
          const yar = o.en / 2, n = Math.round(yar / .108), acik = o.tur === "perde" ? yar : n * .019; o.perde = { x: acik, v: 0, hedef: acik, a: .42, hiz: .62, acik, kapali: yar, aci: 0, w: 0, bekle: 0 };
          const mal = golge(perdeVS, perdeFS, { uYar: { value: yar }, uN: { value: n }, uUc: { value: acik }, uYon: { value: 1 }, uSalla: { value: 0 }, uEn: { value: o.en }, uLamba: { value: o.lamba }, uOda: { value: odaIsigi[ODALI[o.tur] || o.tur].lamba } }, { side: THREE.DoubleSide });
          o.perde.ag = ekle(perdeGeo, mal, ev); Object.assign(o.perde.ag.userData, { ortak: true, golge: new THREE.ShaderMaterial({ uniforms: mal.uniforms, vertexShader: mal.vertexShader, fragmentShader: bosFS, side: THREE.DoubleSide }) }); o.perde.ag.position.set(o.x, o.y, 0);
        }
        if (o.tur === "hol" || o.tur === "antre") { // hol: cam cephede ahşap kapı. antre: arka duvarda daire kapısı
          const d = o.tur === "hol", g = new THREE.Group(), en = d ? 1.16 : .98, boy = d ? 2.58 : 2.29; g.position.set(o.ters ? o.x + o.en - (d ? 2.52 : .51) : o.x + (d ? 2.52 : .51), o.y + .01, d ? .035 : -DERINLIK + .05); g.scale.x = o.ters ? -1 : 1; if (!d) g.scale.x *= -1; ev.add(g);
          ekle(disGeo(() => { yer(-en / 2, 0, 0, () => kutu("ceviz", en, boy, .062, { r: .004, adim: .12, don: true })); for (const z of [.075, -.075]) { boru("celik", [[-en + .10, .72, z], [-en + .10, 1.72, z]], .013, 8); for (const y of [.8, 1.64]) boru("celik", [[-en + .10, y, 0], [-en + .10, y, z]], .009, 6); } }), disMal, g).userData.golge = derinMal; kapi ??= { g, oda: o, dis: d, aci: 0, t: 99, y: o.y, x: g.position.x - g.scale.x * en / 2 };
          if (!d) { const h = ekle(new THREE.PlaneGeometry(1.6, 2.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.10, .066, .036) }), ev); h.position.set(kapi.x, o.y + 1.3, -DERINLIK - 1.6); }
        }
      }
    }
    // Perdeler: sirayla kapanır ya da açılır. oran 0 açık, 1 kapalı; odaya göre değişiyorsa işlev
    function perde(oran, gecikme = .28) { odalar.filter(o => o.perde).forEach((o, i) => { const p = o.perde; p.bekle = i * gecikme; p.sonra = p.acik + (p.kapali - p.acik) * (oran.call ? oran(o) : oran); }); }
    const perdeKur = oran => { for (const { perde: p } of odalar) if (p) { p.x = p.hedef = p.acik + (p.kapali - p.acik) * oran; p.v = 0; p.sonra = undefined; } if (kapi) kapi.t = 99; }; // beklemeden, sahne başında
    // Kapı: motor açar, bekler, hidrolik kol yavaşça kapatır; son on derecede iyice yavaşlar
    const kapiAc = () => { if (kapi) kapi.t = 0; }, kapiKapat = () => { if (kapi && kapi.t > 2.1) kapi.t = Math.max(kapi.t, 5.4); };
    function kapiAdim(dt) { if (!kapi) return; const t = kapi.t += dt, a = 82 * DR; kapi.aci = t < 2.1 ? a * yumusak(t / 2.1) : t < 5.4 ? a : t < 8.2 ? a + (.17 - a) * yumusak((t - 5.4) / 2.8) : t < 9.6 ? .17 * (1 - yumusak((t - 8.2) / 1.4)) : 0; kapi.g.rotation.y = -kapi.aci * Math.sign(kapi.g.scale.x) * (kapi.dis ? 1 : -1); }

    function kare(dt) {
      for (const o of odalar) if (o.perde) {
        const p = o.perde, u = p.ag.material.uniforms; if (p.sonra !== undefined && (p.bekle -= dt) <= 0) { if (Math.abs(p.sonra - p.x) > .01) u.uYon.value = p.sonra > p.x ? 1 : -1; p.hedef = p.sonra; p.sonra = undefined; }
        const ivme = motor(p, dt); p.w += (-3.7 * p.aci - .55 * p.w - ivme * .16) * dt; p.aci += p.w * dt; u.uUc.value = p.x; u.uSalla.value = p.aci + .004 * Math.sin(U.uT.value * .7 + o.x); o.kapali = (p.x - p.acik) / (p.kapali - p.acik);
      }
      yuru(dt); kapiAdim(dt); suAdim(dt); ucus += dt / 46; if (ucus > 1.5) ucus = 0; kus.visible = ucus < 1; kus.material.uniforms.uUcus.value = ucus;
    }
    return {
      evKur, kare, perde, perdeKur, kapiAc, kapiKapat, kapi: () => kapi, kisi,
      kisiYuru(bas, yol, bitince) { if (!bas) { K.sirada = { yol, bitince }; return; } K.sirada = null; K.gec = 0; yola([bas, ...yol], false, bitince); const d = K.rota.e.getTangentAt(0); K.yon = Math.atan2(d.x, d.z); kisi.position.set(bas[0], bas[2], bas[1]); kisi.visible = true; },
      kisiSil() { kisi.visible = false; K.rota = K.sirada = null; K.klip = 0; },
      su(acik, kup) { if (acik) akAc = 0; else if (suYay) akKapa = 0; suYay = acik ? .95 : 0; const o = odalar.find(o => o.tur === "banyo") || odalar.find(o => o.tur === "mutfak"); if (!o || !acik) return; golMal.uniforms.uKup.value = kup(o.tur); golMal.uniforms.uLamba.value = o.lamba; tapa = o.tur === "banyo"; golMal.uniforms.uKuvet.value.set(o.x + o.en / 2, +tapa); akMal.uniforms.uLamba.value = o.lamba; akis.position.set(o.ters ? o.x + .5 : o.x + o.en - .5, o.y + .915, -1.7); golcuk.position.set(o.x + o.en / 2 + .2, o.y + .006, -.88); },
    };
  }
  return { kur, sinir, yumusak };
})();
