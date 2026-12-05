// Web Worker Enjin CAD (.STEP NURBS Multi-Body) berasaskan OpenCascade / Replicad
// Mengeksport Sayap Penuh, Rasuk Utama (Spar), Fiuslaj & Ekor sebagai Multi-Body Compound (mm)
import opencascade from 'replicad-opencascadejs/src/replicad_single.js';
import opencascadeWasm from 'replicad-opencascadejs/src/replicad_single.wasm?url';
import {
  setOC,
  makeBaseBox,
  makeCylinder,
  cast,
  makeLine,
  assembleWire,
  makeCompound
} from 'replicad';
import {
  enforceConstraints,
  generateAirfoil2D,
  getLocalChordMm,
  getLocalDihedralMm
} from './aeroStructMath.js';
import { SPAR_MATERIALS, AIRFOIL_TYPES } from './presets.js';

let ocReady = null;

async function initCAD() {
  if (!ocReady) {
    ocReady = opencascade({
      locateFile: () => opencascadeWasm
    }).then((oc) => {
      setOC(oc);
      return oc;
    });
  }
  return ocReady;
}

function makeWingSectionWire(u, side, p, xShift, yShift) {
  const halfSpan = p.spanMm / 2;
  const z = side * u * halfSpan;
  const chord = getLocalChordMm(u, p);
  const dy = getLocalDihedralMm(u, p);
  const loop2D = generateAirfoil2D(chord, p.airfoilType, 18);
  const pts = loop2D.map(({ x, y }) => [xShift + x, yShift + dy + y, z]);

  const edges = [];
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    if (Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]) > 1e-3) {
      edges.push(makeLine(p1, p2));
    }
  }
  return assembleWire(edges).wrapped;
}

function buildHalfWingSolid(oc, side, p, xShift, yShift) {
  const thru = new oc.BRepOffsetAPI_ThruSections(true, false, 1e-3);
  for (const u of [0.0, 0.35, 0.7, 1.0]) {
    thru.AddWire(makeWingSectionWire(u, side, p, xShift, yShift));
  }
  thru.Build(new oc.Message_ProgressRange_1());
  const solid = cast(thru.Shape());
  thru.delete();
  return solid;
}

self.onmessage = async (e) => {
  const { mode, params: rawP } = e.data;
  const p = enforceConstraints(rawP);
  const spar = SPAR_MATERIALS[p.sparMaterial] || SPAR_MATERIALS.carbon_tube6;
  const airfoil = AIRFOIL_TYPES[p.airfoilType] || AIRFOIL_TYPES.kfm2;

  try {
    self.postMessage({ type: 'progress', message: 'Memuatkan enjin OpenCascade (WASM)...' });
    const oc = await initCAD();

    const bodies = [];
    const wingX = p.fuselageLenMm * p.wingXFrac;
    const isBiplane = p.configType === 'biplane';
    let mainWingY = p.fuselageHeightMm / 2 + 2;
    if (p.configType === 'mid_wing') mainWingY = 0;
    else if (p.configType === 'low_wing' || isBiplane) mainWingY = -p.fuselageHeightMm / 2 + 6;

    self.postMessage({ type: 'progress', message: 'Menjana permukaan NURBS Sayap Penuh...' });
    bodies.push(buildHalfWingSolid(oc, 1, p, wingX, mainWingY));
    bodies.push(buildHalfWingSolid(oc, -1, p, wingX, mainWingY));

    if (isBiplane) {
      self.postMessage({ type: 'progress', message: 'Menjana Sayap Atas Biplane...' });
      bodies.push(buildHalfWingSolid(oc, 1, p, wingX + p.biplaneStaggerMm, mainWingY + p.biplaneGapMm));
      bodies.push(buildHalfWingSolid(oc, -1, p, wingX + p.biplaneStaggerMm, mainWingY + p.biplaneGapMm));
    }

    // Rasuk Utama (Spar) sebagai jasad berasingan untuk analisis FEA
    self.postMessage({ type: 'progress', message: 'Membina jasad Rasuk (Spar) untuk FEA...' });
    const sparLen = p.spanMm * 0.94;
    const sparX = wingX + p.rootChordMm * 0.30;
    const sparY = mainWingY + p.rootChordMm * airfoil.thicknessRatio * 0.42;
    if (spar.shape === 'tube') {
      const cyl = makeCylinder(spar.heightMm / 2, sparLen, [sparX, sparY, -sparLen / 2], [0, 0, 1]);
      bodies.push(cyl);
    } else {
      const box = makeBaseBox(spar.widthMm, spar.heightMm, sparLen)
        .translate(sparX, sparY, -sparLen / 2);
      bodies.push(box);
    }

    if (mode === 'full_plane') {
      self.postMessage({ type: 'progress', message: 'Membina Fiuslaj & Ekor...' });
      const fuse = makeBaseBox(p.fuselageLenMm, p.fuselageHeightMm, p.fuselageWidthMm)
        .translate(p.fuselageLenMm / 2, 0, -p.fuselageWidthMm / 2);
      bodies.push(fuse);

      const htailX = p.fuselageLenMm - p.htailChordMm / 2 - 8;
      const htail = makeBaseBox(p.htailChordMm, 6, p.htailSpanMm)
        .translate(htailX, p.fuselageHeightMm * 0.25, -p.htailSpanMm / 2);
      bodies.push(htail);

      const vtail = makeBaseBox(p.vtailChordMm, p.vtailHeightMm, 6)
        .translate(p.fuselageLenMm - p.vtailChordMm / 2 - 8, p.fuselageHeightMm * 0.25 + p.vtailHeightMm / 2, -3);
      bodies.push(vtail);
    }

    const compound = makeCompound(bodies);
    self.postMessage({ type: 'progress', message: 'Mengeksport fail .STEP Multi-Body (mm)...' });
    const blob = compound.blobSTEP();
    const buffer = await blob.arrayBuffer();
    self.postMessage({ type: 'done', buffer }, [buffer]);
  } catch (err) {
    self.postMessage({ type: 'error', message: err?.message || String(err) });
  }
};
