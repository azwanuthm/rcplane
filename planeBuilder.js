// Pembina Model 3D Parametrik Pesawat RC (Monoplane / Biplane, Struktur Hibrid, X-Ray, CG/NP & Aliran)
import * as THREE from 'three';
import { generateAirfoil2D, getLocalChordMm, getLocalDihedralMm } from './aeroStructMath.js';

export function clearGroup(group) {
  while (group.children.length > 0) {
    const obj = group.children[0];
    group.remove(obj);
    obj.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
  }
}

// Warna peta beban angkat (Biru lembut -> Hijau -> Kuning -> Merah jika hampir stall)
function liftColor(ratio) {
  const c = new THREE.Color();
  if (ratio < 0.5) c.setRGB(0.15 + ratio * 0.4, 0.45 + ratio * 0.6, 0.88 - ratio * 0.4);
  else if (ratio < 0.85) c.setRGB(0.35 + (ratio - 0.5) * 1.8, 0.75 - (ratio - 0.5) * 0.4, 0.45 - (ratio - 0.5) * 0.9);
  else c.setRGB(0.92, 0.25, 0.22);
  return c;
}

// Bina jejaring sayap lofted 3D (kiri & kanan) dengan profil aerofoil tepat
function buildWingMesh(p, analysis, yOffsetMm, xShiftMm, xray, showColorMap) {
  const halfSpan = p.spanMm / 2;
  const nSpan = 16;
  const nProf = 36; // jumlah titik gelung
  const profTemplate = generateAirfoil2D(1.0, p.airfoilType, 18);
  const loopLen = profTemplate.length;

  const group = new THREE.Group();

  for (const side of [1, -1]) {
    const positions = [];
    const colors = [];
    const indices = [];

    for (let i = 0; i <= nSpan; i++) {
      const u = i / nSpan;
      const z = side * u * halfSpan;
      const chord = getLocalChordMm(u, p);
      const dy = getLocalDihedralMm(u, p);
      // Anggaran nisbah Cl tempatan untuk peta warna
      const stIdx = Math.min(analysis.stations.length - 1, Math.round(u * (analysis.stations.length - 1)));
      const clLoc = analysis.stations[stIdx]?.clLocal || 0;
      const clRatio = Math.min(1.0, Math.max(0.05, clLoc / Math.max(analysis.airfoil.clMax, 0.8)));
      const col = showColorMap ? liftColor(clRatio) : new THREE.Color(analysis.skin.colorHex);

      for (let j = 0; j < loopLen; j++) {
        const vx = xShiftMm + profTemplate[j].x * chord;
        const vy = yOffsetMm + dy + profTemplate[j].y * chord;
        positions.push(vx, vy, z);
        colors.push(col.r, col.g, col.b);
      }
    }

    for (let i = 0; i < nSpan; i++) {
      for (let j = 0; j < loopLen; j++) {
        const jNext = (j + 1) % loopLen;
        const a = i * loopLen + j;
        const b = (i + 1) * loopLen + j;
        const c = (i + 1) * loopLen + jNext;
        const d = i * loopLen + jNext;
        if (side === 1) {
          indices.push(a, d, b, b, d, c);
        } else {
          indices.push(a, b, d, b, c, d);
        }
      }
    }

    // Penutup hujung sayap (Wingtip cap)
    const tipBase = nSpan * loopLen;
    const tipCenterIdx = positions.length / 3;
    const tipChord = getLocalChordMm(1.0, p);
    const tipDy = getLocalDihedralMm(1.0, p);
    positions.push(xShiftMm + tipChord * 0.45, yOffsetMm + tipDy + tipChord * 0.03, side * halfSpan);
    const tipCol = showColorMap ? liftColor(0.15) : new THREE.Color(analysis.skin.colorHex);
    colors.push(tipCol.r, tipCol.g, tipCol.b);
    for (let j = 0; j < loopLen; j++) {
      const jNext = (j + 1) % loopLen;
      if (side === 1) indices.push(tipCenterIdx, tipBase + j, tipBase + jNext);
      else indices.push(tipCenterIdx, tipBase + jNext, tipBase + j);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.06,
      transparent: xray,
      opacity: xray ? 0.32 : 0.96,
      depthWrite: !xray,
      side: THREE.DoubleSide
    });
    group.add(new THREE.Mesh(geom, mat));

    // Garis engsel aileron (hijau halus di permukaan atas)
    const aileronPts = [
      new THREE.Vector3(xShiftMm + getLocalChordMm(0.45, p) * 0.76, yOffsetMm + getLocalDihedralMm(0.45, p) + getLocalChordMm(0.45, p) * 0.045, side * halfSpan * 0.45),
      new THREE.Vector3(xShiftMm + getLocalChordMm(0.95, p) * 0.76, yOffsetMm + getLocalDihedralMm(0.95, p) + getLocalChordMm(0.95, p) * 0.045, side * halfSpan * 0.95)
    ];
    const ailGeo = new THREE.BufferGeometry().setFromPoints(aileronPts);
    group.add(new THREE.Line(ailGeo, new THREE.LineBasicMaterial({ color: 0x16a34a })));
  }

  return group;
}

// Bina Struktur Dalaman Sayap (Rasuk Utama + Ribs)
function buildWingInternals(p, analysis, yOffsetMm, xShiftMm) {
  const grp = new THREE.Group();
  const spar = analysis.spar;
  const halfSpan = p.spanMm / 2;
  const sparLen = p.spanMm * 0.94;
  const sparX = xShiftMm + p.rootChordMm * 0.30;
  const sparY = yOffsetMm + p.rootChordMm * analysis.airfoil.thicknessRatio * 0.42;

  // Bahan Rasuk (Aluminium berkilat / Karbon gelap / Kayu / Foam)
  const isAlu = spar.id.startsWith('alu');
  const sparMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spar.colorHex),
    metalness: isAlu ? 0.85 : (spar.id.startsWith('carbon') ? 0.25 : 0.05),
    roughness: isAlu ? 0.22 : 0.55
  });

  // Bina 2 separuh rasuk mengikut sudut dihedral
  const dihRad = (p.dihedralDeg * Math.PI) / 180;
  for (const side of [1, -1]) {
    const segLen = (sparLen / 2) / Math.cos(dihRad);
    let sparGeo;
    if (spar.shape === 'tube') {
      sparGeo = new THREE.CylinderGeometry(spar.heightMm / 2, spar.heightMm / 2, segLen, 14);
      sparGeo.rotateX(Math.PI / 2);
    } else {
      sparGeo = new THREE.BoxGeometry(spar.widthMm, spar.heightMm, segLen);
    }
    const mesh = new THREE.Mesh(sparGeo, sparMat);
    mesh.position.set(sparX, sparY + Math.tan(dihRad) * (sparLen / 4), side * (sparLen / 4));
    mesh.rotation.x = side === 1 ? -dihRad : dihRad;
    grp.add(mesh);
  }

  // Ribs dalaman sepanjang rentang
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7, side: THREE.DoubleSide });
  for (let r = 0; r <= p.numRibsPerSide; r++) {
    const u = (r / p.numRibsPerSide) * 0.92;
    const chord = getLocalChordMm(u, p);
    const dy = getLocalDihedralMm(u, p);
    const pts2D = generateAirfoil2D(chord * 0.96, p.airfoilType, 14);
    const shape = new THREE.Shape();
    pts2D.forEach((pt, idx) => {
      if (idx === 0) shape.moveTo(pt.x, pt.y);
      else shape.lineTo(pt.x, pt.y);
    });
    const ribGeo = new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false });
    const sides = r === 0 ? [0] : [1, -1];
    for (const side of sides) {
      const ribMesh = new THREE.Mesh(ribGeo, ribMat);
      ribMesh.position.set(xShiftMm + chord * 0.02, yOffsetMm + dy, side * u * halfSpan - 2);
      grp.add(ribMesh);
    }
  }

  return grp;
}

export function buildRCPlane3D(viewer, analysis, options = {}) {
  const { xray = false } = options;
  const p = analysis.p;
  const g = analysis.geom;

  clearGroup(viewer.planeGroup);
  clearGroup(viewer.internalGroup);
  clearGroup(viewer.markersGroup);
  clearGroup(viewer.flowGroup);

  // Pusat koordinat 3D: X = 0 di tengah fiuslaj supaya putaran kamera seimbang
  const xOrigin = -p.fuselageLenMm * 0.42;
  const toX = (fromNoseMm) => xOrigin + fromNoseMm;

  const fW = p.fuselageWidthMm;
  const fH = p.fuselageHeightMm;
  const fL = p.fuselageLenMm;

  // --- 1. FIUSLAJ KOTAK FOAMBOARD (Muncung rata + ruang elektronik + ekor tirus) ---
  const fuseColor = p.configType === 'biplane' ? 0x881337 : 0x334155; // Merah gelap gaya biplane bengkel atau slate profesional
  const fuseMat = new THREE.MeshStandardMaterial({
    color: fuseColor,
    roughness: 0.55,
    metalness: 0.05,
    transparent: xray,
    opacity: xray ? 0.25 : 0.95,
    depthWrite: !xray
  });

  // Bahagian hadapan kotak (0 hingga 48% fiuslaj)
  const frontLen = fL * 0.48;
  const frontBox = new THREE.Mesh(new THREE.BoxGeometry(frontLen, fH, fW), fuseMat);
  frontBox.position.set(toX(frontLen / 2), 0, 0);
  viewer.planeGroup.add(frontBox);

  // Bahagian belakang tirus (48% hingga 100% fiuslaj)
  const rearLen = fL * 0.52;
  const rearGeo = new THREE.BufferGeometry();
  const x0 = toX(frontLen);
  const x1 = toX(fL);
  const w0 = fW / 2, h0 = fH / 2;
  const w1 = fW * 0.16, h1 = fH * 0.22;
  const v = [
    x0,  h0,  w0,   x0,  h0, -w0,   x0, -h0, -w0,   x0, -h0,  w0, // depan
    x1,  h1,  w1,   x1,  h1, -w1,   x1, -h1, -w1,   x1, -h1,  w1  // ekor
  ];
  const idx = [
    0,4,5, 0,5,1, // atas
    3,2,6, 3,6,7, // bawah
    0,3,7, 0,7,4, // kanan
    1,5,6, 1,6,2, // kiri
    4,7,6, 4,6,5  // tutup ekor
  ];
  rearGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  rearGeo.setIndex(idx);
  rearGeo.computeVertexNormals();
  viewer.planeGroup.add(new THREE.Mesh(rearGeo, fuseMat));

  // Firewall papan lapis di muncung
  const fwMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
  const firewall = new THREE.Mesh(new THREE.BoxGeometry(6, fH * 0.94, fW * 0.94), fwMat);
  firewall.position.set(toX(3), 0, 0);
  viewer.internalGroup.add(firewall);

  // Roda Pendaratan Ringkas di bawah hadapan
  const gearMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  for (const side of [1, -1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 72, 8), gearMat);
    leg.position.set(toX(fL * 0.20), -fH / 2 - 28, side * (fW * 0.55));
    leg.rotation.x = side * 0.38;
    viewer.planeGroup.add(leg);

    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 9, 18), tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(toX(fL * 0.20), -fH / 2 - 58, side * (fW * 0.85));
    viewer.planeGroup.add(wheel);
  }

  // --- 2. SAYAP UTAMA (+ SAYAP ATAS & N-STRUTS JIKA BIPLANE) ---
  const wingX = toX(g.wingLE_Mm);
  let mainWingY = fH / 2 + 2;
  if (p.configType === 'mid_wing') mainWingY = 0;
  else if (p.configType === 'low_wing' || p.configType === 'biplane') mainWingY = -fH / 2 + 6;

  viewer.planeGroup.add(buildWingMesh(p, analysis, mainWingY, wingX, xray, p.showColorMap));
  viewer.internalGroup.add(buildWingInternals(p, analysis, mainWingY, wingX));

  if (g.isBiplane) {
    const upperWingY = mainWingY + p.biplaneGapMm;
    const upperWingX = wingX + p.biplaneStaggerMm;
    viewer.planeGroup.add(buildWingMesh(p, analysis, upperWingY, upperWingX, xray, p.showColorMap));
    viewer.internalGroup.add(buildWingInternals(p, analysis, upperWingY, upperWingX));

    // Cabane struts (tengah ke fiuslaj) & N-Struts di luar (seperti foto bengkel!)
    const strutMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.65 });
    const nSpanPos = (p.spanMm / 2) * 0.72;
    const dySpan = getLocalDihedralMm(0.72, p);
    for (const side of [1, -1]) {
      const zPos = side * nSpanPos;
      const p1 = new THREE.Vector3(wingX + p.rootChordMm * 0.25, mainWingY + dySpan + 4, zPos);
      const p2 = new THREE.Vector3(upperWingX + p.rootChordMm * 0.25, upperWingY + dySpan + 4, zPos);
      const p3 = new THREE.Vector3(wingX + p.rootChordMm * 0.72, mainWingY + dySpan + 4, zPos);
      const p4 = new THREE.Vector3(upperWingX + p.rootChordMm * 0.72, upperWingY + dySpan + 4, zPos);
      // 3 batang membentuk 'N'
      for (const [a, b] of [[p1, p2], [p3, p4], [p3, p2]]) {
        const len = a.distanceTo(b);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, len, 8), strutMat);
        cyl.position.copy(a).add(b).multiplyScalar(0.5);
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        viewer.planeGroup.add(cyl);
      }
      // Cabane strut tengah
      const cA = new THREE.Vector3(wingX + p.rootChordMm * 0.35, fH / 2 - 2, side * (fW * 0.38));
      const cB = new THREE.Vector3(upperWingX + p.rootChordMm * 0.35, upperWingY + 4, side * (fW * 0.38));
      const cLen = cA.distanceTo(cB);
      const cMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, cLen, 8), strutMat);
      cMesh.position.copy(cA).add(cB).multiplyScalar(0.5);
      cMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cB.clone().sub(cA).normalize());
      viewer.planeGroup.add(cMesh);
    }
  }

  // --- 3. EKOR MELINTANG (H-TAIL) & TEGAK (V-TAIL) ---
  const tailMat = new THREE.MeshStandardMaterial({
    color: p.configType === 'biplane' ? 0x9f1239 : 0x475569,
    roughness: 0.5,
    transparent: xray,
    opacity: xray ? 0.45 : 0.96
  });
  const htail = new THREE.Mesh(new THREE.BoxGeometry(p.htailChordMm, 6, p.htailSpanMm), tailMat);
  htail.position.set(toX(g.htailLE_Mm + p.htailChordMm / 2), h1 + 2, 0);
  viewer.planeGroup.add(htail);

  // V-Tail (trapezoid ringan)
  const vShape = new THREE.Shape();
  vShape.moveTo(0, 0);
  vShape.lineTo(p.vtailChordMm, 0);
  vShape.lineTo(p.vtailChordMm, p.vtailHeightMm * 0.85);
  vShape.lineTo(p.vtailChordMm * 0.35, p.vtailHeightMm);
  vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, { depth: 6, bevelEnabled: false });
  const vtail = new THREE.Mesh(vGeo, tailMat);
  vtail.position.set(toX(g.vtailLE_Mm), h1 + 2, -3);
  viewer.planeGroup.add(vtail);

  // --- 4. MOTOR, PROPELLER (BERPUTAR) & BATERI LIPO (BOLEH DIGERAKKAN!) ---
  const motorMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.25 });
  const motorMesh = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 28, 20), motorMat);
  motorMesh.rotation.z = Math.PI / 2;
  motorMesh.position.set(toX(-14), 0, 0);
  viewer.planeGroup.add(motorMesh);

  // Propeller Group (disimpan untuk animasi putaran)
  const propGroup = new THREE.Group();
  propGroup.position.set(toX(-32), 0, 0);
  const propDiamMm = analysis.prop.diamIn * 25.4;
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.1 });
  const bladeGeo = new THREE.BoxGeometry(4, propDiamMm, 18);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  propGroup.add(blade);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(9, 18, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.2 }));
  spinner.rotation.z = Math.PI / 2;
  spinner.position.set(-10, 0, 0);
  propGroup.add(spinner);
  viewer.planeGroup.add(propGroup);

  // Bateri LiPo di dalam fiuslaj (bergerak mengikut slider batteryPosFrac!)
  const batt = analysis.batt;
  const battMesh = new THREE.Mesh(
    new THREE.BoxGeometry(batt.lenMm, batt.hMm, batt.widMm),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.1 })
  );
  battMesh.position.set(toX(g.battX_Mm), -fH * 0.12, 0);
  viewer.internalGroup.add(battMesh);

  // ESC
  const escMesh = new THREE.Mesh(
    new THREE.BoxGeometry(42, 10, 22),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  escMesh.position.set(toX(Math.max(40, g.battX_Mm - 55)), -fH * 0.26, 0);
  viewer.internalGroup.add(escMesh);

  // --- 5. PENANDA VISUAL CG (OREN) & NP (BIRU SIAN) ---
  const cgWorld = new THREE.Vector3(toX(analysis.mass.cgFromNoseMm), mainWingY + (g.isBiplane ? p.biplaneGapMm * 0.5 : 18), 0);
  const npWorld = new THREE.Vector3(toX(analysis.aero.npFromNoseMm), mainWingY + (g.isBiplane ? p.biplaneGapMm * 0.5 : 18), 0);

  const cgSphere = new THREE.Mesh(
    new THREE.SphereGeometry(11, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.35 })
  );
  cgSphere.position.copy(cgWorld);
  viewer.markersGroup.add(cgSphere);

  const npSphere = new THREE.Mesh(
    new THREE.SphereGeometry(10, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0e7490, emissiveIntensity: 0.35 })
  );
  npSphere.position.copy(npWorld);
  viewer.markersGroup.add(npSphere);

  // Garisan panduan tegak CG & NP ke satah grid
  const addDropLine = (pos, color) => {
    const pts = [pos.clone(), new THREE.Vector3(pos.x, -108, pos.z)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    viewer.markersGroup.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color })));
  };
  addDropLine(cgWorld, 0xf97316);
  addDropLine(npWorld, 0x06b6d4);

  // --- 6. GARISAN ARUS ALIRAN & PUSARAN HUJUNG SAYAP (VORTEX) ---
  if (p.showFlow) {
    const flowMat = new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.45 });
    const halfSpan = p.spanMm / 2;
    const zFracs = [-0.75, -0.35, 0.35, 0.75];
    for (const zf of zFracs) {
      const z = zf * halfSpan;
      const dy = getLocalDihedralMm(Math.abs(zf), p);
      const pts = [];
      for (let k = 0; k <= 18; k++) {
        const t = k / 18;
        const x = wingX - 180 + t * (p.rootChordMm + 420);
        const hump = Math.exp(-Math.pow((x - (wingX + p.rootChordMm * 0.35)) / (p.rootChordMm * 0.65), 2)) * 22;
        const downwash = x > wingX + p.rootChordMm ? -((x - (wingX + p.rootChordMm)) * 0.06) : 0;
        pts.push(new THREE.Vector3(x, mainWingY + dy + 16 + hump + downwash, z));
      }
      viewer.flowGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), flowMat));
    }

    // Pusaran Hujung Sayap (Wingtip Vortices)
    const vortexMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
    for (const side of [1, -1]) {
      const vPts = [];
      const tipY = mainWingY + getLocalDihedralMm(1.0, p) + 4;
      const tipZ = side * halfSpan;
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        const x = wingX + p.rootChordMm * 0.8 + t * 340;
        const r = 6 + t * 22;
        const ang = side * t * Math.PI * 6;
        vPts.push(new THREE.Vector3(x, tipY + r * Math.sin(ang), tipZ + r * Math.cos(ang)));
      }
      viewer.flowGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(vPts), vortexMat));
    }
  }

  // Kembalikan titik penanda 3D untuk label callout HTML & kumpulan propeller
  return {
    propGroup,
    anchors: {
      cg: cgWorld,
      np: npWorld,
      spar: new THREE.Vector3(wingX + p.rootChordMm * 0.30, mainWingY + 18, (p.spanMm / 2) * 0.55),
      thrust: new THREE.Vector3(toX(-40), 22, 0)
    }
  };
}
