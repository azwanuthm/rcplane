// Penjana Pelan Potongan Bahan 2D Skala 1:1 (Foamboard / EVA Board — Cut / Score / Bevel)
import { generateAirfoil2D, getLocalChordMm } from './aeroStructMath.js';

// Kod Warna Bengkel Piawai:
// MERAH (#dc2626): Potong Penuh (Full Cut)
// BIRU PUTUS (#2563eb): Kelar 50% / Lipat (Score & Fold)
// HIJAU (#16a34a): Potong Bevel 45° (Engsel Aileron / Elevator / Rudder)

export function generateCuttingPlanSVG(analysis) {
  const p = analysis.p;
  const g = analysis.geom;
  const spar = analysis.spar;

  const pad = 18;
  // Susun atur lembaran besar (unit = mm tulen 1:1)
  const fusePanelW = p.fuselageLenMm;
  const fuseSideH = p.fuselageHeightMm;
  const fuseBottomH = p.fuselageWidthMm;

  const htailW = p.htailSpanMm;
  const htailH = p.htailChordMm;
  const vtailW = p.vtailChordMm;
  const vtailH = p.vtailHeightMm;

  // Lebar & tinggi kanvas SVG dalam mm sebenar
  const sheetW = Math.max(fusePanelW + 2 * pad, p.spanMm / 2 + 280, 900);
  const yRow1 = 42; // Fiuslaj bentangan 3-sisi (Sisi Kiri + Bawah + Sisi Kanan)
  const fuseUnfoldH = fuseSideH * 2 + fuseBottomH;
  const yRow2 = yRow1 + fuseUnfoldH + 34; // Ekor (H-Tail, V-Tail, Firewall)
  const yRow3 = yRow2 + Math.max(htailH, vtailH) + 38; // Wing Ribs (dengan slot spar!)
  const ribMaxH = p.rootChordMm * analysis.airfoil.thicknessRatio + 22;
  const sheetH = yRow3 + ribMaxH * 2 + 65;

  const parts = [];

  // Tajuk & Legenda Skala 1:1
  parts.push(`
    <rect x="0" y="0" width="${sheetW.toFixed(1)}" height="${sheetH.toFixed(1)}" fill="#ffffff"/>
    <text x="${pad}" y="16" font-family="Arial, sans-serif" font-size="9" font-weight="bold" fill="#0f172a">
      PELAN POTONGAN BENGKEL 1:1 (mm) — ${p.configType.toUpperCase()} | Rentang ${p.spanMm}mm | Bahan: ${analysis.skin.shortName} + Spar: ${spar.shortName}
    </text>
    <text x="${pad}" y="27" font-family="Arial, sans-serif" font-size="6.5" fill="#475569">
      KOD GARIS: [MERAH] Potong Penuh (Cut)   |   [BIRU PUTUS] Kelar 50% &amp; Lipat (Score &amp; Fold)   |   [HIJAU] Bevel 45° (Engsel Kawalan)
    </text>
    <!-- Bar Kalibrasi Skala 100mm -->
    <g transform="translate(${(sheetW - 125).toFixed(1)}, 10)">
      <rect x="0" y="0" width="100" height="8" fill="none" stroke="#0f172a" stroke-width="0.6"/>
      <rect x="0" y="0" width="50" height="8" fill="#0f172a"/>
      <text x="50" y="15" text-anchor="middle" font-family="Arial" font-size="5.5" fill="#0f172a">SEMAKAN SKALA: 100 mm (10 cm)</text>
    </g>
  `);

  // --- BAHAGIAN 1: BENTANGAN FIUSLAJ SCORE-AND-FOLD (Sisi Kiri + Bawah + Sisi Kanan) ---
  const fx = pad;
  const frontL = p.fuselageLenMm * 0.48;
  const rearEndH = p.fuselageHeightMm * 0.44;
  const hDiff = (fuseSideH - rearEndH) / 2;

  // Garisan luar potong penuh (Merah)
  const yTop = yRow1;
  const yFold1 = yRow1 + fuseSideH;
  const yFold2 = yFold1 + fuseBottomH;
  const yBot = yFold2 + fuseSideH;

  parts.push(`
    <g id="fuselage-unfold">
      <text x="${fx}" y="${yTop - 5}" font-family="Arial" font-size="7" font-weight="bold" fill="#334155">1. BENTANGAN FIUSLAJ (LIPAT BENTUK U + TUTUP ATAS)</text>
      <!-- Sisi Kiri (tirus di belakang) -->
      <path d="M ${fx} ${yTop} L ${fx + frontL} ${yTop} L ${fx + fusePanelW} ${yTop + hDiff} L ${fx + fusePanelW} ${yFold1}
               L ${fx + fusePanelW} ${yFold2} L ${fx + fusePanelW} ${yBot - hDiff} L ${fx + frontL} ${yBot} L ${fx} ${yBot} Z"
            fill="#f8fafc" stroke="#dc2626" stroke-width="0.8"/>
      <!-- Garis Kelar 50% (Score & Fold) -->
      <line x1="${fx}" y1="${yFold1}" x2="${fx + fusePanelW}" y2="${yFold1}" stroke="#2563eb" stroke-width="0.7" stroke-dasharray="4 2.5"/>
      <line x1="${fx}" y1="${yFold2}" x2="${fx + fusePanelW}" y2="${yFold2}" stroke="#2563eb" stroke-width="0.7" stroke-dasharray="4 2.5"/>
      <!-- Tanda Kedudukan Leading Edge Sayap & CG -->
      <line x1="${fx + g.wingLE_Mm}" y1="${yTop}" x2="${fx + g.wingLE_Mm}" y2="${yBot}" stroke="#64748b" stroke-width="0.5" stroke-dasharray="2 2"/>
      <text x="${fx + g.wingLE_Mm + 3}" y="${yTop + 10}" font-family="Arial" font-size="5.5" fill="#475569">LE Sayap (${g.wingLE_Mm.toFixed(0)}mm)</text>
      <circle cx="${fx + analysis.mass.cgFromNoseMm}" cy="${yFold1 + fuseBottomH / 2}" r="4" fill="none" stroke="#f97316" stroke-width="0.8"/>
      <text x="${fx + analysis.mass.cgFromNoseMm + 6}" y="${yFold1 + fuseBottomH / 2 + 2}" font-family="Arial" font-size="6" font-weight="bold" fill="#ea580c">CG (${analysis.mass.cgFromNoseMm.toFixed(0)}mm)</text>
      <text x="${fx + 10}" y="${yTop + fuseSideH / 2}" font-family="Arial" font-size="6" fill="#64748b">SISI KIRI</text>
      <text x="${fx + 10}" y="${yFold1 + fuseBottomH / 2 + 2}" font-family="Arial" font-size="6" fill="#64748b">DASAR BAWAH (${fuseBottomH}mm)</text>
      <text x="${fx + 10}" y="${yFold2 + fuseSideH / 2}" font-family="Arial" font-size="6" fill="#64748b">SISI KANAN</text>
    </g>
  `);

  // --- BAHAGIAN 2: EKOR MELINTANG (H-TAIL), EKOR TEGAK (V-TAIL) & FIREWALL ---
  const elevY = yRow2 + htailH * 0.65;
  parts.push(`
    <g id="tail-parts">
      <text x="${pad}" y="${yRow2 - 5}" font-family="Arial" font-size="7" font-weight="bold" fill="#334155">2. EKOR MELINTANG (H-TAIL), EKOR TEGAK (V-TAIL) &amp; FIREWALL</text>
      <!-- H-Tail -->
      <rect x="${pad}" y="${yRow2}" width="${htailW}" height="${htailH}" fill="#f8fafc" stroke="#dc2626" stroke-width="0.8"/>
      <line x1="${pad}" y1="${elevY}" x2="${pad + htailW}" y2="${elevY}" stroke="#16a34a" stroke-width="0.8" stroke-dasharray="5 2"/>
      <text x="${pad + 8}" y="${yRow2 + 12}" font-family="Arial" font-size="6" fill="#334155">H-TAIL (${htailW} × ${htailH} mm)</text>
      <text x="${pad + 8}" y="${elevY + 10}" font-family="Arial" font-size="5.5" fill="#15803d">ELEVATOR (Bevel 45°)</text>

      <!-- V-Tail -->
      <g transform="translate(${(pad + htailW + 24).toFixed(1)}, ${yRow2.toFixed(1)})">
        <path d="M 0 ${vtailH} L ${vtailW} ${vtailH} L ${vtailW} ${vtailH * 0.15} L ${vtailW * 0.35} 0 Z"
              fill="#f8fafc" stroke="#dc2626" stroke-width="0.8"/>
        <line x1="${vtailW * 0.68}" y1="${vtailH * 0.08}" x2="${vtailW * 0.68}" y2="${vtailH}" stroke="#16a34a" stroke-width="0.8" stroke-dasharray="5 2"/>
        <text x="6" y="${vtailH - 8}" font-family="Arial" font-size="5.5" fill="#334155">V-TAIL (${vtailW}×${vtailH})</text>
      </g>

      <!-- Firewall & Former Tengah -->
      <g transform="translate(${(pad + htailW + vtailW + 48).toFixed(1)}, ${yRow2.toFixed(1)})">
        <rect x="0" y="0" width="${fuseBottomH}" height="${fuseSideH}" fill="#fef3c7" stroke="#dc2626" stroke-width="0.8"/>
        <circle cx="${fuseBottomH / 2}" cy="${fuseSideH / 2}" r="2" fill="#dc2626"/>
        <text x="${fuseBottomH / 2}" y="${fuseSideH + 9}" text-anchor="middle" font-family="Arial" font-size="5.5" fill="#92400e">FIREWALL (Papan Lapis)</text>
      </g>
    </g>
  `);

  // --- BAHAGIAN 3: TEMPLAT WING RIBS (LENGKAP DENGAN LUBANG POTONGAN SPAR) ---
  let curX = pad;
  let curY = yRow3;
  parts.push(`<text x="${pad}" y="${yRow3 - 8}" font-family="Arial" font-size="7" font-weight="bold" fill="#334155">3. TEMPLAT WING RIBS (POTONG ${p.numRibsPerSide * 2 * (g.isBiplane ? 2 : 1)} KEPING — TERMASUK SLOT RASUK ${spar.shortName})</text>`);

  const nUniqueRibs = Math.min(4, p.numRibsPerSide + 1);
  for (let i = 0; i < nUniqueRibs; i++) {
    const u = i / Math.max(1, nUniqueRibs - 1);
    const chord = getLocalChordMm(u, p);
    const pts = generateAirfoil2D(chord, p.airfoilType, 20);
    const minY = Math.min(...pts.map((pt) => pt.y));
    const maxY = Math.max(...pts.map((pt) => pt.y));
    const ribH = maxY - minY;

    if (curX + chord + 18 > sheetW) {
      curX = pad;
      curY += ribMaxH + 14;
    }

    const baseY = curY + maxY + 6;
    const d = pts.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${(curX + pt.x).toFixed(2)} ${(baseY - pt.y).toFixed(2)}`).join(' ') + ' Z';

    // Slot potongan spar pada 30% chord
    const slotX = curX + chord * 0.30;
    const slotY = baseY - (chord * analysis.airfoil.thicknessRatio * 0.42);
    const slotHtml = spar.shape === 'tube'
      ? `<circle cx="${slotX.toFixed(2)}" cy="${slotY.toFixed(2)}" r="${(spar.heightMm / 2).toFixed(2)}" fill="#ffffff" stroke="#dc2626" stroke-width="0.7"/>`
      : `<rect x="${(slotX - spar.widthMm / 2).toFixed(2)}" y="${(slotY - spar.heightMm / 2).toFixed(2)}" width="${spar.widthMm.toFixed(2)}" height="${spar.heightMm.toFixed(2)}" fill="#ffffff" stroke="#dc2626" stroke-width="0.7"/>`;

    parts.push(`
      <g>
        <path d="${d}" fill="#eff6ff" stroke="#dc2626" stroke-width="0.8"/>
        ${slotHtml}
        <text x="${(curX + 4).toFixed(1)}" y="${(baseY + Math.abs(minY) + 9).toFixed(1)}" font-family="Arial" font-size="5.5" fill="#334155">
          RIB u=${(u * 100).toFixed(0)}% (c=${chord.toFixed(0)}mm)
        </text>
      </g>
    `);

    curX += chord + 18;
  }

  // Nota Panduan Potongan Kulit Sayap
  const wingSkinChordMm = p.airfoilType === 'flat_plate' ? p.rootChordMm : (p.rootChordMm * 2.08);
  parts.push(`
    <g transform="translate(${pad}, ${(sheetH - 36).toFixed(1)})">
      <rect x="0" y="0" width="${(sheetW - 2 * pad).toFixed(1)}" height="24" rx="3" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.6"/>
      <text x="8" y="10" font-family="Arial" font-size="6" font-weight="bold" fill="#0f172a">
        NOTA POTONGAN KULIT SAYAP (${analysis.airfoil.name}):
      </text>
      <text x="8" y="19" font-family="Arial" font-size="5.5" fill="#334155">
        Potong kepingan segi empat tepat sepanjang ${(p.spanMm / 2).toFixed(0)} mm × ${wingSkinChordMm.toFixed(0)} mm (×2 belah${g.isBiplane ? ', ×2 sayap untuk Biplane' : ''}). Kelar 50% (Score) di garis pinggir hadapan &amp; lipat mengelilingi Rib + Rasuk ${spar.shortName}.
      </text>
    </g>
  `);

  return {
    svgText: `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW.toFixed(1)}mm" height="${sheetH.toFixed(1)}mm" viewBox="0 0 ${sheetW.toFixed(1)} ${sheetH.toFixed(1)}">\n${parts.join('\n')}\n</svg>`,
    widthMm: sheetW,
    heightMm: sheetH
  };
}

// Penjana HTML Cetak Berjubin A4 (A4 Tiled Print 1:1) — Pelajar terus cetak atas kertas A4 biasa & cantum!
export function generateA4TiledHTML(analysis) {
  const { svgText, widthMm, heightMm } = generateCuttingPlanSVG(analysis);
  const innerSvg = svgText.replace(/^<\?xml[^>]*>\s*/, '').replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

  // Saiz boleh cetak A4 Landskap (277mm x 190mm dengan margin 10mm)
  const tileW = 270;
  const tileH = 185;
  const cols = Math.ceil(widthMm / tileW);
  const rows = Math.ceil(heightMm / tileH);

  let pagesHtml = '';
  let pageNo = 1;
  const totalPages = cols * rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const vx = c * tileW;
      const vy = r * tileH;
      pagesHtml += `
        <div class="a4-page">
          <div class="tile-meta">Jubin Baris ${r + 1}, Lajur ${c + 1} (Halaman ${pageNo}/${totalPages}) — Pastikan tetapan cetak: Skala 100% / Actual Size (A4 Landskap)</div>
          <svg xmlns="http://www.w3.org/2000/svg" width="${tileW}mm" height="${tileH}mm" viewBox="${vx} ${vy} ${tileW} ${tileH}">
            ${innerSvg}
            <!-- Tanda penjajaran sudut -->
            <rect x="${vx}" y="${vy}" width="${tileW}" height="${tileH}" fill="none" stroke="#94a3b8" stroke-width="0.4" stroke-dasharray="3 3"/>
          </svg>
        </div>
      `;
      pageNo++;
    }
  }

  return `<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="UTF-8"/>
<title>Pelan Potongan A4 Berjubin (1:1) — Studio CAD Pesawat RC</title>
<style>
  @page { size: A4 landscape; margin: 8mm; }
  body { margin: 0; font-family: Arial, sans-serif; background: #e2e8f0; }
  .toolbar { background: #0f172a; color: #fff; padding: 10px 18px; display: flex; justify-content: space-between; align-items: center; }
  .toolbar button { background: #2563eb; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: bold; cursor: pointer; }
  .a4-page { width: 277mm; height: 192mm; background: #fff; margin: 12px auto; padding: 3mm; box-shadow: 0 2px 8px rgba(0,0,0,0.15); page-break-after: always; box-sizing: border-box; }
  .tile-meta { font-size: 9px; color: #475569; margin-bottom: 2mm; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none; }
    .a4-page { margin: 0; box-shadow: none; padding: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <div><strong>Pelan Potongan Berjubin A4 (Skala 1:1)</strong> — Jumlah: ${totalPages} helai (${cols} lajur × ${rows} baris)</div>
    <button onclick="window.print()">Cetak Sekarang (Skala 100%)</button>
  </div>
  ${pagesHtml}
</body>
</html>`;
}
