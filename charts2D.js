// Graf 2D Interaktif SVG untuk Panel Kanan (Profil Aerofoil, Taburan Daya Angkat LLT & Momen Lenturan Rasuk)
import { generateAirfoil2D } from './aeroStructMath.js';

export function renderRightCharts(analysis, refAnalysis, targets) {
  renderAirfoilProfile(analysis, targets.airfoilSvg);
  renderSpanLiftChart(analysis, refAnalysis, targets.liftSvg);
  renderBendingChart(analysis, refAnalysis, targets.momentSvg);
}

function renderAirfoilProfile(analysis, svgEl) {
  if (!svgEl) return;
  const p = analysis.p;
  const pts = generateAirfoil2D(100, p.airfoilType, 20);
  const W = 280, H = 76;
  const scaleX = 2.25;
  const scaleY = 2.25;
  const ox = 28;
  const oy = 52;

  const d = pts
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(ox + pt.x * scaleX).toFixed(1)} ${(oy - pt.y * scaleY).toFixed(1)}`)
    .join(' ') + ' Z';

  // Kedudukan Rasuk (Spar) di 30% chord
  const sparX = ox + 30 * scaleX;
  const sparY = oy - (analysis.airfoil.thicknessRatio * 100 * 0.42) * scaleY;
  const sparW = Math.max(4, (analysis.spar.widthMm / p.rootChordMm) * 100 * scaleX);
  const sparH = Math.max(4, (analysis.spar.heightMm / p.rootChordMm) * 100 * scaleY);
  const isAlu = analysis.spar.id.startsWith('alu');

  svgEl.innerHTML = `
    <line x1="16" y1="${oy}" x2="${W - 14}" y2="${oy}" stroke="#cbd5e1" stroke-dasharray="3 3" stroke-width="1"/>
    <path d="${d}" fill="#dbeafe" stroke="#2563eb" stroke-width="1.8"/>
    <rect x="${(sparX - sparW / 2).toFixed(1)}" y="${(sparY - sparH / 2).toFixed(1)}" width="${sparW.toFixed(1)}" height="${sparH.toFixed(1)}"
      rx="${analysis.spar.shape === 'tube' ? (sparH / 2).toFixed(1) : '1'}"
      fill="${isAlu ? '#94a3b8' : '#1e293b'}" stroke="#0f172a" stroke-width="1"/>
    <text x="${ox}" y="14" font-size="9.5" font-weight="600" fill="#334155">${analysis.airfoil.name.split(' (')[0]}</text>
    <text x="${W - 14}" y="14" text-anchor="end" font-size="9" fill="#64748b">Spar: ${analysis.spar.shortName}</text>
    <text x="${ox}" y="${H - 4}" font-size="8.5" fill="#64748b">LE (0%)</text>
    <text x="${ox + 100 * scaleX}" y="${H - 4}" text-anchor="end" font-size="8.5" fill="#64748b">TE (100%)</text>
  `;
}

function renderSpanLiftChart(analysis, refAnalysis, svgEl) {
  if (!svgEl) return;
  const W = 280, H = 92;
  const padL = 32, padR = 12, padT = 16, padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const st = analysis.stations;
  const refSt = refAnalysis ? refAnalysis.stations : null;
  const maxCl = Math.max(
    analysis.airfoil.clMax * 1.05,
    ...st.map((s) => s.clLocal),
    ...(refSt ? refSt.map((s) => s.clLocal) : [0])
  );

  const toX = (u) => padL + u * plotW;
  const toY = (cl) => padT + plotH - (Math.max(0, cl) / Math.max(maxCl, 0.5)) * plotH;

  const pathCurr = st.map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(s.u).toFixed(1)} ${toY(s.clLocal).toFixed(1)}`).join(' ');
  const areaCurr = `${pathCurr} L ${toX(1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${toX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  let refPathHtml = '';
  if (refSt) {
    const pathRef = refSt.map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(s.u).toFixed(1)} ${toY(s.clLocal).toFixed(1)}`).join(' ');
    refPathHtml = `<path d="${pathRef}" fill="none" stroke="#9333ea" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  }

  const clMaxY = toY(analysis.airfoil.clMax);

  svgEl.innerHTML = `
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#cbd5e1" stroke-width="1"/>
    <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#cbd5e1" stroke-width="1"/>
    <line x1="${padL}" y1="${clMaxY.toFixed(1)}" x2="${W - padR}" y2="${clMaxY.toFixed(1)}" stroke="#ef4444" stroke-dasharray="3 3" stroke-width="1"/>
    <text x="${W - padR}" y="${(clMaxY - 3).toFixed(1)}" text-anchor="end" font-size="8" fill="#ef4444">CL max (${analysis.airfoil.clMax.toFixed(2)})</text>
    <path d="${areaCurr}" fill="#2563eb" fill-opacity="0.10"/>
    ${refPathHtml}
    <path d="${pathCurr}" fill="none" stroke="#2563eb" stroke-width="2"/>
    <text x="${padL}" y="11" font-size="9" font-weight="600" fill="#334155">Taburan Angkat Tempatan c_l(y)</text>
    <text x="${padL - 4}" y="${padT + 4}" text-anchor="end" font-size="8" fill="#64748b">${maxCl.toFixed(1)}</text>
    <text x="${padL - 4}" y="${padT + plotH}" text-anchor="end" font-size="8" fill="#64748b">0</text>
    <text x="${padL}" y="${H - 4}" font-size="8" fill="#64748b">Pangkal (0%)</text>
    <text x="${W - padR}" y="${H - 4}" text-anchor="end" font-size="8" fill="#64748b">Hujung (100%)</text>
  `;
}

function renderBendingChart(analysis, refAnalysis, svgEl) {
  if (!svgEl) return;
  const W = 280, H = 96;
  const padL = 34, padR = 12, padT = 16, padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const st = analysis.stations;
  const refSt = refAnalysis ? refAnalysis.stations : null;
  const maxM = Math.max(
    0.5,
    ...st.map((s) => s.momentNm),
    ...(refSt ? refSt.map((s) => s.momentNm) : [0])
  );

  const toX = (u) => padL + u * plotW;
  const toY = (m) => padT + plotH - (Math.max(0, m) / maxM) * plotH;

  const pathCurr = st.map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(s.u).toFixed(1)} ${toY(s.momentNm).toFixed(1)}`).join(' ');
  const areaCurr = `${pathCurr} L ${toX(1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${toX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  let refPathHtml = '';
  if (refSt) {
    const pathRef = refSt.map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(s.u).toFixed(1)} ${toY(s.momentNm).toFixed(1)}`).join(' ');
    refPathHtml = `<path d="${pathRef}" fill="none" stroke="#9333ea" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  }

  const strokeCol = analysis.struct.safetyFactor < 1.3 ? '#dc2626' : (analysis.struct.safetyFactor < 2.0 ? '#d97706' : '#059669');

  svgEl.innerHTML = `
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#cbd5e1" stroke-width="1"/>
    <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#cbd5e1" stroke-width="1"/>
    <path d="${areaCurr}" fill="${strokeCol}" fill-opacity="0.12"/>
    ${refPathHtml}
    <path d="${pathCurr}" fill="none" stroke="${strokeCol}" stroke-width="2"/>
    <text x="${padL}" y="11" font-size="9" font-weight="600" fill="#334155">Momen Lenturan M(y) @ ${analysis.p.loadFactorG.toFixed(1)}g</text>
    <text x="${W - padR}" y="11" text-anchor="end" font-size="8.5" font-weight="600" fill="${strokeCol}">SF ${analysis.struct.safetyFactor.toFixed(1)}x</text>
    <text x="${padL - 4}" y="${padT + 4}" text-anchor="end" font-size="8" fill="#64748b">${maxM.toFixed(1)}</text>
    <text x="${padL - 4}" y="${padT + plotH}" text-anchor="end" font-size="8" fill="#64748b">0 Nm</text>
    <text x="${padL}" y="${H - 4}" font-size="8" fill="#64748b">Pangkal</text>
    <text x="${W - padR}" y="${H - 4}" text-anchor="end" font-size="8" fill="#64748b">δ hujung: ${analysis.struct.tipDeflectionMm.toFixed(1)} mm</text>
  `;
}
