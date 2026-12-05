// Enjin Fizik Bersepadu Pesawat RC (Aerodinamik Prandtl LLT 20-Stesen + Kestabilan NP/CG + Struktur Hibrid + Pendorongan)
import { SKIN_MATERIALS, SPAR_MATERIALS, AIRFOIL_TYPES, MOTORS, PROPELLERS, BATTERIES, ESCS } from './presets.js';

const RHO_AIR = 1.225; // kg/m^3 (paras laut)
const MU_AIR = 1.81e-5; // Pa.s
const G_ACC = 9.81; // m/s^2

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function enforceConstraints(raw) {
  const p = { ...raw };
  p.spanMm = clamp(Number(p.spanMm) || 1000, 600, 1800);
  p.rootChordMm = clamp(Number(p.rootChordMm) || 180, 100, 300);
  p.taperRatio = clamp(Number(p.taperRatio) || 1.0, 0.5, 1.0);
  p.dihedralDeg = clamp(Number(p.dihedralDeg) || 3.0, 0, 10);
  p.biplaneGapMm = clamp(Number(p.biplaneGapMm) || 130, 80, 220);
  p.biplaneStaggerMm = clamp(Number(p.biplaneStaggerMm) || 15, -40, 60);
  p.fuselageLenMm = clamp(Number(p.fuselageLenMm) || 740, 500, 1200);
  p.fuselageWidthMm = clamp(Number(p.fuselageWidthMm) || 72, 48, 120);
  p.fuselageHeightMm = clamp(Number(p.fuselageHeightMm) || 82, 55, 130);
  p.wingXFrac = clamp(Number(p.wingXFrac) || 0.27, 0.18, 0.42);
  p.htailSpanMm = clamp(Number(p.htailSpanMm) || 360, 200, 600);
  p.htailChordMm = clamp(Number(p.htailChordMm) || 105, 65, 180);
  p.vtailHeightMm = clamp(Number(p.vtailHeightMm) || 145, 80, 250);
  p.vtailChordMm = clamp(Number(p.vtailChordMm) || 115, 70, 200);
  p.cruiseSpeedMs = clamp(Number(p.cruiseSpeedMs) || 11.5, 6.0, 24.0);
  p.numRibsPerSide = Math.round(clamp(Number(p.numRibsPerSide) || 4, 2, 10));
  p.loadFactorG = clamp(Number(p.loadFactorG) || 3.5, 2.0, 7.0);
  p.batteryPosFrac = clamp(Number(p.batteryPosFrac) || 0.16, 0.05, 0.52);

  if (!SKIN_MATERIALS[p.skinMaterial]) p.skinMaterial = 'foamboard5';
  if (!SPAR_MATERIALS[p.sparMaterial]) p.sparMaterial = 'carbon_tube6';
  if (!AIRFOIL_TYPES[p.airfoilType]) p.airfoilType = 'kfm2';
  if (!MOTORS[p.motorId]) p.motorId = 'm2212_1000';
  if (!PROPELLERS[p.propId]) p.propId = 'p9047';
  if (!BATTERIES[p.batteryId]) p.batteryId = 'lipo_3s_1500';
  if (!ESCS[p.escId]) p.escId = 'esc30';

  return p;
}

export function getLocalChordMm(u, p) {
  return p.rootChordMm * (1 - (1 - p.taperRatio) * u);
}

export function getLocalDihedralMm(u, p) {
  const halfSpan = p.spanMm / 2;
  return u * halfSpan * Math.tan((p.dihedralDeg * Math.PI) / 180);
}

// Penjana Koordinat Profil 2D (x dari 0 ke chord, y tegak) bagi profil Foamboard/EVA
export function generateAirfoil2D(chordMm, airfoilType = 'folded_clarky', nHalf = 22) {
  const upper = [];
  const lower = [];
  const tRatio = (AIRFOIL_TYPES[airfoilType] || AIRFOIL_TYPES.folded_clarky).thicknessRatio;

  for (let i = 0; i <= nHalf; i++) {
    // Pengagihan kosinus untuk pinggir hadapan yang licin
    const beta = (i / nHalf) * Math.PI;
    const xc = 0.5 * (1 - Math.cos(beta));
    let yu = 0;
    let yl = 0;

    if (airfoilType === 'folded_clarky') {
      // Rata di bawah, melengkung licin di atas (Clark-Y lipat)
      const yt = 5 * tRatio * (0.2969 * Math.sqrt(xc) - 0.1260 * xc - 0.3516 * xc * xc + 0.2843 * xc ** 3 - 0.1015 * xc ** 4);
      const yc = xc < 0.35 ? 0.032 * (2 * 0.35 * xc - xc * xc) / (0.35 * 0.35) : 0.032 * ((1 - 2 * 0.35) + 2 * 0.35 * xc - xc * xc) / ((1 - 0.35) ** 2);
      yu = Math.max(0.004, yc + yt);
      yl = Math.min(0, yc - yt * 0.18);
    } else if (airfoilType === 'kfm2') {
      // Kline-Fogleman 2: tangga di 50% chord
      const baseT = 0.032;
      const stepT = 0.048;
      yu = xc < 0.04 ? baseT + stepT * Math.sqrt(xc / 0.04) : (xc <= 0.50 ? baseT + stepT : baseT);
      yl = 0;
    } else if (airfoilType === 'kfm3') {
      // Kline-Fogleman 3: dua tangga di 50% & 75% chord
      const t1 = 0.030;
      const t2 = 0.032;
      const t3 = 0.032;
      if (xc < 0.04) yu = (t1 + t2 + t3) * Math.sqrt(xc / 0.04);
      else if (xc <= 0.50) yu = t1 + t2 + t3;
      else if (xc <= 0.75) yu = t1 + t2;
      else yu = t1;
      yl = 0;
    } else if (airfoilType === 'thick_cambered') {
      // Profil tebal berkamber tinggi (seperti binaan bengkel biplane)
      const yt = 5 * tRatio * (0.2969 * Math.sqrt(xc) - 0.1260 * xc - 0.3516 * xc * xc + 0.2843 * xc ** 3 - 0.1015 * xc ** 4);
      const yc = 0.042 * Math.sin(Math.PI * Math.pow(xc, 0.85));
      yu = yc + yt;
      yl = Math.max(-0.025, yc - yt * 0.35);
    } else {
      // Flat plate
      yu = 0.022;
      yl = -0.022;
    }

    upper.push({ x: xc * chordMm, y: yu * chordMm });
    lower.push({ x: xc * chordMm, y: yl * chordMm });
  }

  // Gabungkan menjadi gelung tertutup (TE -> Upper -> LE -> Lower -> TE)
  const loop = [];
  for (let i = upper.length - 1; i >= 0; i--) loop.push(upper[i]);
  for (let i = 1; i < lower.length; i++) loop.push(lower[i]);
  return loop;
}

// Kira sifat keratan rentas rasuk (luas A m^2, momen inersia I m^4, jarak c m)
export function getSparSectionProps(spar) {
  const b = spar.widthMm / 1000;
  const h = spar.heightMm / 1000;
  const t = spar.wallMm / 1000;
  let areaM2 = 0;
  let I_m4 = 0;
  let c_m = h / 2;

  if (spar.shape === 'tube') {
    const rOut = h / 2;
    const rIn = Math.max(0, rOut - t);
    areaM2 = Math.PI * (rOut * rOut - rIn * rIn);
    I_m4 = (Math.PI / 4) * (rOut ** 4 - rIn ** 4);
    c_m = rOut;
  } else if (spar.shape === 'hollow_rect') {
    const bIn = Math.max(0, b - 2 * t);
    const hIn = Math.max(0, h - 2 * t);
    areaM2 = b * h - bIn * hIn;
    I_m4 = (b * h ** 3 - bIn * hIn ** 3) / 12;
    c_m = h / 2;
  } else {
    areaM2 = b * h;
    I_m4 = (b * h ** 3) / 12;
    c_m = h / 2;
  }

  const massPerMeterKg = areaM2 * spar.densityKgM3;
  return { areaM2, I_m4, c_m, massPerMeterKg };
}

// Penyelesai Sistem Linear Ringkas (Gaussian Elimination untuk Prandtl LLT)
function solveLinearSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) maxRow = k;
    }
    [M[i], M[maxRow]] = [M[maxRow], M[i]];
    const piv = M[i][i] || 1e-12;
    for (let j = i; j <= n; j++) M[i][j] /= piv;
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const f = M[k][i];
      for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j];
    }
  }
  return M.map((row) => row[n]);
}

// Penyelesai Prandtl Lifting-Line Theory (LLT) 20-Stesen
function solvePrandtlLLT(p, airfoil, alphaRad) {
  const N = 20; // 20 stesen separuh rentang
  const b = p.spanMm / 1000;
  const a0 = airfoil.clAlpha; // rad^-1
  const alphaL0 = -airfoil.cl0 / a0;
  const thetas = [];
  for (let i = 1; i <= N; i++) {
    thetas.push((i * Math.PI) / (2 * N + 1)); // (0, pi/2)
  }

  // Sistem Fourier simetri (hanya harmonik ganjil: 1, 3, 5, ..., 2N-1)
  const A = Array.from({ length: N }, () => new Array(N).fill(0));
  const rhs = new Array(N).fill(0);

  for (let i = 0; i < N; i++) {
    const th = thetas[i];
    const sinTh = Math.sin(th);
    const u = Math.cos(th); // 1 di hujung, ~0 di pangkal
    const c = getLocalChordMm(u, p) / 1000;
    const mu = (c * a0) / (4 * b);

    for (let j = 0; j < N; j++) {
      const m = 2 * j + 1;
      A[i][j] = Math.sin(m * th) * (sinTh + m * mu);
    }
    rhs[i] = mu * (alphaRad - alphaL0) * sinTh;
  }

  const coeffs = solveLinearSystem(A, rhs);

  // Kira pekali global & taburan stesen (dari pangkal u=0 ke hujung u=1)
  const S_single = ((p.rootChordMm * (1 + p.taperRatio)) / 2 / 1000) * b;
  const AR_single = (b * b) / S_single;
  const CL_single = Math.PI * AR_single * coeffs[0];

  let delta = 0;
  for (let j = 1; j < N; j++) {
    const m = 2 * j + 1;
    delta += m * (coeffs[j] / (coeffs[0] || 1e-9)) ** 2;
  }
  const oswaldE = clamp(1 / (1 + delta), 0.55, 0.99);
  const CDi_single = (CL_single * CL_single) / (Math.PI * AR_single * oswaldE);

  // Stesen tersusun dari pangkal (u=0) ke hujung (u=1)
  const stations = [];
  for (let idx = N - 1; idx >= 0; idx--) {
    const th = thetas[idx];
    const u = Math.cos(th);
    const yM = u * (b / 2);
    const c = getLocalChordMm(u, p) / 1000;
    let gammaTerm = 0;
    for (let j = 0; j < N; j++) {
      const m = 2 * j + 1;
      gammaTerm += coeffs[j] * Math.sin(m * th);
    }
    const clLocal = (4 * b * gammaTerm) / Math.max(c, 1e-4);
    stations.push({ u, yM, chordM: c, clLocal });
  }
  // Tambah titik hujung (u=1, cl=0)
  stations.push({ u: 1.0, yM: b / 2, chordM: (p.rootChordMm * p.taperRatio) / 1000, clLocal: 0 });

  return { CL_single, CDi_single, oswaldE, AR_single, S_single, stations };
}

export function analyzePlane(rawParams) {
  const p = enforceConstraints(rawParams);
  const skin = SKIN_MATERIALS[p.skinMaterial];
  const spar = SPAR_MATERIALS[p.sparMaterial];
  const airfoil = AIRFOIL_TYPES[p.airfoilType];
  const motor = MOTORS[p.motorId];
  const prop = PROPELLERS[p.propId];
  const batt = BATTERIES[p.batteryId];
  const esc = ESCS[p.escId];

  const isBiplane = p.configType === 'biplane';
  const spanM = p.spanMm / 1000;
  const rootChordM = p.rootChordMm / 1000;
  const tipChordM = rootChordM * p.taperRatio;
  const avgChordM = 0.5 * (rootChordM + tipChordM);
  const macM = (2 / 3) * rootChordM * ((1 + p.taperRatio + p.taperRatio ** 2) / (1 + p.taperRatio));
  const macMm = macM * 1000;

  const S_single = spanM * avgChordM; // m^2
  const S_total = isBiplane ? S_single * 2 : S_single;
  const AR_single = (spanM * spanM) / S_single;
  // Faktor gangguan Munk untuk biplane berdasarkan nisbah Gap/Chord
  const gapChordRatio = p.biplaneGapMm / p.rootChordMm;
  const biplaneLiftEff = isBiplane ? clamp(0.76 + 0.14 * Math.min(gapChordRatio, 1.3), 0.78, 0.93) : 1.0;
  const biplaneSpanFactor = isBiplane ? clamp(1.12 + 0.18 * Math.min(gapChordRatio, 1.2), 1.15, 1.35) : 1.0;

  // Geometri Longitudinal (X = 0 di muncung/firewall)
  const wingLE_Mm = p.fuselageLenMm * p.wingXFrac;
  const wingAC_Mm = isBiplane
    ? wingLE_Mm + 0.25 * macMm + 0.5 * p.biplaneStaggerMm
    : wingLE_Mm + 0.25 * macMm;

  const htailLE_Mm = p.fuselageLenMm - p.htailChordMm - 8;
  const htailAC_Mm = htailLE_Mm + 0.25 * p.htailChordMm;
  const vtailLE_Mm = p.fuselageLenMm - p.vtailChordMm - 8;
  const vtailAC_Mm = vtailLE_Mm + 0.25 * p.vtailChordMm;

  const S_H = (p.htailSpanMm / 1000) * (p.htailChordMm / 1000);
  const S_V = (p.vtailHeightMm / 1000) * (p.vtailChordMm / 1000) * 0.85; // tirus sedikit

  // --- 1. BAJET JISIM & PUSAT GRAVITI (CG) ---
  const sparProps = getSparSectionProps(spar);
  // Luas permukaan kulit sayap (atas + bawah ~2.1x luas planform untuk lipatan/kfm)
  const skinMult = p.airfoilType === 'flat_plate' ? 1.05 : (p.airfoilType === 'kfm2' ? 1.55 : (p.airfoilType === 'kfm3' ? 1.85 : 2.12));
  const wingSkinMassG = S_total * skinMult * skin.arealDensityKgM2 * 1000;
  const ribAreaM2 = 0.68 * avgChordM * (avgChordM * airfoil.thicknessRatio);
  const totalRibs = p.numRibsPerSide * 2 * (isBiplane ? 2 : 1);
  const wingRibsMassG = totalRibs * ribAreaM2 * skin.arealDensityKgM2 * 1000;
  const sparLenTotalM = spanM * 0.94 * (isBiplane ? 2 : 1);
  const sparMassG = sparLenTotalM * sparProps.massPerMeterKg * 1000;
  const strutsMassG = isBiplane ? 18 : 0; // N-struts kayu/karbon + gam

  const wingTotalMassG = wingSkinMassG + wingRibsMassG + sparMassG + strutsMassG;

  // Fiuslaj kotak (4 sisi dengan bahagian belakang tirus ~0.68 purata)
  const fuseL = p.fuselageLenMm / 1000;
  const fuseW = p.fuselageWidthMm / 1000;
  const fuseH = p.fuselageHeightMm / 1000;
  const fuseAreaM2 = 2 * (fuseW + fuseH) * fuseL * 0.72 + 4 * (fuseW * fuseH); // + formers & firewall
  const fuseMassG = fuseAreaM2 * skin.arealDensityKgM2 * 1000 + 18; // +18g firewall papan lapis & roda pendaratan ringan

  // Ekor
  const tailMassG = (S_H + S_V) * 1.15 * skin.arealDensityKgM2 * 1000 + 6; // + control horns/pushrods

  // Elektronik & Pendorongan
  const motorPropMassG = motor.massG + prop.massG + 10; // + mount & skru
  const servosRxMassG = 4 * 9 + 12; // 4x servo 9g + receiver 12g
  const glueTapeMassG = 0.10 * (wingSkinMassG + fuseMassG + tailMassG); // ~10% gam panas & pita

  const battX_Mm = p.fuselageLenMm * p.batteryPosFrac + batt.lenMm * 0.35;
  const escX_Mm = clamp(battX_Mm - 45, 35, p.fuselageLenMm * 0.35);
  const wingMassX_Mm = wingLE_Mm + 0.38 * macMm + (isBiplane ? 0.5 * p.biplaneStaggerMm : 0);

  const massItems = [
    { name: 'Motor, Prop & Firewall', massG: motorPropMassG, xMm: 18 },
    { name: `Bateri (${batt.cells}S ${batt.capMah}mAh)`, massG: batt.massG, xMm: battX_Mm },
    { name: `ESC (${esc.maxA}A) & Pendawaian`, massG: esc.massG, xMm: escX_Mm },
    { name: 'Servo (4×9g) & Penerima', massG: servosRxMassG, xMm: wingLE_Mm + 0.65 * macMm },
    { name: `Sayap (${isBiplane ? 'Biplane' : 'Mono'} + ${spar.shortName})`, massG: wingTotalMassG, xMm: wingMassX_Mm },
    { name: `Fiuslaj (${skin.shortName}) + Gam`, massG: fuseMassG + glueTapeMassG, xMm: p.fuselageLenMm * 0.42 },
    { name: 'Ekor (H-Tail & V-Tail)', massG: tailMassG, xMm: htailLE_Mm + 0.35 * p.htailChordMm }
  ];

  const totalMassG = massItems.reduce((s, it) => s + it.massG, 0);
  const totalWeightN = (totalMassG / 1000) * G_ACC;
  const cgFromNoseMm = massItems.reduce((s, it) => s + it.massG * it.xMm, 0) / totalMassG;
  const cgPctMAC = ((cgFromNoseMm - wingLE_Mm) / macMm) * 100;

  // --- 2. AERODINAMIK & KESTABILAN LONGITUDINAL ---
  const lH_M = Math.max(0.12, (htailAC_Mm - cgFromNoseMm) / 1000);
  const lV_M = Math.max(0.12, (vtailAC_Mm - cgFromNoseMm) / 1000);
  const V_H = (S_H * lH_M) / (S_total * macM);
  const V_V = (S_V * lV_M) / (S_total * spanM);

  // Neutral Point (NP)
  const AR_eff = AR_single * (isBiplane ? biplaneSpanFactor : 1.0);
  const CLalpha_w = (airfoil.clAlpha / (1 + airfoil.clAlpha / (Math.PI * 0.85 * AR_eff))) * biplaneLiftEff;
  const AR_H = (p.htailSpanMm / 1000) ** 2 / S_H;
  const CLalpha_t = 5.1 / (1 + 5.1 / (Math.PI * 0.80 * AR_H));
  const downwashSlope = (2 * CLalpha_w) / (Math.PI * 0.85 * AR_eff);
  const etaH = 0.85;
  const tailContribMAC = etaH * V_H * (CLalpha_t / Math.max(CLalpha_w, 1.5)) * (1 - downwashSlope);
  const npFromNoseMm = wingAC_Mm + tailContribMAC * macMm;
  const npPctMAC = ((npFromNoseMm - wingLE_Mm) / macMm) * 100;
  const staticMarginPct = ((npFromNoseMm - cgFromNoseMm) / macMm) * 100;

  // Kelajuan Stall & Jelajah
  const qCruise = 0.5 * RHO_AIR * p.cruiseSpeedMs ** 2;
  const CL_req = totalWeightN / (qCruise * S_total);
  const CL_max_eff = airfoil.clMax * biplaneLiftEff * 0.92; // faktor sayap terhingga
  const vStallMs = Math.sqrt((2 * totalWeightN) / (RHO_AIR * S_total * CL_max_eff));
  const wingLoadingGdm2 = totalMassG / (S_total * 100);
  const cubicWingLoading = (totalMassG / 28.3495) / Math.pow(S_total * 10.7639, 1.5); // oz / ft^3 (piawaian RC: 3-9 sangat mudah)

  // Cari sudut serangan (alpha) untuk menghasilkan CL_req menggunakan LLT
  const alphaZeroL = -airfoil.cl0 / airfoil.clAlpha;
  const alphaCruiseRad = clamp(alphaZeroL + CL_req / Math.max(CLalpha_w, 2.0), -0.06, 0.24);
  const alphaCruiseDeg = (alphaCruiseRad * 180) / Math.PI;

  const llt = solvePrandtlLLT(p, airfoil, alphaCruiseRad);
  const CL_cruise = llt.CL_single * biplaneLiftEff;
  const CDi_cruise = (CL_cruise * CL_cruise) / (Math.PI * AR_eff * llt.oswaldE);
  // Seretan parasit (sayap + fiuslaj + ekor + strut biplane)
  const CD0_fuse = 0.012 * ((fuseW * fuseH) / S_total) * 4.2;
  const CD0_tail = 0.022 * ((S_H + S_V) / S_total);
  const CD0_struts = isBiplane ? 0.008 : 0;
  const CD_total = airfoil.cd0 + CD0_fuse + CD0_tail + CD0_struts + CDi_cruise;
  const liftCruiseN = qCruise * S_total * CL_cruise;
  const dragCruiseN = qCruise * S_total * CD_total;
  const glideRatioLD = CL_cruise / Math.max(CD_total, 0.005);
  const reynoldsMAC = (RHO_AIR * p.cruiseSpeedMs * macM) / MU_AIR;

  // --- 3. ANALISIS STRUKTUR & LENTURAN SAYAP (LOAD FACTOR n) ---
  // Agihan daya angkat pada faktor beban n * W (jika biplane, sayap atas menanggung ~53% & N-strut mengurangkan momen julur)
  const wingLoadShare = isBiplane ? 0.53 : 1.0;
  const strutMomentFactor = isBiplane ? 0.68 : 1.0;
  const targetHalfWingLiftN = 0.5 * totalWeightN * p.loadFactorG * wingLoadShare;

  // Kira ketumpatan beban per meter L'(y) berkadar dengan clLocal * chord
  const rawLiftWeights = llt.stations.map((st) => Math.max(0, st.clLocal * st.chordM));
  let rawArea = 0;
  for (let i = 0; i < llt.stations.length - 1; i++) {
    const dy = llt.stations[i + 1].yM - llt.stations[i].yM;
    rawArea += 0.5 * (rawLiftWeights[i] + rawLiftWeights[i + 1]) * dy;
  }
  const scaleLoad = targetHalfWingLiftN / Math.max(rawArea, 1e-6);

  const nSt = llt.stations.length;
  const loadDist = new Array(nSt).fill(0);
  for (let i = 0; i < nSt; i++) loadDist[i] = rawLiftWeights[i] * scaleLoad;

  // Integrasi daya ricih V(y) & momen lenturan M(y) dari hujung (nSt-1) ke pangkal (0)
  const shearV = new Array(nSt).fill(0);
  const momentM = new Array(nSt).fill(0);
  for (let i = nSt - 2; i >= 0; i--) {
    const dy = llt.stations[i + 1].yM - llt.stations[i].yM;
    shearV[i] = shearV[i + 1] + 0.5 * (loadDist[i] + loadDist[i + 1]) * dy;
    momentM[i] = momentM[i + 1] + 0.5 * (shearV[i] + shearV[i + 1]) * dy;
  }
  for (let i = 0; i < nSt; i++) momentM[i] *= strutMomentFactor;

  const rootMomentNm = momentM[0];
  const rootShearN = shearV[0];

  // Kekakuan lenturan komposit (Spar + sumbangan kulit foam)
  const E_spar = spar.E_GPa * 1e9;
  const EI_spar = E_spar * sparProps.I_m4;
  // Sumbangan kulit (tebal profil ~tRatio*c, dinding 5mm, kecekapan 35% kerana gam/lipatan)
  const hWingM = rootChordM * airfoil.thicknessRatio;
  const tSkinM = skin.thicknessMm / 1000;
  const I_skin_eff = 0.35 * (0.45 * rootChordM * tSkinM * (hWingM / 2) ** 2);
  const EI_skin = skin.E_GPa * 1e9 * I_skin_eff;
  const EI_total = EI_spar + EI_skin;

  const sparShare = EI_spar / Math.max(EI_total, 1e-9);
  const M_sparRoot = rootMomentNm * sparShare;
  const sparStressPa = (M_sparRoot * sparProps.c_m) / Math.max(sparProps.I_m4, 1e-12);
  const sparStressMPa = sparStressPa / 1e6;
  const safetyFactor = spar.yieldMPa / Math.max(sparStressMPa, 0.01);

  // Pesongan hujung sayap melalui integrasi berganda M(y)/EI dari pangkal (0) ke hujung
  const slope = new Array(nSt).fill(0);
  const deflM = new Array(nSt).fill(0);
  for (let i = 0; i < nSt - 1; i++) {
    const dy = llt.stations[i + 1].yM - llt.stations[i].yM;
    const k1 = momentM[i] / Math.max(EI_total, 1e-6);
    const k2 = momentM[i + 1] / Math.max(EI_total, 1e-6);
    slope[i + 1] = slope[i] + 0.5 * (k1 + k2) * dy;
    deflM[i + 1] = deflM[i] + 0.5 * (slope[i] + slope[i + 1]) * dy;
  }
  const tipDeflectionMm = deflM[nSt - 1] * 1000;
  const tipDeflectionPct = (tipDeflectionMm / (p.spanMm / 2)) * 100;

  // Gabung data stesen untuk graf & jadual laporan
  const stations = llt.stations.map((st, i) => ({
    u: st.u,
    yMm: st.yM * 1000,
    chordMm: st.chordM * 1000,
    clLocal: st.clLocal * biplaneLiftEff,
    loadNpm: loadDist[i],
    shearN: shearV[i],
    momentNm: momentM[i],
    deflectionMm: deflM[i] * 1000
  }));

  // --- 4. PENDORONGAN & ELEKTRONIK ---
  const loadedV = batt.voltageV * 0.94;
  // Anggaran RPM di bawah beban (faktor jatuh KV ~0.76 - 0.84 bergantung saiz prop)
  const propLoadFactor = clamp(0.86 - 0.015 * (prop.diamIn - 6) * (prop.pitchIn / 4.5), 0.68, 0.86);
  const rpmMax = motor.kv * loadedV * propLoadFactor;
  const D_m = prop.diamIn * 0.0254;
  const pitchM = prop.pitchIn * 0.0254;
  const nRevS = rpmMax / 60;

  // Formula tujahan statik empirikal RC (disahkan terhadap ujian bangku motor 2212)
  const Ct_static = 0.072 + 0.045 * (prop.pitchIn / prop.diamIn);
  const staticThrustN = clamp(Ct_static * RHO_AIR * (nRevS ** 2) * (D_m ** 4), 1.0, 28.0);
  const staticThrustGf = (staticThrustN / G_ACC) * 1000;
  const thrustToWeight = staticThrustN / totalWeightN;
  const pitchSpeedMs = nRevS * pitchM;

  // Kuasa mekanikal & elektrik puncak
  const Cp_static = 0.036 + 0.042 * (prop.pitchIn / prop.diamIn);
  const shaftPowerW = Cp_static * RHO_AIR * (nRevS ** 3) * (D_m ** 5);
  const elecPowerW = shaftPowerW / 0.76; // kecekapan motor+ESC ~76%
  const peakCurrentA = elecPowerW / loadedV;
  const escUsagePct = (peakCurrentA / esc.maxA) * 100;

  // Masa terbang anggaran pada kelajuan jelajah (kuasa jelajah = Drag * V / (eta_prop * eta_elec))
  const cruisePowerW = (dragCruiseN * p.cruiseSpeedMs) / (0.62 * 0.74) + 8; // +8W avionik
  const cruiseCurrentA = cruisePowerW / batt.voltageV;
  const usableAh = (batt.capMah / 1000) * 0.80; // guna 80% kapasiti LiPo
  const flightTimeMin = clamp((usableAh / Math.max(cruiseCurrentA, 0.5)) * 60, 2, 45);

  // --- 5. DIAGNOSTIK & STATUS KESIHATAN REKA BENTUK ---
  const issues = [];
  let severity = 'SEIMBANG'; // SEIMBANG | AMARAN | KRITIKAL

  const addIssue = (level, title, detail) => {
    issues.push({ level, title, detail });
    if (level === 'KRITIKAL') severity = 'KRITIKAL';
    else if (level === 'AMARAN' && severity !== 'KRITIKAL') severity = 'AMARAN';
  };

  if (staticMarginPct < 4) {
    addIssue('KRITIKAL', 'Pesawat Tidak Stabil (Tail-Heavy)', `Static Margin ${staticMarginPct.toFixed(1)}% (<4%). CG berada terlalu hampir/di belakang Titik Neutral. Anjakkan bateri ke hadapan atau besarkan ekor melintang.`);
  } else if (staticMarginPct < 7) {
    addIssue('AMARAN', 'Kestabilan Longitudinal Sensitif', `Static Margin ${staticMarginPct.toFixed(1)}% (sasaran 8%–18%). Pesawat agak sensitif pada pitch; anjakkan bateri sedikit ke hadapan.`);
  } else if (staticMarginPct > 24) {
    addIssue('AMARAN', 'Terlalu Berat Muncung (Nose-Heavy)', `Static Margin ${staticMarginPct.toFixed(1)}% (>24%). Pesawat memerlukan daya elevator besar untuk mendarat. Undurkan sedikit kedudukan bateri.`);
  }

  if (safetyFactor < 1.3) {
    addIssue('KRITIKAL', 'Risiko Patah Rasuk Sayap (Spar Failure)', `Safety Factor hanya ${safetyFactor.toFixed(2)} pada ${p.loadFactorG.toFixed(1)}g (tegasan ${sparStressMPa.toFixed(1)} MPa). Tukar kepada Rasuk Aluminium atau Tiub Karbon.`);
  } else if (safetyFactor < 2.0) {
    addIssue('AMARAN', 'Margin Struktur Rendah', `Safety Factor ${safetyFactor.toFixed(2)} (<2.0). Pertimbangkan rasuk lebih kuat atau kurangkan faktor beban manuver.`);
  }

  if (tipDeflectionPct > 8.0) {
    addIssue('KRITIKAL', 'Pesongan Hujung Sayap Melampau', `Hujung sayap melendut ${tipDeflectionMm.toFixed(1)} mm (${tipDeflectionPct.toFixed(1)}% separuh rentang). Sayap terlalu lembut—naik taraf kekakuan (EI) rasuk.`);
  } else if (tipDeflectionPct > 4.5) {
    addIssue('AMARAN', 'Sayap Agak Melendut', `Pesongan hujung sayap ${tipDeflectionMm.toFixed(1)} mm (${tipDeflectionPct.toFixed(1)}%). Masih boleh terbang tetapi kurang tepat pada kelajuan tinggi.`);
  }

  if (thrustToWeight < 0.60) {
    addIssue('KRITIKAL', 'Kuasa Tujahan Tidak Mencukupi', `Nisbah T/W hanya ${thrustToWeight.toFixed(2)} (<0.60). Pesawat sukar berlepas; pilih propeller lebih besar atau bateri 3S/motor lebih kuat.`);
  } else if (thrustToWeight < 0.80) {
    addIssue('AMARAN', 'Tujahan Sederhana', `Nisbah T/W ${thrustToWeight.toFixed(2)}. Memadai untuk peluncur, tetapi pendakian agak perlahan.`);
  }

  if (peakCurrentA > esc.maxA * 1.05 || peakCurrentA > motor.maxCurrentA * 1.25) {
    addIssue('KRITIKAL', 'Arus Melebihi Had ESC / Motor', `Arus puncak ${peakCurrentA.toFixed(1)} A melebihi had ESC (${esc.maxA} A) atau motor (${motor.maxCurrentA} A). Kecilkan propeller atau naik taraf ESC.`);
  } else if (peakCurrentA > esc.maxA * 0.88) {
    addIssue('AMARAN', 'ESC Bekerja Hampir Had Maksimum', `Arus puncak ${peakCurrentA.toFixed(1)} A (${escUsagePct.toFixed(0)}% had ESC). Pastikan aliran udara penyejukan baik.`);
  }

  if (p.cruiseSpeedMs < vStallMs * 1.18) {
    addIssue('KRITIKAL', 'Kelajuan Jelajah Terlalu Hampir Stall', `Kelajuan jelajah (${p.cruiseSpeedMs.toFixed(1)} m/s) hampir dengan V_stall (${vStallMs.toFixed(1)} m/s). Naikkan kelajuan jelajah atau besarkan luas sayap.`);
  }

  if (V_H < 0.32) {
    addIssue('AMARAN', 'Pekali Isipadu Ekor Melintang (VH) Kecil', `VH = ${V_H.toFixed(2)} (sasaran 0.35–0.75). Besarkan ekor melintang atau panjangkan fiuslaj.`);
  }

  return {
    p,
    skin,
    spar,
    airfoil,
    motor,
    prop,
    batt,
    esc,
    geom: {
      isBiplane,
      S_single,
      S_total,
      AR_single,
      AR_eff,
      macMm,
      wingLE_Mm,
      wingAC_Mm,
      htailLE_Mm,
      htailAC_Mm,
      vtailLE_Mm,
      S_H,
      S_V,
      lH_M,
      lV_M,
      battX_Mm
    },
    mass: {
      items: massItems,
      totalMassG,
      totalWeightN,
      cgFromNoseMm,
      cgPctMAC,
      sparMassG,
      wingTotalMassG
    },
    aero: {
      V_H,
      V_V,
      npFromNoseMm,
      npPctMAC,
      staticMarginPct,
      wingLoadingGdm2,
      cubicWingLoading,
      vStallMs,
      alphaCruiseDeg,
      CL_req,
      CL_cruise,
      CD_total,
      CDi_cruise,
      glideRatioLD,
      liftCruiseN,
      dragCruiseN,
      oswaldE: llt.oswaldE,
      reynoldsMAC,
      biplaneLiftEff
    },
    struct: {
      rootMomentNm,
      rootShearN,
      EI_total,
      EI_spar,
      sparSharePct: sparShare * 100,
      sparStressMPa,
      safetyFactor,
      tipDeflectionMm,
      tipDeflectionPct,
      sparProps
    },
    propulsion: {
      rpmMax,
      staticThrustN,
      staticThrustGf,
      thrustToWeight,
      pitchSpeedMs,
      elecPowerW,
      peakCurrentA,
      escUsagePct,
      cruiseCurrentA,
      flightTimeMin
    },
    stations,
    diagnostics: {
      severity,
      issues
    }
  };
}
