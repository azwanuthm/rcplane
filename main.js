// Pengawal Utama Studio CAD Pesawat RC (UI, 3D Three.js, Graf 2D, Pelan SVG & Web Worker STEP)
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import {
  PRESETS,
  SKIN_MATERIALS,
  SPAR_MATERIALS,
  AIRFOIL_TYPES,
  MOTORS,
  PROPELLERS,
  BATTERIES,
  ESCS
} from './presets.js';
import { analyzePlane } from './aeroStructMath.js';
import { createViewer } from './viewer3D.js';
import { buildRCPlane3D } from './planeBuilder.js';
import { renderRightCharts } from './charts2D.js';
import { generateCuttingPlanSVG, generateA4TiledHTML } from './planExporter.js';
import { generateLearningReportHTML } from './reportExporter.js';

let currentParams = { ...PRESETS.trainer.params };
let activePresetId = 'trainer';
let currentAnalysis = null;
let refAnalysis = null;
let xrayMode = false;
let sceneRefs = { propGroup: null, anchors: null };
let cadWorker = null;

const viewer = createViewer(document.getElementById('canvas-container'));

// --- BANTUAN MUAT TURUN FAIL ---
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- INISIALISASI DROPDOWN & PRATETAP ---
function populateSelect(elId, dict) {
  const el = document.getElementById(elId);
  el.innerHTML = Object.values(dict)
    .map((item) => `<option value="${item.id}">${item.name}</option>`)
    .join('');
}

function initUI() {
  populateSelect('inp-airfoilType', AIRFOIL_TYPES);
  populateSelect('inp-skinMaterial', SKIN_MATERIALS);
  populateSelect('inp-sparMaterial', SPAR_MATERIALS);
  populateSelect('inp-motorId', MOTORS);
  populateSelect('inp-propId', PROPELLERS);
  populateSelect('inp-batteryId', BATTERIES);
  populateSelect('inp-escId', ESCS);

  // Kad Pratetap
  const pGrid = document.getElementById('preset-grid');
  pGrid.innerHTML = Object.values(PRESETS)
    .map(
      (pr) => `
      <button data-preset="${pr.id}" class="preset-btn text-left p-2 rounded-xl border border-slate-200 hover:border-blue-400 transition">
        <div class="font-bold text-[11px] leading-tight">${pr.name}</div>
        <div class="text-[9.5px] opacity-75 mt-0.5">${pr.tag}</div>
      </button>`
    )
    .join('');

  pGrid.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activePresetId = btn.dataset.preset;
      currentParams = { ...PRESETS[activePresetId].params };
      syncInputsFromParams();
      updateAll();
      viewer.setCameraView('iso', currentParams.spanMm);
    });
  });

  // Tab Panel Kiri
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        const active = b.dataset.tab === target;
        b.classList.toggle('bg-white', active);
        b.classList.toggle('text-blue-600', active);
        b.classList.toggle('shadow-sm', active);
        b.classList.toggle('text-slate-600', !active);
      });
      document.querySelectorAll('.tab-pane').forEach((pane) => {
        pane.classList.toggle('hidden', pane.id !== `tab-${target}`);
      });
      // Hidupkan X-Ray secara automatik bila masuk tab Struktur / Kuasa untuk bantu pelajar lihat dalaman
      if ((target === 'struct' || target === 'power') && !xrayMode) {
        xrayMode = true;
        document.getElementById('chk-xray').checked = true;
        rebuild3DOnly();
      }
    });
  });

  // Bar Kamera
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => viewer.setCameraView(btn.dataset.view, currentParams.spanMm));
  });
  document.getElementById('chk-xray').addEventListener('change', (e) => {
    xrayMode = e.target.checked;
    rebuild3DOnly();
  });
  document.getElementById('chk-section').addEventListener('change', (e) => {
    viewer.setSectionCut(e.target.checked);
  });

  // Bind semua input
  const bindIds = [
    'configType', 'airfoilType', 'spanMm', 'rootChordMm', 'taperRatio', 'dihedralDeg',
    'biplaneGapMm', 'biplaneStaggerMm', 'fuselageLenMm', 'fuselageWidthMm', 'fuselageHeightMm',
    'wingXFrac', 'htailSpanMm', 'htailChordMm', 'cruiseSpeedMs',
    'skinMaterial', 'sparMaterial', 'numRibsPerSide', 'loadFactorG',
    'motorId', 'propId', 'batteryId', 'escId', 'batteryPosFrac',
    'showColorMap', 'showFlow', 'showCallouts'
  ];

  bindIds.forEach((key) => {
    const el = document.getElementById(`inp-${key}`);
    if (!el) return;
    el.addEventListener('input', () => {
      if (el.type === 'checkbox') currentParams[key] = el.checked;
      else if (el.type === 'range') currentParams[key] = Number(el.value);
      else currentParams[key] = el.value;
      activePresetId = null;
      updateAll();
    });
  });

  // Kunci Rujukan (A)
  document.getElementById('btn-lock-ref').addEventListener('click', () => {
    refAnalysis = currentAnalysis;
    document.getElementById('ref-legend').classList.remove('hidden');
    renderRightCharts(currentAnalysis, refAnalysis, chartTargets);
  });
  document.getElementById('btn-clear-ref').addEventListener('click', () => {
    refAnalysis = null;
    document.getElementById('ref-legend').classList.add('hidden');
    renderRightCharts(currentAnalysis, refAnalysis, chartTargets);
  });

  // Butang Eksport
  document.getElementById('btn-export-svg').addEventListener('click', () => {
    const { svgText } = generateCuttingPlanSVG(currentAnalysis);
    downloadBlob(new Blob([svgText], { type: 'image/svg+xml' }), `pelan-rc-${currentParams.configType}-${currentParams.spanMm}mm.svg`);
  });

  document.getElementById('btn-export-a4').addEventListener('click', () => {
    const html = generateA4TiledHTML(currentAnalysis);
    const blob = new Blob([html], { type: 'text/html' });
    window.open(URL.createObjectURL(blob), '_blank');
  });

  document.getElementById('btn-export-report').addEventListener('click', () => {
    const html = generateLearningReportHTML(currentAnalysis);
    downloadBlob(new Blob([html], { type: 'text/html' }), `laporan-rc-${currentParams.configType}-${currentParams.spanMm}mm.html`);
  });

  document.getElementById('btn-export-stl').addEventListener('click', () => {
    const exporter = new STLExporter();
    const stlStr = exporter.parse(viewer.planeGroup);
    downloadBlob(new Blob([stlStr], { type: 'model/stl' }), `pesawat-rc-${currentParams.configType}.stl`);
  });

  document.getElementById('btn-step-wing').addEventListener('click', () => runStepExport('wing_spar'));
  document.getElementById('btn-step-full').addEventListener('click', () => runStepExport('full_plane'));
}

const chartTargets = {
  airfoilSvg: document.getElementById('svg-airfoil'),
  liftSvg: document.getElementById('svg-lift'),
  momentSvg: document.getElementById('svg-moment')
};

function syncInputsFromParams() {
  Object.entries(currentParams).forEach(([k, v]) => {
    const el = document.getElementById(`inp-${k}`);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = Boolean(v);
    else el.value = v;
  });
}

function updateLabelsAndCards(a) {
  const p = a.p;
  const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };

  setTxt('val-spanMm', `${p.spanMm} mm`);
  setTxt('val-rootChordMm', `${p.rootChordMm} mm`);
  setTxt('val-taperRatio', p.taperRatio.toFixed(2));
  setTxt('val-dihedralDeg', `${p.dihedralDeg.toFixed(1)}°`);
  setTxt('val-biplaneGapMm', `${p.biplaneGapMm} mm`);
  setTxt('val-biplaneStaggerMm', `${p.biplaneStaggerMm} mm`);
  setTxt('val-fuselageLenMm', `${p.fuselageLenMm} mm`);
  setTxt('val-fuselageWidthMm', `${p.fuselageWidthMm} mm`);
  setTxt('val-fuselageHeightMm', `${p.fuselageHeightMm} mm`);
  setTxt('val-htailSpanMm', `${p.htailSpanMm} mm`);
  setTxt('val-htailChordMm', `${p.htailChordMm} mm`);
  setTxt('val-cruiseSpeedMs', `${p.cruiseSpeedMs.toFixed(1)} m/s`);
  setTxt('val-loadFactorG', `${p.loadFactorG.toFixed(1)} g`);
  setTxt('val-numRibsPerSide', `${p.numRibsPerSide} keping`);
  setTxt('val-batteryPosFrac', `${(p.batteryPosFrac * 100).toFixed(0)}%`);
  setTxt('val-wingXFrac', `${(p.wingXFrac * 100).toFixed(0)}%`);
  setTxt('badge-config', p.configType.replace('_', '-').toUpperCase());

  document.getElementById('biplane-controls').classList.toggle('hidden', p.configType !== 'biplane');
  setTxt('skin-note', a.skin.note);
  setTxt('spar-note', a.spar.note);

  // Sorot butang pratetap aktif
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    const active = btn.dataset.preset === activePresetId;
    btn.classList.toggle('bg-blue-600', active);
    btn.classList.toggle('text-white', active);
    btn.classList.toggle('border-blue-600', active);
    btn.classList.toggle('bg-white', !active);
    btn.classList.toggle('text-slate-700', !active);
  });
  setTxt('preset-desc', activePresetId ? PRESETS[activePresetId].desc : 'Konfigurasi tersuai oleh pelajar — semak telemetri dan graf 2D di panel kanan.');

  // Ringkasan Struktur
  document.getElementById('struct-summary-box').innerHTML = `
    <div class="font-bold text-emerald-900">Analisis Rasuk (${a.spar.shortName})</div>
    <div class="flex justify-between"><span>Jisim Rasuk Sahaja:</span><strong>${a.mass.sparMassG.toFixed(1)} g</strong></div>
    <div class="flex justify-between"><span>Momen Pangkal (${p.loadFactorG.toFixed(1)}g):</span><strong>${a.struct.rootMomentNm.toFixed(2)} Nm</strong></div>
    <div class="flex justify-between"><span>Tegasan / Had Alah:</span><strong>${a.struct.sparStressMPa.toFixed(1)} / ${a.spar.yieldMPa} MPa</strong></div>
    <div class="flex justify-between"><span>Sumbangan Kekakuan Rasuk:</span><strong>${a.struct.sparSharePct.toFixed(0)}% EI</strong></div>
  `;

  // Senarai Jisim Ringkas di Tab Kuasa
  document.getElementById('mass-mini-list').innerHTML = a.mass.items
    .map((it) => `<div class="flex justify-between text-slate-600"><span>${it.name}</span><strong class="text-slate-900">${it.massG.toFixed(0)} g</strong></div>`)
    .join('') + `<div class="flex justify-between pt-1 mt-1 border-t border-slate-200 font-bold text-slate-900"><span>JUMLAH (AUW)</span><span>${a.mass.totalMassG.toFixed(0)} g</span></div>`;

  // Diagnostik Panel Kiri & Sepanduk Atas
  const sev = a.diagnostics.severity;
  const diagBox = document.getElementById('diag-box');
  const topAlert = document.getElementById('top-alert');
  const teleBadge = document.getElementById('tele-badge');

  if (sev === 'SEIMBANG') {
    diagBox.className = 'p-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-[11px] leading-snug';
    diagBox.innerHTML = '<strong>✓ Reka Bentuk Seimbang &amp; Sedia Bina</strong><br/>Kestabilan longitudinal (CG vs NP), kekuatan rasuk, dan kuasa tujahan berada dalam zon selamat.';
    topAlert.classList.add('hidden');
    teleBadge.className = 'px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
    teleBadge.textContent = 'SEIMBANG';
  } else {
    const isCrit = sev === 'KRITIKAL';
    diagBox.className = isCrit
      ? 'p-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 text-[11px] leading-snug space-y-1'
      : 'p-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-[11px] leading-snug space-y-1';
    diagBox.innerHTML = a.diagnostics.issues
      .map((iss) => `<div><strong>${iss.level === 'KRITIKAL' ? '✕' : '⚠'} ${iss.title}:</strong> ${iss.detail}</div>`)
      .join('');
    topAlert.className = isCrit
      ? 'pointer-events-auto px-3.5 py-1 rounded-full text-[11px] font-bold shadow-sm border bg-rose-50/95 text-rose-700 border-rose-300'
      : 'pointer-events-auto px-3.5 py-1 rounded-full text-[11px] font-bold shadow-sm border bg-amber-50/95 text-amber-800 border-amber-300';
    topAlert.textContent = `${sev}: ${a.diagnostics.issues[0].title}`;
    topAlert.classList.remove('hidden');
    teleBadge.className = isCrit
      ? 'px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-500/25 text-rose-300 border border-rose-500/50'
      : 'px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-500/25 text-amber-300 border border-amber-500/50';
    teleBadge.textContent = sev;
  }

  // Telemetri Kanan Bawah
  const rows = [
    ['Jisim Penuh (AUW)', `${a.mass.totalMassG.toFixed(0)} g (${a.mass.totalWeightN.toFixed(2)} N)`],
    ['Luas Sayap / AR', `${(a.geom.S_total * 100).toFixed(1)} dm² / ${a.geom.AR_eff.toFixed(1)}`],
    ['Wing Loading (Cubic)', `${a.aero.wingLoadingGdm2.toFixed(1)} g/dm² (${a.aero.cubicWingLoading.toFixed(1)})`],
    ['V_stall / V_cruise', `${a.aero.vStallMs.toFixed(1)} / ${p.cruiseSpeedMs.toFixed(1)} m/s`],
    ['Static Margin (CG→NP)', `${a.aero.staticMarginPct.toFixed(1)}% (${a.mass.cgFromNoseMm.toFixed(0)}→${a.aero.npFromNoseMm.toFixed(0)}mm)`],
    ['Nisbah L/D / VH', `${a.aero.glideRatioLD.toFixed(1)} / ${a.aero.V_H.toFixed(2)}`],
    [`Momen Root / SF (${p.loadFactorG.toFixed(1)}g)`, `${a.struct.rootMomentNm.toFixed(2)} Nm / ${a.struct.safetyFactor.toFixed(1)}×`],
    ['Pesongan Hujung Sayap', `${a.struct.tipDeflectionMm.toFixed(1)} mm (${a.struct.tipDeflectionPct.toFixed(1)}%)`],
    ['Tujahan / Nisbah T/W', `${a.propulsion.staticThrustGf.toFixed(0)} gf (${a.propulsion.thrustToWeight.toFixed(2)})`],
    ['Arus Puncak / Masa', `${a.propulsion.peakCurrentA.toFixed(1)}A / ~${a.propulsion.flightTimeMin.toFixed(0)} min`]
  ];
  document.getElementById('tele-rows').innerHTML = rows
    .map(([k, v]) => `<div class="flex justify-between"><span class="text-slate-400">${k}</span><span class="font-bold text-sky-300">${v}</span></div>`)
    .join('');
}

function rebuild3DOnly() {
  sceneRefs = buildRCPlane3D(viewer, currentAnalysis, { xray: xrayMode });
}

function updateAll() {
  currentAnalysis = analyzePlane(currentParams);
  updateLabelsAndCards(currentAnalysis);
  rebuild3DOnly();
  renderRightCharts(currentAnalysis, refAnalysis, chartTargets);
}

// --- EKSPORT STEP (WEB WORKER LAZY LOAD) ---
function runStepExport(mode) {
  const statusEl = document.getElementById('cad-status');
  statusEl.classList.remove('hidden');
  statusEl.textContent = 'Memulakan Web Worker CAD OpenCascade...';

  if (!cadWorker) {
    cadWorker = new Worker(new URL('./cad.worker.js', import.meta.url), { type: 'module' });
  }

  cadWorker.onmessage = (e) => {
    const { type, message, buffer } = e.data;
    if (type === 'progress') {
      statusEl.textContent = message;
    } else if (type === 'done') {
      statusEl.textContent = 'Siap! Fail .STEP Multi-Body (mm) sedang dimuat turun.';
      downloadBlob(new Blob([buffer], { type: 'application/step' }), `pesawat-rc-${mode}-${currentParams.spanMm}mm.step`);
    } else if (type === 'error') {
      statusEl.textContent = `Ralat eksport STEP: ${message}`;
    }
  };

  cadWorker.postMessage({ mode, params: currentParams });
}

// --- KEMAS KINI LABEL TERAPUNG 3D & GELUNG ANIMASI ---
const calloutEls = {
  cg: document.getElementById('callout-cg'),
  np: document.getElementById('callout-np'),
  spar: document.getElementById('callout-spar'),
  thrust: document.getElementById('callout-thrust')
};

function updateCallouts() {
  const show = currentParams.showCallouts && sceneRefs.anchors && currentAnalysis;
  Object.values(calloutEls).forEach((el) => el.classList.toggle('hidden', !show));
  if (!show) return;

  const a = currentAnalysis;
  const labels = {
    cg: `<strong>CG</strong> ${a.mass.cgFromNoseMm.toFixed(0)}mm (${a.mass.cgPctMAC.toFixed(0)}% MAC)`,
    np: `<strong>NP</strong> ${a.aero.npFromNoseMm.toFixed(0)}mm · SM ${a.aero.staticMarginPct.toFixed(1)}%`,
    spar: `<strong>${a.spar.shortName}</strong> · SF ${a.struct.safetyFactor.toFixed(1)}× · δ ${a.struct.tipDeflectionMm.toFixed(1)}mm`,
    thrust: `<strong>${a.propulsion.staticThrustGf.toFixed(0)} gf</strong> · T/W ${a.propulsion.thrustToWeight.toFixed(2)}`
  };

  for (const key of Object.keys(calloutEls)) {
    const pos = viewer.projectToScreen(sceneRefs.anchors[key]);
    const el = calloutEls[key];
    if (pos.visible) {
      el.style.left = `${pos.x.toFixed(0)}px`;
      el.style.top = `${(pos.y - 12).toFixed(0)}px`;
      el.innerHTML = labels[key];
    } else {
      el.classList.add('hidden');
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  if (sceneRefs.propGroup) {
    sceneRefs.propGroup.rotation.x += 0.35;
  }
  viewer.controls.update();
  viewer.renderer.render(viewer.scene, viewer.camera);
  updateCallouts();
}

// Mula Aplikasi
initUI();
syncInputsFromParams();
updateAll();
viewer.setCameraView('iso', currentParams.spanMm);
animate();
