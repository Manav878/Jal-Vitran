/* ==========================================================================
   PS-1.2: Butibori Nagar Parishad Smart Water Supply Digital Twin Engine
   Deterministic Local Physics & Hydraulic Engine — Zero Paid APIs / Keys
   ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'butibori_scada_twin_v2';

  // ------------------------------------------------------------------------
  // 1. Field-Verified Mohgaon & Butibori Dataset
  // ------------------------------------------------------------------------
  var DATA = {
    meta: {
      municipality: 'Butibori Nagar Parishad',
      district: 'Nagpur, Maharashtra',
      homeCoords: [20.938, 79.000], // Tightly frames Mohgaon south to Butibori & MIDC
      mohgaonCoords: [20.9596, 79.0173], // Verified Mohgaon (Wardha Rd NH-44 / TGPCET)
      homeZoom: 13,
      minZoom: 12,
      wtpDesignMld: 3.60,
      wtpBuiltYear: 2018,
      effectiveDeliveryMld: 1.78,
      grossDemand2021Mld: 9.10,
      immediateDeficitMld: 7.32,
      rwrmLengthM: 3440,
      rwrmDiameterM: 0.250,
      rwrmC: 130,
      distributionLenKm: 55.0,
      activeConnections: 2820,
      totalProperties: 10629,
      serviceConnLenKm: 11.28, // Lp (4m avg x 2820 connections)
      slbCoveragePct: 33.16,
      meteringPct: 35.46,
      lpcdActualRange: '35–45',
      lpcdTarget: 135,
      costRecoveryPct: 72.65,
      qualityCompliancePct: 55.0,
      midcBulkRateInrKl: 11.0,
      baselinePressureM: 18.0,
      baselineNrwPct: 30.0,
      physicalLossShare: 0.70,
      minResidualHeadM: 12.0,
      tankerCapacityKl: 10.0,
      rwhPotential2038Mld: 0.36,
      stpReuse2038Mld: 11.23,
      stpSewage2038Mld: 15.17,
      wadgaonDam2038Mld: 6.20
    },

    regimes: {
      normal: { key: 'normal', label: 'Normal Monsoon', short: '100%', factor: 1.00, tone: 'emerald' },
      moderate: { key: 'moderate', label: 'Moderate Deficit', short: '70%', factor: 0.70, tone: 'amber' },
      drought: { key: 'drought', label: 'Severe Drought', short: '45%', factor: 0.45, tone: 'coral' }
    },

    verifiedCoords: [
      { id: 'MOHGAON', name: 'Mohgaon (Map Home / NH-44 / TGPCET)', coords: [20.9596, 79.0173], type: 'home', note: 'Home reference on Wardha Road NH-44 corridor' },
      { id: 'CORE', name: 'Butibori Town Core (NH-44)', coords: [20.9300, 79.0100], type: 'ref', note: 'Avg. elevation ~273–284 m MSL' },
      { id: 'MIDC_C6', name: 'MIDC Butibori Central (Zone C-6)', coords: [20.9420, 78.9488], type: 'midc', note: '284 m MSL industrial estate reference' },
      { id: 'MIDC_P2', name: 'MIDC Butibori Phase-II (Plot B-5)', coords: [20.9359, 78.9166], type: 'midc', note: 'Industrial bulk demand corridor' },
      { id: 'VENA_REF', name: 'MIDC South / Vena River Ref.', coords: [20.9259, 78.9577], type: 'river', note: 'Vena River ~2.5 km East of core' },
      { id: 'EAST_REF', name: 'Butibori East Reference', coords: [20.9365, 79.0337], type: 'ref', note: 'Eastern municipal boundary ref.' }
    ],

    schematicNodes: [
      { id: 'MEGHDOOT', name: 'Meghdoot CIDCO / MHADA Corridor', coords: [20.9410, 79.0125], kind: 'corridor' },
      { id: 'WTP_ESR', name: 'Vena WTP & Near WTP ESR (7.50 LL)', coords: [20.9240, 79.0240], kind: 'wtp' },
      { id: 'JIJAMATA', name: 'Near Jijamata School ESR (4.00 LL)', coords: [20.9275, 79.0055], kind: 'esr' },
      { id: 'WARD7', name: 'Ward 7 MIDC Bulk Fringe (₹11/kL)', coords: [20.9285, 78.9850], kind: 'bulk' },
      { id: 'WARD8', name: 'Ward 8 Choti Bori (Open-Well Zone)', coords: [20.9210, 79.0140], kind: 'tail' },
      { id: 'WARD4', name: 'Ward 4 Unpiped Tanker Zone (400 L/hh/2d)', coords: [20.9165, 79.0185], kind: 'tanker' }
    ],

    esrs: [
      { id: 'ESR-1', name: 'Near WTP ESR', capacityLl: 7.50, year: 2016, status: 'Active', coords: [20.9240, 79.0240], baseFillPct: 78 },
      { id: 'ESR-2', name: 'Near Jijamata School', capacityLl: 4.00, year: 2016, status: 'Active', coords: [20.9275, 79.0055], baseFillPct: 64 },
      { id: 'ESR-3', name: 'Navin Vasahat / Durga Temple', capacityLl: 1.30, year: 1983, status: 'Expired', coords: [20.9315, 79.0090], baseFillPct: 0 },
      { id: 'ESR-4', name: 'Near Khaparde School', capacityLl: 1.00, year: 1995, status: 'Expired', coords: [20.9295, 79.0130], baseFillPct: 0 },
      { id: 'ESR-5', name: 'Juni Vasahat / Kumbhar Pura', capacityLl: 1.00, year: 1990, status: 'Expired', coords: [20.9260, 79.0110], baseFillPct: 0 },
      { id: 'ESR-6', name: 'Choti Bori / ZP School', capacityLl: 0.30, year: 1995, status: 'Expired', coords: [20.9210, 79.0140], baseFillPct: 0 }
    ],

    projections: {
      years: [2021, 2023, 2028, 2033, 2038, 2043, 2048, 2053],
      population: [49500, 53281, 64278, 77814, 94393, 114652, 139398, 169653],
      grossDemandMld: [9.10, 9.80, 11.82, 14.31, 17.36, 21.08, 25.63, 31.20],
      wtpRequired20hMld: [10.92, 11.76, 14.18, 17.17, 20.83, 25.30, 30.76, 37.43],
      esrYears: [2021, 2023, 2028, 2033, 2038, 2043, 2053],
      esrRequiredLl: [45.20, 48.65, 58.70, 71.05, 86.20, 104.70, 154.95],
      esrUsableExistingLl: [11.50, 11.50, 11.50, 0.00, 0.00, 0.00, 0.00]
    },

    dmas: [
      {
        id: 'DMA-1', shortName: 'Mohgaon–NH44', name: 'Mohgaon–NH44 North Corridor',
        priority: 3, zoneRole: 'Head-End', elevM: 275, coords: [20.9520, 79.0155],
        lengthKm: 9.8, connections: 460, serviceConnKm: 1.84, baseDemandKld: 520, pop: 8200, households: 1640,
        unoptSr: 0.95, optSr: 0.58, iliFactor: 0.72, mnfRatio: 0.14, tankerZone: false,
        scheduleUnopt: [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        scheduleOpt:   [0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0]
      },
      {
        id: 'DMA-2', shortName: 'Butibori Core', name: 'Butibori Core & Civic/Health Hub',
        priority: 5, zoneRole: 'WTP ESR Zone', elevM: 273, coords: [20.9300, 79.0100],
        lengthKm: 10.6, connections: 710, serviceConnKm: 2.84, baseDemandKld: 780, pop: 11500, households: 2300,
        unoptSr: 0.82, optSr: 0.54, iliFactor: 0.85, mnfRatio: 0.16, tankerZone: false,
        scheduleUnopt: [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        scheduleOpt:   [0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,0,0]
      },
      {
        id: 'DMA-3', shortName: 'Jijamata/Meghdoot', name: 'Jijamata & Meghdoot Residential',
        priority: 3, zoneRole: 'Mid-Zone', elevM: 276, coords: [20.9410, 79.0125],
        lengthKm: 9.4, connections: 540, serviceConnKm: 2.16, baseDemandKld: 640, pop: 9800, households: 1960,
        unoptSr: 0.55, optSr: 0.52, iliFactor: 0.96, mnfRatio: 0.18, tankerZone: false,
        scheduleUnopt: [0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,1,1,1,1,0,0,0],
        scheduleOpt:   [0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,0,0]
      },
      {
        id: 'DMA-4', shortName: 'Ward 7 / MIDC', name: 'Ward 7 & MIDC Industrial Fringe',
        priority: 2, zoneRole: 'MIDC Bulk ₹11/kL', elevM: 279, coords: [20.9285, 78.9850],
        lengthKm: 9.2, connections: 430, serviceConnKm: 1.72, baseDemandKld: 580, pop: 6400, households: 1280,
        unoptSr: 0.32, optSr: 0.49, iliFactor: 1.15, mnfRatio: 0.21, tankerZone: false,
        scheduleUnopt: [0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0],
        scheduleOpt:   [0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,1,1,1,0,0,0,0,0,0]
      },
      {
        id: 'DMA-5', shortName: 'Ward 8 Choti Bori', name: 'Ward 8 Choti Bori (Open-Well Tail)',
        priority: 4, zoneRole: 'Tail-End Low Head', elevM: 282, coords: [20.9210, 79.0140],
        lengthKm: 7.8, connections: 360, serviceConnKm: 1.44, baseDemandKld: 480, pop: 6900, households: 1380,
        unoptSr: 0.22, optSr: 0.47, iliFactor: 1.28, mnfRatio: 0.23, tankerZone: true,
        scheduleUnopt: [0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0],
        scheduleOpt:   [0,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,1,1,1,0,0]
      },
      {
        id: 'DMA-6', shortName: 'Ward 4 Outer', name: 'Ward 4 Unpiped & Outer Settlements',
        priority: 4, zoneRole: 'Tanker Zone 400 L/hh/2d', elevM: 284, coords: [20.9165, 79.0185],
        lengthKm: 8.2, connections: 320, serviceConnKm: 1.28, baseDemandKld: 600, pop: 6700, households: 1340,
        unoptSr: 0.18, optSr: 0.44, iliFactor: 1.42, mnfRatio: 0.26, tankerZone: true,
        scheduleUnopt: [0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0],
        scheduleOpt:   [0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,1,1,0]
      }
    ],

    diurnalCurveIntermittent: [
      0.22, 0.19, 0.18, 0.20, 0.42, 1.05,
      2.35, 2.70, 2.28, 1.32, 0.80, 0.65,
      0.58, 0.56, 0.62, 0.78, 1.15, 1.92,
      2.48, 2.30, 1.65, 0.92, 0.48, 0.30
    ],
    diurnalCurve24x7: [
      0.46, 0.42, 0.40, 0.43, 0.58, 0.88,
      1.24, 1.50, 1.42, 1.18, 0.98, 0.92,
      0.88, 0.86, 0.90, 0.98, 1.12, 1.28,
      1.46, 1.42, 1.22, 0.95, 0.70, 0.54
    ],

    // Plain-English Alert Catalog (mapped to ISA-18.2 Priority 1/2/3)
    alarmDefs: [
      { id: 'ALM-P1-01', tag: 'Ref: PT-W8', priority: 1, dma: 'DMA-5', title: 'Pipe Burst Alert — Ward 8 (Choti Bori)', consequence: 'Water pressure drops sharply in Choti Bori and muddy ground water can seep in', action: 'Shut the Ward 8 street valve, send a repair team, and route a 10-KL tanker', response: 'Within 5 min' },
      { id: 'ALM-P1-02', tag: 'Ref: CL2-W4', priority: 1, dma: 'DMA-6', title: 'Water Safety Check — Ward 4', consequence: 'Disinfectant chlorine dipped below safe drinking level (0.2 mg/L)', action: 'Boost chlorine dosing at the treatment plant and flush the Ward 4 end-line', response: 'Within 5 min' },
      { id: 'ALM-P1-03', tag: 'Ref: TANK-2', priority: 1, dma: 'DMA-2', title: 'Overhead Tank Running Low — Core Town', consequence: 'Storage below 15% may stop gravity flow to upper floors', action: 'Switch river inflow plan to conservation mode and prioritize refilling', response: 'Within 5 min' },
      { id: 'ALM-P2-01', tag: 'Ref: MNF-W4', priority: 2, dma: 'DMA-6', title: 'High Overnight Leakage — Ward 4', consequence: 'Over 20% of water keeps flowing at 2 AM — sign of hidden pipe leaks', action: 'Walk Ward 4 lanes with a leak-listening rod between 2 AM and 4 AM', response: 'Within 15 min' },
      { id: 'ALM-P2-02', tag: 'Ref: LOW-W8', priority: 2, dma: 'DMA-5', title: 'Weak Tap Pressure — Ward 8 & Ward 4', consequence: 'Upper floors get very slow flow; families may rely on open wells', action: 'Turn ON Fair Staggered Water Sharing or raise night pressure target', response: 'Within 15 min' },
      { id: 'ALM-P2-03', tag: 'Ref: MTR-W7', priority: 2, dma: 'DMA-4', title: 'Unusual Night Draw — Ward 7 / MIDC', consequence: 'Industrial bulk meter may be drifting or bypassed overnight', action: 'Inspect Ward 7 MIDC bulk water meters (₹11/kL tariff line)', response: 'Within 15 min' },
      { id: 'ALM-P3-01', tag: 'Ref: FILT-1', priority: 3, dma: 'WTP', title: 'Plant Sand Filter Needs Cleaning', consequence: 'Cloudiness (turbidity) slowly rising near the drinking-water limit', action: 'Run the routine 18-minute backwash wash cycle at Vena plant', response: 'Within 1 hr' },
      { id: 'ALM-P3-02', tag: 'Ref: PUMP-2', priority: 3, dma: 'WTP', title: 'River Pump #2 Maintenance Reminder', consequence: 'Normal wear after 1,800+ hours of continuous pumping', action: 'Switch to standby Pump #1 during the next quiet afternoon slot', response: 'Within 1 hr' }
    ]
  };

  // ------------------------------------------------------------------------
  // 2. Shared Persistent State (localStorage synced across all 5 pages)
  // ------------------------------------------------------------------------
  function defaultState() {
    return {
      viewMode: 'simple',           // 'simple' (default) | 'engineer'
      regime: 'normal',             // normal | moderate | drought
      live: true,
      tickCount: 0,
      mapMode: 'osm',               // osm | svg
      prvHeadM: 18.0,               // 12..35 m (also drives FAVAD & UARL baseline)
      favadN1: 1.2,                 // 0.5 | 1.0 | 1.2
      hwC: 130,                     // 90 | 130 | 140
      meteringPct: 35.46,           // 35..100
      alcPct: 20,                   // 0..100
      unauthRecoveryPct: 15,        // 0..100
      continuity: 'intermittent',   // intermittent | 24x7
      dayType: 'weekday',           // weekday | weekend | summer
      hour: 7,                      // 0..23
      augWadgaon: true,
      augRwh: true,
      augStpReuse: true,
      augNrw15: true,
      burstDma5: false,
      optimized: true,
      valveOverrides: {
        'DMA-1': 'AUTO',
        'DMA-2': 'AUTO',
        'DMA-3': 'AUTO',
        'DMA-4': 'AUTO',
        'DMA-5': 'AUTO',
        'DMA-6': 'AUTO'
      },
      alarmStates: {},              // { [alarmId]: { status: 'ACK'|'SHELVED'|'WORK_ORDER', until, at } }
      auditLog: [
        { time: '06:00:12', tag: 'SYS', human: 'Live water status started for Mohgaon & Butibori.', message: 'Butibori Digital Twin initialized — Mohgaon home [20.9596, 79.0173]' },
        { time: '06:05:44', tag: 'IWA', human: 'Morning leak check completed across 55 km of town pipes.', message: 'Baseline UARL calibrated: 63.50 KLD (Lm=55 km, Nc=2,820, P=18 m)' }
      ]
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      var merged = Object.assign({}, base, parsed);
      merged.valveOverrides = Object.assign({}, base.valveOverrides, parsed.valveOverrides || {});
      merged.alarmStates = Object.assign({}, parsed.alarmStates || {});
      merged.auditLog = Array.isArray(parsed.auditLog) ? parsed.auditLog.slice(0, 60) : base.auditLog;
      return merged;
    } catch (_e) {
      return base;
    }
  }

  var state = loadState();
  var listeners = [];
  var liveTimer = null;

  function saveState() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch (_e) {
      // Ignore storage quota errors
    }
  }

  function emit(reason) {
    saveState();
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state, reason || 'update'); } catch (_err) {}
    }
  }

  var stateSaveTimer = null;
  var SERVER_STATE_KEYS = [
    'regime', 'optimized', 'prvHeadM', 'favadN1', 'hwC',
    'meteringPct', 'alcPct', 'unauthRecoveryPct', 'continuity',
    'dayType', 'hour', 'burstDma5', 'augWadgaon', 'augRwh',
    'augStpReuse', 'augNrw15', 'valveOverrides'
  ];

  function scheduleServerStateSave() {
    if (typeof global.fetch !== 'function') return;
    clearTimeout(stateSaveTimer);
    stateSaveTimer = setTimeout(function () {
      var payload = {};
      SERVER_STATE_KEYS.forEach(function (k) { payload[k] = state[k]; });
      global.fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(function () {});
    }, 280);
  }

  function hydrateFromServer() {
    if (typeof global.fetch !== 'function') return Promise.resolve();
    var pState = global.fetch('/api/state')
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok && res.state && typeof res.state === 'object') {
          Object.assign(state, res.state);
          saveState();
        }
      }).catch(function () {});

    var pLogs = global.fetch('/api/logs?limit=40')
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok && Array.isArray(res.logs)) {
          state.auditLog = res.logs;
          saveState();
        }
      }).catch(function () {});

    return Promise.all([pState, pLogs]).then(function () {
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](state, 'hydrate'); } catch (_e) {}
      }
    });
  }

  function fetchDbStatus() {
    if (typeof global.fetch !== 'function') return Promise.resolve(null);
    return global.fetch('/api/db-status')
      .then(function (r) { return r.json(); })
      .catch(function () { return null; });
  }

  function clearServerLogs() {
    state.auditLog = [];
    saveState();
    if (typeof global.fetch === 'function') {
      global.fetch('/api/logs', { method: 'DELETE' }).catch(function () {});
    }
    emit('log');
  }

  function updateState(patch, reason) {
    Object.assign(state, patch);
    emit(reason || 'patch');
    if (reason !== 'tick' && reason !== 'hydrate' && reason !== 'log' && reason !== 'tickets') {
      scheduleServerStateSave();
    }
  }

  function subscribe(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function logAudit(tag, message, humanText) {
    var now = new Date().toTimeString().slice(0, 8);
    var entry = { time: now, tag: tag, human: humanText || message, message: message };
    state.auditLog.unshift(entry);
    if (state.auditLog.length > 60) state.auditLog = state.auditLog.slice(0, 60);
    if (typeof global.fetch === 'function') {
      global.fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag: tag, message: message, human: entry.human })
      }).catch(function () {});
    }
  }

  function setViewMode(mode) {
    var next = mode === 'engineer' ? 'engineer' : 'simple';
    state.viewMode = next;
    if (global.document && global.document.documentElement) {
      global.document.documentElement.setAttribute('data-view', next);
    }
    emit('viewMode');
  }

  function getAreaLabel(dmaId) {
    var d = DATA.dmas.find(function (x) { return x.id === dmaId; });
    if (!d) return dmaId;
    return state.viewMode === 'engineer' ? (d.id + ' · ' + d.shortName) : d.shortName;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function safeNum(v, fb) {
    var n = Number(v);
    return Number.isFinite(n) ? n : (fb !== undefined ? fb : 0);
  }

  function getRegime() {
    return DATA.regimes[state.regime] || DATA.regimes.normal;
  }

  // ------------------------------------------------------------------------
  // 3. Governing Mathematical Models (100% Deterministic)
  // ------------------------------------------------------------------------

  /** IWA UARL (KLD): (18*Lm + 0.8*Nc + 25*Lp) * P_avg / 1000 */
  function computeUARL(Lm, Nc, Lp, P_avg) {
    var uarlLpd = (18 * Lm + 0.8 * Nc + 25 * Lp) * Math.max(0, P_avg);
    return uarlLpd / 1000.0;
  }

  /** FAVAD pressure-leakage relation: L2 = L1 * (P2 / P1)^N1 */
  function computeFAVAD(P1, P2, N1) {
    var ratio = Math.max(0.01, P2) / Math.max(0.01, P1);
    var rel = Math.pow(ratio, N1);
    var reductionPct = (1 - rel) * 100.0;
    return { rel: rel, reductionPct: reductionPct };
  }

  /** Hazen-Williams headloss (m) & velocity (m/s) */
  function computeHazenWilliams(L_m, Q_m3s, C, D_m) {
    var area = Math.PI * D_m * D_m / 4.0;
    var v = Q_m3s / Math.max(area, 1e-9);
    var hf = 10.67 * L_m * Math.pow(Math.max(1e-9, Q_m3s), 1.852) /
      (Math.pow(Math.max(1, C), 1.852) * Math.pow(Math.max(0.01, D_m), 4.8704));
    return { hf: hf, v: v };
  }

  /** Gottipati & Nanduri Uniformity Coefficient (UC) */
  function computeUniformity(srs) {
    if (!srs || !srs.length) return { asr: 0, adev: 0, uc: 0 };
    var sum = 0;
    for (var i = 0; i < srs.length; i++) sum += srs[i];
    var asr = sum / srs.length;
    var devSum = 0;
    for (var j = 0; j < srs.length; j++) devSum += Math.abs(srs[j] - asr);
    var adev = devSum / srs.length;
    var uc = asr > 1e-9 ? 1 - (adev / asr) : 0;
    return { asr: asr, adev: adev, uc: uc };
  }

  /** Full IWA Water Balance & NRW Financial Recovery */
  function computeWaterBalance(customState) {
    var st = customState || state;
    var reg = DATA.regimes[st.regime] || DATA.regimes.normal;
    var sivKld = DATA.meta.wtpDesignMld * 1000.0 * reg.factor;
    var P = clamp(safeNum(st.prvHeadM, 18), 12, 35);

    var uarlKld = computeUARL(
      DATA.meta.distributionLenKm,
      DATA.meta.activeConnections,
      DATA.meta.serviceConnLenKm,
      P
    );

    // Baseline at P=18m, metering=35.46, alc=20, unauthRec=15 -> 30.0% NRW -> 756.0 KLD CARL (ILI 11.90, 268.1 L/conn/d)
    var baseCarlAtDefault = sivKld * 0.30 * 0.70;
    var prvRel = computeFAVAD(18.0, P, safeNum(st.favadN1, 1.2)).rel;
    var alcFactor = 1.0 - ((safeNum(st.alcPct, 20) - 20) / 100.0) * 0.42;
    var realLossKld = clamp(baseCarlAtDefault * prvRel * clamp(alcFactor, 0.45, 1.15), 25, sivKld * 0.55);
    if (st.burstDma5) realLossKld += 185.0;

    var baseApparent = sivKld * 0.30 * 0.30;
    var meterFactor = 1.0 - ((safeNum(st.meteringPct, 35.46) - 35.46) / 64.54) * 0.46;
    var unauthFactor = 1.0 - ((safeNum(st.unauthRecoveryPct, 15) - 15) / 85.0) * 0.32;
    var apparentLossKld = clamp(baseApparent * clamp(meterFactor, 0.45, 1.08) * clamp(unauthFactor, 0.55, 1.08), 15, sivKld * 0.25);

    var nrwTotalKld = Math.min(sivKld * 0.68, realLossKld + apparentLossKld);
    var nrwPct = (nrwTotalKld / Math.max(1, sivKld)) * 100.0;
    var authTotalKld = Math.max(0, sivKld - nrwTotalKld);

    // Split authorized consumption
    var billedMeteredKld = authTotalKld * clamp(safeNum(st.meteringPct, 35.46) / 100.0, 0.25, 0.96);
    var unbilledAuthKld = authTotalKld * 0.05;
    var billedUnmeteredKld = Math.max(0, authTotalKld - billedMeteredKld - unbilledAuthKld);

    // Split apparent & real losses
    var theftKld = apparentLossKld * 0.56;
    var meterErrKld = apparentLossKld * 0.44;
    var mainsLeakKld = realLossKld * 0.52;
    var esrOverflowKld = realLossKld * 0.14;
    var servicePipeLeakKld = realLossKld * 0.34;

    var ili = realLossKld / Math.max(0.01, uarlKld);
    var lConnDay = (realLossKld * 1000.0) / DATA.meta.activeConnections;

    // Baseline comparison for savings waterfall (30% NRW of SIV)
    var baselineNrwKld = sivKld * 0.30;
    var recoveredKld = Math.max(0, baselineNrwKld - nrwTotalKld);
    var rate = DATA.meta.midcBulkRateInrKl;
    var dailyLossInr = nrwTotalKld * rate;
    var annualLossLakhs = (dailyLossInr * 365.0) / 100000.0;
    var annualBaselineLakhs = (baselineNrwKld * rate * 365.0) / 100000.0;
    var annualRecoveredLakhs = (recoveredKld * rate * 365.0) / 100000.0;

    // Per-DMA ILI & L/conn/day
    var dmaAudit = DATA.dmas.map(function (d) {
      var uarlD = computeUARL(d.lengthKm, d.connections, d.serviceConnKm, P);
      var boost = (st.burstDma5 && d.id === 'DMA-5') ? 1.72 : 1.0;
      var iliD = ili * d.iliFactor * boost;
      var carlD = uarlD * iliD;
      var lcdD = (carlD * 1000.0) / Math.max(1, d.connections);
      return {
        id: d.id, name: d.shortName, uarlKld: uarlD, carlKld: carlD,
        ili: iliD, lConnDay: lcdD,
        band: iliD < 2 ? 'World-Class' : (iliD < 4 ? 'Good' : (iliD < 8 ? 'Average' : 'Poor'))
      };
    });

    return {
      sivKld: sivKld,
      authTotalKld: authTotalKld,
      billedMeteredKld: billedMeteredKld,
      billedUnmeteredKld: billedUnmeteredKld,
      unbilledAuthKld: unbilledAuthKld,
      nrwTotalKld: nrwTotalKld,
      nrwPct: nrwPct,
      apparentLossKld: apparentLossKld,
      theftKld: theftKld,
      meterErrKld: meterErrKld,
      realLossKld: realLossKld,
      mainsLeakKld: mainsLeakKld,
      esrOverflowKld: esrOverflowKld,
      servicePipeLeakKld: servicePipeLeakKld,
      uarlKld: uarlKld,
      ili: ili,
      lConnDay: lConnDay,
      dailyLossInr: dailyLossInr,
      annualLossLakhs: annualLossLakhs,
      annualBaselineLakhs: annualBaselineLakhs,
      annualRecoveredLakhs: annualRecoveredLakhs,
      recoveredKld: recoveredKld,
      dmaAudit: dmaAudit
    };
  }

  /** Hydraulic Profile (HGL & Residual Pressure) — physically realistic & clamped [0, 35] m */
  function computeHydraulicProfile(customState) {
    var st = customState || state;
    var reg = DATA.regimes[st.regime] || DATA.regimes.normal;
    var rwrm = computeHazenWilliams(DATA.meta.rwrmLengthM, 0.050, DATA.meta.rwrmC, DATA.meta.rwrmDiameterM);
    var prv = clamp(safeNum(st.prvHeadM, 18), 12, 35);
    var C = safeNum(st.hwC, 130);
    var qScale = (reg.factor * (st.continuity === '24x7' ? 0.90 : 1.02));
    // Physical tank drawdown during lower river inflow regimes
    var drawdownM = st.regime === 'drought' ? 5.5 : (st.regime === 'moderate' ? 2.5 : 0.0);

    // Elevated overhead tank head (m MSL) calibrated so normal town head is 22–26 m
    var hEsr = 273.0 + prv + 12.0 - drawdownM;
    // Trunk feeder mains sized realistically (250 -> 225 -> 200 -> 160 mm)
    var segments = [
      { id: 'WTP', label: 'Vena WTP', elev: 268.0, len: 0, q: 0, d: 0.250 },
      { id: 'ESR', label: 'WTP Tank (7.5 LL)', elev: 273.0, len: 0, q: 0, d: 0.250 },
      { id: 'DMA-1', label: 'Mohgaon', elev: 275.0, len: 1200, q: 0.036 * qScale, d: 0.250 },
      { id: 'DMA-3', label: 'Jijamata', elev: 276.0, len: 950, q: 0.028 * qScale, d: 0.225 },
      { id: 'DMA-5', label: 'Ward 8 Choti Bori', elev: 282.0, len: 900, q: 0.021 * qScale * (st.burstDma5 ? 1.45 : 1.0), d: 0.200 },
      { id: 'DMA-6', label: 'Ward 4 Outer', elev: 284.0, len: 850, q: 0.015 * qScale, d: 0.160 }
    ];

    var cumHeadloss = 0;
    var nodes = segments.map(function (seg, idx) {
      if (idx === 0) {
        var r0 = clamp((hEsr + rwrm.hf) - seg.elev, 0.0, 35.0);
        return { id: seg.id, label: seg.label, elevM: seg.elev, hglM: seg.elev + r0, residualM: r0, segHf: 0, belowMin: false };
      }
      if (idx === 1) {
        var r1 = clamp(hEsr - seg.elev, 0.0, 35.0);
        return { id: seg.id, label: seg.label, elevM: seg.elev, hglM: seg.elev + r1, residualM: r1, segHf: 0, belowMin: false };
      }
      var res = computeHazenWilliams(seg.len, seg.q, C, seg.d);
      var burstDrop = (st.burstDma5 && seg.id === 'DMA-5') ? 6.2 : 0;
      cumHeadloss += Math.min(18.0, res.hf) + burstDrop;
      var rawResid = (hEsr - cumHeadloss) - seg.elev;
      var resid = clamp(rawResid, 0.0, 35.0);
      return {
        id: seg.id, label: seg.label, elevM: seg.elev,
        hglM: seg.elev + resid, residualM: resid, segHf: res.hf + burstDrop,
        belowMin: resid < DATA.meta.minResidualHeadM
      };
    });

    return {
      rwrmVelocity: rwrm.v,
      rwrmHeadloss: rwrm.hf,
      nodes: nodes,
      tailResidualM: nodes[nodes.length - 1].residualM
    };
  }

  /** Minimum Night Flow (00:00–06:00) Decomposition */
  function computeMNF(customState) {
    var st = customState || state;
    var reg = DATA.regimes[st.regime] || DATA.regimes.normal;
    var avgFlowM3h = (DATA.meta.wtpDesignMld * 1000.0 * reg.factor) / 24.0;
    var prvScale = computeFAVAD(18.0, clamp(safeNum(st.prvHeadM, 18), 12, 35), safeNum(st.favadN1, 1.2)).rel;
    var alcScale = clamp(1.0 - (safeNum(st.alcPct, 20) / 100.0) * 0.35, 0.55, 1.0);
    var burstExtra = st.burstDma5 ? 24.5 : 0;

    var hours = ['00:00', '01:00', '02:00', '03:00', '04:00', '05:00', '06:00'];
    var legitUse = [14.5, 11.2, 9.6, 9.2, 11.8, 21.0, 38.5];
    var bgBase   = [13.2, 13.8, 14.2, 14.5, 14.1, 13.6, 13.2];
    var burstBase= [4.8,  5.2,  5.6,  5.8,  5.3,  4.9,  4.5];

    var legit = [], bg = [], burst = [], totals = [];
    for (var i = 0; i < hours.length; i++) {
      var l = legitUse[i] * reg.factor;
      var b = bgBase[i] * prvScale * alcScale;
      var br = (burstBase[i] * prvScale) + (i >= 1 && i <= 5 ? burstExtra : burstExtra * 0.65);
      legit.push(Number(l.toFixed(1)));
      bg.push(Number(b.toFixed(1)));
      burst.push(Number(br.toFixed(1)));
      totals.push(Number((l + b + br).toFixed(1)));
    }
    var mnfWindowAvg = (totals[2] + totals[3] + totals[4]) / 3.0;
    var legitWindowAvg = (legit[2] + legit[3] + legit[4]) / 3.0;
    var bgLeakDailyKld = Math.max(0, (mnfWindowAvg - legitWindowAvg) * 24.0);
    var mnfPctOfAvg = (mnfWindowAvg / Math.max(1, avgFlowM3h)) * 100.0;

    return {
      labels: hours,
      legitUse: legit,
      backgroundLeak: bg,
      burstFlow: burst,
      mnfWindowM3h: mnfWindowAvg,
      avgFlowM3h: avgFlowM3h,
      mnfPctOfAvg: mnfPctOfAvg,
      bgLeakDailyKld: bgLeakDailyKld,
      isHighAlert: mnfPctOfAvg > 20.0
    };
  }

  /** 24-Hour Diurnal Demand vs Allocated Supply & +/-8% LSTM Confidence Band */
  function computeDiurnal24h(customState) {
    var st = customState || state;
    var reg = DATA.regimes[st.regime] || DATA.regimes.normal;
    var curve = st.continuity === '24x7' ? DATA.diurnalCurve24x7 : DATA.diurnalCurveIntermittent;
    var dayMult = st.dayType === 'summer' ? 1.18 : (st.dayType === 'weekend' ? 0.94 : 1.00);
    var avgDemandM3h = (DATA.meta.grossDemand2021Mld * 1000.0 / 24.0) * dayMult;
    var supplyM3h = (DATA.meta.effectiveDeliveryMld * 1000.0 / 24.0) * reg.factor * (st.augNrw15 ? 1.18 : 1.0);
    var wtpNominalM3h = (DATA.meta.wtpDesignMld * 1000.0 / 24.0) * reg.factor;

    var labels = [], demand = [], lstmLow = [], lstmHigh = [], supply = [], allocated = [];
    for (var h = 0; h < 24; h++) {
      var d = avgDemandM3h * curve[h];
      var s = wtpNominalM3h;
      var a = Math.min(d, supplyM3h * (st.continuity === '24x7' ? 1.0 : (curve[h] > 1.2 ? 1.45 : 0.72)));
      labels.push(String(h).padStart(2, '0') + ':00');
      demand.push(Number(d.toFixed(1)));
      lstmLow.push(Number((d * 0.92).toFixed(1)));
      lstmHigh.push(Number((d * 1.08).toFixed(1)));
      supply.push(Number(s.toFixed(1)));
      allocated.push(Number(a.toFixed(1)));
    }
    return {
      labels: labels, demand: demand, lstmLow: lstmLow, lstmHigh: lstmHigh,
      supply: supply, allocated: allocated,
      peakFactor: st.continuity === '24x7' ? 1.5 : 2.7
    };
  }

  /** 2038 Sustainable Augmentation Bridge */
  function computeAugmentation2038(customState) {
    var st = customState || state;
    var existingWtp = DATA.meta.wtpDesignMld;
    var nrwRecovery = st.augNrw15 ? 0.54 : 0.0; // Cutting 30% -> 15% recovers 15% of 3.60 MLD
    var rwh = st.augRwh ? DATA.meta.rwhPotential2038Mld : 0.0;
    var stpReuse = st.augStpReuse ? DATA.meta.stpReuse2038Mld : 0.0;
    var wadgaon = st.augWadgaon ? DATA.meta.wadgaonDam2038Mld : 0.0;
    var totalSupply = existingWtp + nrwRecovery + rwh + stpReuse + wadgaon;
    var target2038 = 17.36;
    return {
      targetMld: target2038,
      existingWtp: existingWtp,
      nrwRecovery: nrwRecovery,
      rwh: rwh,
      stpReuse: stpReuse,
      wadgaon: wadgaon,
      totalSupply: totalSupply,
      gapMld: target2038 - totalSupply
    };
  }

  /** Equity (Gottipati & Nanduri UC) + Valve Overrides + Tanker Dispatch Matrix */
  function computeEquity(customState) {
    var st = customState || state;
    var reg = DATA.regimes[st.regime] || DATA.regimes.normal;
    var unoptSrs = DATA.dmas.map(function (d) { return d.unoptSr; });
    var optSrs = DATA.dmas.map(function (d) { return d.optSr; });

    var preUC = computeUniformity(unoptSrs);
    var postUC = computeUniformity(optSrs);

    // Active SRs incorporate master optimizer toggle + manual per-DMA valve overrides
    var activeSrs = DATA.dmas.map(function (d) {
      var baseSr = st.optimized ? d.optSr : d.unoptSr;
      var ov = (st.valveOverrides && st.valveOverrides[d.id]) || 'AUTO';
      if (ov === 'ISOLATE') return 0.0;
      if (ov === 'THROTTLE') return Math.max(0.10, baseSr * 0.65);
      if (ov === 'BOOST') return Math.min(0.98, baseSr * 1.32);
      if (st.burstDma5 && d.id === 'DMA-5') return Math.max(0.12, baseSr * 0.45);
      return baseSr;
    });
    var activeUC = computeUniformity(activeSrs);

    var totalTankers = 0;
    var totalTankerKld = 0;
    var dmaRows = DATA.dmas.map(function (d, idx) {
      var preSr = unoptSrs[idx];
      var postSr = optSrs[idx];
      var actSr = activeSrs[idx];
      var ov = (st.valveOverrides && st.valveOverrides[d.id]) || 'AUTO';

      var scaledSr = Math.min(1.0, actSr * reg.factor);
      var allocKld = d.baseDemandKld * scaledSr;
      var preLpcd = (d.baseDemandKld * Math.min(1.0, preSr * reg.factor) * 1000.0) / d.pop;
      var postLpcd = (d.baseDemandKld * Math.min(1.0, postSr * reg.factor) * 1000.0) / d.pop;
      var lpcd = (allocKld * 1000.0) / d.pop;
      var shortfallKld = Math.max(0, d.baseDemandKld - allocKld);

      // Tanker norm: 400 L/household/2 days = 200 L/hh/day
      var normKld = (d.households * 200.0) / 1000.0;
      var tankerKld = d.tankerZone ? Math.min(shortfallKld, normKld * (ov === 'ISOLATE' ? 1.2 : 1.0)) : 0;
      var trips = (d.tankerZone && tankerKld > 0) ? Math.ceil(tankerKld / DATA.meta.tankerCapacityKl) : 0;
      totalTankers += trips;
      totalTankerKld += tankerKld;

      return {
        id: d.id, name: d.name, shortName: d.shortName, priority: d.priority,
        zoneRole: d.zoneRole, elevM: d.elevM, pop: d.pop, households: d.households,
        baseDemandKld: d.baseDemandKld,
        preSr: preSr, postSr: postSr, activeSr: scaledSr,
        preLpcd: preLpcd, postLpcd: postLpcd, lpcd: lpcd,
        allocKld: allocKld, shortfallKld: shortfallKld,
        tankerZone: d.tankerZone, tankerKld: tankerKld, tankerTrips: trips,
        override: ov,
        schedule: st.optimized ? d.scheduleOpt : d.scheduleUnopt
      };
    });

    return {
      preUC: preUC,
      postUC: postUC,
      activeUC: activeUC,
      totalTankers: totalTankers,
      totalTankerKld: totalTankerKld,
      dmas: dmaRows
    };
  }

  /** IS 10500:2012 Tap Water Quality Strip */
  function computeTapQuality(customState) {
    var st = customState || state;
    var jitter = st.live ? ((st.tickCount % 5) - 2) * 0.01 : 0;
    var droughtStress = st.regime === 'drought' ? 1.18 : (st.regime === 'moderate' ? 1.08 : 1.0);
    var burstHit = st.burstDma5 ? 0.14 : 0;

    var wtpCl2 = clamp(0.85 - jitter, 0.25, 1.5);
    var tailCl2 = clamp(0.24 - (droughtStress - 1) * 0.45 - burstHit + jitter, 0.05, 0.6);
    var wtpTurb = clamp(0.62 * droughtStress + jitter * 0.5, 0.2, 2.5);
    var tailTurb = clamp(0.92 * droughtStress + (st.burstDma5 ? 1.6 : 0) + Math.abs(jitter), 0.3, 4.5);
    var wtpTds = Math.round(318 * droughtStress);
    var tailTds = Math.round(345 * droughtStress);
    var wtpIron = clamp(0.14 * droughtStress, 0.05, 0.45);
    var tailIron = clamp(0.24 * droughtStress + (st.burstDma5 ? 0.12 : 0), 0.05, 0.6);

    return {
      wtp: { cl2: wtpCl2, turb: wtpTurb, tds: wtpTds, iron: wtpIron },
      tail: { cl2: tailCl2, turb: tailTurb, tds: tailTds, iron: tailIron }
    };
  }

  /** ANSI/ISA-18.2 Rationalized Alarm Engine */
  function computeAlarms(customState) {
    var st = customState || state;
    var mnf = computeMNF(st);
    var hyd = computeHydraulicProfile(st);
    var qual = computeTapQuality(st);
    var esrFillPct = clamp((DATA.regimes[st.regime] || DATA.regimes.normal).factor * 72 - (st.burstDma5 ? 18 : 0), 9, 95);

    var triggerMap = {
      'ALM-P1-01': { active: Boolean(st.burstDma5), value: st.burstDma5 ? '-6.4 m / 5 min' : '-0.4 m normal' },
      'ALM-P1-02': { active: qual.tail.cl2 < 0.2, value: qual.tail.cl2.toFixed(2) + ' mg/L' },
      'ALM-P1-03': { active: esrFillPct < 15.0, value: esrFillPct.toFixed(1) + '% fill' },
      'ALM-P2-01': { active: mnf.mnfPctOfAvg > 20.0, value: mnf.mnfPctOfAvg.toFixed(1) + '% MNF' },
      'ALM-P2-02': { active: hyd.tailResidualM < 12.0, value: hyd.tailResidualM.toFixed(1) + ' m head' },
      'ALM-P2-03': { active: st.prvHeadM > 22 && st.alcPct < 35, value: (21.4 + (st.prvHeadM - 22) * 0.4).toFixed(1) + '% MNF' },
      'ALM-P3-01': { active: qual.wtp.turb > 0.72, value: qual.wtp.turb.toFixed(2) + ' NTU' },
      'ALM-P3-02': { active: true, value: '1,842 hrs' }
    };

    var alarms = DATA.alarmDefs.map(function (def) {
      var trig = triggerMap[def.id] || { active: false, value: 'OK' };
      var saved = st.alarmStates[def.id] || null;
      var status = 'CLEAR';
      if (trig.active) {
        if (saved && saved.status === 'WORK_ORDER') status = 'WORK ORDER';
        else if (saved && saved.status === 'SHELVED') status = 'SHELVED 8h';
        else if (saved && saved.status === 'ACK') status = 'ACK';
        else status = 'ACTIVE';
      } else if (saved && (saved.status === 'WORK_ORDER' || saved.status === 'SHELVED')) {
        status = saved.status === 'WORK_ORDER' ? 'WORK ORDER' : 'SHELVED 8h';
      }
      return Object.assign({}, def, {
        triggered: trig.active,
        value: trig.value,
        status: status,
        actionTime: saved ? saved.at : null
      });
    });

    var activeP1 = alarms.filter(function (a) { return a.priority === 1 && a.status === 'ACTIVE'; }).length;
    return { alarms: alarms, activeP1: activeP1 };
  }

  function setAlarmAction(alarmId, status) {
    var now = new Date().toTimeString().slice(0, 8);
    state.alarmStates[alarmId] = { status: status, at: now };
    logAudit('ISA', alarmId + ' marked ' + status.replace('_', ' '));
    emit('alarm');
  }

  function setValveOverride(dmaId, action) {
    state.valveOverrides[dmaId] = action;
    logAudit(dmaId, 'Valve override → ' + action);
    emit('valve');
  }

  function buildExportUrl() {
    var q = new URLSearchParams({
      regime: state.regime,
      prv: String(state.prvHeadM),
      metering: String(state.meteringPct),
      alc: String(state.alcPct),
      continuity: state.continuity,
      optimized: state.optimized ? '1' : '0',
      burst: state.burstDma5 ? '1' : '0'
    });
    return '/api/export-report?' + q.toString();
  }

  // ------------------------------------------------------------------------
  // 4. Shared UI Utilities (60FPS rAF Roll-ups, Ripples, Toasts)
  // ------------------------------------------------------------------------
  var counterMap = {};
  var counterRaf = null;

  function rollNumber(el, target, digits) {
    if (!el) return;
    var val = safeNum(target, 0);
    var d = digits !== undefined ? digits : 1;
    var key = el.id || el.dataset.rollKey;
    if (!key) {
      el.textContent = val.toFixed(d);
      return;
    }
    if (!counterMap[key]) {
      counterMap[key] = { el: el, from: val, cur: val, to: val, start: 0, dur: 320, d: d };
      el.textContent = val.toFixed(d);
      return;
    }
    var c = counterMap[key];
    c.el = el; c.d = d;
    if (Math.abs(c.to - val) < 0.001) return;
    c.from = c.cur; c.to = val; c.start = performance.now(); c.dur = 340;
    if (!counterRaf) counterRaf = requestAnimationFrame(stepRoll);
  }

  function stepRoll(now) {
    var active = false;
    var keys = Object.keys(counterMap);
    for (var i = 0; i < keys.length; i++) {
      var c = counterMap[keys[i]];
      var t = clamp((now - c.start) / c.dur, 0, 1);
      if (t >= 1) {
        c.cur = c.to;
      } else {
        c.cur = c.from + (c.to - c.from) * (1 - Math.pow(1 - t, 3));
        active = true;
      }
      if (c.el) c.el.textContent = c.cur.toFixed(c.d);
    }
    counterRaf = active ? requestAnimationFrame(stepRoll) : null;
  }

  function ripple(btn, ev, tone) {
    if (!btn) return;
    var rect = btn.getBoundingClientRect();
    var x = (ev && ev.clientX) ? ev.clientX - rect.left : rect.width / 2;
    var y = (ev && ev.clientY) ? ev.clientY - rect.top : rect.height / 2;
    var span = document.createElement('span');
    var sz = Math.max(rect.width, rect.height, 44);
    span.className = 'ripple-ring' + (tone ? ' ' + tone : '');
    span.style.width = sz + 'px';
    span.style.height = sz + 'px';
    span.style.left = x + 'px';
    span.style.top = y + 'px';
    btn.appendChild(span);
    setTimeout(function () { if (span.parentNode) span.parentNode.removeChild(span); }, 540);
  }

  function toast(msg, tone) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var dot = '#38BDF8';
    var border = 'rgba(56,189,248,0.45)';
    if (tone === 'emerald') { dot = '#34D399'; border = 'rgba(52,211,153,0.45)'; }
    else if (tone === 'amber') { dot = '#FBBF24'; border = 'rgba(251,191,36,0.45)'; }
    else if (tone === 'coral') { dot = '#FF8A9D'; border = 'rgba(255,138,157,0.5)'; }

    var div = document.createElement('div');
    div.className = 'toast-item';
    div.style.borderColor = border;
    div.innerHTML = '<span style="width:8px;height:8px;border-radius:9999px;background:' + dot + ';flex-shrink:0;"></span><span>' + msg + '</span>';
    root.appendChild(div);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    setTimeout(function () {
      div.classList.add('out');
      setTimeout(function () { if (div.parentNode) div.parentNode.removeChild(div); }, 220);
    }, 2600);
  }

  function setBar(el, ratio, color) {
    if (!el) return;
    el.style.transform = 'scaleX(' + clamp(safeNum(ratio, 0), 0, 1).toFixed(4) + ')';
    if (color) el.style.background = color;
  }

  // Live 2s SCADA Tick
  function startTickLoop() {
    if (liveTimer) clearInterval(liveTimer);
    if (!state.live) return;
    liveTimer = setInterval(function () {
      if (!state.live) return;
      state.tickCount = (state.tickCount || 0) + 1;
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](state, 'tick'); } catch (_e) {}
      }
    }, 2000);
  }

  function toggleLive() {
    state.live = !state.live;
    startTickLoop();
    logAudit('SCADA', state.live ? 'Live 2s telemetry resumed' : 'Live telemetry paused');
    emit('live');
  }

  // Sync across tabs/windows
  if (global.addEventListener) {
    global.addEventListener('storage', function (e) {
      if (e.key === STORAGE_KEY && e.newValue) {
        state = loadState();
        for (var i = 0; i < listeners.length; i++) {
          try { listeners[i](state, 'storage'); } catch (_err) {}
        }
      }
    });
  }

  // Shared Chart.js Light Theme defaults helper
  function applyChartDefaults() {
    if (!global.Chart) return;
    Chart.defaults.color = '#334155';
    Chart.defaults.borderColor = '#E2E8F0';
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
  }

  // ------------------------------------------------------------------------
  // 5. Two-Way Citizen <-> Management Tickets (Server + localStorage Sync)
  // ------------------------------------------------------------------------
  var TICKETS_KEY = 'butibori_tickets_v2';
  var cachedTickets = [];

  function loadLocalTickets() {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(TICKETS_KEY) : null;
      return raw ? JSON.parse(raw) : [];
    } catch (_e) { return []; }
  }

  function saveLocalTickets(list) {
    cachedTickets = Array.isArray(list) ? list : [];
    try {
      if (global.localStorage) global.localStorage.setItem(TICKETS_KEY, JSON.stringify(cachedTickets));
    } catch (_e) {}
  }

  function fetchTickets() {
    if (typeof global.fetch !== 'function') return Promise.resolve(loadLocalTickets());
    return global.fetch('/api/tickets')
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && Array.isArray(res.tickets)) {
          saveLocalTickets(res.tickets);
          return res.tickets;
        }
        return loadLocalTickets();
      })
      .catch(function () { return loadLocalTickets(); });
  }

  function createTicket(payload) {
    return global.fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok && Array.isArray(res.tickets)) {
          saveLocalTickets(res.tickets);
          logAudit(res.ticket.ward_id, 'Citizen ticket ' + res.ticket.id + ' submitted: ' + res.ticket.issue_type);
          emit('tickets');
          return res;
        }
        throw new Error((res && res.error) || 'Failed to submit request');
      });
  }

  function actOnTicket(ticketId, action) {
    return global.fetch('/api/tickets/' + encodeURIComponent(ticketId) + '/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: action })
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok && Array.isArray(res.tickets)) {
          saveLocalTickets(res.tickets);
          logAudit('TICKET', ticketId + ' → ' + res.ticket.status);
          emit('tickets');
          return res;
        }
        throw new Error((res && res.error) || 'Action failed');
      });
  }

  function getDispatchedTankersFromTickets() {
    var list = cachedTickets.length ? cachedTickets : loadLocalTickets();
    return list.reduce(function (acc, t) { return acc + (Number(t.tankers_assigned) || 0); }, 0);
  }

  function getPendingTicketCount() {
    var list = cachedTickets.length ? cachedTickets : loadLocalTickets();
    return list.filter(function (t) { return t.status === 'Pending Review'; }).length;
  }

  function getWardSchedule(wardId) {
    var st = state;
    var eq = computeEquity(st);
    var hyd = computeHydraulicProfile(st);
    var qual = computeTapQuality(st);
    var d = eq.dmas.find(function (x) { return x.id === wardId; }) || eq.dmas[0];
    var hNode = hyd.nodes.find(function (n) { return n.id === wardId; }) || hyd.nodes[hyd.nodes.length - 1];

    // Find next active supply hour starting from st.hour
    var nextHour = null;
    for (var offset = 0; offset < 24; offset++) {
      var hr = (st.hour + offset) % 24;
      if (d.override === 'BOOST' || (d.override !== 'ISOLATE' && d.schedule[hr] === 1)) {
        nextHour = hr;
        break;
      }
    }
    var nextLabel = d.override === 'ISOLATE'
      ? 'Paused (Maintenance / Valve Closed)'
      : (nextHour === null ? 'Tanker Delivery Only Today' : (String(nextHour).padStart(2, '0') + ':00 – ' + String((nextHour + 2) % 24).padStart(2, '0') + ':00'));

    var pressureStatus = 'Good';
    var pressureTone = 'emerald';
    if (d.tankerZone && d.override !== 'BOOST') {
      pressureStatus = 'Tanker Only / Very Low';
      pressureTone = 'amber';
    } else if ((st.burstDma5 && wardId === 'DMA-5') || hNode.residualM < 12) {
      pressureStatus = 'Low Pressure';
      pressureTone = 'coral';
    }

    var safeToDrink = qual.tail.cl2 >= 0.2 && !(st.burstDma5 && (wardId === 'DMA-5' || wardId === 'DMA-6'));
    return {
      ward: d,
      nextSupply: nextLabel,
      pressureStatus: pressureStatus,
      pressureTone: pressureTone,
      headM: hNode ? hNode.residualM : 15,
      safeToDrink: safeToDrink,
      cl2: wardId === 'DMA-6' ? qual.tail.cl2 : qual.wtp.cl2,
      turb: wardId === 'DMA-6' ? qual.tail.turb : qual.wtp.turb
    };
  }

  // Listen to ticket changes across browser tabs too
  if (global.addEventListener) {
    global.addEventListener('storage', function (e) {
      if (e.key === TICKETS_KEY && e.newValue) {
        cachedTickets = loadLocalTickets();
        for (var i = 0; i < listeners.length; i++) {
          try { listeners[i](state, 'tickets'); } catch (_err) {}
        }
      }
    });
  }

  // Ensure html[data-view] is set immediately on script load
  if (global.document && global.document.documentElement) {
    global.document.documentElement.setAttribute('data-view', state.viewMode === 'engineer' ? 'engineer' : 'simple');
  }

  startTickLoop();

  // Export public API
  global.ButiboriEngine = {
    DATA: DATA,
    getState: function () { return state; },
    getRegime: getRegime,
    setViewMode: setViewMode,
    getAreaLabel: getAreaLabel,
    updateState: updateState,
    subscribe: subscribe,
    logAudit: logAudit,
    setAlarmAction: setAlarmAction,
    setValveOverride: setValveOverride,
    toggleLive: toggleLive,
    buildExportUrl: buildExportUrl,
    // Tickets & Citizen Portal
    fetchTickets: fetchTickets,
    createTicket: createTicket,
    actOnTicket: actOnTicket,
    getLocalTickets: loadLocalTickets,
    getDispatchedTankersFromTickets: getDispatchedTankersFromTickets,
    getPendingTicketCount: getPendingTicketCount,
    getWardSchedule: getWardSchedule,
    // Database Sync
    hydrateFromServer: hydrateFromServer,
    fetchDbStatus: fetchDbStatus,
    clearServerLogs: clearServerLogs,
    // Math
    computeUARL: computeUARL,
    computeFAVAD: computeFAVAD,
    computeHazenWilliams: computeHazenWilliams,
    computeUniformity: computeUniformity,
    computeWaterBalance: computeWaterBalance,
    computeHydraulicProfile: computeHydraulicProfile,
    computeMNF: computeMNF,
    computeDiurnal24h: computeDiurnal24h,
    computeAugmentation2038: computeAugmentation2038,
    computeEquity: computeEquity,
    computeTapQuality: computeTapQuality,
    computeAlarms: computeAlarms,
    // UI
    clamp: clamp,
    safeNum: safeNum,
    rollNumber: rollNumber,
    ripple: ripple,
    toast: toast,
    setBar: setBar,
    applyChartDefaults: applyChartDefaults
  };
})(window);
