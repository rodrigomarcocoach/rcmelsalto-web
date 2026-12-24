/* El viaje del 1%: escenas 3D y una cámara que siempre se aleja.
   Fotos y mapas: lago Nahuel Huapi (Franco Garcia, Pexels); Tierra (NASA Blue Marble / Black Marble); nubes y Vía Láctea (Solar System Scope, CC BY 4.0).
   ADN > célula > capilar > red > neuronas > cerebro > naturaleza > planeta y eclipse. */
(function () {
  const T = window.THREE;
  if (!T) return;
  T.ColorManagement.enabled = false;
  const { sin, cos, PI, abs, max, min, exp, sqrt, floor, pow, random } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const C = h => new T.Color(h);

  // azar repetible: el viaje se ve igual cada vez
  let seed = 7;
  const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const RR = (a, b) => a + R() * (b - a);

  // ---------- ruido en JS ----------
  const perm = new Uint8Array(512);
  { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = floor(R() * (i + 1));[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const gr = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
  function noise(x, y, z) {
    const X = floor(x) & 255, Y = floor(y) & 255, Z = floor(z) & 255; x -= floor(x); y -= floor(y); z -= floor(z);
    const u = fade(x), v = fade(y), w = fade(z), A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z, B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
    return mix(mix(mix(gr(perm[AA], x, y, z), gr(perm[BA], x - 1, y, z), u), mix(gr(perm[AB], x, y - 1, z), gr(perm[BB], x - 1, y - 1, z), u), v),
      mix(mix(gr(perm[AA + 1], x, y, z - 1), gr(perm[BA + 1], x - 1, y, z - 1), u), mix(gr(perm[AB + 1], x, y - 1, z - 1), gr(perm[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  }

  // ---------- GLSL compartido ----------
  const NOISE = `
  float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

  // material orgánico: luz suave, borde encendido, relieve fino y niebla
  function org(o) {
    const d = Object.assign({ a: 0x200000, b: 0xff8866, rim: 0xffddaa, rp: 2.5, rs: 1, amp: 0, freq: 1, wob: 0, bump: .3, bf: 6, spec: .3, fog: 0x000000, fd: .02, al: 1, L: [.4, .8, .5], side: T.FrontSide, pulse: 0, pc: 0xffc860, pw: .1, ps: .25, add: false }, o);
    const m = new T.ShaderMaterial({
      side: d.side, transparent: d.al < 1 || d.add, depthWrite: d.al >= 1 && !d.add, blending: d.add ? T.AdditiveBlending : T.NormalBlending,
      defines: d.pulse ? { PULSE: 1 } : {},
      uniforms: {
        uA: { value: C(d.a) }, uB: { value: C(d.b) }, uRim: { value: C(d.rim) }, uFog: { value: C(d.fog) }, uPC: { value: C(d.pc) }, uL: { value: V(...d.L).normalize() },
        uP: { value: new T.Vector4(d.rp, d.rs, d.bump, d.bf) }, uD: { value: new T.Vector4(d.amp, d.freq, d.wob, d.spec) }, uE: { value: new T.Vector4(d.fd, d.al, d.pulse, d.pw) }, uPS: { value: d.ps }, uT: { value: 0 }
      },
      vertexShader: NOISE + `
      uniform float uT;uniform vec4 uD;varying vec3 vN,vV,vP;varying float vS;
      #ifdef PULSE
      attribute float aS;
      #endif
      void main(){vec3 p=position,n=normal;mat4 m=modelMatrix;vec3 off=vec3(0.);
      #ifdef USE_INSTANCING
        m=modelMatrix*instanceMatrix;off=instanceMatrix[3].xyz;
      #endif
        if(uD.x>0.)p+=n*(fbm(p*uD.y+off+uT*uD.z)-.45)*uD.x;
        vS=0.;
      #ifdef PULSE
        vS=aS;
      #endif
        vec4 w=m*vec4(p,1.);vN=normalize(mat3(m)*n);vP=p+off;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: NOISE + `
      uniform float uT,uPS;uniform vec3 uA,uB,uRim,uFog,uPC,uL;uniform vec4 uP,uD,uE;varying vec3 vN,vV,vP;varying float vS;
      void main(){float dist=length(vV);vec3 v=vV/dist,N=normalize(vN);if(!gl_FrontFacing)N=-N;
        if(uP.z>0.){vec3 q=vP*uP.w;float n0=vn(q)+.5*vn(q*2.7);vec2 e=vec2(.18,0.);
          vec3 g=vec3(vn(q+e.xyy)+.5*vn((q+e.xyy)*2.7),vn(q+e.yxy)+.5*vn((q+e.yxy)*2.7),vn(q+e.yyx)+.5*vn((q+e.yyx)*2.7))-n0;
          N=normalize(N-uP.z*(g-dot(g,N)*N)*5.);}
        float df=.5+.5*dot(N,uL);df*=df;float r=pow(1.-clamp(abs(dot(N,v)),0.,1.),uP.x);
        float sp=pow(max(dot(N,normalize(uL+v)),0.),42.)*uD.w;
        vec3 c=mix(uA,uB,df)+uRim*r*uP.y+sp;
        #ifdef PULSE
        float k=fract(vS*uPS-uT*uE.z);float pl=smoothstep(1.-uE.w*2.,1.-uE.w*.3,k)*smoothstep(1.,1.-uE.w*.3,k);c+=uPC*pl*1.8;
        #endif
        float f=exp(-dist*dist*uE.x*uE.x);c=mix(uFog,c,f);
        gl_FragColor=vec4(c,uE.y>=1.?1.:mix(uE.y,1.,r)*f);}`
    });
    mats.push(m); return m;
  }
  const mats = [];

  // puntos luminosos suaves
  function dust(n, place, o) {
    const p = new Float32Array(n * 3), a = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const v = place(i); p.set([v.x, v.y, v.z], i * 3); a[i * 2] = R(); a[i * 2 + 1] = RR(.4, 1.6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aR', new T.BufferAttribute(a, 2));
    const m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uC: { value: C(o.c) }, uC2: { value: C(o.c2 || o.c) }, uS: { value: o.s }, uH: { value: 800 }, uM: { value: o.m || 0 }, uO: { value: o.o || 1 } },
      vertexShader: `uniform float uT,uS,uH,uM;attribute vec2 aR;varying float vA,vR;void main(){vec3 p=position;
        p+=uM*vec3(sin(uT*.3+aR.x*40.),cos(uT*.23+aR.x*71.),sin(uT*.27+aR.x*97.));vec4 w=modelViewMatrix*vec4(p,1.);
        vA=.55+.45*sin(uT*(1.+aR.x*2.)+aR.x*60.);vR=aR.x;gl_PointSize=clamp(uS*aR.y*uH/-w.z,1.,90.);gl_Position=projectionMatrix*w;}`,
      fragmentShader: `uniform vec3 uC,uC2;uniform float uO;varying float vA,vR;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(mix(uC,uC2,vR)*a*vA*uO,1.);}`
    });
    mats.push(m); const o3 = new T.Points(g, m); o3.frustumCulled = false; return o3;
  }

  // árbol de tubos con distancia a la raíz (para que viaje el pulso)
  class Tubes {
    constructor(k = 8) { this.k = k; this.p = []; this.n = []; this.s = []; this.i = []; }
    add(pts, r0, r1, s0) {
      const k = this.k, base = this.p.length / 3; let s = s0, up = V(.31, .9, .27).normalize(); const t = V(), a = V(), b = V();
      pts.forEach((q, i) => {
        t.subVectors(pts[min(i + 1, pts.length - 1)], pts[max(i - 1, 0)]).normalize(); a.crossVectors(up, t).normalize(); b.crossVectors(t, a); up.copy(b);
        if (i) s += q.distanceTo(pts[i - 1]); const r = mix(r0, r1, i / (pts.length - 1));
        for (let j = 0; j <= k; j++) { const w = j / k * 2 * PI, c = cos(w), d = sin(w), nx = a.x * c + b.x * d, ny = a.y * c + b.y * d, nz = a.z * c + b.z * d; this.p.push(q.x + nx * r, q.y + ny * r, q.z + nz * r); this.n.push(nx, ny, nz); this.s.push(s); }
        if (i) for (let j = 0; j < k; j++) { const e = base + i * (k + 1) + j, f = e - k - 1; this.i.push(f, e, f + 1, e, e + 1, f + 1); }
      }); return s;
    }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); return g; }
  }
  function grow(tb, p, dir, len, r, depth, s, o) {
    const pts = [p.clone()], d = dir.clone(), n = o.seg || 9; let q = p.clone();
    for (let i = 0; i < n; i++) { const f = o.f || .35; d.add(V(noise(q.x * f, q.y * f, q.z * f + 9), noise(q.x * f + 31, q.y * f, q.z * f), noise(q.x * f, q.y * f + 57, q.z * f)).multiplyScalar(o.w || .5)).normalize(); q = q.clone().addScaledVector(d, len / n); pts.push(q); }
    const rr = r * (o.taper || .72), e = tb.add(pts, r, rr, s);
    if (depth <= 0) { o.tips && o.tips.push(q.clone()); return; }
    const kids = R() < (o.three || .2) ? 3 : 2, ax = V(R() - .5, R() - .5, R() - .5).cross(d).normalize(), ph = R() * PI * 2;
    for (let i = 0; i < kids; i++) { const nd = d.clone().applyAxisAngle(ax, (o.ang || .6) * RR(.7, 1.2)).applyAxisAngle(d, ph + i * 2 * PI / kids); grow(tb, q, nd, len * RR(.66, .9), rr * .92, depth - 1, e, o); }
  }
  const inst = (geo, mat, n, f) => { const m = new T.InstancedMesh(geo, mat, n), o = new T.Object3D(); for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); f(o, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; return m; };
  const ball = (r, d = 3) => new T.IcosahedronGeometry(r, d);
  const inBall = r => { let v; do v = V(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); while (v.lengthSq() > 1); return v.multiplyScalar(r); };

  const mk = (bg, near = .1, far = 400, fov = 50) => { const scene = new T.Scene(); scene.background = C(bg); return { scene, cam: new T.PerspectiveCamera(fov, 1, near, far) }; };

  // ================= ESCENAS =================
  const make = [];

  // 0 · ADN
  make[0] = () => {
    const S = mk(0x0a0603), g = new T.Group(); S.scene.add(g);
    const N = 420, step = .115, rad = 2, tw = .3, H = N * step / 2;
    const at = (i, s) => V(cos(i * step * tw * 2.9 + s) * rad, i * step - H, sin(i * step * tw * 2.9 + s) * rad);
    const gold = org({ a: 0x3a1a02, b: 0xf3bd52, rim: 0xffe7ae, rp: 2.2, rs: .55, spec: .9, bump: .22, bf: 4, fog: 0x0a0603, fd: .034, L: [.6, .5, .7] });
    const cream = org({ a: 0x4a2a10, b: 0xfff0d0, rim: 0xffd890, rp: 2.6, rs: .4, spec: .7, bump: .15, bf: 5, fog: 0x0a0603, fd: .034, L: [.6, .5, .7] });
    const oran = org({ a: 0x3a0d00, b: 0xf07a1c, rim: 0xffb060, rp: 2.4, rs: .5, spec: .8, bump: .15, bf: 5, fog: 0x0a0603, fd: .034, L: [.6, .5, .7] });
    const sp = ball(.26, 2);
    for (const s of [0, 2.4]) g.add(inst(sp, gold, N * 2, (o, i) => { const v = at(i / 2, s); const k = i % 2 ? 1.09 : .97; o.position.set(v.x * k, v.y + RR(-.05, .05), v.z * k); o.scale.setScalar(i % 2 ? RR(.55, .75) : RR(.85, 1.05)); }));
    const rung = floor(N / 7), cyl = new T.CapsuleGeometry(.13, 1, 4, 10);
    const put = side => (o, i) => { const a = at(i * 7, 0), b = at(i * 7, 2.4), m = a.clone().lerp(b, .5), e = side ? b : a, c = e.clone().lerp(m, .5); o.position.copy(c); o.quaternion.setFromUnitVectors(V(0, 1, 0), m.clone().sub(e).normalize()); o.scale.set(1.15, e.distanceTo(m) * .82, 1.15); };
    g.add(inst(cyl, cream, rung, put(0)), inst(cyl, oran, rung, put(1)));
    S.scene.add(dust(700, () => V(RR(-26, 26), RR(-22, 22), RR(-34, 12)), { c: 0xffb545, c2: 0xff7a1c, s: .11, m: .5, o: .7 }));
    for (const [x, y, z, a, k] of [[-17, 3, -17, -.5, .9], [15, 9, -24, .9, 1], [-4, -13, -26, 1.5, 1]]) { const h = new T.Group(); g.children.slice(0, 4).forEach(c => h.add(c.clone())); h.position.set(x, y, z); h.rotation.z = a; h.scale.setScalar(k); S.scene.add(h); }
    g.rotation.z = .5; g.rotation.x = .15;
    S.up = (q, t) => { const z = mix(6.6, 25, ss(.3, 1, q)); S.cam.position.set(sin(t * .1) * .5, cos(t * .13) * .35, z); S.cam.lookAt(0, 0, 0); g.children.forEach(c => c.rotation.y = t * .16 + q * 2.4); };
    return S;
  };

  // 1 · Célula
  make[1] = () => {
    const S = mk(0x02110f, .05), fog = 0x04211d, L = [.5, .8, .4];
    S.scene.background = C(0x021513);
    const g = new T.Group(); S.scene.add(g);
    const nuc = new T.Mesh(ball(2.1, 24), org({ a: 0x3b1602, b: 0xe09a35, rim: 0xffe0a0, rp: 2, rs: .8, amp: .35, freq: 1.2, wob: .08, bump: .55, bf: 3.2, spec: .35, fog, fd: .018, L })); g.add(nuc);
    const mito = org({ a: 0x3a0b02, b: 0xf0762a, rim: 0xffc488, rp: 2, rs: .7, amp: .16, freq: 3, wob: .1, bump: .6, bf: 3, spec: .5, fog, fd: .022, L });
    g.add(inst(new T.CapsuleGeometry(.3, .95, 10, 24), mito, 26, o => { let p; do p = inBall(5.2); while (p.length() < 3); o.position.copy(p); o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.setScalar(RR(.7, 1.15)); }));
    const ves = org({ a: 0x053a35, b: 0x6fe0c8, rim: 0xd8fff0, rp: 1.8, rs: .9, bump: .1, bf: 5, spec: .7, fog, fd: .022, L });
    g.add(inst(ball(.17, 3), ves, 260, o => { let p; do p = inBall(5.6); while (p.length() < 2.6); o.position.copy(p); o.scale.setScalar(RR(.35, 1.4)); }));
    // retículo: láminas onduladas alrededor del núcleo
    const er = org({ a: 0x0a2a3a, b: 0x3fa8b0, rim: 0xa8f0e8, rp: 1.6, rs: .6, amp: .5, freq: 1.6, wob: .05, bump: .5, bf: 4, spec: .3, fog, fd: .022, L, side: T.DoubleSide });
    for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.SphereGeometry(2.6 + i * .24, 90, 40, 0, 1.5 - i * .1, 1.05 + i * .05, .95), er); m.rotation.set(i * .05, 3.5 + i * .07, .25); g.add(m); }
    const fil = new Tubes(5); for (let i = 0; i < 46; i++) { const d = inBall(1).normalize(), e = inBall(1).normalize().multiplyScalar(1.4); fil.add([0, 1, 2, 3, 4, 5, 6].map(k => d.clone().multiplyScalar(2.3 + k * .6).addScaledVector(e, sin(k * .5) * .4)), .022, .012, 0); }
    g.add(new T.Mesh(fil.geo(), org({ a: 0x1b5a50, b: 0xbdf5de, rim: 0xffffff, rs: .3, bump: 0, spec: 0, fog, fd: .022, L, pulse: .35, ps: .3, pw: .1 })));
    const mem = { a: 0x06342f, b: 0x1c8a7c, rim: 0x9ff5dd, rp: 2.6, rs: 1.1, amp: .5, freq: .7, wob: .1, bump: .5, bf: 2.6, spec: .5, fog, fd: .012, L, al: .08 };
    g.add(new T.Mesh(ball(6.3, 28), org({ ...mem, side: T.BackSide })), new T.Mesh(ball(6.3, 28), org(mem)));
    // células vecinas
    const nb = org({ ...mem, al: .22, fd: .016 }), nn = org({ a: 0x3b1602, b: 0xc88430, rim: 0xffd890, rs: .6, amp: .4, freq: .8, bump: .4, bf: 1.5, fog, fd: .016, L });
    const P = [[-14, 5, -9], [13, -7, -8], [10, 11, -15], [-11, -11, -10], [1, -16, -14], [-2, 16, -18], [23, 3, -20], [-25, -3, -20], [19, -18, -24], [-18, 17, -26]];
    S.scene.add(inst(ball(6.4, 14), nb, P.length, (o, i) => { o.position.set(...P[i]); o.scale.set(RR(.85, 1.15), RR(.85, 1.1), 1); }), inst(ball(2, 10), nn, P.length, (o, i) => o.position.set(P[i][0] + RR(-1, 1), P[i][1] + RR(-1, 1), P[i][2])));
    S.scene.add(dust(600, () => inBall(24), { c: 0x9ff5dd, c2: 0xffc060, s: .07, m: .4, o: .6 }));
    S.up = (q, t) => { const z = mix(3.9, 23, ss(.12, 1, q)), a = -.5 + q * .8; S.cam.position.set(sin(a) * z, mix(.6, 3, q) + sin(t * .2) * .1, cos(a) * z); S.cam.lookAt(0, 0, 0); g.rotation.y = t * .03; };
    return S;
  };

  // 2 · Dentro del capilar
  make[2] = () => {
    const S = mk(0x4a0a08, .05, 160, 68), fog = 0x8a1a10, L = [.2, .9, .3];
    S.scene.background = C(0xa82a16);
    const P = s => V(sin(s * .055) * 5 + sin(s * .021) * 4, cos(s * .043) * 3.4, -s);
    class K extends T.Curve { getPoint(u, o = V()) { return o.copy(P(u * 330 - 30)); } }
    S.scene.add(new T.Mesh(new T.TubeGeometry(new K(), 420, 3.5, 44, false), org({ a: 0x2a0303, b: 0xd2452c, rim: 0xff9a68, rp: 1.5, rs: .4, amp: .9, freq: .55, wob: .12, bump: .75, bf: 1.5, spec: .55, fog, fd: .021, L, side: T.BackSide })));
    const prof = []; for (let i = 0; i <= 26; i++) { const x = i / 26; prof.push([x, (.5 * sqrt(max(0, 1 - x * x))) * (.42 + 1.25 * x * x - .72 * x * x * x * x)]); }
    const pts = [...prof.map(([x, y]) => new T.Vector2(x, -y)), ...prof.slice(0, -1).reverse().map(([x, y]) => new T.Vector2(x, y))];
    const geo = new T.LatheGeometry(pts, 40); geo.computeVertexNormals();
    const n = 150, rbc = inst(geo, org({ a: 0x3d0202, b: 0xe8362a, rim: 0xffa070, rp: 2.1, rs: .55, bump: .1, bf: 3, spec: .75, fog, fd: .021, L }), n, () => { });
    rbc.instanceMatrix.setUsage(T.DynamicDrawUsage); S.scene.add(rbc);
    const D = [...Array(n)].map(() => ({ s: R() * 90, a: R() * 6.28, r: sqrt(R()) * 2.35, v: RR(.7, 1.3), rx: R() * 6, ry: R() * 6, k: RR(.5, .74), w: RR(-.5, .5) }));
    const wbc = new T.Mesh(ball(1.15, 24), org({ a: 0x5a3a28, b: 0xfff2dc, rim: 0xffe0b0, amp: .7, freq: 1.8, wob: .2, bump: .7, bf: 3, spec: .3, fog, fd: .021, L })); S.scene.add(wbc);
    S.scene.add(dust(260, i => { const s = R() * 200, p = P(s); return p.add(V(RR(-2, 2), RR(-2, 2), 0)); }, { c: 0xffc070, c2: 0xff7040, s: .05, m: .3, o: .7 }));
    const o = new T.Object3D();
    S.up = (q, t) => {
      const beat = pow(max(0, sin(t * 3.6)), 8) * .6 + pow(max(0, sin(t * 3.6 - .9)), 8) * .35;
      const s = 150 - q * 78 - t * .9 % 40, p = P(s); S.cam.position.copy(p).add(V(sin(t * .3) * .4, cos(t * .37) * .3, 0)); S.cam.lookAt(P(s + 13)); S.cam.rotation.z += sin(t * .12) * .15;
      D.forEach((d, i) => { const k = ((d.s + t * d.v * 3.2 + beat * .8 - s * .35) % 90 + 90) % 90 + s - 2, c = P(k), near = clamp((k - s) / 5); o.position.set(c.x + cos(d.a) * mix(max(d.r, 1.6), d.r, near), c.y + sin(d.a) * mix(max(d.r, 1.6), d.r, near), c.z); o.rotation.set(d.rx + t * d.w, d.ry + t * d.w * .7, 0); o.scale.setScalar(d.k * (k - s < 1.2 ? .001 : 1)); o.updateMatrix(); rbc.setMatrixAt(i, o.matrix); });
      rbc.instanceMatrix.needsUpdate = true; const w = P(s + 17); wbc.position.set(w.x - 1.4, w.y + 1, w.z); wbc.rotation.set(t * .2, t * .15, 0);
    };
    return S;
  };

  // 3 · Red de capilares
  make[3] = () => {
    const S = mk(0x120203), fog = 0x1c0405, tb = new Tubes(9), tips = [], o = { w: .38, f: .3, ang: .62, taper: .76, three: .3, tips, seg: 10 };
    for (const [x, y, z, a, b, c] of [[-9, -9, -2, .7, .8, .1], [9, -8, -4, -.6, .8, -.1], [0, 10, -6, .1, -1, .15], [-11, 5, -8, 1, -.2, .1], [11, 6, -7, -1, -.3, .2]]) grow(tb, V(x, y, z), V(a, b, c).normalize(), 5.6, .52, 6, 0, o);
    const g = new T.Mesh(tb.geo(), org({ a: 0x2c0203, b: 0xd43a26, rim: 0xffa468, rp: 2, rs: .6, bump: .35, bf: 2.2, spec: .6, fog, fd: .033, L: [.4, .7, .7], pulse: .34, ps: .085, pw: .09, pc: 0xffc04a })); S.scene.add(g);
    S.scene.add(dust(min(900, tips.length * 2), i => tips[i % tips.length].clone().add(inBall(.25)), { c: 0xffc860, c2: 0xff7a1c, s: .2, m: .06 }));
    S.scene.add(dust(700, () => V(RR(-20, 20), RR(-15, 15), RR(-24, 9)), { c: 0xff5030, c2: 0xffa050, s: .06, m: .4, o: .6 }));
    S.up = (q, t) => { const z = mix(5, 27, ss(.05, 1, q)); S.cam.position.set(sin(t * .07 + q) * 2.4, cos(t * .09) * 1.4, z); S.cam.lookAt(0, 0, -3); g.rotation.z = q * .3; };
    return S;
  };

  // 4 · Neuronas
  make[4] = () => {
    const S = mk(0x020814), fog = 0x04101f, tb = new Tubes(7), tips = [], L = [.3, .8, .6];
    const P = [[0, 0, 0], [-7, 4, -5], [7.5, 3.5, -4], [-6, -5, -3], [6.5, -5, -6], [1, 8.5, -9], [-13, -1, -11], [13, -1, -12], [0, -10, -10], [-9, 11, -15], [11, 11, -16]];
    P.forEach((p, i) => {
      const c = V(...p), n = i ? 6 : 9, far = i > 5; for (let k = 0; k < n; k++) { const d = inBall(1).normalize(); if (i === 0 && d.z > .5) d.z *= -.4; grow(tb, c.clone().addScaledVector(d, .5), d.normalize(), i ? 2.5 : 2.9, .2, far ? 2 : 3, k * 1.7 + i, { w: .55, f: .5, ang: .62, taper: .6, tips, seg: 8 }); }
      const e = V(...P[(i + 1) % P.length]), m = c.clone().lerp(e, .5).add(inBall(2.4)), cv = new T.QuadraticBezierCurve3(c, m, e); tb.add(cv.getPoints(36), .15, .09, 0);
    });
    const net = new T.Mesh(tb.geo(), org({ a: 0x1c1004, b: 0xc98a34, rim: 0xffdf9c, rp: 1.9, rs: .7, bump: .35, bf: 4, spec: .35, fog, fd: .042, L, pulse: .42, ps: .13, pw: .1, pc: 0xffa030 }));
    const som = inst(ball(1, 20), org({ a: 0x2a1504, b: 0xeab04c, rim: 0xffeabc, rp: 1.9, rs: .8, amp: .7, freq: 1.5, bump: .5, bf: 3, spec: .45, fog, fd: .042, L }), P.length, (o, i) => { o.position.set(...P[i]); o.scale.setScalar(i ? RR(.62, .85) : .95); });
    const g = new T.Group(); g.add(net, som); S.scene.add(g);
    g.add(dust(tips.length, i => tips[i], { c: 0xffd070, c2: 0x68c0ff, s: .24, m: .04 }));
    S.scene.add(dust(700, () => V(RR(-22, 22), RR(-16, 16), RR(-26, 10)), { c: 0x3a8ae0, c2: 0x88d0ff, s: .06, m: .5, o: .6 }));
    S.up = (q, t) => { const z = mix(4.2, 21, ss(.08, 1, q)), a = mix(-.7, .25, q); S.cam.position.set(sin(a) * z, 1.2 + sin(t * .15) * .5, cos(a) * z); S.cam.lookAt(0, 0, -1); };
    return S;
  };

  // 5 · Cerebro
  make[5] = () => {
    const S = mk(0x060403), g = new T.Group(); S.scene.add(g);
    const gm = (o = {}) => { const m = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uL: { value: V(.5, .8, .5).normalize() } },
      vertexShader: `attribute float aC;varying float vC;varying vec3 vN,vV,vP;void main(){vC=aC;vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*normal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: NOISE + `uniform float uT;uniform vec3 uL;varying float vC;varying vec3 vN,vV,vP;void main(){vec3 N=normalize(vN),v=normalize(vV);
        float df=.5+.5*dot(N,uL);df=pow(df,1.7);float r=pow(1.-clamp(dot(N,v),0.,1.),2.6);float sp=pow(max(dot(N,normalize(uL+v)),0.),50.);
        vec3 c=mix(vec3(.1,.025,.012),vec3(.86,.47,.27),df)*mix(1.,.1,vC);c+=vec3(1.,.66,.3)*r*.55+sp*.35*(1.-vC);
        float w1=fbm(vP*3.6+vec3(0.,uT*.12,-uT*.3)),w2=fbm(vP*5.6-vec3(uT*.22,0.,3.));
        float th=smoothstep(.55,.62,w1)*smoothstep(.72,.62,w1)+.7*smoothstep(.58,.63,w2)*smoothstep(.72,.64,w2);
        c+=vec3(1.,.55,.12)*th*(.12+2.1*vC);gl_FragColor=vec4(c,1.);}` }); mats.push(m); return m; };
    const mat = gm();
    const build = (nu, nv, f) => { const geo = new T.SphereGeometry(1, nu, nv), p = geo.attributes.position, c = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(); c[i] = f(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); geo.setAttribute('aC', new T.BufferAttribute(c, 1)); return new T.Mesh(geo, mat); };
    const fold = (x, y, z) => { const wx = noise(x * 1.5, y * 1.5, z * 1.5) * .55, wy = noise(x * 1.5 + 20, y * 1.5, z * 1.5) * .55; const a = noise((x + wx) * 3.1, (y + wy) * 3.1, z * 3.1), b = noise((x + wy) * 5.2 + 9, (y + wx) * 5.2, z * 5.2); return clamp(exp(-pow(a / .085, 2)) + .55 * exp(-pow(b / .075, 2))); };
    for (const s of [-1, 1]) g.add(build(300, 200, v => {
      const d = v.clone(); let x = d.x * 1.02, y = d.y * 1.12, z = d.z * 1.62; if (x * s < 0) x *= .32; if (y < 0) y *= .62;
      x *= 1 - .16 * d.z; y *= 1 - .1 * max(0, d.z); const tl = exp(-(pow(d.x * s - .75, 2) + pow(d.y + .55, 2) + pow(d.z - .25, 2)) / .16); y -= tl * .34; x += s * tl * .1; z += tl * .2;
      x += s * .36; const f = fold(x, y, z), k = 1.02 - .13 * f; const cx = s * .36; v.set((x - cx) * k + cx, y * k, z * k); return f;
    }));
    g.add(build(160, 160, v => { const st = pow(abs(sin(v.y * 26 + noise(v.x * 3, v.y * 3, v.z * 3) * 1.5)), .5), f = 1 - st; const k = 1 - .06 * f; v.set(v.x * .92 * k, v.y * .5 * k - .82, v.z * .6 * k - 1.02); return f * .8; }));
    g.add(build(50, 50, v => { const y = v.y * .85; v.set(v.x * .24 * (1 + .3 * v.y), y - .95, v.z * .24 - .5 + (y + .8) * .15); return .25; }));
    const sp = dust(1400, () => { const v = inBall(1).normalize(); return V(v.x * 1.55, v.y * 1.25, v.z * 1.8).multiplyScalar(RR(1, 1.9)); }, { c: 0xffc860, c2: 0xff8a2c, s: .022, m: .1, o: .8 }); g.add(sp);
    S.scene.add(dust(500, () => V(RR(-12, 12), RR(-9, 9), RR(-14, 2)), { c: 0xffb040, c2: 0x5aa0e0, s: .04, m: .3, o: .5 }));
    S.up = (q, t) => { const z = mix(2.5, 6.4, ss(.05, .85, q)) * (W < Hh ? 1.38 : 1), a = mix(2.3, 1.12, q) + sin(t * .1) * .12; S.cam.position.set(sin(a) * z, mix(1.4, 1.5, q), cos(a) * z); S.cam.lookAt(0, -.05, 0); };
    return S;
  };

  // 7 · Naturaleza, en primera persona
  const SKY = NOISE + `
  vec3 sky(vec3 d,vec3 sun,float t){float h=max(d.y,0.);vec3 c=mix(vec3(1.,.62,.3),vec3(.93,.5,.38),smoothstep(0.,.12,h));c=mix(c,vec3(.36,.47,.66),smoothstep(.06,.42,h));c=mix(c,vec3(.07,.15,.34),smoothstep(.35,1.,h));
    float s=max(dot(d,sun),0.);c+=vec3(1.,.6,.25)*pow(s,8.)*.34+vec3(1.,.85,.55)*pow(s,300.)*1.2;
    if(d.y>.015){vec2 q=d.xz/(d.y+.12);float k=fbm(vec3(q*1.1+t*.012,1.));float m=smoothstep(.54,.82,k)*smoothstep(.015,.14,d.y);c=mix(c,mix(vec3(1.,.72,.5),vec3(1.,.93,.84),smoothstep(.1,.6,d.y))+vec3(.5,.25,.08)*pow(s,5.),m*.75);}return c;}`;
  make[7] = () => {
    // foto real tomada en la orilla del Nahuel Huapi: la mirada se levanta de las piedras a la montaña y al cielo
    const S = mk(0x05080a, .1, 60, 50), tl = new T.TextureLoader(), gris = new T.DataTexture(new Uint8Array([70, 84, 86, 255]), 1, 1), nada = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); gris.needsUpdate = nada.needsUpdate = true;
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uF: { value: gris }, uK: { value: nada }, uC: { value: V(.333, .5, 0) }, uV: { value: V(.4, .6, 0) }, uW: { value: V(1.6, 0, 0) }, uB: { value: 0 }, uN: { value: 0 }, uD: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: NOISE + `uniform float uT,uB,uN,uD;uniform sampler2D uF,uK;uniform vec3 uC,uV,uW;varying vec2 v;
      const float YH=.5424,F=.8,A=.66667;
      vec3 foto(vec2 q,float b){return texture2D(uF,vec2(clamp(q.x/A,.001,.999),1.-clamp(q.y,.001,.999)),b).rgb;}
      void main(){vec2 p=vec2(uC.x+v.x*uV.x,uC.y-v.y*uV.y);
        // avanzar un paso: el piso y el agua se acercan con perspectiva real
        if(p.y>YH+.0005){float z=F*uW.x/(p.y-YH),Z=z+uW.y;p=vec2(A*.5+(p.x-A*.5)*z/Z,YH+F*1.6/Z);}
        vec3 k=texture2D(uK,vec2(p.x/A,1.-p.y)).rgb;vec3 c;
        float z=min(F*1.6/max(p.y-YH,.002),300.);
        if(k.b>.5){ // nubes que pasan
          vec2 d=vec2(-.034,.004)*k.g*(.6+.8*smoothstep(.5,0.,p.y));float f0=fract(uT/26.),f1=fract(uT/26.+.5);
          vec3 a=foto(p-d*(f0-.5)*1.6,uB),b=foto(p-d*(f1-.5)*1.6,uB);c=mix(a,b,abs(f0-.5)*2.);
        }else if(k.r>.02){ // agua: ondas que llegan a la orilla
          vec2 w=vec2((p.x-A*.5)*z/F,z);float n1=vn(vec3(w.x*1.6+uT*.25,w.y*3.2+uT*.75,uT*.35)),n2=vn(vec3(w.x*4.1-uT*.3,w.y*7.3+uT*1.3,uT*.6+4.)),n3=vn(vec3(w.x*.35,w.y*.5+uT*.3,uT*.12));
          float am=k.r*min(.0105/z+.00035,.0032);vec2 d=vec2((n1-.5)*1.3+(n2-.5)*.7,(n1-.5)+(n2-.5)*.9)*am;c=foto(p+d,uB);
          float cr=smoothstep(.62,.86,n1*.6+n2*.4)*smoothstep(.35,.7,n3);c+=vec3(.42,.5,.5)*cr*k.r*exp(-z*.035)*.55;c*=1.+(n3-.5)*.28*k.r;
          float ch=step(.93,vn(vec3(p.x*620.,p.y*980.,floor(uT*7.)*3.7)))*smoothstep(.55,.8,n3);c+=vec3(1.,.93,.78)*ch*k.r*.4*step(uB,.3)*smoothstep(4.,14.,z);
        }else c=foto(p,uB);
        // la sombra de las nubes camina por la montaña
        float so=fbm(vec3(p.x*3.4+uT*.028,p.y*2.6,uT*.012));float tie=1.-k.b;c*=mix(1.,.72+.36*smoothstep(.3,.62,so),tie);
        c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.02);c=c*vec3(1.02,.99,.985);
        // bruma fina sobre el agua lejana
        float br=exp(-pow((p.y-YH+.008)/.02,2.))*(.35+.65*fbm(vec3(p.x*9.-uT*.05,p.y*30.,uT*.04)));c+=vec3(.5,.53,.52)*br*.2;
        // atravesar las nubes hacia la noche
        if(uN>0.){vec2 g=v*vec2(uV.x/uV.y,1.);float e=0.;for(int i=0;i<3;i++){float s=fract(float(i)/3.+uN*.9);vec2 q=g*mix(1.9,.55,s)+float(i)*7.3;e+=smoothstep(.36,.78,fbm(vec3(q*1.25,uT*.03+float(i)*3.)))*sin(s*3.1416);}
          e=clamp(e*1.05,0.,1.)*smoothstep(0.,.55,uN);c=mix(c,mix(vec3(.93,.92,.9),vec3(.6,.66,.72),smoothstep(.8,-.8,v.y)),e);}
        c=mix(c,c*vec3(.05,.085,.16)+vec3(.004,.008,.02),uD);gl_FragColor=vec4(max(c,0.),1.);}` }); mats.push(m);
    const q0 = new T.Mesh(new T.PlaneGeometry(2, 2), m); q0.frustumCulled = false; S.scene.add(q0);
    const big = W * min(devicePixelRatio || 1, 2) > 1000 && ren.capabilities.maxTextureSize >= 8192;
    const avisa = () => window.dispatchEvent(new Event('cuerpo'));
    tl.load(IMG + (big ? 'lago.jpg' : 'lago-m-c.jpg'), x => { x.anisotropy = 8; m.uniforms.uF.value = x; S.lista = true; avisa(); }); tl.load(IMG + 'lago-m2.png', x => { x.generateMipmaps = false; x.minFilter = T.LinearFilter; m.uniforms.uK.value = x; avisa(); });
    S.up = (q, t) => {
      const u = m.uniforms, asp = W / Hh, z = asp < 1 ? 1.3 : 1.035, half = min(.33333 / asp, .5) / z, hx = half * asp, b = still ? 0 : 1;
      let y = mix(.86, .55, ss(.2, .5, q)); y = mix(y, .47, ss(.5, .7, q)); y = mix(y, asp < 1 ? .36 : .2, ss(.7, 1, q)); if (asp < 1) y += .07 * (1 - ss(.7, .9, q)); // vertical: deja la montaña arriba del texto
      const mx = max(0, .33333 - hx), x = .33333 + clamp((asp < 1 ? -.045 + .05 * ss(.2, .8, q) : 0) + b * sin(t * .23) * .004, -mx, mx);
      u.uC.value.set(x, clamp(y + b * (sin(t * .9) * .0016 + sin(t * .37) * .0014), half, 1 - half), 0); u.uV.value.set(hx, half, 0);
      u.uW.value.set(1.6 + b * sin(t * .9) * .008, .9 * ss(.12, .75, q), 0); u.uB.value = mix(4.5, 0, ss(.16, .42, q)); u.uN.value = ss(.74, 1, q) * .8; u.uD.value = ss(.7, .93, q);
    };
    return S;
  };

  // 9 · Planeta
  make[9] = () => {
    const S = mk(0x010204, .05, 3000, 50), Rr = 10, ll = (la, lo, r = Rr) => { const a = (lo + 180) / 180 * PI, b = (90 - la) / 180 * PI; return V(-cos(a) * sin(b), cos(b), sin(a) * sin(b)).multiplyScalar(r); };
    const tl = new T.TextureLoader(), uno = (...c) => { const x = new T.DataTexture(new Uint8Array([...c, 255]), 1, 1); x.needsUpdate = true; return x; };
    const U = { uT: { value: 0 }, uD: { value: uno(14, 34, 64) }, uN: { value: uno(0, 0, 0) }, uM: { value: uno(0, 0, 0) }, uS: { value: uno(14, 34, 64) }, uHay: { value: 0 }, uSun: { value: V(1, 0, 0) }, uL: { value: V() }, uPx: { value: .0003 } };
    const load = (f, k, g) => tl.load(IMG + f, x => { x.anisotropy = 8; if (k !== 'uS') x.wrapS = T.RepeatWrapping; U[k].value = x; g && g(); window.dispatchEvent(new Event('cuerpo')); });
    const big = W * min(devicePixelRatio || 1, 2) > 1000 && ren.capabilities.maxTextureSize >= 8192;
    load(big ? 'tierra-dia-8k.jpg' : 'tierra-dia-c.jpg', 'uD'); load('tierra-noche.jpg', 'uN'); load(big ? 'tierra-mapa.jpg' : 'tierra-mapa-c.jpg', 'uM'); load(big ? 'sur.jpg' : 'sur-c.jpg', 'uS', () => U.uHay.value = 1);
    const vs = `varying vec2 vU;varying vec3 vN,vV,vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
    const em = new T.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: NOISE + `uniform float uT,uHay;uniform sampler2D uD,uN,uM,uS;uniform vec3 uSun;varying vec2 vU;varying vec3 vN,vV,vW;
      void main(){vec3 N=normalize(vN),v=normalize(vV);vec2 u=vU;vec3 E=normalize(cross(vec3(0.,1.,0.),N)),B=cross(N,E);
        vec3 d=texture2D(uD,u).rgb;float lo=u.x*360.-180.,la=u.y*180.-90.;vec2 s2=vec2((lo+82.)/42.,(la+58.)/40.);vec2 bo=smoothstep(vec2(0.),vec2(.08),s2)*smoothstep(vec2(1.),vec2(.92),s2);d=mix(d,texture2D(uS,s2).rgb,bo.x*bo.y*uHay);
        vec3 M=texture2D(uM,u).rgb;float sea=M.g,s=dot(N,uSun);vec2 e=vec2(1./4096.,1./2048.);
        // relieve: las cordilleras hacen sombra
        float hx=texture2D(uM,u+vec2(e.x,0.)).r-texture2D(uM,u-vec2(e.x,0.)).r,hy=texture2D(uM,u+vec2(0.,e.y)).r-texture2D(uM,u-vec2(0.,e.y)).r;vec3 Nr=normalize(N-(E*hx+B*hy)*2.2*(1.-sea));float sr=dot(Nr,uSun);
        // nubes reales con su sombra
        float dr=uT*.00012;vec2 us=vec2(dot(uSun,E),dot(uSun,B))*vec2(.0011/max(cos(radians(la)),.2),.0022);float cl=texture2D(uM,u+vec2(dr,0.)).b,sh=texture2D(uM,u+vec2(dr,0.)+us).b;cl=smoothstep(.1,.95,cl);sh=smoothstep(.15,.95,sh);
        d=pow(d,vec3(1.12))*vec3(1.18,1.12,1.06);vec3 mar=mix(vec3(.006,.03,.085),vec3(.012,.06,.13),clamp(d.g*3.,0.,1.));d=mix(d,mar+d*.38,sea);
        float dia=smoothstep(-.02,.3,s);vec3 luz=mix(vec3(1.35,.52,.2),vec3(1.22,1.18,1.1),smoothstep(.0,.34,s));
        vec3 c=d*luz*max(sr,0.)*smoothstep(-.03,.08,s)*1.25*(1.-sh*.55);
        vec3 h=normalize(uSun+v);float nh=max(dot(N,h),0.);c+=luz*sea*(pow(nh,70.)*.3+pow(nh,14.)*.12)*max(s+.05,0.)*(1.-cl);
        float vol=.72+.5*(cl-sh);vec3 nu=luz*(.05+1.4*max(s+.05,0.))*smoothstep(-.12,.12,s)*vol+vec3(.012,.018,.034);c=mix(c,nu,cl*.93);
        // ciudades: luz cálida del lado de la noche
        vec3 n=texture2D(uN,u).rgb;float li=max(0.,dot(n,vec3(.45,.4,.15))-.1);c+=(vec3(1.,.6,.24)*pow(li,1.2)*7.+vec3(1.,.85,.6)*pow(li,3.)*9.)*(1.-smoothstep(-.12,.06,s))*(1.-cl*.75);c+=(vec3(.004,.009,.02)+(d*vec3(.1,.15,.27)+cl*vec3(.022,.032,.055)))*(1.-dia);
        // aire: azul de día, cobre en el borde de la noche
        float f=1.-max(dot(N,v),0.);float s2n=smoothstep(-.18,.4,s);vec3 aire=mix(vec3(.95,.36,.13),vec3(.24,.5,1.),smoothstep(-.06,.26,s));c=mix(c,aire*(.25+.95*s2n),clamp(pow(f,3.6)*.92*s2n+.045*s2n,0.,1.));gl_FragColor=vec4(max(c,0.),1.);}` });
    S.scene.add(new T.Mesh(new T.SphereGeometry(Rr, 220, 140), em));
    const at = new T.Mesh(new T.SphereGeometry(Rr * 1.16, 120, 80), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: vs, fragmentShader: `uniform vec3 uSun;varying vec3 vV,vW;void main(){vec3 d=-normalize(vV);float b=dot(-cameraPosition,d);vec3 c0=cameraPosition+d*b;float r=length(c0);float h=(r-10.)/1.6;if(h<0.)h=0.;vec3 n=c0/r;float s=dot(n,uSun);
      float f=smoothstep(1.,.75,h);vec3 az=mix(vec3(1.,.38,.12),vec3(.22,.5,1.),smoothstep(-.12,.3,s));vec3 c=az*(exp(-h*20.)*1.15+exp(-h*5.)*.2)*smoothstep(-.34,.3,s);c+=vec3(1.,.72,.45)*pow(max(dot(d,uSun),0.),40.)*exp(-h*9.)*1.6;gl_FragColor=vec4(c*f,1.);}` })); S.scene.add(at);
    // ---- la red: de La Pampa a ciudades y países, como raíces de luz ----
    const RED = [ // [lat, lon, viene de]
      [-36.62, -64.29, -1], [-34.6, -58.4, 0], [-31.4, -64.2, 0], [-38.95, -68.06, 0], [-38.7, -62.3, 0], [-32.9, -68.8, 0], [-24.8, -65.4, 2], [-26.8, -65.2, 2], [-41.1, -71.3, 3], [-45.9, -67.5, 4], [-54.8, -68.3, 9], [-32.95, -60.65, 1], [-27.4, -55.9, 11],
      [-33.4, -70.6, 5], [-34.9, -56.2, 1], [-25.3, -57.6, 12], [-30, -51.2, 14], [-23.5, -46.6, 16], [-22.9, -43.2, 17], [-15.8, -47.9, 17], [-12.9, -38.5, 18], [-3.7, -38.5, 20], [-16.5, -68.1, 6], [-12, -77, 22], [-0.2, -78.5, 23], [4.7, -74.1, 24], [10.5, -66.9, 25], [6.2, -75.6, 25], [9, -79.5, 27], [9.9, -84.1, 28], [14.6, -90.5, 29], [19.4, -99.1, 30], [25.7, -100.3, 31], [18.5, -69.9, 26], [25.8, -80.2, 33], [40.7, -74, 34], [43.7, -79.4, 35], [34, -118.2, 32], [41.9, -87.6, 36], [-12, -77, 22],
      [38.7, -9.1, 21], [40.4, -3.7, 40], [41.4, 2.2, 41], [41.9, 12.5, 42], [48.9, 2.3, 41], [51.5, -.1, 44], [52.5, 13.4, 44], [14.7, -17.4, 21], [33.6, -7.6, 47], [6.5, 3.4, 47], [-33.9, 18.4, 20], [-26.2, 28, 50], [-1.3, 36.8, 51], [30, 31.2, 43], [37.8, -122.4, 37], [49.3, -123.1, 54]];
    const P3 = RED.map(p => ll(p[0], p[1], 1)), fin = RED.map(() => 0), nr = { p: [], n: [], s: [], w: [], i: [] };
    const cinta = (pts, r0, r1, s0, w) => { const tb = new Tubes(5), s = tb.add(pts, 1, 1, s0), b = nr.p.length / 3, n = pts.length; for (let k = 0; k < tb.p.length / 3; k++) { const j = floor(k / 6), q = pts[j]; nr.p.push(q.x, q.y, q.z); nr.w.push(mix(r0, r1, j / (n - 1)), w); } nr.n.push(...tb.n); nr.s.push(...tb.s); tb.i.forEach(x => nr.i.push(x + b)); return s; };
    const arco = (a, b, alt, on, sem, n) => { const w = a.angleTo(b), o = [], lat = V().crossVectors(a, b).normalize(); for (let k = 0; k <= n; k++) { const u = k / n, v = a.clone().multiplyScalar(sin((1 - u) * w) / sin(w)).add(b.clone().multiplyScalar(sin(u * w) / sin(w))), e = sin(u * PI); v.addScaledVector(lat, e * w * on * (noise(u * 2.6 + sem, sem * 3.1, 2) * 1.5 + noise(u * 7 + sem, 4, sem) * .35)); o.push(v.normalize().multiplyScalar(Rr * (1.0025 + pow(e, .8) * w * alt))); } return o; };
    RED.forEach((r, i) => { if (r[2] < 0) return; const a = P3[r[2]], b = P3[i], w = a.angleTo(b), n = max(14, floor(w * 70)); fin[i] = cinta(arco(a, b, .1, .1, i * 1.7, n), 1, .72, fin[r[2]], 1); for (let k = 1; k <= 3; k++) cinta(arco(a, b, .1 + k * .022 * (k % 2 ? 1 : -1.4), .24, i * 1.7 + k * 5.3, n), .42, .3, fin[r[2]] + k * .05, .45); });
    const raiz = (v, d, len, s, prof, i) => { const o = [v.clone().multiplyScalar(Rr * 1.0025)]; let q = v.clone(), t = d.clone(); for (let k = 0; k < 7; k++) { t.addScaledVector(V(noise(q.x * 19 + i, q.y * 19, 1), noise(q.y * 19, i, q.z * 19), noise(3, q.z * 19 + i, q.x * 19)), .9).addScaledVector(q, -t.dot(q)).normalize(); q = q.clone().addScaledVector(t, len / 7).normalize(); o.push(q.clone().multiplyScalar(Rr * 1.0025)); } const e = cinta(o, prof ? .5 : .34, .16, s, .4); if (prof) for (const g of [-.6, .55]) raiz(q, t.clone().applyAxisAngle(q, g), len * .62, e, prof - 1, i + g * 9); };
    P3.forEach((v, i) => { const n = i ? 4 : 9, x = V().crossVectors(v, V(0, 1, 0)).normalize(); for (let k = 0; k < n; k++) raiz(v, x.clone().applyAxisAngle(v, k / n * 2 * PI + i), i ? RR(.022, .045) : RR(.03, .055), fin[i], 1, i * 3 + k); });
    const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute(nr.p, 3)); ng.setAttribute('normal', new T.Float32BufferAttribute(nr.n, 3)); ng.setAttribute('aS', new T.Float32BufferAttribute(nr.s, 1)); ng.setAttribute('aW', new T.Float32BufferAttribute(nr.w, 2)); ng.setIndex(nr.i);
    const nu = { uT: { value: 0 }, uFr: { value: 0 }, uG: { value: .01 }, uH: { value: 400 } };
    const net = new T.Mesh(ng, new T.ShaderMaterial({ uniforms: nu, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `uniform float uG;attribute float aS;attribute vec2 aW;varying float vS,vI,vF;void main(){vec3 p=position+normal*uG*aW.x;vS=aS;vI=aW.y;vec4 w=modelViewMatrix*vec4(p,1.);vF=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*w;}`,
      fragmentShader: `uniform float uT,uFr;varying float vS,vI,vF;void main(){float d=uFr-vS;if(d<0.)discard;float cab=exp(-d*3.2),pu=pow(max(0.,1.-abs(fract(vS*.11-uT*.09)-.5)*9.),2.);vec3 c=mix(vec3(1.,.5,.13),vec3(1.,.76,.4),vF)*(.3+.6*vF)*vI;c+=vec3(1.,.86,.6)*(cab*1.7+pu*.9)*vI*vF;gl_FragColor=vec4(c*.62,1.);}` })); net.frustumCulled = false; S.scene.add(net);
    { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P3.flatMap(v => [v.x * 10.03, v.y * 10.03, v.z * 10.03]), 3)); g.setAttribute('aS', new T.Float32BufferAttribute(fin, 1)); g.setAttribute('aW', new T.Float32BufferAttribute(fin.map((x, i) => i ? 1 : 2.1), 1));
      const o = new T.Points(g, new T.ShaderMaterial({ uniforms: nu, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `uniform float uFr,uH,uT,uG;attribute float aS,aW;varying float a,k;void main(){float d=uFr-aS;a=smoothstep(0.,.35,d);k=fract(uT*.22+aS*.37)*step(.35,d);vec4 w=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(uG*30.*aW*uH/-w.z,3.,130.);gl_Position=projectionMatrix*w;}`, fragmentShader: `varying float a,k;void main(){float d=length(gl_PointCoord-.5)*2.;float c=pow(max(0.,1.-d*2.6),2.)*2.2+pow(max(0.,1.-d),3.)*.35;float r=exp(-pow((d-k*.92)/.05,2.))*(1.-k)*.5;gl_FragColor=vec4((vec3(1.,.86,.6)*c+vec3(1.,.62,.2)*r)*a,1.);}` })); o.frustumCulled = false; S.scene.add(o); }
    // cielo profundo: Vía Láctea y estrellas
    tl.load(IMG + 'via-lactea.jpg', x => { const m = new T.Mesh(new T.SphereGeometry(1500, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: x } }, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform sampler2D a;varying vec2 v;void main(){vec3 c=texture2D(a,v).rgb;gl_FragColor=vec4(pow(c,vec3(1.5))*.62*vec3(.92,.96,1.08),1.);}` })); m.rotation.set(.9, .6, .5); m.renderOrder = -1; S.scene.add(m); window.dispatchEvent(new Event('cuerpo')); });
    S.scene.add(dust(1500, () => inBall(1).normalize().multiplyScalar(1100), { c: 0xcfe0ff, c2: 0xffd8a0, s: 5, o: .8 }));
    const hd = P3[0].clone(), yax = V(0, 1, 0), este = V().crossVectors(yax, hd).normalize(), maxS = max(...fin) + 2;
    S.up = (q, t, p) => {
      const far = ss(8.5, 9.8, p), d = mix(11.9, W < Hh ? 47 : 31, pow(far, 1.35)), dir = hd.clone().applyAxisAngle(yax, mix(-.06, .3, far) + t * .003); dir.y += mix(-.07, .42, far); dir.normalize();
      S.cam.position.copy(dir).multiplyScalar(d); S.cam.up.set(0, 1, 0); S.cam.lookAt(0, 0, 0); S.cam.rotateZ(mix(.22, -.1, far));
      const a = mix(103, 70, ss(.1, 1, far)) * PI / 180; U.uSun.value.copy(hd).multiplyScalar(cos(a)).addScaledVector(este, sin(a)).addScaledVector(yax, mix(.05, .22, far)).normalize();
      U.uT.value = nu.uT.value = t; nu.uFr.value = maxS * pow(ss(8.58, 9.62, p), 1.75) + .55 * ss(8.5, 8.7, p); nu.uG.value = (d - 9.4) * .00125; nu.uH.value = Hh * ren.getPixelRatio() * 1.07;
    };
    return S;
  };

  // ---------- figura humana (malla de dominio público, MakeHuman CC0) ----------
  let CUERPO = null, espera = [];
  const cuerpo = f => { if (CUERPO) return f(CUERPO); espera.push(f); if (espera.length > 1) return; fetch('/viaje/cuerpo.json').then(r => r.json()).then(D => {
    const u = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, B = { j: D.j };
    for (const k of ['traje', 'piel', 'pelo', 'casco', 'falda']) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(u(D[k].p)), x => x / 16000), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(u(D[k].i)), 1)); g.computeVertexNormals(); B[k] = g; }
    CUERPO = B; espera.forEach(f => f(B)); espera = []; window.Viaje.listo = true; window.dispatchEvent(new Event('cuerpo'));
  }).catch(e => console.error(e)); };

  // 6 · La persona: todo lo anterior, en un mismo cuerpo
  make[6] = () => {
    const S = mk(0x050403, .02, 120, 42), g = new T.Group(); S.scene.add(g); let heart = null, brain = null;
    const sh = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: `varying vec3 vN,vV,vP;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*normal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: NOISE + `uniform float uT;varying vec3 vN,vV,vP;void main(){float d=abs(dot(normalize(vN),normalize(vV)));float r=pow(1.-d,2.4);float f=fbm(vec3(vP.x*7.,vP.y*5.-uT*.35,vP.z*7.));float th=smoothstep(.5,.56,f)*smoothstep(.64,.56,f);
        vec3 c=mix(vec3(1.,.62,.24),vec3(1.,.9,.68),r)*r*1.15+vec3(.09,.045,.015)+vec3(1.,.55,.16)*th*.42;c+=vec3(.25,.5,.75)*pow(1.-d,7.)*.8;gl_FragColor=vec4(c,1.);}` }); mats.push(sh);
    // ondas en el piso: lo que integrás se expande
    const fl = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 } }, vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: NOISE + `uniform float uT,uK;varying vec2 v;void main(){float r=length(v);float a=0.;for(int i=0;i<7;i++){float q=fract(uT*.055+float(i)/7.);float R=q*13.;a+=exp(-pow((r-R)/(.018+.05*q),2.))*(1.-q)*smoothstep(0.,.06,q);}
        float g=exp(-r*r*.9)*.5;gl_FragColor=vec4(vec3(1.,.66,.26)*(a*uK+g)*(.75+.5*vn(vec3(v*3.,uT*.2))),1.);}` }); mats.push(fl);
    const pl = new T.Mesh(new T.PlaneGeometry(40, 40), fl); pl.rotation.x = -PI / 2; S.scene.add(pl);
    cuerpo(B => {
      for (const k of ['traje', 'piel']) { const m = new T.Mesh(B[k], sh); m.renderOrder = 3; g.add(m); }
      const J = k => V(...B.j[k]), way = (tb, ks, r0, r1, s, o = V()) => { const c = new T.CatmullRomCurve3(ks.map(k => (k.isVector3 ? k.clone() : J(k)).add(o))); return tb.add(c.getPoints(ks.length * 7), r0, r1, s); };
      const nv = new Tubes(6), vs = new Tubes(6), hrt = V(.018, 1.27, .045);
      const back = V(0, 0, -.012), gp = { w: .3, f: 5, ang: .28, taper: .62, seg: 6 };
      way(nv, ['head', 'neck', 'spine-1', 'spine-2', 'spine-3', 'spine-4', 'pelvis'], .013, .008, 0, back);
      for (const s of ['l', 'r']) {
        const x = s === 'l' ? 1 : -1;
        way(nv, ['neck', s + '-clavicle', s + '-shoulder', s + '-elbow', s + '-hand'].map((k, i) => i === 1 ? J('neck').lerp(J(s + '-shoulder'), .5) : J(k)), .007, .004, .15); way(nv, ['pelvis', s + '-upper-leg', s + '-knee', s + '-ankle', s + '-foot-1'], .008, .004, .75);
        way(vs, [hrt, J('neck').lerp(J(s + '-shoulder'), .55), s + '-shoulder', s + '-elbow', s + '-hand'], .008, .003, 0, V(0, -.012, .018)); way(vs, [hrt, 'pelvis', s + '-upper-leg', s + '-knee', s + '-ankle'], .01, .004, 0, V(0, 0, .02)); way(vs, [hrt, 'neck', V(.05 * x, 1.56, .03)], .007, .003, 0, V(.015 * x, 0, .02));
        for (let f = 1; f <= 5; f++) { const ks = [1, 2, 3, 4].map(n => s + '-finger-' + f + '-' + n).filter(k => B.j[k]); if (ks.length > 1) { way(nv, [s + '-hand', ...ks], .003, .0012, .75); way(vs, [s + '-hand', ...ks], .0025, .001, .6, V(0, .003, 0)); } }
        for (const [a, b, n, sd] of [[s + '-shoulder', s + '-elbow', 4, .3], [s + '-elbow', s + '-hand', 4, .5], [s + '-upper-leg', s + '-knee', 6, .9], [s + '-knee', s + '-ankle', 5, 1.2]]) for (let i = 0; i < n; i++) { const p = J(a).lerp(J(b), (i + .5) / n), d = J(b).sub(J(a)).normalize().multiplyScalar(1.6).add(inBall(.5)).normalize(); grow(i % 2 ? nv : vs, p, d, .05, .003, 2, sd, gp); }
        for (let i = 0; i < 9; i++) { const y = 1.38 - i * .045, c = [0, 1, 2, 3, 4].map(k => V(x * sin(k / 4 * 2.5) * (.115 - abs(i - 4) * .006), y - k * .012, -.045 + (1 - cos(k / 4 * 2.5)) * .075)); nv.add(new T.CatmullRomCurve3(c).getPoints(18), .0035, .0015, .3 + i * .05); }
      }
      const mk2 = (tb, o) => { const m = new T.Mesh(tb.geo(), org(o)); m.renderOrder = 1; g.add(m); };
      mk2(nv, { a: 0x3a1c04, b: 0xe8a63e, rim: 0xffe2a0, rs: .6, bump: 0, spec: .2, fog: 0x050403, fd: .03, pulse: .55, ps: 1.5, pw: .13, pc: 0xffc050 }); mk2(vs, { a: 0x300202, b: 0xc8301e, rim: 0xff9a60, rs: .5, bump: 0, spec: .3, fog: 0x050403, fd: .03, pulse: .9, ps: 1.4, pw: .16, pc: 0xff5a28 });
      heart = new T.Mesh(ball(.042, 12), org({ a: 0x4a0404, b: 0xff4a2a, rim: 0xffc080, rs: 1, amp: .012, freq: 30, bump: .2, bf: 40, fog: 0x050403, fd: 0 })); heart.position.copy(hrt); heart.scale.set(.9, 1.1, .85); g.add(heart);
      brain = get(5).scene.children[0].clone(); brain.children.filter(c => c.isPoints).forEach(c => brain.remove(c)); brain.scale.setScalar(.049); brain.position.copy(J('head')).add(V(0, .068, .008)); g.add(brain);
      const P = B.traje.attributes.position, Q = B.piel.attributes.position; g.add(dust(1500, i => { const A = i % 3 ? P : Q, k = floor(R() * A.count); return V(A.getX(k), A.getY(k), A.getZ(k)).multiplyScalar(1).add(inBall(.012)); }, { c: 0xffd890, c2: 0xffa850, s: .006, m: .006, o: .9 }));
    });
    const up = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uH: { value: 800 }, uK: { value: 0 } }, vertexShader: `uniform float uT,uH,uK;attribute vec3 aR;varying float a;void main(){float q=fract(aR.x+uT*(.03+.03*aR.y));float w=aR.z*6.283+q*3.;float r=.05+q*q*(.5+aR.y*1.6);vec3 p=vec3(cos(w)*r,1.5+q*5.5,sin(w)*r);vec4 m=modelViewMatrix*vec4(p,1.);a=sin(q*3.1416)*uK;gl_PointSize=clamp(.02*uH/-m.z*(.5+aR.y),1.,40.);gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.76,.38)*pow(max(0.,1.-d),2.)*a,1.);}` }); mats.push(up);
    { const n = 900, p = new Float32Array(n * 3).map(() => R()), q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); q.setAttribute('aR', new T.BufferAttribute(p, 3)); const o = new T.Points(q, up); o.frustumCulled = false; S.scene.add(o); }
    S.scene.add(dust(500, () => V(RR(-9, 9), RR(0, 7), RR(-12, 3)), { c: 0xffb050, c2: 0x6aa0d0, s: .018, m: .2, o: .6 }));
    S.up = (q, t) => {
      const z = mix(.62, W < Hh ? 5.6 : 3.7, ss(.12, .72, q)), a = mix(-.9, .42, ss(0, 1, q)) + sin(t * .1) * .05, y = mix(1.64, .86, ss(.14, .7, q)); S.cam.position.set(sin(a) * z, y + mix(.02, .3, q), cos(a) * z); S.cam.lookAt(0, y, 0);
      fl.uniforms.uK.value = ss(.4, .75, q); up.uniforms.uK.value = ss(.45, .85, q) * .9; const b = 1 + .1 * pow(max(0, sin(t * 3.6)), 8); if (heart) heart.scale.set(.9 * b, 1.1 * b, .85 * b); g.position.y = sin(t * .9) * .002;
    };
    return S;
  };

  // 8 · Santa Rosa de noche: cada luz, una persona
  const PERSONAS = 42;
  make[8] = () => {
    const S = mk(0x070b16, .01, 600, 50), reg = m => { mats.push(m); return m; };
    const CIU = `vec3 hz(vec3 v){float w=.5+.5*dot(normalize(v.xz+1e-5),normalize(vec2(-.8,-.6)));return mix(vec3(.05,.06,.1),vec3(.62,.32,.19),w*w*.85);}float ciu(vec2 p){return 1.-smoothstep(.8,1.04,length(p/vec2(21.,17.))+(vn(vec3(p*.22,3.))-.5)*.5);}float lag(vec2 p){return 1.-smoothstep(.9,1.02,length((p-vec2(-15.5,3.))/vec2(3.4,5.))+(vn(vec3(p*.6,1.))-.5)*.35);}`;
    const inCity = (x, z) => sqrt(pow(x / 21, 2) + pow(z / 17, 2)) + noise(x * .22, 3, z * .22) * .3 < .9, inLag = (x, z) => sqrt(pow((x + 15.5) / 3.8, 2) + pow((z - 3) / 5.4, 2)) < 1;
    const gr = new T.Mesh(new T.PlaneGeometry(420, 420), reg(new T.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: `varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: NOISE + CIU + `uniform float uT;varying vec3 w;
      float lamp(vec2 p,float k){vec2 a=vec2(abs(fract(p.x)-.5),(fract(p.y*3.)-.5)/3.);return exp(-dot(a,a)*k);}
      void main(){vec2 p=w.xz;vec3 vv=w-cameraPosition;float D=length(vv),c=ciu(p)*(1.-lag(p));float far=smoothstep(4.,26.,D);
        float sx=smoothstep(.12,.07,abs(abs(fract(p.x)-.5))),sz=smoothstep(.12,.07,abs(abs(fract(p.y)-.5)));float rd=max(sx,sz);
        float k=mix(150.,26.,far);float lm=lamp(p,k)+lamp(p.yx,k);float av=max(sx*step(mod(floor(p.x)+100.,6.),.5),sz*step(mod(floor(p.y)+100.,6.),.5));
        float tr=vn(vec3(p*9.,2.)),gd=vn(vec3(p*2.3,7.));vec3 col=vec3(.012,.017,.026)+vec3(.02,.024,.02)*vn(vec3(floor(p/5.+.35*vn(vec3(p*.05,1.)))*3.1,5.))+hz(vv)*.03;
        vec3 ci=vec3(.03,.032,.04)+vec3(.045,.05,.03)*tr*(1.-rd);ci+=rd*vec3(.05,.04,.035);ci+=lm*vec3(1.,.56,.22)*(.55+.5*rd)*(.6+.6*gd)*mix(1.,.5,far);ci+=av*vec3(1.,.66,.34)*(.16+.3*lm);
        col=mix(col,ci,c);
        for(int i=0;i<4;i++){float a=float(i)*1.571+.35;vec2 d=vec2(cos(a),sin(a));float t=dot(p,d),n=abs(dot(p,vec2(-d.y,d.x)+.0));if(t>15.)col+=vec3(.9,.55,.24)*exp(-pow(n/(.05+D*.0014),2.))*.5*exp(-(t-15.)*.03)*step(.55,fract(t*.8));}
        float la=lag(p);vec3 v=vv/D;float g=pow(vn(vec3(p.x*7.,uT*.4,p.y*2.2)),4.);vec3 rf=hz(reflect(v,vec3(0.,1.,0.)));col=mix(col,rf*(.35+.9*g),la);
        float pz=1.-smoothstep(.36,.42,max(abs(p.x),abs(p.y)));col=mix(col,vec3(.03,.06,.03)*(.5+tr)+vec3(1.,.62,.28)*exp(-dot(p,p)*26.)*.7,pz);
        col=mix(hz(vv)*.8,col,exp(-D*D*.00042));gl_FragColor=vec4(col,1.);}` }))); gr.rotation.x = -PI / 2; S.scene.add(gr);
    const L = []; for (let x = -23; x <= 23; x++) for (let z = -19; z <= 19; z++) { if (!inCity(x, z) || inLag(x, z) || (!x && !z)) continue; const r = sqrt(x * x + z * z), cen = r < 4.5, m = r < 13 ? 5 : 4; for (let k = 0; k < 4; k++) for (let i = 0; i < m; i++) { if (R() < .1) continue; const w = .76 / m, u = -.38 + w * (i + .5), dp = RR(.13, .25), q = .385 - dp / 2, h = cen && R() < .13 ? RR(.18, .44) : RR(.045, .085) * (r < 7 ? RR(1, 2.2) : 1), A = w * RR(.82, .98); if (k < 2) L.push([x + u, z + (k ? q : -q), A, dp, h]); else if (abs(u) < .2) L.push([x + (k === 2 ? q : -q), z + u, dp, A, h]); } }
    const box = new T.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
    S.scene.add(inst(box, reg(new T.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: `varying vec3 w,n,o;void main(){o=instanceMatrix[3].xyz;vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);w=q.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: NOISE + `vec3 hz(vec3 v){float w=.5+.5*dot(normalize(v.xz+1e-5),normalize(vec2(-.8,-.6)));return mix(vec3(.05,.06,.1),vec3(.62,.32,.19),w*w*.85);}varying vec3 w,n,o;void main(){float D=length(w-cameraPosition);float id=h31(o*9.);vec3 c=mix(mix(vec3(.10,.085,.075),vec3(.075,.085,.105),id),mix(vec3(.10,.07,.06),vec3(.085,.09,.11),step(.45,id)),max(n.y,0.))*(.6+.6*id);c+=hz(vec3(-.8,0.,-.6))*max(dot(n,normalize(vec3(-.8,.12,-.6))),0.)*.34;c+=vec3(1.,.52,.2)*.42*exp(-w.y*13.)*(1.-max(n.y,0.));
      if(abs(n.y)<.5){vec2 g=vec2(dot(w.xz,abs(n.zx))*32.,w.y*48.);vec2 f=fract(g);float on=step(.6,h31(vec3(floor(g),o.x*3.+o.z)));float e=smoothstep(.12,.2,f.x)*smoothstep(.88,.8,f.x)*smoothstep(.2,.3,f.y)*smoothstep(.85,.75,f.y);float far=smoothstep(3.,13.,D);c+=mix(vec3(1.,.68,.34),vec3(.75,.85,1.),step(.8,h31(vec3(floor(g),2.))))*mix(on*e*.95,.16,far);}
      c=mix(hz(w-cameraPosition)*.8,c,exp(-D*D*.00042));gl_FragColor=vec4(c,1.);}` })), L.length, (o, i) => { const b = L[i]; o.position.set(b[0], 0, b[1]); o.scale.set(b[2], b[4], b[3]); }));
    const lam = []; for (let x = -23; x <= 23; x++) for (let z = -19; z <= 19; z++) if (inCity(x + .5, z + .5) && !inLag(x + .5, z + .5)) lam.push(V(x + .5, .06, z + .5), V(x, .06, z + .5), V(x + .5, .06, z)); S.scene.add(dust(lam.length, i => lam[i], { c: 0xffa24a, c2: 0xffd9a0, s: .13, o: .9 }));
    // autos por las avenidas
    const car = reg(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uH: { value: 800 } }, vertexShader: `uniform float uT,uH;attribute vec3 aR;varying vec3 c;void main(){float s=aR.x>.5?1.:-1.;float q=(fract(aR.y+uT*.012*(.6+aR.z)*s)-.5)*34.;float l=(floor(fract(aR.z*7.3)*7.)-3.)*6.+.5+s*.025;vec3 p=fract(aR.x*13.7)>.5?vec3(q,.02,l):vec3(l,.02,q*.8);vec4 m=modelViewMatrix*vec4(p,1.);c=s>0.?vec3(1.,.95,.85):vec3(1.,.12,.05);gl_PointSize=clamp(.05*uH/-m.z,1.,30.);gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*pow(max(0.,1.-d),2.),1.);}` }));
    { const n = 260, q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); q.setAttribute('aR', new T.BufferAttribute(new Float32Array(n * 3).map(() => R()), 3)); const o = new T.Points(q, car); o.frustumCulled = false; S.scene.add(o); }
    // las 42
    const G = [V(.5, 0, 1.5)]; let gu = 0; while (G.length < PERSONAS && gu++ < 9000) { const a = R() * 6.283, r = pow(R(), .7) * 15, x = Math.round(cos(a) * r) + .32, z = Math.round(sin(a) * r * .85) + .2; if (inCity(x, z) && !inLag(x - 1, z) && G.every(g => g.distanceTo(V(x, 0, z)) > 1.9)) G.push(V(x, 0, z)); }
    G.sort((a, b) => a.distanceTo(G[0]) - b.distanceTo(G[0]));
    const bm = reg(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: { value: 0 } }, vertexShader: `varying vec2 v;varying float k,d;void main(){v=uv;k=length(instanceMatrix[1].xyz);vec4 o=modelMatrix*vec4(instanceMatrix[3].xyz,1.);vec3 e=normalize(cross(vec3(0.,1.,0.),cameraPosition-o.xyz));float D=length(cameraPosition-o.xyz);vec3 p=o.xyz+e*position.x*(.3+D*.03)+vec3(0.,position.y*k,0.);d=D;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec2 v;varying float k,d;void main(){float x=abs(v.x-.5)*2.;float a=(exp(-x*x*60.)*1.5+exp(-x*x*7.)*.32)*pow(clamp(1.-v.y,0.,1.),1.7);gl_FragColor=vec4(vec3(1.,.74,.34)*a*min(k,1.)*1.1,1.);}` }));
    const pq = new T.PlaneGeometry(1, 1); pq.translate(0, .5, 0); const beams = new T.InstancedMesh(pq, bm, PERSONAS); beams.frustumCulled = false; S.scene.add(beams);
    const gl = reg(new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uQ: { value: 0 } }, vertexShader: `uniform float uT,uQ;attribute float aI;varying vec2 v;varying float a;void main(){v=position.xy*2.;float s=max(uQ-aI,0.);float k=min(s,1.);a=k*(1.+2.4*exp(-s*1.3))*(.88+.12*sin(uT*2.+aI));vec4 m=viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz,1.);m.xy+=position.xy*(.75+.045*-m.z)*(.8+.5*exp(-s));gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec2 v;varying float a;void main(){float d=min(length(v),1.);float g=pow(1.-d,3.)*.9+exp(-d*d*260.)*2.2;gl_FragColor=vec4(vec3(1.,.77,.4)*g*a,1.);}` }));
    { const q = new T.PlaneGeometry(1, 1); q.setAttribute('aI', new T.InstancedBufferAttribute(Float32Array.from(G, (_, i) => i), 1)); S.scene.add(inst(q, gl, PERSONAS, (o, i) => o.position.set(G[i].x, .1, G[i].z))); }
    const lk = org({ a: 0x7a4a10, b: 0xd89a3a, rim: 0xffe0a0, rs: .3, bump: 0, spec: 0, fd: 0, pulse: .5, ps: .22, pw: .12, pc: 0xffd070, add: true }), LK = [];
    G.forEach((g, i) => { if (!i) return; const n = G.slice(0, i).sort((a, b) => a.distanceTo(g) - b.distanceTo(g)).slice(0, i % 3 ? 1 : 2); n.forEach(h => { const tb = new Tubes(5), l = g.distanceTo(h), pts = []; for (let k = 0; k <= 18; k++) { const u = k / 18; pts.push(h.clone().lerp(g, u).add(V(0, .1 + sin(u * PI) * l * .22, 0))); } tb.add(pts, .014, .014, i); const m = new T.Mesh(tb.geo(), lk); m.visible = false; S.scene.add(m); LK.push([i, m]); }); });
    S.scene.add(new T.Mesh(new T.SphereGeometry(500, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `vec3 hz(vec3 v){float w=.5+.5*dot(normalize(v.xz+1e-5),normalize(vec2(-.8,-.6)));return mix(vec3(.05,.06,.1),vec3(.62,.32,.19),w*w*.85);}varying vec3 d;void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(hz(v)*.8,vec3(.07,.1,.2),smoothstep(0.,.24,h));c=mix(c,vec3(.008,.014,.04),smoothstep(.16,.75,h));gl_FragColor=vec4(c,1.);}` })));
    S.scene.add(dust(1200, () => { const v = inBall(1).normalize(); v.y = abs(v.y) + .08; return v.multiplyScalar(420); }, { c: 0xdfe8ff, c2: 0xffe0b0, s: 1.5, o: .8 }));
    const o = new T.Object3D(); S.luces = q => clamp(ss(.2, .6, q) * 1.02) * PERSONAS;
    S.up = (q, t) => {
      const n = S.luces(q) + (q > .2 ? .6 : 0); gl.uniforms.uQ.value = n; G.forEach((g, i) => { const k = clamp(n - i) * (.75 + .25 * sin(i * 7.1)); o.position.copy(g); o.scale.set(1, max(.0001, k * (1.5 + i % 4 * .5) * mix(.7, 2.2, q)), 1); o.updateMatrix(); beams.setMatrixAt(i, o.matrix); }); beams.instanceMatrix.needsUpdate = true; LK.forEach(([i, m]) => m.visible = n > i + .7);
      const u = ss(.06, .74, q), v = ss(.72, 1, q), a = mix(.75, .12, ss(0, 1, q)) + t * .006, d = mix(1.7, 15, u) + v * 8, y = mix(.42, 6.2, pow(u, 1.3)) + v * 40; S.cam.position.set(.5 + sin(a) * d, y, 1.5 + cos(a) * d); S.cam.lookAt(mix(.5, 0, u), mix(.35, 0, u), mix(1.5, -1.5, u));
    };
    return S;
  };

  // 10 y 11 · El infinito: la galaxia, y cada estrella formando el 1%
  make[10] = () => {
    const S = mk(0x010103, .05, 900, 50), n = W < 800 ? 17000 : 32000, p = new Float32Array(n * 3), c = new Float32Array(n * 3), r4 = new Float32Array(n * 4), gs = () => (R() + R() + R() - 1.5) / 1.5;
    for (let i = 0; i < n; i++) {
      let x, y, z, q; if (i < n * .2) { const b = inBall(1).normalize().multiplyScalar(abs(gs()) * 6.5); x = b.x; y = b.y * .6; z = b.z; q = [1, .8, .5]; }
      else { const r = 3.5 + pow(R(), .75) * 34, arm = i % 4 < 3 ? (i % 2) * PI : R() * 6.283, a = Math.log(r) * 2.9 + arm + gs() * (.5 + 1.8 / r) + (i % 4 < 3 ? 0 : gs()); x = cos(a) * r; z = sin(a) * r; y = gs() * (1.1 - r * .018); const u = R(); q = u < .07 ? [1, .42, .22] : u < .5 ? [.62, .76, 1] : [1, .87, .68]; }
      const b = RR(.25, 1); p.set([x, y, z], i * 3); c.set(q.map(v => v * b), i * 3); r4.set([R(), R(), gs(), pow(R(), 6)], i * 4);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aC', new T.BufferAttribute(c, 3)); g.setAttribute('aR', new T.BufferAttribute(r4, 4));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uH: { value: 800 }, uM: { value: 0 }, uR: { value: 5 }, uA: { value: 1 } },
      vertexShader: `uniform float uT,uH,uM,uR,uA;attribute vec3 aC;attribute vec4 aR;varying vec3 c;varying float a;void main(){float r=length(position.xz);float w=uT*.05/(1.+r*.06);mat2 M=mat2(cos(w),-sin(w),sin(w),cos(w));vec3 q=position;q.xz=M*q.xz;vec4 v=modelViewMatrix*vec4(q,1.);
        float k=smoothstep(aR.x*.42,.58+aR.x*.42,uM);float an=aR.y*6.2832+uT*.05+(1.-k)*4.;float rr=uR*(1.+aR.z*.05*(2.-k)+(1.-k)*.7);vec3 t=vec3(cos(an)*rr,sin(an)*rr,-50.);v.xyz=mix(v.xyz,t,k);
        c=mix(aC,vec3(1.,.76,.32)*(.35+.65*aR.x),k);a=(.75+.25*sin(uT*(1.+aR.x*3.)+aR.y*50.))*uA*(1.+3.2*k*(1.-k)*4.*.6+.5*k);gl_PointSize=clamp((.15+aR.w*.5)*uH/-v.z*mix(1.25,1.1,k),1.,46.);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*pow(max(0.,1.-d),1.9)*a,1.);}` }); mats.push(m); const o = new T.Points(g, m); o.frustumCulled = false; const G = new T.Group(); G.add(o); S.scene.add(G);
    const neb = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 1 } }, vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: NOISE + `uniform float uT,uK;varying vec2 v;void main(){float r=length(v);float a=atan(v.y,v.x)+uT*.05/(1.+r*.06);float s=.12+.88*(.5+.5*cos(1.*(2.*(a-log(max(r,.5))*2.9))));float n=fbm(vec3(v*.16,1.))*fbm(vec3(v*.42,4.));float e=exp(-r*.075)*smoothstep(39.,24.,r);vec3 c=mix(vec3(.16,.26,.62),vec3(1.,.55,.24),exp(-r*.12))*pow(s,1.3)*n*6.5*e;c+=vec3(1.,.72,.38)*exp(-r*r*.045)*.75;gl_FragColor=vec4(c*uK,1.);}` }); mats.push(neb);
    const N = new T.Mesh(new T.PlaneGeometry(80, 80), neb); N.rotation.x = PI / 2; G.add(N);
    const far = dust(2600, () => inBall(1).normalize().multiplyScalar(RR(260, 480)), { c: 0xbfd0ff, c2: 0xffd0a0, s: 1.7, o: .85 }); S.scene.add(far);
    S.up = (q, t, P) => {
      const u = ss(.04, .78, q), e = ss(10.62, 11.2, P), a = mix(1.9, .5, u); S.cam.position.set(sin(a) * mix(21, 50, u), mix(1.6, W < Hh ? 48 : 34, pow(u, 1.2)), cos(a) * mix(21, 50, u)); S.cam.lookAt(mix(6, 0, u), 0, 0); G.rotation.z = .12;
      m.uniforms.uM.value = e; m.uniforms.uR.value = logoRing() * Math.tan(25 * PI / 180) * 50 * 1.012; neb.uniforms.uK.value = 1 - ss(0, .6, e); m.uniforms.uA.value = 1 - .55 * ss(11.25, 11.6, P); far.material.uniforms.uO.value = .85 - .35 * e;
    };
    return S;
  };

  // ================= MOTOR =================
  const IMG = '/viaje/img/';
  let W = 1, Hh = 1, still = false, ren, cv, S = [], rt = {}, fsq, fcam, fscene, pMix, pBright, pBlur, pFinal, quality = 1, lens = [0, 0];
  const logoSize = () => min(W * 1.18, Hh * (W > 820 ? .84 : .98));
  const logoRing = () => logoSize() * .2855 / (Hh / 2);
  const QV = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  const pass = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: QV, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false });
  function init(canvas) {
    cv = canvas; ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); ren.outputColorSpace = T.LinearSRGBColorSpace; ren.toneMapping = T.NoToneMapping; ren.autoClear = true;
    fscene = new T.Scene(); fcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsq = new T.Mesh(new T.PlaneGeometry(2, 2)); fsq.frustumCulled = false; fscene.add(fsq);
    const tx = () => ({ value: null });
    pMix = pass({ a: tx(), b: tx(), k: { value: 0 }, asp: { value: 1 }, ce: { value: new T.Vector2(.5, .5) }, md: { value: 0 }, rm: { value: .3 } }, `uniform sampler2D a,b;uniform float k,asp,md,rm;uniform vec2 ce;
      vec3 zoomB(vec2 u,vec2 d,float z){vec3 c=vec3(0.);for(int i=0;i<8;i++){c+=texture2D(b,ce+d*(z+.05*float(i)*k*(1.-k))).rgb;}return c/8.;}
      void main(){vec2 d=v-ce;vec2 e=d*vec2(asp,1.);float r=length(e);
        if(md>.5){float o=smoothstep(.0,.42,k),n=smoothstep(.45,.5,k);vec3 c=texture2D(a,ce+d*(1.-k*.45)).rgb*(1.-o);gl_FragColor=vec4(mix(c,texture2D(b,v).rgb,n),1.);return;}
        float ka=k*k*(3.-2.*k);float sc=pow(1.-ka,1.7)*.985+.015;float rr=r/sc;float R=mix(3.,rm,smoothstep(0.,.32,k));
        float m=smoothstep(R,R*.6,rr)*smoothstep(1.,.84,k);float rad=R*.8*sc;vec2 uq=ce+d/sc;vec2 ed=smoothstep(-.02,.1,uq)*smoothstep(1.02,.9,uq);m*=mix(1.,ed.x*ed.y,smoothstep(0.,.06,k));vec3 A=vec3(0.);for(int i=0;i<6;i++)A+=texture2D(a,clamp(ce+d/sc*(1.-.025*float(i)*k),.001,.999)).rgb;A/=6.;
        vec3 B=zoomB(v,d,mix(.42,1.,ka));float glow=exp(-pow((r-rad)/(.05+.2*sc),2.))*k*(1.-k)*2.2;
        vec3 c=mix(B*mix(.25,1.,ka),A,m)+vec3(1.,.66,.24)*glow*.55;gl_FragColor=vec4(c,1.);}`);
    pBright = pass({ a: tx() }, `uniform sampler2D a;void main(){vec3 c=texture2D(a,v).rgb;c=clamp(c,0.,12.);if(!(c.r+c.g+c.b>=0.))c=vec3(0.);float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.62,1.15,l),1.);}`);
    pBlur = pass({ a: tx(), d: { value: new T.Vector2() } }, `uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.196;c+=(texture2D(a,v+d*1.41).rgb+texture2D(a,v-d*1.41).rgb)*.297;c+=(texture2D(a,v+d*3.29).rgb+texture2D(a,v-d*3.29).rgb)*.094;c+=(texture2D(a,v+d*5.2).rgb+texture2D(a,v-d*5.2).rgb)*.011;gl_FragColor=vec4(c,1.);}`);
    pFinal = pass({ a: tx(), g: tx(), g2: tx(), g3: tx(), nat: { value: 0 }, lid: { value: 1 }, t: { value: 0 }, asp: { value: 1 }, dim: { value: 0 } }, `uniform sampler2D a,g,g2,g3;uniform float lid,t,asp,dim,nat;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=v-.5;float r=dot(d,d);vec3 c=vec3(texture2D(a,v-d*r*.012).r,texture2D(a,v).g,texture2D(a,v+d*r*.012).b);float B=1.-nat;c+=(texture2D(g,v).rgb*.55+texture2D(g2,v).rgb*.75)*(B+.1*nat);vec3 fl=texture2D(g3,v).rgb;c+=(dot(fl,vec3(.34))*vec3(.42,.5,.85)*.34+fl*.12)*B;
        c=c/(1.+max(vec3(0.),c-.72)*.55*B);c*=1.-r*mix(.8,.5,nat);float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,mix(1.08,1.02,nat));c+=B*mix(vec3(-.006,.006,.016),vec3(.02,.006,-.014),smoothstep(.05,.7,lu));c=mix(c,c*c*(3.-2.*c),.28*B*step(c.r,1.));
        if(lid<.999){float x=(v.x-.5)*1.9;float o=lid*1.15*(1.-x*x*.55);float y=abs(v.y-.5+x*x*.02);float m=smoothstep(o,o-.13-.1*lid,y);float edge=exp(-pow((y-o+.03)/.05,2.))*step(.02,lid);c=c*m+vec3(.32,.08,.03)*edge*(1.-m)*.6*(1.-lid)+vec3(.05,.012,.006)*(1.-m);}
        c+=(h(v*917.+fract(t))-.5)*.026;gl_FragColor=vec4(c,1.);}`);
    size();
  }
  function size() {
    W = cv.clientWidth || innerWidth; Hh = cv.clientHeight || innerHeight; const dpr = min(devicePixelRatio || 1, 2) * quality; ren.setPixelRatio(dpr); ren.setSize(W, Hh, false);
    const w = max(2, floor(W * dpr)), h = max(2, floor(Hh * dpr)), mkr = (a, b, s) => new T.WebGLRenderTarget(a, b, { samples: s || 0, type: T.HalfFloatType, depthBuffer: !!s || s === 0 }); Object.values(rt).forEach(r => r.dispose());
    const q = (n) => [max(2, w >> n), max(2, h >> n)]; const sm = quality > .7 ? 4 : 2; rt = { A: mkr(w, h, sm), B: mkr(w, h, sm), M: mkr(w, h), b1: mkr(...q(2)), b2: mkr(...q(2)), c1: mkr(...q(4)), c2: mkr(...q(4)), f1: mkr(...q(3)), f2: mkr(...q(3)) };
    mats.forEach(m => m.uniforms.uH && (m.uniforms.uH.value = h * .5));
    lens = W > 820 ? [.4, 0] : [0, .24];
  }
  const get = i => { i = min(i, 10); if (!S[i]) { seed = 101 + i * 977; S[i] = make[i](); mats.forEach(m => m.uniforms.uH && (m.uniforms.uH.value = Hh * ren.getPixelRatio() * .5)); } return S[i]; };
  const draw = (m, t) => { fsq.material = m; ren.setRenderTarget(t); ren.render(fscene, fcam); };
  function shot(i, p, t, target) { const s = get(i); s.cam.aspect = W / Hh; const e = i === 10 ? ss(10.62, 11.15, p) : 0; s.cam.fov = i >= 9 ? 50 : (s.f0 = s.f0 || s.cam.fov) * (W < Hh ? 1.18 : 1); s.cam.updateProjectionMatrix(); s.up(clamp((p - i + .5) / 1.42), t, p); const lx = lens[0] * (1 - e), ly = mix(lens[1], .2, e); s.cam.projectionMatrix.elements[8] = -lx; s.cam.projectionMatrix.elements[9] = -ly; s.cam.projectionMatrixInverse.copy(s.cam.projectionMatrix).invert(); ren.setRenderTarget(target); ren.render(s.scene, s.cam); }
  function render(p, t) {
    p = clamp(p, 0, 11.999); const i = min(floor(p), 11), f = p - i, a = min(i, 10), b = min(i + 1, 10); let k = a === b ? 0 : clamp((f - .5) / .42); mats.forEach(m => m.uniforms.uT && (m.uniforms.uT.value = t));
    if (k >= 1) { shot(b, p, t, rt.B); } else { shot(a, p, t, rt.A); if (k > 0 && !(a === 6 && k < .44)) shot(b, p, t, rt.B); }
    let src = k >= 1 ? rt.B : rt.A;
    if (k > 0 && k < 1) { const u = pMix.uniforms; u.a.value = rt.A.texture; u.b.value = rt.B.texture; u.k.value = k; u.asp.value = W / Hh; u.ce.value.set(.5 + lens[0] / 2, .5 + lens[1] / 2); u.md.value = a === 6 ? 1 : 0; { const c = u.ce.value; u.rm.value = min(W / Hh * min(c.x, 1 - c.x), min(c.y, 1 - c.y)) * .98; } draw(pMix, rt.M); src = rt.M; }
    pBright.uniforms.a.value = src.texture; draw(pBright, rt.b1); const bl = (x, y, n, w) => { for (let j = 0; j < n; j++) { pBlur.uniforms.a.value = x.texture; pBlur.uniforms.d.value.set(w / x.width, 0); draw(pBlur, y); pBlur.uniforms.a.value = y.texture; pBlur.uniforms.d.value.set(0, w / x.height); draw(pBlur, x); } }; bl(rt.b1, rt.b2, 1, 1.2);
    pBlur.uniforms.a.value = rt.b1.texture; pBlur.uniforms.d.value.set(0, 0); draw(pBlur, rt.c1); bl(rt.c1, rt.c2, 2, 1.3);
    { const h = (x, y, w) => { pBlur.uniforms.a.value = x.texture; pBlur.uniforms.d.value.set(w / y.width, 0); draw(pBlur, y); }; h(rt.b1, rt.f1, 1.5); h(rt.f1, rt.f2, 4); h(rt.f2, rt.f1, 9); h(rt.f1, rt.f2, 16); }
    const u = pFinal.uniforms; u.g3.value = rt.f2.texture; u.a.value = src.texture; u.g.value = rt.b1.texture; u.g2.value = rt.c1.texture; u.t.value = t; u.asp.value = W / Hh;
    // párpados: se abren al llegar a la naturaleza, con un parpadeo
    let lid = 1; if (p > 6.5 && p < 7.6) { const x = (p - 6.5) / .42; lid = x < .47 ? 1 : mix(0, .26, ss(.48, .7, x)) - .2 * ss(.72, .82, x) * (1 - ss(.82, .92, x)) + .74 * ss(.88, 1.35, x); } u.lid.value = lid; u.nat.value = ss(6.55, 6.8, p) * (1 - ss(7.62, 7.9, p)); draw(pFinal, null);
  }
  window.Viaje = { set lens(v) { lens = v; }, PERSONAS, luces: p => p < 7.5 ? 0 : p > 9 ? PERSONAS : floor(get(8).luces(clamp((p - 7.5) / 1.42)) + .001), init, size, render, get, logoSize, set still(v) { still = v; }, set quality(v) { quality = v; size(); }, get quality() { return quality; }, compile: i => { const s = get(i); ren.compile(s.scene, s.cam); } };
})();
