// Pratetap Industri & Pustaka Bahan / Komponen Pesawat RC (Foamboard, EVA & Hibrid)

export const SKIN_MATERIALS = {
  foamboard5: {
    id: 'foamboard5',
    name: 'Foamboard Kertas 5 mm (Kapa / Dollar Tree)',
    shortName: 'Foamboard 5mm',
    thicknessMm: 5.0,
    arealDensityKgM2: 0.475, // ~95 kg/m3 * 0.005 m
    E_GPa: 0.085,
    yieldMPa: 1.8,
    colorHex: '#f1f5f9',
    note: 'Mudah dipotong & dilipat (score-and-fold), lapisan kertas memberi kekakuan tambahan.'
  },
  eva5: {
    id: 'eva5',
    name: 'EVA Foam Board 5 mm (Tahan Hentakan)',
    shortName: 'EVA 5mm',
    thicknessMm: 5.0,
    arealDensityKgM2: 0.54,
    E_GPa: 0.032,
    yieldMPa: 1.4,
    colorHex: '#e2e8f0',
    note: 'Sangat lasak dan anjal apabila terhempas, tetapi lebih lentur—memerlukan rasuk (spar) yang baik.'
  },
  depron6: {
    id: 'depron6',
    name: 'Depron / XPS Foam 6 mm (Ringan)',
    shortName: 'Depron 6mm',
    thicknessMm: 6.0,
    arealDensityKgM2: 0.24,
    E_GPa: 0.045,
    yieldMPa: 1.2,
    colorHex: '#f8fafc',
    note: 'Sangat ringan untuk wing loading rendah, sesuai bagi STOL dan glider.'
  },
  epp8: {
    id: 'epp8',
    name: 'EPP / Polistirena Padat (Sayap Tebal)',
    shortName: 'EPP / Foam Padat',
    thicknessMm: 8.0,
    arealDensityKgM2: 0.34,
    E_GPa: 0.025,
    yieldMPa: 1.0,
    colorHex: '#cbd5e1',
    note: 'Sesuai untuk profil sayap tebal (seperti binaan bengkel biplane) dengan sokongan rasuk logam/karbon.'
  }
};

export const SPAR_MATERIALS = {
  alu_box: {
    id: 'alu_box',
    name: 'Rasuk Aluminium 6061 (Tiub Petak 8×8×1mm)',
    shortName: 'Alu 8×8 Tiub',
    shape: 'hollow_rect',
    widthMm: 8.0,
    heightMm: 8.0,
    wallMm: 1.0,
    densityKgM3: 2700,
    E_GPa: 68.9,
    yieldMPa: 240,
    colorHex: '#94a3b8',
    note: 'Rangka hibrid bengkel yang amat teguh dan mudah diperoleh; awasi kesan berat pada CG.'
  },
  alu_flat: {
    id: 'alu_flat',
    name: 'Bar Aluminium 6061 (10×2mm Tegak)',
    shortName: 'Alu 10×2 Bar',
    shape: 'rect',
    widthMm: 2.0,
    heightMm: 10.0,
    wallMm: 0,
    densityKgM3: 2700,
    E_GPa: 68.9,
    yieldMPa: 240,
    colorHex: '#94a3b8',
    note: 'Profil nipis mudah diselit dalam slot foam; tinggi 10 mm memberi kekakuan lenturan tinggi.'
  },
  carbon_tube6: {
    id: 'carbon_tube6',
    name: 'Tiub Karbon (OD 6mm / ID 4mm)',
    shortName: 'Karbon Ø6mm',
    shape: 'tube',
    widthMm: 6.0,
    heightMm: 6.0,
    wallMm: 1.0,
    densityKgM3: 1550,
    E_GPa: 115.0,
    yieldMPa: 600,
    colorHex: '#1e293b',
    note: 'Nisbah kekuatan-kepada-berat terbaik untuk pesawat RC 900–1200 mm.'
  },
  carbon_tube8: {
    id: 'carbon_tube8',
    name: 'Tiub Karbon Berat (OD 8mm / ID 6mm)',
    shortName: 'Karbon Ø8mm',
    shape: 'tube',
    widthMm: 8.0,
    heightMm: 8.0,
    wallMm: 1.0,
    densityKgM3: 1550,
    E_GPa: 115.0,
    yieldMPa: 600,
    colorHex: '#0f172a',
    note: 'Untuk rentang sayap besar (>1200 mm) seperti motor glider supaya hujung sayap tidak melendut.'
  },
  carbon_flat: {
    id: 'carbon_flat',
    name: 'Jalur Karbon (10×2mm Tegak)',
    shortName: 'Karbon 10×2',
    shape: 'rect',
    widthMm: 2.0,
    heightMm: 10.0,
    wallMm: 0,
    densityKgM3: 1550,
    E_GPa: 115.0,
    yieldMPa: 600,
    colorHex: '#1e293b',
    note: 'Sangat kaku dalam arah lenturan menegak dan mudah ditanam dengan pisau kraf.'
  },
  wood_spruce: {
    id: 'wood_spruce',
    name: 'Kayu Spruce / Lidi Buluh (8×6mm)',
    shortName: 'Kayu 8×6mm',
    shape: 'rect',
    widthMm: 6.0,
    heightMm: 8.0,
    wallMm: 0,
    densityKgM3: 460,
    E_GPa: 10.5,
    yieldMPa: 45,
    colorHex: '#b45309',
    note: 'Kos sangat rendah, ringan, dan mudah digam menggunakan gam panas atau gam kayu.'
  },
  foam_spar: {
    id: 'foam_spar',
    name: 'Jalur Foamboard Tegak (22×5mm — Tanpa Rasuk Keras)',
    shortName: 'Foam 22×5mm',
    shape: 'rect',
    widthMm: 5.0,
    heightMm: 22.0,
    wallMm: 0,
    densityKgM3: 95,
    E_GPa: 0.085,
    yieldMPa: 1.8,
    colorHex: '#cbd5e1',
    note: 'Hanya sesuai untuk pesawat ringan & penerbangan santai (<3g); mudah patah pada beban tinggi.'
  }
};

export const AIRFOIL_TYPES = {
  folded_clarky: {
    id: 'folded_clarky',
    name: 'Folded Clark-Y (Lipat Foamboard)',
    thicknessRatio: 0.117,
    cl0: 0.28,
    clAlpha: 5.65,
    clMax: 1.28,
    cd0: 0.024,
    cm0: -0.065,
    desc: 'Profil lipat klasik gaya Flite Test; rata di bawah, melengkung di atas—mudah dibina & sangat cekap.'
  },
  kfm2: {
    id: 'kfm2',
    name: 'KFm-2 (Kline-Fogleman 1 Tingkat)',
    thicknessRatio: 0.085,
    cl0: 0.22,
    clAlpha: 5.35,
    clMax: 1.22,
    cd0: 0.028,
    cm0: -0.05,
    desc: 'Dua lapisan foamboard rata dengan tangga di 50% chord. Sangat tahan stall dan paling mudah dibina.'
  },
  kfm3: {
    id: 'kfm3',
    name: 'KFm-3 (Kline-Fogleman 2 Tingkat)',
    thicknessRatio: 0.105,
    cl0: 0.26,
    clAlpha: 5.5,
    clMax: 1.26,
    cd0: 0.026,
    cm0: -0.055,
    desc: 'Tiga lapisan bertingkat (50% & 75% chord) memberi daya angkat lebih tinggi untuk pesawat sport/STOL.'
  },
  thick_cambered: {
    id: 'thick_cambered',
    name: 'Thick Cambered Foam (Profil Bengkel)',
    thicknessRatio: 0.145,
    cl0: 0.34,
    clAlpha: 5.45,
    clMax: 1.35,
    cd0: 0.032,
    cm0: -0.075,
    desc: 'Profil tebal berkamber tinggi (seperti binaan biplane bengkel); kelajuan stall rendah dan ruang spar luas.'
  },
  flat_plate: {
    id: 'flat_plate',
    name: 'Flat Plate (Papan Rata 5mm)',
    thicknessRatio: 0.04,
    cl0: 0.0,
    clAlpha: 5.1,
    clMax: 0.88,
    cd0: 0.036,
    cm0: 0.0,
    desc: 'Paling ringkas tanpa lengkungan; seretan tinggi dan cepat stall—baik untuk perbandingan makmal.'
  }
};

export const MOTORS = {
  m2212_1000: { id: 'm2212_1000', name: 'A2212 1000KV (220W)', kv: 1000, massG: 54, maxCurrentA: 18, rmOhm: 0.14 },
  m2212_1400: { id: 'm2212_1400', name: 'A2212 1400KV (240W)', kv: 1400, massG: 54, maxCurrentA: 22, rmOhm: 0.11 },
  m2212_2200: { id: 'm2212_2200', name: 'A2212 2200KV (280W)', kv: 2200, massG: 56, maxCurrentA: 28, rmOhm: 0.08 },
  m2826_1200: { id: 'm2826_1200', name: 'D2826 1200KV (340W)', kv: 1200, massG: 68, maxCurrentA: 30, rmOhm: 0.09 },
  m2205_2300: { id: 'm2205_2300', name: '2205 2300KV (Ringan)', kv: 2300, massG: 32, maxCurrentA: 20, rmOhm: 0.10 }
};

export const PROPELLERS = {
  p6045: { id: 'p6045', name: '6×4.5 (Laju / KV Tinggi)', diamIn: 6.0, pitchIn: 4.5, massG: 8 },
  p8040: { id: 'p8040', name: '8×4.0 (Seimbang / 1400KV)', diamIn: 8.0, pitchIn: 4.0, massG: 11 },
  p9047: { id: 'p9047', name: '9×4.7 SF (Tujahan Tinggi)', diamIn: 9.0, pitchIn: 4.7, massG: 13 },
  p9060: { id: 'p9060', name: '9×6.0 (Jelajah / Glider)', diamIn: 9.0, pitchIn: 6.0, massG: 14 },
  p1045: { id: 'p1045', name: '10×4.5 SF (STOL / 1000KV)', diamIn: 10.0, pitchIn: 4.5, massG: 16 }
};

export const BATTERIES = {
  lipo_2s_1000: { id: 'lipo_2s_1000', name: 'LiPo 2S 1000mAh (7.4V)', cells: 2, voltageV: 7.4, capMah: 1000, massG: 62, lenMm: 68, widMm: 34, hMm: 15 },
  lipo_3s_1300: { id: 'lipo_3s_1300', name: 'LiPo 3S 1300mAh (11.1V)', cells: 3, voltageV: 11.1, capMah: 1300, massG: 112, lenMm: 72, widMm: 35, hMm: 24 },
  lipo_3s_1500: { id: 'lipo_3s_1500', name: 'LiPo 3S 1500mAh (11.1V)', cells: 3, voltageV: 11.1, capMah: 1500, massG: 132, lenMm: 76, widMm: 35, hMm: 26 },
  lipo_3s_2200: { id: 'lipo_3s_2200', name: 'LiPo 3S 2200mAh (11.1V)', cells: 3, voltageV: 11.1, capMah: 2200, massG: 185, lenMm: 105, widMm: 35, hMm: 26 },
  lipo_4s_1500: { id: 'lipo_4s_1500', name: 'LiPo 4S 1500mAh (14.8V)', cells: 4, voltageV: 14.8, capMah: 1500, massG: 175, lenMm: 78, widMm: 36, hMm: 32 }
};

export const ESCS = {
  esc20: { id: 'esc20', name: 'ESC 20A (BEC 5V)', maxA: 20, massG: 20 },
  esc30: { id: 'esc30', name: 'ESC 30A (Standard)', maxA: 30, massG: 28 },
  esc40: { id: 'esc40', name: 'ESC 40A (Berat)', maxA: 40, massG: 38 }
};

export const PRESETS = {
  trainer: {
    id: 'trainer',
    name: 'High-Wing Trainer',
    tag: 'Pemula / Stabil',
    desc: 'Pesawat latihan klasik berasaskan Foamboard 5mm dan profil KFm-2. Kestabilan tinggi, kelajuan stall rendah, dan mudah dibina dalam satu sesi bengkel.',
    params: {
      configType: 'high_wing', // high_wing | mid_wing | low_wing | biplane
      airfoilType: 'kfm2',
      spanMm: 1020,
      rootChordMm: 185,
      taperRatio: 1.0,
      dihedralDeg: 4.5,
      biplaneGapMm: 135,
      biplaneStaggerMm: 25,
      fuselageLenMm: 740,
      fuselageWidthMm: 72,
      fuselageHeightMm: 82,
      wingXFrac: 0.26, // Kedudukan Leading Edge sayap dari muncung (nisbah panjang fiuslaj)
      htailSpanMm: 360,
      htailChordMm: 105,
      vtailHeightMm: 145,
      vtailChordMm: 115,
      cruiseSpeedMs: 11.5,
      skinMaterial: 'foamboard5',
      sparMaterial: 'carbon_flat',
      numRibsPerSide: 4,
      loadFactorG: 3.5,
      motorId: 'm2212_1000',
      propId: 'p9047',
      batteryId: 'lipo_3s_1500',
      escId: 'esc30',
      batteryPosFrac: 0.19,
      showFlow: true,
      showCallouts: true,
      showColorMap: true
    }
  },
  biplane: {
    id: 'biplane',
    name: 'Biplane Bengkel',
    tag: 'Rasuk Aluminium',
    desc: 'Diinspirasikan daripada binaan hibrid bengkel (sayap foam berkamber tebal, N-struts, dan rasuk Aluminium 6061). Menunjukkan trade-off kekuatan struktur vs berat rasuk logam.',
    params: {
      configType: 'biplane',
      airfoilType: 'thick_cambered',
      spanMm: 840,
      rootChordMm: 145,
      taperRatio: 1.0,
      dihedralDeg: 1.5,
      biplaneGapMm: 130,
      biplaneStaggerMm: 15,
      fuselageLenMm: 680,
      fuselageWidthMm: 76,
      fuselageHeightMm: 88,
      wingXFrac: 0.24,
      htailSpanMm: 340,
      htailChordMm: 105,
      vtailHeightMm: 145,
      vtailChordMm: 115,
      cruiseSpeedMs: 12.5,
      skinMaterial: 'epp8',
      sparMaterial: 'alu_flat',
      numRibsPerSide: 4,
      loadFactorG: 4.0,
      motorId: 'm2212_1000',
      propId: 'p9047',
      batteryId: 'lipo_3s_1500',
      escId: 'esc30',
      batteryPosFrac: 0.19,
      showFlow: true,
      showCallouts: true,
      showColorMap: true
    }
  },
  stol: {
    id: 'stol',
    name: 'STOL Bush Plane',
    tag: 'Berlepas Pendek',
    desc: 'Sayap lebar berprofil Folded Clark-Y dengan Depron 6mm dan jalur karbon. Wing loading sangat rendah membolehkan penerbangan perlahan serta mendarat di ruang sempit.',
    params: {
      configType: 'high_wing',
      airfoilType: 'folded_clarky',
      spanMm: 1160,
      rootChordMm: 210,
      taperRatio: 0.92,
      dihedralDeg: 3.0,
      biplaneGapMm: 140,
      biplaneStaggerMm: 20,
      fuselageLenMm: 820,
      fuselageWidthMm: 78,
      fuselageHeightMm: 92,
      wingXFrac: 0.25,
      htailSpanMm: 420,
      htailChordMm: 120,
      vtailHeightMm: 165,
      vtailChordMm: 125,
      cruiseSpeedMs: 10.5,
      skinMaterial: 'depron6',
      sparMaterial: 'carbon_flat',
      numRibsPerSide: 5,
      loadFactorG: 3.5,
      motorId: 'm2826_1200',
      propId: 'p9047',
      batteryId: 'lipo_3s_2200',
      escId: 'esc40',
      batteryPosFrac: 0.25,
      showFlow: true,
      showCallouts: true,
      showColorMap: true
    }
  },
  glider: {
    id: 'glider',
    name: 'Motor Glider',
    tag: 'Nisbah L/D Tinggi',
    desc: 'Aspect Ratio tinggi (9.0+) dengan tiub karbon Ø8mm untuk menahan momen lenturan rentang panjang. Direka bagi kecekapan luncuran maksimum dan masa terbang lama.',
    params: {
      configType: 'high_wing',
      airfoilType: 'folded_clarky',
      spanMm: 1420,
      rootChordMm: 155,
      taperRatio: 0.78,
      dihedralDeg: 5.5,
      biplaneGapMm: 140,
      biplaneStaggerMm: 20,
      fuselageLenMm: 880,
      fuselageWidthMm: 64,
      fuselageHeightMm: 74,
      wingXFrac: 0.25,
      htailSpanMm: 360,
      htailChordMm: 92,
      vtailHeightMm: 150,
      vtailChordMm: 110,
      cruiseSpeedMs: 11.0,
      skinMaterial: 'foamboard5',
      sparMaterial: 'carbon_tube8',
      numRibsPerSide: 6,
      loadFactorG: 3.0,
      motorId: 'm2212_1000',
      propId: 'p9060',
      batteryId: 'lipo_3s_1300',
      escId: 'esc30',
      batteryPosFrac: 0.19,
      showFlow: true,
      showCallouts: true,
      showColorMap: true
    }
  }
};
