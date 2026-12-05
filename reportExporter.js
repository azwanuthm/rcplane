// Penjana Laporan Kejuruteraan & Pembelajaran Kendiri Sedia Cetak (.html Luar Talian 100%)
import { analyzePlane } from './aeroStructMath.js';

function gaugeBar(label, val, min, max, optLo, optHi, unit) {
  const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
  const loPct = Math.max(0, Math.min(100, ((optLo - min) / (max - min)) * 100));
  const hiPct = Math.max(0, Math.min(100, ((optHi - min) / (max - min)) * 100));
  const ok = val >= optLo && val <= optHi;
  return `
    <div style="margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
        <strong>${label}</strong>
        <span style="color:${ok ? '#059669' : '#d97706'};font-weight:700;">${val.toFixed(1)} ${unit} <span style="font-weight:400;color:#64748b;">(Sasaran: ${optLo}–${optHi} ${unit})</span></span>
      </div>
      <div style="position:relative;height:12px;background:#e2e8f0;border-radius:6px;overflow:hidden;">
        <div style="position:absolute;left:${loPct}%;width:${hiPct - loPct}%;top:0;bottom:0;background:#bbf7d0;"></div>
        <div style="position:absolute;left:calc(${pct}% - 4px);top:1px;width:8px;height:10px;background:${ok ? '#059669' : '#dc2626'};border-radius:3px;"></div>
      </div>
    </div>
  `;
}

export function generateLearningReportHTML(analysis) {
  const p = analysis.p;
  const g = analysis.geom;
  const m = analysis.mass;
  const a = analysis.aero;
  const s = analysis.struct;
  const pr = analysis.propulsion;

  // Simulasi Mini Automatik "What-If Trade-Off"
  const scenarios = [
    {
      label: 'Tukar Rasuk ke Aluminium 8×8 Tiub',
      res: analyzePlane({ ...p, sparMaterial: 'alu_box' })
    },
    {
      label: 'Tukar Rasuk ke Jalur Foam Sahaja (Tanpa Rasuk Keras)',
      res: analyzePlane({ ...p, sparMaterial: 'foam_spar' })
    },
    {
      label: 'Undurkan Bateri +8% Panjang Fiuslaj',
      res: analyzePlane({ ...p, batteryPosFrac: Math.min(0.50, p.batteryPosFrac + 0.08) })
    },
    {
      label: 'Besarkan Rentang Sayap +15%',
      res: analyzePlane({ ...p, spanMm: Math.min(1800, p.spanMm * 1.15) })
    }
  ];

  // Graf SVG Taburan Angkat & Momen Lenturan Terbenam
  const st = analysis.stations;
  const maxCl = Math.max(analysis.airfoil.clMax * 1.05, ...st.map((x) => x.clLocal));
  const maxM = Math.max(0.5, ...st.map((x) => x.momentNm));
  const W = 540, H = 170, padL = 42, padR = 20, padT = 20, padB = 28;
  const pW = W - padL - padR, pH = H - padT - padB;

  const liftPath = st.map((x, i) => `${i === 0 ? 'M' : 'L'} ${(padL + x.u * pW).toFixed(1)} ${(padT + pH - (x.clLocal / maxCl) * pH).toFixed(1)}`).join(' ');
  const momPath = st.map((x, i) => `${i === 0 ? 'M' : 'L'} ${(padL + x.u * pW).toFixed(1)} ${(padT + pH - (x.momentNm / maxM) * pH).toFixed(1)}`).join(' ');

  const statusBadge = analysis.diagnostics.severity === 'SEIMBANG'
    ? '<span style="background:#dcfce7;color:#166534;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px;">SEIMBANG &amp; SEDIA BINA</span>'
    : (analysis.diagnostics.severity === 'AMARAN'
      ? '<span style="background:#fef3c7;color:#92400e;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px;">PERLU SEMAKAN (AMARAN)</span>'
      : '<span style="background:#fee2e2;color:#991b1b;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px;">KRITIKAL — TIDAK SELAMAT TERBANG</span>');

  const massRows = m.items.map((it) => {
    const pct = (it.massG / m.totalMassG) * 100;
    return `<tr>
      <td>${it.name}</td>
      <td style="text-align:right;">${it.massG.toFixed(1)} g</td>
      <td style="text-align:right;">${pct.toFixed(1)}%</td>
      <td style="text-align:right;">${it.xMm.toFixed(0)} mm</td>
      <td><div style="background:#e2e8f0;height:8px;border-radius:4px;overflow:hidden;"><div style="background:#2563eb;height:100%;width:${pct.toFixed(1)}%;"></div></div></td>
    </tr>`;
  }).join('');

  const stationRows = st.filter((_, i) => i % 2 === 0 || i === st.length - 1).map((x) => `
    <tr>
      <td>${(x.u * 100).toFixed(0)}%</td>
      <td>${x.yMm.toFixed(0)} mm</td>
      <td>${x.chordMm.toFixed(0)} mm</td>
      <td>${x.clLocal.toFixed(3)}</td>
      <td>${x.loadNpm.toFixed(1)} N/m</td>
      <td>${x.shearN.toFixed(2)} N</td>
      <td><strong>${x.momentNm.toFixed(2)} Nm</strong></td>
      <td>${x.deflectionMm.toFixed(1)} mm</td>
    </tr>
  `).join('');

  const whatIfRows = scenarios.map((sc) => {
    const r = sc.res;
    const dMass = r.mass.totalMassG - m.totalMassG;
    const dSM = r.aero.staticMarginPct - a.staticMarginPct;
    return `<tr>
      <td><strong>${sc.label}</strong></td>
      <td>${r.mass.totalMassG.toFixed(0)} g (${dMass >= 0 ? '+' : ''}${dMass.toFixed(0)}g)</td>
      <td>${r.aero.staticMarginPct.toFixed(1)}% (${dSM >= 0 ? '+' : ''}${dSM.toFixed(1)}%)</td>
      <td>${r.struct.safetyFactor.toFixed(1)}×</td>
      <td>${r.struct.tipDeflectionMm.toFixed(1)} mm</td>
      <td><strong>${r.diagnostics.severity}</strong></td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="UTF-8"/>
<title>Laporan Reka Bentuk &amp; Pembelajaran Kendiri — Studio CAD Pesawat RC</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; line-height: 1.5; max-width: 820px; margin: 0 auto; padding: 20px; background: #fff; }
  h1 { font-size: 22px; margin: 0 0 4px; color: #0f172a; }
  h2 { font-size: 15px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #2563eb; color: #1e3a8a; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  .kpi { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; }
  .kpi .lbl { font-size: 11px; color: #64748b; }
  .kpi .val { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin: 10px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  th { background: #f1f5f9; font-weight: 700; color: #334155; }
  .box { background: #f8fafc; border-left: 4px solid #2563eb; padding: 10px 14px; border-radius: 6px; margin: 10px 0; font-size: 12.5px; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .wrong { background: #fef2f2; border: 1px solid #fecaca; padding: 10px; border-radius: 8px; font-size: 12px; }
  .right { background: #f0fdf4; border: 1px solid #bbf7d0; padding: 10px; border-radius: 8px; font-size: 12px; }
  .print-btn { float: right; background: #2563eb; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-weight: 700; cursor: pointer; }
  @media print { .print-btn { display: none; } body { padding: 0; } }
</style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">Cetak / Simpan PDF A4</button>
  <h1>Laporan Kejuruteraan &amp; Pembelajaran Kendiri: Pesawat RC</h1>
  <div style="font-size:12px;color:#64748b;margin-bottom:10px;">
    Konfigurasi: <strong>${p.configType.toUpperCase()}</strong> | Profil: <strong>${analysis.airfoil.name}</strong> | Struktur: <strong>${analysis.skin.shortName} + ${analysis.spar.shortName}</strong> &nbsp; ${statusBadge}
  </div>

  <div class="kpi-grid">
    <div class="kpi"><div class="lbl">Jisim Penuh (AUW)</div><div class="val">${m.totalMassG.toFixed(0)} g</div><div class="lbl">Wing Loading: ${a.wingLoadingGdm2.toFixed(1)} g/dm<sup>2</sup></div></div>
    <div class="kpi"><div class="lbl">Static Margin (SM)</div><div class="val">${a.staticMarginPct.toFixed(1)}%</div><div class="lbl">CG: ${m.cgFromNoseMm.toFixed(0)}mm | NP: ${a.npFromNoseMm.toFixed(0)}mm</div></div>
    <div class="kpi"><div class="lbl">Safety Factor (${p.loadFactorG.toFixed(1)}g)</div><div class="val">${s.safetyFactor.toFixed(1)}&times;</div><div class="lbl">&delta; Hujung: ${s.tipDeflectionMm.toFixed(1)} mm (${s.tipDeflectionPct.toFixed(1)}%)</div></div>
    <div class="kpi"><div class="lbl">Nisbah Tujahan (T/W)</div><div class="val">${pr.thrustToWeight.toFixed(2)}</div><div class="lbl">Masa Terbang: ~${pr.flightTimeMin.toFixed(0)} min</div></div>
  </div>

  <div class="box">
    <strong>Falsafah Reka Bentuk &amp; Gelung Tertutup (Aero &harr; Struktur &harr; CG):</strong><br/>
    Reka bentuk pesawat RC yang berjaya bukan sekadar memilih sayap yang cantik. Berat rasuk (${analysis.spar.shortName}: ${m.sparMassG.toFixed(0)} g) dan kedudukan bateri (${analysis.batt.name} pada ${g.battX_Mm.toFixed(0)} mm dari muncung) menentukan kedudukan <strong>Pusat Graviti (CG)</strong>. Untuk terbang stabil, CG mesti berada di hadapan <strong>Titik Neutral (NP)</strong> dengan <em>Static Margin</em> antara 8% hingga 18%. Pada masa yang sama, daya angkat yang dijana pada manuver ${p.loadFactorG.toFixed(1)}g menghasilkan momen lenturan pangkal sayap <strong>${s.rootMomentNm.toFixed(2)} Nm</strong> yang mesti ditanggung oleh rasuk tanpa patah atau melendut keterlaluan.
  </div>

  <h2>1. Penanda Aras Industri (Sanity Check Gauges)</h2>
  ${gaugeBar('Static Margin (Kestabilan Longitudinal)', a.staticMarginPct, 0, 30, 8, 18, '%')}
  ${gaugeBar('Cubic Wing Loading (Kemudahan Terbang RC)', a.cubicWingLoading, 2, 16, 4, 9, 'oz/ft³')}
  ${gaugeBar('Safety Factor Struktur Rasuk', Math.min(12, s.safetyFactor), 0, 12, 2.0, 12, '×')}
  ${gaugeBar('Nisbah Tujahan-kepada-Berat (T/W)', pr.thrustToWeight, 0.3, 2.0, 0.85, 1.6, '')}

  <h2>2. Graf Vektor: Taburan Daya Angkat (LLT) &amp; Momen Lenturan Sayap</h2>
  <div class="two-col">
    <div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;border:1px solid #e2e8f0;border-radius:8px;background:#fff;">
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + pH}" stroke="#94a3b8"/>
        <line x1="${padL}" y1="${padT + pH}" x2="${W - padR}" y2="${padT + pH}" stroke="#94a3b8"/>
        <path d="${liftPath}" fill="none" stroke="#2563eb" stroke-width="2.5"/>
        <text x="${padL}" y="14" font-size="11" font-weight="bold" fill="#1e3a8a">Taburan Pekali Angkat Tempatan c_l(y) @ V = ${p.cruiseSpeedMs.toFixed(1)} m/s</text>
        <text x="${padL}" y="${H - 8}" font-size="10" fill="#64748b">Pangkal (0%)</text>
        <text x="${W - padR}" y="${H - 8}" text-anchor="end" font-size="10" fill="#64748b">Hujung Sayap (100%)</text>
      </svg>
    </div>
    <div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;border:1px solid #e2e8f0;border-radius:8px;background:#fff;">
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + pH}" stroke="#94a3b8"/>
        <line x1="${padL}" y1="${padT + pH}" x2="${W - padR}" y2="${padT + pH}" stroke="#94a3b8"/>
        <path d="${momPath}" fill="none" stroke="#059669" stroke-width="2.5"/>
        <text x="${padL}" y="14" font-size="11" font-weight="bold" fill="#065f46">Momen Lenturan M(y) pada ${p.loadFactorG.toFixed(1)}g (Puncak: ${s.rootMomentNm.toFixed(2)} Nm)</text>
        <text x="${padL}" y="${H - 8}" font-size="10" fill="#64748b">Pangkal (0 mm)</text>
        <text x="${W - padR}" y="${H - 8}" text-anchor="end" font-size="10" fill="#64748b">Hujung (${(p.spanMm / 2).toFixed(0)} mm)</text>
      </svg>
    </div>
  </div>

  <h2>3. Jadual Bajet Jisim &amp; Pengiraan Pusat Graviti (CG)</h2>
  <table>
    <thead><tr><th>Komponen</th><th style="text-align:right;">Jisim</th><th style="text-align:right;">Peratus</th><th style="text-align:right;">Jarak X dari Muncung</th><th>Sumbangan</th></tr></thead>
    <tbody>
      ${massRows}
      <tr style="background:#f1f5f9;font-weight:700;"><td>JUMLAH / PUSAT GRAVITI (CG)</td><td style="text-align:right;">${m.totalMassG.toFixed(1)} g</td><td style="text-align:right;">100%</td><td style="text-align:right;">${m.cgFromNoseMm.toFixed(1)} mm (${m.cgPctMAC.toFixed(1)}% MAC)</td><td>NP = ${a.npFromNoseMm.toFixed(1)} mm</td></tr>
    </tbody>
  </table>

  <h2>4. Jadual Taburan Beban &amp; Struktur Sepanjang Separuh Rentang</h2>
  <table>
    <thead><tr><th>Stesen (u)</th><th>y (mm)</th><th>Chord</th><th>c<sub>l</sub></th><th>Beban L'(y)</th><th>Daya Ricih V(y)</th><th>Momen M(y)</th><th>Pesongan &delta;(y)</th></tr></thead>
    <tbody>${stationRows}</tbody>
  </table>

  <h2>5. Analisis Kepekaan "What-If Trade-Off" (Bina Gerak Hati Jurutera)</h2>
  <p style="font-size:12px;margin:4px 0 8px;">Jadual ini menjalankan 4 simulasi perubahan reka bentuk secara automatik untuk menunjukkan kesan rantaian terhadap jisim, kestabilan, dan kekuatan:</p>
  <table>
    <thead><tr><th>Senario Perubahan</th><th>Jisim Penuh</th><th>Static Margin</th><th>Safety Factor</th><th>Pesongan Hujung</th><th>Status</th></tr></thead>
    <tbody>${whatIfRows}</tbody>
  </table>

  <h2>6. Perbandingan "Salah vs. Betul" &amp; Ralat Lazim Bengkel</h2>
  <div class="two-col">
    <div class="wrong">
      <strong>SALAH (Ralat Lazim Pelajar):</strong>
      <ul style="margin:6px 0 0 16px;padding:0;">
        <li>Mengabaikan kedudukan bateri sehingga CG terlajak ke belakang NP (<em>tail-heavy</em>) — pesawat terus mendongak dan terhempas sebaik dilancarkan.</li>
        <li>Meletakkan rasuk aluminium/karbon secara <strong>mendatar (flat)</strong> bukannya menegak — mengurangkan Momen Inersia <em>I = bh<sup>3</sup>/12</em> secara drastik.</li>
        <li>Menggunakan gam panas berlebihan di bahagian ekor yang menuntut pemberat tambahan di muncung.</li>
      </ul>
    </div>
    <div class="right">
      <strong>BETUL (Amalan Kejuruteraan Baik):</strong>
      <ul style="margin:6px 0 0 16px;padding:0;">
        <li>Uji imbangan jari di tanda CG (${m.cgFromNoseMm.toFixed(0)} mm dari muncung) sebelum penerbangan sulung; laras kedudukan bateri tanpa menambah timah.</li>
        <li>Pasang bar rasuk secara <strong>menegak</strong> pada kedudukan tebal maksimum profil (~30% chord) untuk memaksimumkan kekakuan lenturan <em>EI</em>.</li>
        <li>Gunakan pelan potongan 1:1 (kod warna Merah/Biru/Hijau) dan pastikan engsel dipotong bevel 45&deg; supaya servo tidak tersekat.</li>
      </ul>
    </div>
  </div>

  <h2>7. Glosari Istilah, Limitasi Model &amp; Panduan Semakan CFD/FEA</h2>
  <ul style="font-size:12px;margin:6px 0 10px 18px;">
    <li><strong>Static Margin (SM%):</strong> Jarak antara Titik Neutral (NP) dan Pusat Graviti (CG) dibahagikan dengan <em>Mean Aerodynamic Chord</em> (MAC). Nilai positif bermakna pesawat kembali stabil apabila diganggu angin.</li>
    <li><strong>Load Factor (n&middot;g):</strong> Gandaan daya angkat berbanding berat pesawat semasa membelok tajam atau menarik <em>elevator</em>. Penerbangan latihan biasanya 2.5g–3.5g.</li>
    <li><strong>Limitasi Model Analitikal:</strong> Enjin ini menggunakan Teori Garis Angkat Prandtl (1D kuasi-3D) dan teori rasuk Euler-Bernoulli. Kesan pemisahan aliran 3D, gangguan fiuslaj-sayap, dan ketidaksempurnaan gam tangan lazimnya menghasilkan perbezaan 8%–18% berbanding simulasi CFD/FEA penuh (SolidWorks Flow / ANSYS) atau ujian terowong angin — jadikan perbezaan ini bahan perbincangan kritikal dalam laporan makmal anda.</li>
  </ul>
</body>
</html>`;
}
