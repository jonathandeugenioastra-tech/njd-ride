/* NJ.D' RIDE – Libreria PRO (6): cassette attrezzi a goccia, rotoli porta attrezzi in pelle e borsa laterale da serbatoio,
   ricalcati dalle foto di riferimento dell'autore. Ogni parte ha materiale e colore propri, modificabili uno per uno.
   Tipologie senza marchi né loghi. © 2026 dott. Jonathan D'Eugenio – Tutti i diritti riservati (L. 633/1941). */
import * as THREE from 'three';
import { H, registerPro, FIN_METAL, LEATHER_COL, LEATHER_TYPE, THREAD_COL, LCOLS, PAINT_TYPE } from './pro.js';
const { mesh, lathe, hexPrism, stitches, roundRect, metal, leather, threadMat, V3, PI, sel, num, col, YN, RoundedBoxGeometry } = H;

/* ---------- utilità ---------- */
const nm = (o, n) => { o.name = n; return o; };
const PLASTICA = () => new THREE.MeshPhysicalMaterial({ name: 'Plastica', color: 0x0d0d0e, metalness: 0, roughness: .42, clearcoat: .3, clearcoatRoughness: .4 });
const SCURO = n => new THREE.MeshPhysicalMaterial({ name: n, color: 0x050506, metalness: .2, roughness: .55 });
const metallo = (fin, slot, colore) => fin === 'plastica' ? Object.assign(PLASTICA(), { name: slot }) : metal(fin, slot, colore);
const pelle = (c, t, slot, sc = 14) => leather(c, t, slot, sc);
const FIN_FIBBIE = [...FIN_METAL, ['plastica', 'Plastica nera']];
const FIN_COME = (lbl = 'Come il guscio') => [['come', lbl], ...FIN_METAL];
const PELLE_COME = (lbl = 'Come il corpo') => [['come', lbl], ...LEATHER_COL];
const FOTO_ = L => [['foto', 'Come nella foto'], ...L];
const TIPO_COME = (lbl = 'Come il corpo') => [['come', lbl], ...LEATHER_TYPE];

/* lamiera/pelle con spessore costruita su una superficie parametrica p(u,v) con normale n(u,v): faccia esterna, interna e bordi */
function foglio(f, NU, NV, t, mat) {
  const P = [], UV = [], I = [], S = [];
  for (const lato of [1, 0]) for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const u = i / NU, v = j / NV, s = f(u, v); const p = s.p.clone().addScaledVector(s.n, lato * t); P.push(p.x, p.y, p.z); UV.push(s.uu ?? u, s.vv ?? v); }
  const id = (l, i, j) => l * (NU + 1) * (NV + 1) + i * (NV + 1) + j;
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = id(0, i, j), b = id(0, i + 1, j), c = id(0, i + 1, j + 1), d = id(0, i, j + 1); I.push(a, b, d, b, c, d);
    const a2 = id(1, i, j), b2 = id(1, i + 1, j), c2 = id(1, i + 1, j + 1), d2 = id(1, i, j + 1); I.push(a2, d2, b2, b2, d2, c2); }
  const bordo = (L) => { for (let k = 0; k < L.length - 1; k++) { const [i0, j0] = L[k], [i1, j1] = L[k + 1]; const a = id(0, i0, j0), b = id(0, i1, j1), c = id(1, i1, j1), d = id(1, i0, j0); I.push(a, d, b, b, d, c); } };
  const B1 = [], B2 = [], B3 = [], B4 = [];
  for (let i = 0; i <= NU; i++) { B1.push([i, 0]); B3.push([NU - i, NV]); }
  for (let j = 0; j <= NV; j++) { B2.push([NU, j]); B4.push([0, NV - j]); }
  bordo(B1); bordo(B2); bordo(B3); bordo(B4);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return mesh(g, mat);
}
/* borchie a cupola (istanze) */
function borchie(pts, r, mat, nome = 'Borchie') {
  const g = new THREE.SphereGeometry(r, 20, 10, 0, 2 * PI, 0, PI / 2); const im = new THREE.InstancedMesh(g, mat, Math.max(1, pts.length));
  const q = new THREE.Quaternion(), M = new THREE.Matrix4(), up = V3(0, 1, 0), S = V3(1, .78, 1);
  pts.forEach((s, i) => { q.setFromUnitVectors(up, s.n); M.compose(s.p, q, S); im.setMatrixAt(i, M); }); if (!pts.length) im.count = 0;
  im.castShadow = true; im.receiveShadow = true; im.name = nome; return im;
}
/* treccia a tre capi lungo una curva (campioni {p,n,t}) */
function treccia(samples, a, r, mat, passo = .007) {
  const G = new THREE.Group(); G.name = 'Treccia'; let L = 0; const acc = [0];
  for (let i = 1; i < samples.length; i++) { L += samples[i].p.distanceTo(samples[i - 1].p); acc.push(L); }
  for (let k = 0; k < 3; k++) { const pts = samples.map((s, i) => { const ph = acc[i] / passo * 2 * PI + k * 2 * PI / 3; const b = s.t.clone().cross(s.n).normalize();
      return s.p.clone().addScaledVector(s.n, a + a * .9 * Math.sin(ph) * .5 + r).addScaledVector(b, a * Math.cos(ph)); });
    G.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(40, Math.round(L / .0012)), r, 8, false), mat)); }
  return G;
}
/* fibbie: anelli a D doppi, sgancio rapido in plastica, fibbia classica con ardiglione */
function fibbia(tipo, w, mat) {
  const G = new THREE.Group(); G.name = 'Fibbia';
  if (tipo === 'anelli_d') {
    for (const dz of [-.0035, .0035]) { const s = new THREE.Shape(); const W = w + .006, Hh = w * .62;
      s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.absarc(0, 0, W / 2, 0, PI, false);
      const pts = s.getSpacedPoints(80).map(p => V3(p.x, p.y * (Hh / (W / 2)), dz));
      G.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, .0019, 12, true), mat)); }
  } else if (tipo === 'sgancio') {
    const pm = mat; const corpo = mesh(new RoundedBoxGeometry(w + .008, .046, .009, 4, .003), pm); corpo.position.y = .006; G.add(corpo);
    for (const s of [1, -1]) { const al = mesh(new RoundedBoxGeometry(.006, .02, .011, 3, .002), pm); al.position.set(s * (w / 2 + .004), .0, 0); G.add(al); }
    const sc = mesh(new RoundedBoxGeometry(w * .55, .012, .0025, 2, .001), SCURO('Incavo')); sc.position.set(0, .018, .0042); G.add(sc);
    for (let k = 0; k < 4; k++) { const r = mesh(new RoundedBoxGeometry(w * .7, .0016, .0015, 1, .0006), pm); r.position.set(0, -.006 - k * .0035, .0048); G.add(r); }
  } else {
    const W = w + .009, Hh = w * .95, rr = .0045, rf = .0021; // telaio a filo tondo (fibbia da selleria)
    const sh = roundRect(W, Hh, rr); const pts = sh.getSpacedPoints(120).map(p => V3(p.x, p.y, 0));
    G.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 240, rf, 14, true), mat));
    const bar = mesh(new THREE.CylinderGeometry(rf, rf, W - .002, 14), mat); bar.rotation.z = PI / 2; G.add(bar); // barra centrale
    const lng = Hh / 2 - .001, ard = new THREE.CatmullRomCurve3([V3(0, 0, .0012), V3(0, lng * .55, .0032), V3(0, lng, .0016)]); // ardiglione appoggiato sul bordo
    G.add(mesh(new THREE.TubeGeometry(ard, 24, .0012, 10, false), mat));
    const rul = mesh(new THREE.CylinderGeometry(.0028, .0028, W - .004, 20), mat); rul.rotation.z = PI / 2; rul.position.set(0, -Hh / 2, .0006); G.add(rul); // rullo
  }
  return G;
}

/* =========================== CASSETTA ATTREZZI A GOCCIA =========================== */
/* pianta laterale (m): lobo largo dietro, punta in alto davanti; misure reali 250 × 160 × 75 mm */
const GOCCIA = [[.124, .052], [.108, .066], [.07, .072], [.02, .076], [-.03, .077], [-.075, .07], [-.106, .05], [-.122, .016], [-.12, -.022], [-.104, -.054], [-.074, -.074], [-.036, -.08], [.0, -.07], [.04, -.048], [.08, -.018], [.11, .014], [.122, .036]];
function pianta(scala = 1) { const c = new THREE.CatmullRomCurve3(GOCCIA.map(p => V3(p[0] * scala, p[1] * scala, 0)), true, 'centripetal'); return c.getSpacedPoints(220).slice(0, 220).map(p => new THREE.Vector2(p.x, p.y)); }
function larghezzaA(y, pts, margine) { let a = 1e9, b = -1e9; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if ((p.y - y) * (q.y - y) <= 0 && p.y !== q.y) { const x = p.x + (q.x - p.x) * (y - p.y) / (q.y - p.y); a = Math.min(a, x); b = Math.max(b, x); } } return [a + margine, b - margine]; }

function buildToolbox(o) {
  const G = new THREE.Group(), W = new THREE.Group(); G.add(W);
  const fin = o.guscio, gm = nm(metallo(fin, 'Guscio', o.colore), 'Guscio');
  const nmat = o.nervature === 'come' ? gm : metallo(o.nervature, 'Nervature', o.colore);
  const lm = metallo(o.serratura, 'Serratura'), sm = metallo(o.staffa, 'Staffa'), bm = metallo(o.bulloneria, 'Bulloneria');
  const D = .075, bs = .013, bt = .024, core = D - 2 * bt;
  const out = pianta(1), ins = pianta(.9);
  // guscio: bordi molto raggiati (stampato), faccia esterna piana
  const sh = new THREE.Shape(ins); const gG = new THREE.ExtrudeGeometry(sh, { depth: core, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 12, curveSegments: 220 });
  gG.translate(0, 0, bt); const guscio = nm(mesh(gG, gm), 'Guscio'); W.add(guscio);
  const fz = D + .0002;
  // linea del coperchio (giunzione) a 3/4 di altezza, comune a tutti i modelli
  const yc = o.modello === 'nervata' ? .046 : .03; { const [a, b] = larghezzaA(yc, out, .026);
    const seam = mesh(new THREE.CylinderGeometry(.0009, .0009, b - a, 10), SCURO('Giunzione coperchio')); seam.rotation.z = PI / 2; seam.position.set((a + b) / 2, yc, fz - .0004); W.add(nm(seam, 'Giunzione coperchio')); }
  const lock = { x: o.modello === 'nervata' ? -.004 : .004, y: o.modello === 'nervata' ? .016 : -.006 };
  if (o.modello === 'nervata') {
    // nervature orizzontali stampate (foto 1): quattro righe, interrotte attorno alla serratura
    const NG = new THREE.Group(); NG.name = 'Nervature';
    for (const y of [.058, .034, .002, -.03, -.056]) { const [a, b] = larghezzaA(y, out, y > .05 || y < -.05 ? .03 : .024); const tratti = Math.abs(y - lock.y) < .02 ? [[a, lock.x - .02], [lock.x + .02, b]] : [[a, b]];
      for (const [x0, x1] of tratti) { if (x1 - x0 < .015) continue; const c = new THREE.CapsuleGeometry(.0034, x1 - x0 - .0068, 8, 16); c.rotateZ(PI / 2); c.scale(1, 1, .55);
        const r = mesh(c, nmat); r.position.set((x0 + x1) / 2, y, fz); NG.add(r); } }
    W.add(NG);
  } else {
    // modello liscio (foto 2 e 3): due solchi corti ai lati della serratura e uno lungo in basso
    const NG = new THREE.Group(); NG.name = 'Nervature';
    const solco = (x0, x1, y) => { const c = new THREE.CapsuleGeometry(.0022, x1 - x0, 6, 12); c.rotateZ(PI / 2); c.scale(1, 1, .45); const r = mesh(c, nmat); r.position.set((x0 + x1) / 2, y, fz); NG.add(r);
      const d = new THREE.CapsuleGeometry(.0011, x1 - x0, 4, 8); d.rotateZ(PI / 2); const s = mesh(d, SCURO('Solco')); s.position.set((x0 + x1) / 2, y - .0028, fz - .0003); NG.add(s); };
    const [a, b] = larghezzaA(lock.y, out, .03); solco(a, lock.x - .022, lock.y); solco(lock.x + .022, b, lock.y);
    const [a2, b2] = larghezzaA(-.05, out, .034); solco(a2 + .01, b2 - .01, -.05);
    W.add(NG);
  }
  // serratura a cilindro con linguetta (foto 1 e 3)
  const SL = new THREE.Group(); SL.name = 'Serratura';
  const ghiera = mesh(lathe([[0, 0], [.0115, 0], [.0122, .0015], [.0118, .0035], [.0095, .0046], [.0075, .0048]], 64), lm); ghiera.rotation.x = PI / 2; SL.add(ghiera);
  const cil = mesh(lathe([[0, 0], [.0072, 0], [.0072, .0055], [.006, .0062], [0, .0062]], 48), lm); cil.rotation.x = PI / 2; SL.add(cil);
  const fess = mesh(new THREE.BoxGeometry(.0016, .0082, .0014), SCURO('Toppa')); fess.position.z = .0058; SL.add(fess);
  const ling = mesh(new RoundedBoxGeometry(.0078, .016, .0035, 3, .0014), lm); ling.position.set(0, .0145, .0021); SL.add(ling);
  const foro = mesh(new THREE.CylinderGeometry(.0018, .0018, .004, 16), SCURO('Foro linguetta')); foro.rotation.x = PI / 2; foro.position.set(0, .0175, .0024); SL.add(foro);
  SL.position.set(lock.x, lock.y, fz - .0006); W.add(SL);
  // fissaggio: perno con distanziale (foto 1) oppure piastra a squadra con fori (foto 2)
  const FG = new THREE.Group(); FG.name = 'Staffa';
  if (o.fissaggio === 'piastra') {
    const s = new THREE.Shape(); const P = [[-.085, .045], [.03, .09], [.085, .03], [.07, -.075], [-.02, -.09], [-.09, -.02]];
    const r = .012; P.forEach((p, i) => { const q = P[(i + 1) % P.length], pr = P[(i + P.length - 1) % P.length]; const a = new THREE.Vector2(...p), d1 = new THREE.Vector2(...pr).sub(a).normalize(), d2 = new THREE.Vector2(...q).sub(a).normalize();
      const p1 = a.clone().addScaledVector(d1, r), p2 = a.clone().addScaledVector(d2, r); i ? s.lineTo(p1.x, p1.y) : s.moveTo(p1.x, p1.y); s.quadraticCurveTo(a.x, a.y, p2.x, p2.y); }); s.closePath();
    for (const [x, y] of [[-.06, .035], [.025, .07], [.062, .02], [.05, -.06], [-.015, -.07]]) { const h = new THREE.Path(); h.absarc(x, y, .0045, 0, 2 * PI, true); s.holes.push(h); }
    const pl = mesh(new THREE.ExtrudeGeometry(s, { depth: .0026, bevelEnabled: true, bevelThickness: .0006, bevelSize: .0006, bevelSegments: 2, curveSegments: 32 }), sm); pl.position.z = -.0045; FG.add(pl);
    for (const [x, y] of [[-.06, .035], [.062, .02], [-.015, -.07]]) { const v = mesh(hexPrism(.008, .004), bm); v.rotation.x = PI / 2; v.position.set(x, y, -.006); FG.add(nm(v, 'Bulloneria')); }
  } else {
    const dist = mesh(new THREE.CylinderGeometry(.0085, .0085, .042, 32), sm); dist.rotation.x = PI / 2; dist.position.set(-.02, -.01, -.021); FG.add(dist);
    const vite = mesh(new THREE.CylinderGeometry(.0045, .0045, .07, 16), bm); vite.rotation.x = PI / 2; vite.position.set(-.02, -.01, -.032); FG.add(nm(vite, 'Bulloneria'));
    const testa = mesh(hexPrism(.012, .006), bm); testa.rotation.x = PI / 2; testa.position.set(-.02, -.01, -.068); FG.add(nm(testa, 'Bulloneria'));
  }
  W.add(FG);
  // lato di montaggio: la faccia esterna guarda sempre fuori dalla moto
  if (o.lato !== 'destro') W.scale.z = -1; // nel modello +Z è il lato destro della moto (scarico): a sinistra la faccia esterna guarda verso -Z
  return G;
}

/* =========================== ROTOLO PORTA ATTREZZI =========================== */
const ROTOLI = {
  classico: { n: 'Nero liscio, cinghie con doppi anelli a D (foto 4)', pelle: 'nero', tipo: 'liscia', fibbie: 'anelli_d', fin: 'inox', borchie: 'no', treccia: 'no', punta: 'si', cuc: 'tinta' },
  borchiato: { n: 'Borchiato con treccia e sgancio rapido (foto 5)', pelle: 'tan', tipo: 'scamosciata', fibbie: 'sgancio', fin: 'plastica', borchie: 'si', treccia: 'si', punta: 'no', cuc: 'tinta' },
  cocco: { n: 'Stampa cocco nera borchiata (foto 5)', pelle: 'nero', tipo: 'cocco', fibbie: 'sgancio', fin: 'plastica', borchie: 'si', treccia: 'si', punta: 'no', cuc: 'bianco' },
  vintage: { n: 'Marrone vintage con fibbie in ottone (foto 7)', pelle: 'testa', tipo: 'invecchiata', fibbie: 'fibbia', fin: 'brass', borchie: 'no', treccia: 'no', punta: 'no', cuc: 'tinta' }
};
function buildToolRoll(o) {
  const P = ROTOLI[o.modello] || ROTOLI.classico, scegli = (v, d) => (v === 'foto' || v === 'come' || v == null) ? d : v;
  const cP = scegli(o.pelle, P.pelle), tP = scegli(o.tipo, P.tipo);
  const cPa = scegli(o.pelle_patta, cP), tPa = scegli(o.tipo_patta, tP), cCi = scegli(o.pelle_cinghie, cP), tCi = scegli(o.tipo_cinghie, tP === 'cocco' ? 'liscia' : tP);
  const fT = scegli(o.fibbie, P.fibbie), fF = scegli(o.finitura_fibbie, P.fin), bor = scegli(o.borchie, P.borchie), tre = scegli(o.treccia, P.treccia);
  const G = new THREE.Group(), W = new THREE.Group(); G.add(W);
  const L = o.lunghezza, R = o.diametro / 2, a0 = -1.9, punta = scegli(o.punta, P.punta) === 'si';
  const mCorpo = pelle(cP, tP, 'Corpo', 12), mPatta = pelle(cPa, tPa, 'Patta', 12), mCi = pelle(cCi, tCi, 'Cinghie', 10), mFi = metallo(fF, 'Fibbie');
  const mCu = threadMat(scegli(o.cuciture, P.cuc), cPa), mBo = metallo(o.finitura_borchie, 'Borchie'), mTr = pelle(scegli(o.colore_treccia, cPa === 'tan' ? 'nero' : cPa), 'liscia', 'Treccia', 30);
  // corpo cilindrico con fondelli e cordoncino (asse X)
  const prof = [[0, -L / 2], [R - .012, -L / 2], [R - .004, -L / 2 + .0015], [R - .0008, -L / 2 + .006], [R, -L / 2 + .012], [R, L / 2 - .012], [R - .0008, L / 2 - .006], [R - .004, L / 2 - .0015], [R - .012, L / 2], [0, L / 2]];
  const cg = lathe(prof, 96, .0015); cg.rotateZ(-PI / 2); W.add(nm(mesh(cg, mCorpo), 'Corpo'));
  for (const s of [1, -1]) { const t = mesh(new THREE.TorusGeometry(R - .0035, .0028, 12, 96), mCorpo); t.rotation.y = PI / 2; t.position.x = s * (L / 2 - .004); W.add(nm(t, 'Cordoncino fondelli')); }
  // patta: avvolge dal retro, sopra e scende davanti; bordo dritto o a punta leggera (foto 4)
  const fine = x => 1.85 + (punta ? .22 * (1 - Math.abs(x) / (L / 2)) : 0), xMax = L / 2 - .006;
  const rp = R + .0012, sp = (x, th) => ({ p: V3(x, rp * Math.cos(th), rp * Math.sin(th)), n: V3(0, Math.cos(th), Math.sin(th)) });
  W.add(nm(foglio((u, v) => { const x = -xMax + 2 * xMax * u, th = a0 + (fine(x) - a0) * v; return { ...sp(x, th), uu: x * 8, vv: th * rp * 8 }; }, 90, 140, .0032, mPatta), 'Patta'));
  // cuciture lungo il bordo della patta
  const bordo = (off, n = 200) => Array.from({ length: n + 1 }, (_, i) => { const x = -xMax + .008 + (2 * xMax - .016) * i / n, th = fine(x) - off / rp; const s = sp(x, th); s.p.addScaledVector(s.n, .0032); return s; });
  W.add(stitches(bordo(.007), mCu, .0045));
  for (const s of [1, -1]) { const pts = Array.from({ length: 120 }, (_, i) => { const th = a0 + .2 + (fine(s * (xMax - .007)) - .2 - a0) * i / 119; const q = sp(s * (xMax - .007), th); q.p.addScaledVector(q.n, .0032); return q; }); W.add(stitches(pts, mCu, .0045)); }
  // treccia sul bordo della patta e sui fianchi (foto 5)
  if (tre === 'si') { const c = bordo(.0015, 260).map((s, i, A) => ({ ...s, t: (A[Math.min(i + 1, A.length - 1)].p.clone().sub(A[Math.max(i - 1, 0)].p)).normalize() })); W.add(treccia(c, .0016, .0011, mTr));
    for (const s of [1, -1]) { const pts = Array.from({ length: 160 }, (_, i) => { const th = a0 + .05 + (fine(s * xMax) - .05 - a0) * i / 159; const q = sp(s * (xMax - .0015), th); q.p.addScaledVector(q.n, .0032); return q; });
      W.add(treccia(pts.map((q, i, A) => ({ ...q, t: A[Math.min(i + 1, A.length - 1)].p.clone().sub(A[Math.max(i - 1, 0)].p).normalize() })), .0016, .0011, mTr)); } }
  // cinghie: anello completo sopra la patta, passanti sul retro e fibbia sul davanti in basso
  const xs = [-L * .3, L * .3], wC = .022, rc = R + .0047, aF = 2.35;
  for (const xc of xs) {
    W.add(nm(foglio((u, v) => { const x = xc - wC / 2 + wC * u, th = -PI + 2 * PI * v; return { p: V3(x, rc * Math.cos(th), rc * Math.sin(th)), n: V3(0, Math.cos(th), Math.sin(th)), uu: x * 10, vv: th * rc * 10 }; }, 8, 160, .0028, mCi), 'Cinghie'));
    // codino della cinghia che esce dalla fibbia
    const thF = aF, pF = V3(xc, (rc + .006) * Math.cos(thF), (rc + .006) * Math.sin(thF)), tg = V3(0, -Math.sin(thF), Math.cos(thF));
    W.add(nm(foglio((u, v) => { const x = xc - wC / 2 + .001 + (wC - .002) * u, th = thF - .05 - .35 * v; return { p: V3(x, (rc + .0032) * Math.cos(th), (rc + .0032) * Math.sin(th)), n: V3(0, Math.cos(th), Math.sin(th)) }; }, 6, 40, .0028, mCi), 'Cinghie'));
    const F = fibbia(fT, wC, mFi); F.position.copy(pF); F.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(1, 0, 0), tg, V3(0, Math.cos(thF), Math.sin(thF))));
    if (fT === 'anelli_d') F.rotateZ(PI / 2), F.rotateX(-PI / 2), F.rotateY(PI / 2);
    W.add(F);
    // rivetti della cinghia sulla patta (foto 4 e 7)
    W.add(borchie([.12, -.5].map(th => ({ p: V3(xc, (rc + .0029) * Math.cos(th), (rc + .0029) * Math.sin(th)), n: V3(0, Math.cos(th), Math.sin(th)) })), .0028, metallo(fF === 'plastica' ? 'chrome' : fF, 'Rivetti'), 'Rivetti'));
  }
  // borchie a file lungo il bordo e sopra (foto 5)
  if (bor === 'si') { const pts = [];
    for (let x = -xMax + .014; x <= xMax - .013; x += .019) { if (xs.some(xc => Math.abs(x - xc) < wC / 2 + .007)) continue; const th = fine(x) - .014 / rp; pts.push(sp(x, th)); pts.push(sp(x, .35)); pts.push(sp(x, -.45)); }
    for (const s of [1, -1]) for (let th = a0 + .35; th < fine(s * xMax) - .1; th += .3) pts.push(sp(s * (xMax - .014), th));
    pts.forEach(q => q.p.addScaledVector(q.n, .0032)); W.add(borchie(pts, .0042, mBo)); }
  // montaggio: di traverso sulla forcella/sul parafango (asse lungo la larghezza della moto) o in senso di marcia
  if (o.montaggio !== 'longitudinale') W.rotation.y = PI / 2;
  return G;
}

/* =========================== BORSA LATERALE DA SERBATOIO =========================== */
function buildTankPouch(o) {
  const G = new THREE.Group(), W = new THREE.Group(); G.add(W);
  const L = o.larghezza, Hh = o.altezza, D = o.spessore, rr = .012;
  const cP = o.pelle, tP = o.tipo, cPa = o.pelle_patta === 'come' ? cP : o.pelle_patta, tPa = o.tipo_patta === 'come' ? tP : o.tipo_patta;
  const mC = pelle(cP, tP, 'Corpo', 12), mP = pelle(cPa, tPa, 'Patta', 12), mCi = pelle(o.pelle_cinghia === 'come' ? cPa : o.pelle_cinghia, 'liscia', 'Cinghia', 10), mF = metallo(o.fibbia, 'Fibbia'), mCu = threadMat(o.cuciture, cP);
  // corpo leggermente bombato
  const bg = new RoundedBoxGeometry(L, Hh, D, 8, rr), pa = bg.attributes.position;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); if (z > 0) pa.setZ(i, z + .006 * (1 - Math.pow(Math.abs(x) / (L / 2), 4)) * (1 - Math.pow(Math.abs(y) / (Hh / 2), 4))); }
  bg.computeVertexNormals(); W.add(nm(mesh(bg, mC), 'Corpo'));
  const fronte = (x, y) => D / 2 + .006 * (1 - Math.pow(Math.min(1, Math.abs(x) / (L / 2)), 4)) * (1 - Math.pow(Math.min(1, Math.abs(y) / (Hh / 2)), 4));
  // patta: dal retro sopra il coperchio e giù sul davanti fino a metà, angoli arrotondati in basso
  const lp = Hh * .52, arc = PI / 2 * rr, flat = D - 2 * rr, S = arc + flat + arc + lp, Wp = L + .004, rc = .03, e = .0015;
  const f = (u, v) => { const x = -Wp / 2 + Wp * u; const du = Wp / 2 - Math.abs(x); const vm = du < rc ? S - (rc - Math.sqrt(Math.max(0, rc * rc - (rc - du) ** 2))) : S; const s = v * vm;
    if (s <= arc) { const a = s / rr; return { p: V3(x, Hh / 2 - rr + (rr + e) * Math.sin(a), -D / 2 + rr - (rr + e) * Math.cos(a)), n: V3(0, Math.sin(a), -Math.cos(a)) }; } // la patta abbraccia lo spigolo posteriore
    if (s <= arc + flat) return { p: V3(x, Hh / 2 + e, -D / 2 + rr + (s - arc)), n: V3(0, 1, 0) };
    if (s <= 2 * arc + flat) { const a = (s - arc - flat) / rr; return { p: V3(x, Hh / 2 - rr + (rr + e) * Math.cos(a), D / 2 - rr + (rr + e) * Math.sin(a)), n: V3(0, Math.cos(a), Math.sin(a)) }; }
    const y = Hh / 2 - rr - (s - 2 * arc - flat); return { p: V3(x, y, fronte(x, y) + e), n: V3(0, 0, 1) }; };
  W.add(nm(foglio(f, 60, 90, .0035, mP), 'Patta'));
  // cuciture sul bordo della patta
  const cuc = []; for (let i = 0; i <= 200; i++) { const u = .03 + .94 * i / 200, q = f(u, .985); q.p.addScaledVector(q.n, .0035); cuc.push(q); } W.add(stitches(cuc, mCu, .0045));
  // cinghia centrale verticale con fibbia sul corpo (foto 6)
  const wC = .022, yF = -Hh * .18, yTop = Hh / 2 - rr - lp + .03;
  W.add(nm(foglio((u, v) => { const x = -wC / 2 + wC * u, y = yTop - (yTop - yF + .02) * v; return { p: V3(x, y, fronte(x, y) + .0052), n: V3(0, 0, 1) }; }, 6, 40, .0028, mCi), 'Cinghia'));
  const pas = mesh(new RoundedBoxGeometry(wC + .012, .012, .004, 2, .0015), mCi); pas.position.set(0, yF - .022, fronte(0, yF - .022) + .002); W.add(nm(pas, 'Passante'));
  const Fb = fibbia(o.tipo_fibbia, wC, mF); Fb.position.set(0, yF, fronte(0, yF) + .006); W.add(Fb);
  W.add(borchie([{ p: V3(0, yTop - .006, fronte(0, yTop) + .008), n: V3(0, 0, 1) }], .003, mF, 'Rivetti'));
  // staffe di attacco posteriori
  for (const s of [1, -1]) { const st = mesh(new RoundedBoxGeometry(.022, Hh * .8, .003, 2, .001), mCi); st.position.set(s * L * .28, 0, -D / 2 - .002); W.add(nm(st, 'Cinghie di attacco')); }
  if (o.lato !== 'destro') W.scale.z = -1; // nel modello +Z è il lato destro della moto (scarico): a sinistra la faccia esterna guarda verso -Z
  return G;
}

/* =========================== BORSE LATERALI (rigide e in pelle) =========================== */
/* profili laterali (x avanti, y su; metri) ricalcati dalle foto: lato esterno visto dal fianco destro */
const PROFILI = {
  low_rider: [[.215, .118], [.12, .135], [-.05, .14], [-.18, .136], [-.236, .11], [-.25, .04], [-.244, -.05], [-.222, -.108], [-.17, -.135], [-.02, -.14], [.1, -.118], [.19, -.06], [.226, .02], [.232, .08]],
  sport: [[.23, .13], [.1, .14], [-.08, .14], [-.2, .136], [-.25, .1], [-.262, .02], [-.255, -.07], [-.225, -.135], [-.15, -.15], [0, -.15], [.12, -.135], [.2, -.085], [.24, .0], [.245, .08]],
  touring: [[.25, .13], [.12, .14], [-.1, .14], [-.24, .135], [-.29, .1], [-.3, .0], [-.29, -.09], [-.25, -.14], [-.12, -.155], [.04, -.152], [.16, -.13], [.24, -.07], [.27, .02], [.268, .09]],
  bicolore: [[.2, .12], [.05, .135], [-.12, .13], [-.21, .11], [-.235, .05], [-.225, -.05], [-.175, -.115], [-.06, -.135], [.06, -.125], [.15, -.085], [.205, -.02], [.215, .06]],
  tonda: [[.19, .11], [.06, .125], [-.08, .125], [-.18, .108], [-.23, .06], [-.245, -.01], [-.235, -.085], [-.19, -.13], [-.06, -.14], [.08, -.135], [.17, -.1], [.205, -.03], [.205, .05]],
  forcellone: [[.15, .1], [.05, .11], [-.08, .11], [-.15, .1], [-.165, .06], [-.16, -.02], [-.13, -.085], [-.06, -.1], [.04, -.1], [.12, -.08], [.16, -.03], [.165, .05]]
};
function profilo(nome, sx = 1, sy = 1, n = 240) { const c = new THREE.CatmullRomCurve3(PROFILI[nome].map(p => V3(p[0] * sx, p[1] * sy, 0)), true, 'centripetal'); return c.getSpacedPoints(n).slice(0, n).map(p => new THREE.Vector2(p.x, p.y)); }
function tagliaY(pts, y0, sopra) { // poligono chiuso tagliato da una retta orizzontale
  const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ia = sopra ? a.y >= y0 : a.y <= y0, ib = sopra ? b.y >= y0 : b.y <= y0;
    if (ia) out.push(a.clone()); if (ia !== ib) { const t = (y0 - a.y) / (b.y - a.y); out.push(new THREE.Vector2(a.x + (b.x - a.x) * t, y0)); } } return out; }
const estrudi = (pts, D, bev, mat) => { const sh = new THREE.Shape(pts); const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.001, D - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .9, bevelSegments: 10, curveSegments: 200 }); g.translate(0, 0, bev); return mesh(g, mat); };
const rientra = (pts, k) => { const c = pts.reduce((a, p) => a.add(p), new THREE.Vector2()).multiplyScalar(1 / pts.length); return pts.map(p => c.clone().lerp(p, k)); };

/* finiture rilevate dalle foto dell'autore: 'foto' = come nella foto, ogni voce resta modificabile */
const BORSE_FOTO = {
  bicolore: { pelle: 'nero', tipo: 'liscia', pelle_patta: 'nero', tipo_patta: 'liscia', pelle_nervature: 'tan', tipo_nervature: 'anticata', pelle_cinghie: 'tan', tipo_cinghie: 'anticata', bordino: 'nero', fibbie: 'chrome', cuciture: 'arancio' },
  tonda: { pelle: 'marrone', tipo: 'cuoio', pelle_patta: 'marrone', tipo_patta: 'cuoio', pelle_nervature: 'marrone', tipo_nervature: 'cuoio', pelle_cinghie: 'marrone', tipo_cinghie: 'cuoio', bordino: 'testa', fibbie: 'chrome', cuciture: 'tinta' },
  forcellone: { pelle: 'nero', tipo: 'liscia', pelle_patta: 'nero', tipo_patta: 'liscia', pelle_nervature: 'nero', tipo_nervature: 'liscia', pelle_cinghie: 'nero', tipo_cinghie: 'liscia', bordino: 'nero', fibbie: 'chrome', cuciture: 'grigio' } };
function borsaRigida(o) {
  const RF = { low_rider: ['lucido', 'no'], sport: ['opaco', 'si'], touring: ['lucido', 'si'] }[o.modello] || ['lucido', 'no'];
  o = { ...o, vernice: (!o.vernice || o.vernice === 'foto') ? RF[0] : o.vernice, catarifrangente: (!o.catarifrangente || o.catarifrangente === 'foto') ? RF[1] : o.catarifrangente };
  const B = new THREE.Group(); const sc = o.scala || 1; const P = profilo(o.modello, sc, sc), D = o.profondita;
  const vern = o.finitura === 'paint' ? H.paint(o.colore, o.vernice, 'Scocca') : metal(o.finitura, 'Scocca', o.colore);
  const cop = o.coperchio === 'come' ? vern : (o.coperchio === 'paint' ? H.paint(o.colore_coperchio, o.vernice, 'Coperchio') : metal(o.coperchio, 'Coperchio', o.colore_coperchio));
  const yl = Math.max(...P.map(p => p.y)) - (o.modello === 'touring' ? .075 : .085) * sc;
  B.add(nm(estrudi(rientra(tagliaY(P, yl + .004, false), .985), D, .022, vern), 'Scocca'));
  B.add(nm(estrudi(tagliaY(P, yl - .002, true).map(p => new THREE.Vector2(p.x * 1.012, p.y + .002)), D + .006, .02, cop), 'Coperchio'));
  // giunzione scura tra coperchio e scocca
  const [a, b] = larghezzaA(yl, P, .02); const g1 = mesh(new THREE.CylinderGeometry(.0018, .0018, b - a, 12), SCURO('Giunzione')); g1.rotation.z = PI / 2; g1.position.set((a + b) / 2, yl, D - .004); B.add(nm(g1, 'Giunzione'));
  // nervatura del coperchio (foto 1, 2, 4)
  if (o.modello !== 'sport') { const [c, d] = larghezzaA(yl + .045 * sc, P, .03); const r = new THREE.CapsuleGeometry(.004, d - c, 6, 16); r.rotateZ(PI / 2); r.scale(1, 1, .5); const m = mesh(r, cop); m.position.set((c + d) / 2, yl + .045 * sc, D + .006); B.add(nm(m, 'Coperchio')); }
  // serratura del coperchio sul lato interno-posteriore e catarifrangente
  const xr = Math.min(...P.map(p => p.x));
  const ser = mesh(lathe([[0, 0], [.009, 0], [.0095, .002], [.007, .004], [0, .004]], 40), metal(o.serratura, 'Serratura')); ser.rotation.z = PI / 2; ser.position.set(xr + .004, yl + .02, D * .35); B.add(nm(ser, 'Serratura'));
  if (o.catarifrangente === 'si') { const s2 = roundRect(.16 * sc, .022, .009); const cat = mesh(new THREE.ExtrudeGeometry(s2, { depth: .004, bevelEnabled: true, bevelThickness: .001, bevelSize: .001, bevelSegments: 2 }), H.lens('rossa', 'Catarifrangente'));
    cat.position.set(o.modello === 'touring' ? -.02 : -.1 * sc, o.modello === 'touring' ? yl - .03 * sc : Math.min(...P.map(p => p.y)) + .05 * sc, D - .0006); B.add(nm(cat, 'Catarifrangente'));
    if (o.modello === 'touring') { const cor = mesh(new THREE.ExtrudeGeometry(roundRect(.18 * sc, .034, .012), { depth: .002, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 2 }), SCURO('Cornice')); cor.position.set(-.02, yl - .03 * sc, D - .0012); B.add(nm(cor, 'Cornice')); } }
  // staffe di attacco interne
  const st = mesh(new RoundedBoxGeometry(.2 * sc, .03, .012, 2, .003), metal(o.staffe, 'Staffe')); st.position.set(0, -.02, -.006); B.add(nm(st, 'Staffe'));
  return B;
}

/* cuoio anticato "brush-off": ogni pannello scurisce verso i propri bordi come nella tintura a tampone (foto 5) */
function brunisci(G) { G.updateMatrixWorld(true); G.traverse(m => { if (!m.isMesh || m.isInstancedMesh || !m.material?.userData?.brunita) return;
  const g = m.geometry; g.computeBoundingBox(); const bb = g.boundingBox, sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  const ax = [0, 1, 2].sort((a, b) => sz.getComponent(b) - sz.getComponent(a)).slice(0, 2); const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { let d = 0; for (const a of ax) d = Math.max(d, Math.abs(pos.getComponent(i, a) - c.getComponent(a)) / (sz.getComponent(a) / 2 + 1e-6));
    const n = Math.sin(pos.getX(i) * 91 + pos.getY(i) * 57 + pos.getZ(i) * 33) * .04, k = THREE.MathUtils.smoothstep(d + n, .5, 1.02), v = 1 - .84 * k; col[i * 3] = v; col[i * 3 + 1] = v * (1 - .06 * k); col[i * 3 + 2] = v * (1 - .1 * k); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!m.material.vertexColors) { m.material = m.material.clone(); m.material.vertexColors = true; } }); return G; }
function borsaPelle(o) {
  const B = new THREE.Group(); const sc = o.scala || 1, mod = o.modello; const P = profilo(mod, sc, sc), D = o.profondita, bev = .016;
  const F = BORSE_FOTO[mod] || BORSE_FOTO.tonda, q = (k, cm) => { const v = o[k]; return (v == null || v === 'foto') ? F[k] : v === 'come' ? cm : v; };
  const cC = q('pelle'), tC = q('tipo'), cF = q('pelle_patta', cC), tF = q('tipo_patta', tC), cS = q('pelle_cinghie', cF), cN = q('pelle_nervature', cF), cB = q('bordino', cC);
  const mC = pelle(cC, tC, 'Corpo', 9), mF = pelle(cF, tF, 'Patta', 9), mS = pelle(cS, q('tipo_cinghie', tF), 'Cinghie', 9);
  const mFi = metallo(q('fibbie'), 'Fibbie'), mCu = threadMat(q('cuciture'), cC), mN = pelle(cN, q('tipo_nervature', tF), 'Nervature', 9), mB = pelle(cB, 'liscia', 'Bordino', 9);
  B.add(nm(estrudi(P, D, bev, mC), 'Corpo'));
  // bordino (cordoncino) lungo il profilo su entrambe le facce, come nelle foto
  for (const z of [.0015, D - .0015]) { const cu = new THREE.CatmullRomCurve3(rientra(P, .995).map(p => V3(p.x, p.y, z)), true, 'centripetal'); B.add(nm(mesh(new THREE.TubeGeometry(cu, 400, .0042, 10, true), mB), 'Bordino')); }
  // cuciture e pannello inciso sulla faccia esterna (foto 6)
  const ins = rientra(P, .9); const cuc = ins.map(p => ({ p: V3(p.x, p.y, D + .0004), n: V3(0, 0, 1) })); cuc.push(cuc[0]); B.add(stitches(cuc, mCu, .005));
  // contorno reale del corpo: l'estrusione con smusso allarga il profilo di 0,9 × smusso
  const PE = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length]; const t = new THREE.Vector2(c.x - a.x, c.y - a.y).normalize(); return new THREE.Vector2(p.x + t.y * bev * .9, p.y - t.x * bev * .9); });
  const larghezzaA_E = (y, _P, m) => larghezzaA(y, PE, m);
  // patta: dal lato interno sopra il coperchio e giù sulla faccia esterna fino alla quota yF, con angoli arrotondati
  const yTop = Math.max(...PE.map(p => p.y)), Hh = yTop - Math.min(...PE.map(p => p.y)), yF = yTop - Hh * (mod === 'tonda' ? .62 : mod === 'bicolore' ? .5 : .55);
  const rr = bev, e = .0018, arc = PI / 2 * rr, flat = D - 2 * rr, lp = yTop - rr - yF, S = flat + arc + lp, rc = .035;
  const topE = x => { let m = -1e9; for (let i = 0; i < PE.length; i++) { const a = PE[i], b = PE[(i + 1) % PE.length]; if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) m = Math.max(m, a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x)); } return m; };
  let [XA, XB] = larghezzaA(yF + .01, PE, -.002); while (topE(XA) - rr < yF + .03 && XA < XB) XA += .002; while (topE(XB) - rr < yF + .03 && XB > XA) XB -= .002;
  const f = (u, v) => { const s = v * S; const x0 = XA + (XB - XA) * u; let x = x0, y, z, n; const yt = topE(x) + e, dy = yt - (yTop + e);
    if (s <= flat) { y = yt; z = rr + s; n = V3(0, 1, 0); }
    else if (s <= flat + arc) { const a = (s - flat) / rr; y = yTop - rr + (rr + e) * Math.cos(a) + dy; z = D - rr + (rr + e) * Math.sin(a); n = V3(0, Math.cos(a), Math.sin(a)); }
    else { const t = (s - flat - arc) / lp, yc = yt - e - rr; y = yc + (yF - yc) * t; z = D + e; n = V3(0, 0, 1);
      const dyb = y - yF; if (dyb < rc) { const k = rc - Math.sqrt(Math.max(0, rc * rc - (rc - dyb) ** 2)); x = XA + k + (XB - XA - 2 * k) * u; } } // angoli tondi in basso
    return { p: V3(x, y, z), n }; };
  B.add(nm(foglio(f, 60, 120, .004, mF), 'Patta'));
  const bordo = []; for (let i = 0; i <= 160; i++) { const q = f(.02 + .96 * i / 160, .992); q.p.addScaledVector(q.n, .004); bordo.push(q); } B.add(stitches(bordo, mCu, .0045));
  // nervature in rilievo sulla patta (foto 5): tre fasce bicolore in senso di marcia
  if (mod === 'bicolore') { const topY = x => { let m = -1e9; for (let i = 0; i < PE.length; i++) { const a = PE[i], b = PE[(i + 1) % PE.length]; if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) m = Math.max(m, a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x)); } return m; };
    const x0 = XA + .006, x1 = XB - .006;
    for (const k of [-1, 0, 1]) { const z0 = D / 2 + k * D * .3, w = D * .22;
      const fr = (u, v) => { const x = x0 + (x1 - x0) * u, h = .002, y = topY(x) + e + .0045, y2 = topY(x + h) + e + .0045; const n = V3(-(y2 - y), h, 0).normalize(); const bomb = Math.sin(PI * v) * .0025; return { p: V3(x, y + bomb, z0 - w / 2 + w * v), n }; };
      B.add(nm(foglio(fr, 140, 10, .004, mN), 'Nervature'));
      for (const v of [0, 1]) { const pts = []; for (let i = 0; i <= 140; i++) { const q2 = fr(i / 140, v); pts.push(q2.p.addScaledVector(q2.n, .002)); } B.add(nm(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 280, .0026, 10, false), mB), 'Bordino')); }
      const cs = []; for (let i = 0; i <= 140; i++) for (const v of [.14]) { const q2 = fr(.01 + .98 * i / 140, v); q2.p.addScaledVector(q2.n, .0045); cs.push(q2); } B.add(stitches(cs, mCu, .0045)); } }
  // cinghie con fibbie sulla patta
  const nC = mod === 'bicolore' ? 1 : 2, wC = .024;
  for (let k = 0; k < nC; k++) { const [xa, xb] = larghezzaA_E(yF + .02, P, .03); const xc = nC === 1 ? xa + (xb - xa) * .25 : xa + (xb - xa) * (k ? .72 : .28);
    const y1 = yTop - rr - .02, y2 = yF - .05;
    B.add(nm(foglio((u, v) => { const t = Math.max(0, (v - .9) / .1), half = wC / 2 * Math.sqrt(Math.max(0, 1 - t * t)); return { p: V3(xc + (2 * u - 1) * Math.max(half, .0008), y1 - (y1 - y2 - wC * .5 * 0) * v, D + e + .004), n: V3(0, 0, 1) }; }, 10, 60, .003, mS), 'Cinghie'));
    B.add(nm(foglio((u, v) => ({ p: V3(xc - wC / 2 + wC * u, yF - .045 + .05 * v, D + .0006), n: V3(0, 0, 1) }), 6, 10, .003, mS), 'Cinghie'));
    B.add(borchie([{ p: V3(xc, yF - .038, D + .004), n: V3(0, 0, 1) }], .0028, mFi, 'Rivetti'));
    const Fb = fibbia('fibbia', wC, mFi); Fb.position.set(xc, yF - .012, D + .011); B.add(Fb);
    if (mod === 'tonda') { const co = mesh(lathe([[0, .0032], [.0055, .0032], [.0072, .0026], [.0088, .0016], [.0094, .0004], [.0094, 0], [0, 0]], 64), mFi); co.rotation.x = PI / 2; co.position.set(xc, y1 - .01, D + e + .007); B.add(nm(co, 'Concho'));
      const vi = mesh(new THREE.CylinderGeometry(.0018, .0018, .001, 20), mFi); vi.rotation.x = PI / 2; vi.position.set(xc, y1 - .01, D + e + .0105); B.add(nm(vi, 'Concho')); }
    else B.add(borchie([{ p: V3(xc, y1 - .01, D + e + .007), n: V3(0, 0, 1) }], .003, mFi, 'Rivetti'));
    const pas = mesh(new RoundedBoxGeometry(wC + .01, .012, .004, 2, .0015), mS); pas.position.set(xc, y2 + .006, D + .003); B.add(nm(pas, 'Passanti')); }
  return brunisci(B);
}
function buildSaddlebags(o) {
  const G = new THREE.Group(); const one = o.__pelle ? borsaPelle : borsaRigida;
  for (const lato of (o.lati === 'entrambi' ? ['destro', 'sinistro'] : [o.lati])) { const b = one(o); b.position.z = o.distanza; const S = new THREE.Group(); S.add(b); if (lato === 'sinistro') S.scale.z = -1; G.add(S); }
  return G;
}
/* =========================== REGISTRAZIONE =========================== */
registerPro('cassetta_attrezzi', { n: 'Cassetta attrezzi a goccia', cat: 'Borse', type: 'bags', b: 'Ricalcata dalle foto dell\'autore', p: 1333, build: buildToolbox,
  opts: [sel('modello', 'Modello', [['nervata', 'Nervata con serratura (foto 1)'], ['liscia', 'Liscia con solchi e serratura (foto 2 e 3)']], 'nervata'),
    sel('guscio', 'Guscio', FIN_METAL, 'chrome'), col('colore', 'Colore (se verniciato)', '#1d3b6e'), sel('nervature', 'Nervature e solchi', FIN_COME(), 'come'),
    sel('serratura', 'Serratura e linguetta', FIN_METAL, 'chrome'), sel('fissaggio', 'Fissaggio', [['perno', 'Perno con distanziale (foto 1)'], ['piastra', 'Piastra con fori (foto 2)']], 'perno'),
    sel('staffa', 'Staffa / distanziale', FIN_METAL, 'chrome'), sel('bulloneria', 'Bulloneria', FIN_METAL, 'inox'), sel('lato', 'Lato', [['sinistro', 'Sinistro'], ['destro', 'Destro']], 'sinistro')] });
registerPro('rotolo_attrezzi', { n: 'Rotolo porta attrezzi in pelle', cat: 'Borse', type: 'bags', b: 'Ricalcato dalle foto dell\'autore', p: 1333, build: buildToolRoll,
  opts: [sel('modello', 'Modello', Object.entries(ROTOLI).map(([k, v]) => [k, v.n]), 'classico'),
    sel('pelle', 'Corpo: colore', [['foto', 'Come in foto'], ...LEATHER_COL], 'foto'), sel('tipo', 'Corpo: pelle', [['foto', 'Come in foto'], ...LEATHER_TYPE], 'foto'),
    sel('pelle_patta', 'Patta: colore', PELLE_COME(), 'come'), sel('tipo_patta', 'Patta: pelle', TIPO_COME(), 'come'),
    sel('pelle_cinghie', 'Cinghie: colore', PELLE_COME(), 'come'), sel('tipo_cinghie', 'Cinghie: pelle', TIPO_COME(), 'come'),
    sel('fibbie', 'Chiusura', [['foto', 'Come in foto'], ['anelli_d', 'Doppi anelli a D'], ['sgancio', 'Sgancio rapido'], ['fibbia', 'Fibbia con ardiglione']], 'foto'),
    sel('finitura_fibbie', 'Fibbie: finitura', [['foto', 'Come in foto'], ...FIN_FIBBIE], 'foto'), sel('borchie', 'Borchie', [['foto', 'Come in foto'], ...YN], 'foto'),
    sel('finitura_borchie', 'Borchie: finitura', FIN_METAL, 'chrome'), sel('treccia', 'Treccia sui bordi', [['foto', 'Come in foto'], ...YN], 'foto'),
    sel('colore_treccia', 'Treccia: colore', [['come', 'Automatico'], ...LEATHER_COL], 'come'), sel('cuciture', 'Cuciture', [['foto', 'Come in foto'], ...THREAD_COL], 'foto'),
    sel('punta', 'Bordo patta', [['foto', 'Come in foto'], ['si', 'A punta'], ['no', 'Dritto']], 'foto'),
    num('lunghezza', 'Lunghezza', .2, .34, .01, .26, 'm'), num('diametro', 'Diametro', .08, .14, .005, .11, 'm'),
    sel('montaggio', 'Montaggio', [['traverso', 'Di traverso (forcella, manubrio, parafango)'], ['longitudinale', 'In senso di marcia (telaio, sissy bar)']], 'traverso')] });
registerPro('borsa_serbatoio', { n: 'Borsa laterale da serbatoio / telaio', cat: 'Borse', type: 'bags', b: 'Ricalcata dalle foto dell\'autore', p: 1333, build: buildTankPouch,
  opts: [sel('pelle', 'Corpo: colore', LEATHER_COL, 'rosso'), sel('tipo', 'Corpo: pelle', LEATHER_TYPE, 'liscia'), sel('pelle_patta', 'Patta: colore', PELLE_COME(), 'nero'), sel('tipo_patta', 'Patta: pelle', TIPO_COME(), 'come'),
    sel('pelle_cinghia', 'Cinghia: colore', PELLE_COME('Come la patta'), 'come'), sel('tipo_fibbia', 'Fibbia', [['fibbia', 'Fibbia con ardiglione'], ['anelli_d', 'Doppi anelli a D'], ['sgancio', 'Sgancio rapido']], 'fibbia'),
    sel('fibbia', 'Fibbia: finitura', FIN_FIBBIE, 'brass'), sel('cuciture', 'Cuciture', THREAD_COL, 'tinta'),
    num('larghezza', 'Larghezza', .12, .22, .01, .16, 'm'), num('altezza', 'Altezza', .14, .26, .01, .2, 'm'), num('spessore', 'Spessore', .03, .08, .005, .05, 'm'),
    sel('lato', 'Lato', [['sinistro', 'Sinistro'], ['destro', 'Destro']], 'sinistro')] });
registerPro('borse_rigide', { n: 'Borse laterali rigide', cat: 'Borse', type: 'bags', b: 'Ricalcate dalle foto dell\'autore', p: 1333, build: buildSaddlebags,
  opts: [sel('modello', 'Modello', [['low_rider', 'Bombata con coperchio nervato (foto 1 e 2)'], ['sport', 'Sportiva con catarifrangente (foto 3)'], ['touring', 'Touring con coperchio e catarifrangente (foto 4)']], 'low_rider'),
    sel('finitura', 'Scocca', [...FIN_METAL], 'paint'), col('colore', 'Scocca: colore', '#0e0e10'), sel('vernice', 'Tipo di vernice', FOTO_(PAINT_TYPE), 'foto'),
    sel('coperchio', 'Coperchio', [['come', 'Come la scocca'], ...FIN_METAL], 'come'), col('colore_coperchio', 'Coperchio: colore', '#0e0e10'),
    sel('serratura', 'Serratura', FIN_METAL, 'chrome'), sel('catarifrangente', 'Catarifrangente rosso', FOTO_(YN), 'foto'), sel('staffe', 'Staffe', FIN_METAL, 'satin'),
    num('profondita', 'Profondità', .12, .22, .01, .16, 'm'), num('scala', 'Grandezza', .8, 1.2, .05, 1, '×'), num('distanza', 'Distanza dal centro moto', .14, .3, .01, .2, 'm'),
    sel('lati', 'Lati', [['entrambi', 'Coppia (destra e sinistra)'], ['sinistro', 'Solo sinistra'], ['destro', 'Solo destra']], 'entrambi')] });
registerPro('borse_pelle', { n: 'Borse laterali in pelle', cat: 'Borse', type: 'bags', b: 'Ricalcate dalle foto dell\'autore', p: 1333, build: o => buildSaddlebags({ ...o, __pelle: true }),
  opts: [sel('modello', 'Modello', [['bicolore', 'Bicolore con patta nervata (foto 5)'], ['tonda', 'Patta tonda con due fibbie (foto 6)'], ['forcellone', 'Da forcellone con due fibbie (foto 7)']], 'tonda'),
    sel('pelle', 'Corpo: colore', FOTO_(LEATHER_COL), 'foto'), sel('tipo', 'Corpo: pelle o cuoio', FOTO_(LEATHER_TYPE), 'foto'),
    sel('pelle_patta', 'Patta: colore', FOTO_(PELLE_COME()), 'foto'), sel('tipo_patta', 'Patta: pelle o cuoio', FOTO_(TIPO_COME()), 'foto'),
    sel('pelle_nervature', 'Nervature: colore (foto 5)', FOTO_(PELLE_COME('Come la patta')), 'foto'), sel('tipo_nervature', 'Nervature: pelle o cuoio', FOTO_(TIPO_COME('Come la patta')), 'foto'), sel('pelle_cinghie', 'Cinghie: colore', FOTO_(PELLE_COME('Come la patta')), 'foto'),
    sel('tipo_cinghie', 'Cinghie: pelle o cuoio', FOTO_(TIPO_COME('Come la patta')), 'foto'), sel('bordino', 'Bordino: colore', FOTO_(PELLE_COME()), 'foto'),
    sel('fibbie', 'Fibbie e concho: finitura', FOTO_(FIN_FIBBIE), 'foto'), sel('cuciture', 'Cuciture', FOTO_(THREAD_COL), 'foto'),
    num('profondita', 'Profondità', .1, .2, .01, .14, 'm'), num('scala', 'Grandezza', .8, 1.2, .05, 1, '×'), num('distanza', 'Distanza dal centro moto', .14, .3, .01, .2, 'm'),
    sel('lati', 'Lati', [['entrambi', 'Coppia (destra e sinistra)'], ['sinistro', 'Solo sinistra'], ['destro', 'Solo destra']], 'entrambi')] });
export const PRO6_IDS = ['cassetta_attrezzi', 'rotolo_attrezzi', 'borsa_serbatoio', 'borse_rigide', 'borse_pelle'];
