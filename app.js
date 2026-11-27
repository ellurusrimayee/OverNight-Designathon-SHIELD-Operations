/* SHIELD — Main Application Engine */
'use strict';

// ═══════════════════ STATE ═══════════════════
const state = {
  currentView: 'dashboard',
  sessions: [],
  selectedSession: null,
  queueFilter: 'all',
  queueSearch: '',
  wizard: {
    step: 0, // 0=doc, 1=selfie, 2=details, 3=result
    docFile: null,
    docScanned: false,
    selfieReady: false,
    details: {},
    scenario: 'genuine', // 'genuine' | 'tampered' | 'deepfake'
    result: null
  },
  liveStats: {
    total: 0, approved: 0, flagged: 0, rejected: 0, avgRisk: 0
  }
};

// ═══════════════════ INIT ═══════════════════
document.addEventListener('DOMContentLoaded', () => {
  state.sessions = JSON.parse(JSON.stringify(window.SHIELD_DATA.MOCK_SESSIONS));
  computeStats();
  renderView('dashboard');
  startLiveFeed();
  setupNav();
});

function setupNav() {
  document.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', () => {
      const view = el.dataset.view;
      if (view) navigateTo(view);
    });
  });
}

function navigateTo(view) {
  state.currentView = view;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
  renderView(view);
}

function renderView(view) {
  const main = document.getElementById('view-container');
  const topbar = document.getElementById('topbar-title');
  const topbarActions = document.getElementById('topbar-actions');

  main.className = 'content fade-in';
  topbarActions.innerHTML = '';

  switch(view) {
    case 'dashboard':
      topbar.textContent = 'Live Operations Dashboard';
      renderDashboard(main);
      break;
    case 'onboard':
      topbar.textContent = 'Onboarding Simulator';
      renderOnboarding(main);
      break;
    case 'analysis':
      topbar.textContent = 'AI Signal Analysis';
      renderAnalysis(main, state.selectedSession);
      break;
    case 'queue':
      topbar.textContent = 'Reviewer Queue';
      topbarActions.innerHTML = `<button class="btn btn-ghost btn-sm" onclick="exportAuditLog()">⬇ Export Audit Log</button>`;
      renderQueue(main);
      break;
    case 'graph':
      topbar.textContent = 'Synthetic Identity Graph';
      renderGraphView(main);
      break;
  }
  updateQueueBadge();
}

// ═══════════════════ STATS ═══════════════════
function computeStats() {
  const s = state.sessions;
  state.liveStats.total = s.length;
  state.liveStats.approved = s.filter(x => x.decision === 'approve').length;
  state.liveStats.flagged = s.filter(x => x.decision === 'review' || x.decision === 'reverify').length;
  state.liveStats.rejected = s.filter(x => x.decision === 'reject').length;
  state.liveStats.avgRisk = Math.round(s.reduce((a, x) => a + x.riskScore, 0) / s.length);
}

function updateQueueBadge() {
  const count = state.sessions.filter(s => s.decision === 'review' && !s.reviewerAction).length;
  const badge = document.getElementById('queue-badge');
  if (badge) { badge.textContent = count; badge.style.display = count > 0 ? '' : 'none'; }
}

// ═══════════════════ DASHBOARD ═══════════════════
function renderDashboard(container) {
  computeStats();
  const { total, approved, flagged, rejected, avgRisk } = state.liveStats;
  const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;

  container.innerHTML = `
    <div class="section-header">
      <div class="d-flex justify-between align-center">
        <div>
          <div class="section-title">🛡️ SHIELD Operations</div>
          <div class="section-desc">Real-time identity verification monitoring · ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</div>
        </div>
        <div class="d-flex gap-8">
          <span class="live-indicator"><span class="live-dot"></span>LIVE</span>
          <button class="btn btn-primary btn-sm" onclick="navigateTo('onboard')">+ New Session</button>
        </div>
      </div>
    </div>

    <div class="stats-grid mb-24">
      ${statCard('cyan','🔍','Total Sessions', total, '↑ 12% vs yesterday','up')}
      ${statCard('emerald','✅','Approved', `${approvalRate}%`, `${approved} of ${total} sessions`,'up')}
      ${statCard('amber','⚠️','Flagged / Re-verify', flagged, 'Awaiting review','down')}
      ${statCard('crimson','🚫','Rejected', rejected, `${total > 0 ? Math.round(rejected/total*100) : 0}% rejection rate`,'up')}
      ${statCard('violet','🎯','Avg Risk Score', avgRisk, 'Across all sessions today',avgRisk > 40 ? 'down' : 'up')}
    </div>

    <div class="dash-grid">
      <div class="dash-feed-col">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Recent Sessions</div>
              <div class="card-subtitle">Click any session to view full signal analysis</div>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="navigateTo('queue')">View Queue →</button>
          </div>
          <div class="card-body">
            <div class="session-feed" id="live-feed">
              ${state.sessions.slice().reverse().map(s => sessionRow(s)).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">Risk Heatmap (24h)</div>
            <div class="card-subtitle">Sessions by hour of day</div>
          </div>
          <div class="card-body">
            ${renderHeatmap()}
          </div>
        </div>
      </div>

      <div class="dash-right-col">
        <div class="card">
          <div class="card-header"><div class="card-title">Decision Distribution</div></div>
          <div class="card-body" style="display:flex;flex-direction:column;align-items:center;gap:16px;">
            <canvas id="decision-chart" width="260" height="260"></canvas>
            <div style="display:flex;flex-direction:column;gap:8px;width:100%">
              ${['Approved','Flagged','Re-verify','Rejected'].map((l,i) => {
                const vals = [approved, flagged, 0, rejected];
                const cols = ['#10b981','#f59e0b','#818cf8','#ef4444'];
                return `<div class="d-flex justify-between align-center" style="font-size:0.78rem">
                  <span style="display:flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${cols[i]};display:inline-block"></span>${l}</span>
                  <span class="text-mono" style="color:${cols[i]}">${vals[i]}</span>
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Top Threat Signals</div></div>
          <div class="card-body">
            ${threatList()}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">System Health</div></div>
          <div class="card-body">
            ${healthRow('Deepfake Engine','99.8%','emerald')}
            ${healthRow('Document Scanner','99.4%','emerald')}
            ${healthRow('Face Matcher','98.9%','emerald')}
            ${healthRow('Graph Analyzer','100%','emerald')}
            ${healthRow('Avg Decision Time','1.8s','cyan')}
          </div>
        </div>
      </div>
    </div>
  `;

  // Donut chart
  setTimeout(() => {
    const ctx = document.getElementById('decision-chart');
    if (ctx && window.Chart) {
      new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Approved', 'Review', 'Re-verify', 'Rejected'],
          datasets: [{
            data: [approved, state.sessions.filter(x=>x.decision==='review').length,
                   state.sessions.filter(x=>x.decision==='reverify').length, rejected],
            backgroundColor: ['rgba(16,185,129,0.7)','rgba(245,158,11,0.7)','rgba(129,140,248,0.7)','rgba(239,68,68,0.7)'],
            borderColor: ['#10b981','#f59e0b','#818cf8','#ef4444'],
            borderWidth: 2, hoverBorderWidth: 3
          }]
        },
        options: {
          plugins: { legend: { display: false } },
          cutout: '72%',
          animation: { animateScale: true, duration: 1000 }
        }
      });
    }
  }, 100);
}

function statCard(color, icon, label, value, delta, dir) {
  return `
    <div class="stat-card ${color}">
      <div class="stat-icon">${icon}</div>
      <div class="stat-value">${value}</div>
      <div class="stat-label">${label}</div>
      <div class="stat-delta ${dir}">${dir==='up'?'↑':'↓'} ${delta}</div>
    </div>`;
}

function sessionRow(s) {
  const riskColor = s.riskScore > 70 ? 'var(--crimson)' : s.riskScore > 40 ? 'var(--amber)' : 'var(--emerald)';
  const initials = s.applicantName.split(' ').map(w => w[0]).join('').slice(0,2);
  const timeAgo = getTimeAgo(s.timestamp);
  return `
    <div class="session-row" onclick="openSession('${s.id}')">
      <div class="session-avatar" style="background:${avatarGradient(s.applicantName)}">${initials}</div>
      <div class="session-info">
        <div class="session-name">${s.applicantName}</div>
        <div class="session-id">${s.id}</div>
      </div>
      <span class="badge badge-${s.decision}">${decisionLabel(s.decision)}</span>
      <div class="session-risk" style="color:${riskColor}">${s.riskScore}</div>
      <div class="session-time">${timeAgo}</div>
    </div>`;
}

function renderHeatmap() {
  const hours = Array.from({length:24}, (_,i) => {
    const count = Math.floor(Math.random()*8);
    const risk = Math.floor(Math.random()*80);
    const opacity = count > 0 ? 0.1 + (count/8)*0.8 : 0.05;
    const color = risk > 60 ? `rgba(239,68,68,${opacity})` : risk > 35 ? `rgba(245,158,11,${opacity})` : `rgba(0,212,255,${opacity})`;
    return `<div class="heatmap-cell" style="--cell-bg:${color}" data-tip="${i}:00 · ${count} sessions · avg risk ${risk}"></div>`;
  });
  const labels = Array.from({length:24}, (_,i) => `<div class="heatmap-label">${i < 10 ? '0'+i : i}</div>`);
  return `<div class="heatmap-grid">${hours.join('')}</div><div class="heatmap-labels">${labels.join('')}</div>`;
}

function threatList() {
  const threats = [
    { name:'Document Tampering', count: 2, pct: 33 },
    { name:'Deepfake Selfie', count: 1, pct: 17 },
    { name:'Shared Device', count: 3, pct: 50 },
    { name:'Synthetic Identity', count: 2, pct: 33 },
    { name:'VPN/Proxy', count: 2, pct: 33 },
  ];
  return threats.map(t => `
    <div style="margin-bottom:12px">
      <div class="d-flex justify-between mb-8" style="font-size:0.78rem">
        <span>${t.name}</span>
        <span class="text-mono text-crimson">${t.count} detected</span>
      </div>
      <div class="signal-bar-track">
        <div class="signal-bar-fill fail" style="width:${t.pct}%"></div>
      </div>
    </div>`).join('');
}

function healthRow(name, val, color) {
  return `<div class="d-flex justify-between align-center mb-12" style="font-size:0.8rem">
    <span style="color:var(--text-secondary)">${name}</span>
    <span class="text-mono text-${color}" style="font-weight:700">${val}</span>
  </div>`;
}

// ═══════════════════ ONBOARDING WIZARD ═══════════════════
function renderOnboarding(container) {
  const { step, scenario } = state.wizard;
  const steps = ['Upload Document', 'Liveness Check', 'Your Details', 'Result'];

  container.innerHTML = `
    <div class="wizard-wrap">
      <div class="section-header">
        <div class="d-flex justify-between align-center">
          <div>
            <div class="section-title">🎭 KYC Onboarding Simulator</div>
            <div class="section-desc">Fill in your own details and upload your own ID — SHIELD will analyse and score them in real time.</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;background:var(--bg-card);border:1px solid var(--border);padding:10px 16px;border-radius:var(--radius-md)">
            <span style="font-size:0.72rem;color:var(--text-secondary);font-weight:700;text-transform:uppercase;letter-spacing:0.5px">🤖 AI Detection Mode:</span>
            ${['genuine','tampered','deepfake'].map(sc => `
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;font-size:0.78rem;font-weight:600;color:${scenario===sc?'var(--cyan)':'var(--text-muted)'}">
                <input type="radio" name="scenario" value="${sc}" ${scenario===sc?'checked':''} onchange="setScenario('${sc}')" style="accent-color:var(--cyan)">
                ${sc === 'genuine' ? '✅ Clean' : sc === 'tampered' ? '📄 Doc Fraud' : '🤖 Deepfake'}
              </label>`).join('')}
            <span style="font-size:0.65rem;color:var(--text-muted);border-left:1px solid var(--border);padding-left:10px">Controls what AI detects</span>
          </div>
        </div>
      </div>

      <div class="wizard-steps mb-24">
        ${steps.map((s, i) => `
          <div class="wizard-step ${i < step ? 'done' : i === step ? 'active' : ''}">
            ${i > 0 ? `<div class="step-line ${i <= step ? 'done' : ''}"></div>` : ''}
            <div class="step-circle">${i < step ? '✓' : i + 1}</div>
            <div class="step-label">${s}</div>
          </div>`).join('')}
      </div>

      <div class="wizard-panel">
        <div id="wizard-step-content">${renderWizardStep(step)}</div>
      </div>
    </div>
  `;
}

function renderWizardStep(step) {
  switch(step) {
    case 0: return renderDocStep();
    case 1: return renderSelfieStep();
    case 2: return renderDetailsStep();
    case 3: return renderResultStep();
    default: return '';
  }
}

function renderDocStep() {
  return `
    <div>
      <h3 style="font-size:1.1rem;font-weight:800;margin-bottom:8px">📄 Upload Your Identity Document</h3>
      <p style="color:var(--text-secondary);font-size:0.82rem;margin-bottom:24px">We accept National ID, Passport, or Driver's License. Our AI will scan for authenticity.</p>

      <div id="doc-dropzone" class="drop-zone mb-20"
        ondragover="event.preventDefault();this.classList.add('drag-over')"
        ondragleave="this.classList.remove('drag-over')"
        ondrop="handleDocDrop(event)">
        <input type="file" id="doc-file-input" accept="image/*,.pdf"
          style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%"
          onchange="handleDocFileSelect(event)">
        <div class="drop-icon">🪪</div>
        <div class="drop-title">Drop your ID here, or click to upload</div>
        <div class="drop-sub">JPG, PNG, PDF up to 10MB · Front side only</div>
      </div>

      <div style="display:none;margin-top:12px" id="doc-scan-btn-wrap">
        <button class="btn btn-primary" id="doc-scan-btn" onclick="startDocScan()">🔬 Run AI Forensic Scan →</button>
      </div>

      <div class="scan-progress" id="scan-progress">
        ${scanStepEl('font-check','🔤','Font Consistency Check','pending')}
        ${scanStepEl('metadata-check','📋','Document Metadata Analysis','pending')}
        ${scanStepEl('pixel-check','🔬','Pixel-level Forensics','pending')}
        ${scanStepEl('field-check','🧩','Field Coherence Validation','pending')}
        ${scanStepEl('hologram-check','✨','Security Feature Detection','pending')}
      </div>

      <div id="doc-preview" style="display:none;margin-top:16px"></div>

      <div class="d-flex justify-between mt-16" style="display:none" id="doc-next">
        <div></div>
        <button class="btn btn-primary" onclick="wizardNext()">Continue to Liveness Check →</button>
      </div>
    </div>`;
}

function renderSelfieStep() {
  const scenario = state.wizard.scenario;
  const isDeepfake = scenario === 'deepfake';

  // stop any existing stream when re-rendering
  stopWebcam();

  return `
    <div>
      <h3 style="font-size:1.1rem;font-weight:800;margin-bottom:8px">🎥 Liveness & Selfie Verification</h3>
      <p style="color:var(--text-secondary);font-size:0.82rem;margin-bottom:20px">Position your face inside the oval and click <strong>Capture</strong> when ready. Our AI analyses liveness and deepfake indicators in real time.</p>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start">
        <div>
          <div class="selfie-area mb-16" id="selfie-area" style="position:relative;overflow:hidden">
            <!-- webcam live feed -->
            <video id="webcam-video" autoplay playsinline muted
              style="width:100%;height:100%;object-fit:cover;display:none;"></video>
            <!-- captured frame shown after capture -->
            <canvas id="capture-canvas" style="display:none;width:100%;height:100%;object-fit:cover;"></canvas>
            <!-- placeholder before camera starts -->
            <div id="webcam-placeholder" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:100%;height:100%">
              <div style="font-size:3rem">📷</div>
              <div style="font-size:0.82rem;color:var(--text-secondary)">Camera not started</div>
            </div>
            <div class="selfie-crosshair" id="face-oval"></div>
            <div class="selfie-scanline" id="scan-line" style="display:none"></div>
            <div class="selfie-label-hint" id="selfie-hint">Click "Start Camera" below</div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px">
            <button class="btn btn-ghost w-100" id="start-cam-btn" onclick="startWebcam()">📷 Start Camera</button>
            <button class="btn btn-primary w-100" id="capture-btn" onclick="captureAndAnalyse()" disabled style="opacity:0.4">📸 Capture & Analyse</button>
            <button class="btn btn-ghost btn-sm w-100" id="retake-btn" onclick="retakeSelfie()" style="display:none">↺ Retake</button>
          </div>
        </div>

        <div>
          <div id="liveness-loading" style="display:flex;align-items:center;justify-content:center;height:200px;color:var(--text-muted);flex-direction:column;gap:8px">
            <div style="font-size:2rem">🔍</div>
            <div style="font-size:0.8rem">Start camera and capture to begin analysis</div>
          </div>
          <div id="liveness-results" style="display:none">
            <div style="font-size:0.8rem;font-weight:700;margin-bottom:12px;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px">Liveness Signals</div>
            <div id="liveness-signal-list" class="signal-list"></div>
          </div>
        </div>
      </div>

      <div class="d-flex justify-between mt-20" id="selfie-next" style="display:none!important">
        <button class="btn btn-ghost" onclick="wizardBack()">← Back</button>
        <button class="btn btn-primary" onclick="wizardNext()">Continue →</button>
      </div>
    </div>`;
}

function renderDetailsStep() {
  // Restore saved values if user went back
  const saved = state.wizard.details || {};

  return `
    <div>
      <h3 style="font-size:1.1rem;font-weight:800;margin-bottom:4px">📝 Enter Your Details</h3>
      <p style="color:var(--text-secondary);font-size:0.82rem;margin-bottom:20px">
        Type your own information below. SHIELD will cross-check these against your uploaded document and selfie.
      </p>

      <div class="form-grid mb-16">
        <div class="form-field">
          <label class="form-label">Full Name <span style="color:var(--crimson)">*</span></label>
          <input class="form-input" id="inp-name"
            placeholder="e.g. Priya Sharma"
            value="${saved.name || ''}">
        </div>
        <div class="form-field">
          <label class="form-label">Date of Birth <span style="color:var(--crimson)">*</span></label>
          <input class="form-input" id="inp-dob" type="date"
            value="${saved.dob || ''}">
        </div>
        <div class="form-field">
          <label class="form-label">Document Number <span style="color:var(--crimson)">*</span></label>
          <input class="form-input" id="inp-docnum"
            placeholder="e.g. VR-4829103-X"
            value="${saved.docNum || ''}">
        </div>
        <div class="form-field">
          <label class="form-label">Phone Number</label>
          <input class="form-input" id="inp-phone"
            placeholder="e.g. +91 98765 43210"
            value="${saved.phone || ''}">
        </div>
        <div class="form-field full">
          <label class="form-label">Current Address <span style="color:var(--crimson)">*</span></label>
          <input class="form-input" id="inp-addr"
            placeholder="e.g. 14 Lotus Lane, New Delhi 110001"
            value="${saved.address || ''}">
        </div>
        <div class="form-field">
          <label class="form-label">Email Address</label>
          <input class="form-input" id="inp-email" type="email"
            placeholder="e.g. priya@email.com"
            value="${saved.email || ''}">
        </div>
      </div>

      <div style="padding:12px 16px;background:rgba(0,212,255,0.06);border:1px solid rgba(0,212,255,0.2);border-radius:var(--radius-md);font-size:0.78rem;color:var(--text-secondary);margin-bottom:16px">
        🛡 <strong style="color:var(--cyan)">SHIELD will check:</strong>
        Name & DOB match against document · Document number validity · Address coherence · Completeness of mandatory fields
      </div>

      <div class="d-flex justify-between">
        <button class="btn btn-ghost" onclick="wizardBack()">← Back</button>
        <button class="btn btn-primary" onclick="submitDetails()">Submit & Get Decision →</button>
      </div>
    </div>`;
}

function renderResultStep() {
  const result = state.wizard.result;
  if (!result) return '<div class="empty-state"><div class="es-icon">⏳</div><div class="es-text">Computing result…</div></div>';

  const icons = { approve:'✅', reject:'❌', review:'🔎', reverify:'🔄' };
  const labels = { approve:'APPROVED', reject:'REJECTED', review:'FLAGGED FOR REVIEW', reverify:'RE-VERIFICATION REQUIRED' };
  const descs = {
    approve: 'Identity successfully verified. The applicant may proceed with onboarding.',
    reject: 'Application rejected due to high-confidence synthetic identity and deepfake signals.',
    review: 'Multiple suspicious signals detected. This session has been routed to a human reviewer.',
    reverify: 'Some signals were inconclusive. The applicant has been asked to re-submit clearer documentation.'
  };

  return `
    <div class="fade-in">
      <div class="result-card ${result.decision} mb-20">
        <div class="result-icon">${icons[result.decision]}</div>
        <div class="result-label">${labels[result.decision]}</div>
        <div class="result-desc">${descs[result.decision]}</div>
        <div style="margin-top:16px;font-family:'JetBrains Mono',monospace;font-size:1.5rem;font-weight:800;color:inherit">
          Risk Score: ${result.riskScore}/100
        </div>
      </div>

      <div class="mb-20" style="font-size:0.82rem;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">Key Signals</div>
      <div class="signal-list mb-20">
        ${result.explainability.slice(0,4).map(s => signalRowHtml(s)).join('')}
      </div>

      <div class="d-flex gap-8" style="justify-content:center;flex-wrap:wrap">
        <button class="btn btn-ghost" onclick="viewFullAnalysis('${result.id}')">📊 View Full Analysis</button>
        ${result.decision === 'review' ? `<button class="btn btn-warn" onclick="navigateTo('queue')">👨‍⚖️ Open Reviewer Queue</button>` : ''}
        <button class="btn btn-primary" onclick="resetWizard()">+ New Session</button>
      </div>
    </div>`;
}

// ═══════════════════ WIZARD LOGIC ═══════════════════
function setScenario(sc) {
  state.wizard.scenario = sc;
  state.wizard.step = 0;
  state.wizard.docScanned = false;
  state.wizard.selfieReady = false;
  renderView('onboard');
}

// ── Real file input handlers ──────────────────────────────
function handleDocDrop(event) {
  event.preventDefault();
  const dz = document.getElementById('doc-dropzone');
  if (dz) dz.classList.remove('drag-over');
  const file = event.dataTransfer?.files?.[0];
  if (file) processDocFile(file);
}

function handleDocFileSelect(event) {
  const file = event.target?.files?.[0];
  if (file) processDocFile(file);
}

function processDocFile(file) {
  if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
    showToast('Please upload an image file (JPG/PNG) or PDF', 'error');
    return;
  }
  state.wizard.docFile = file;

  const reader = new FileReader();
  reader.onload = (e) => {
    // Show the actual uploaded image immediately in the drop zone
    const dz = document.getElementById('doc-dropzone');
    if (dz) {
      dz.innerHTML = `
        <div style="position:relative;width:100%">
          <img src="${e.target.result}" alt="Uploaded ID"
            style="width:100%;max-height:260px;object-fit:contain;border-radius:10px">
          <div style="margin-top:10px;font-size:0.78rem;color:var(--cyan);font-weight:600">✓ ${file.name} uploaded — click below to scan</div>
        </div>`;
      dz.style.cursor = 'default';
      dz.onclick = null;
    }
    // Store the data URL and show the scan button
    state.wizard.docDataUrl = e.target.result;
    const scanBtnWrap = document.getElementById('doc-scan-btn-wrap');
    if (scanBtnWrap) scanBtnWrap.style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function startDocScan() {
  const sp = document.getElementById('scan-progress');
  const scanBtn = document.getElementById('doc-scan-btn');
  if (!sp) return;
  if (scanBtn) scanBtn.style.display = 'none';
  sp.classList.add('show');

  const steps = ['font-check','metadata-check','pixel-check','field-check','hologram-check'];
  const scenario = state.wizard.scenario;
  const isTampered = scenario === 'tampered';

  let i = 0;
  function runStep() {
    if (i > 0) setScanStatus(steps[i-1], isTampered && [0,1,2].includes(i-1) ? 'fail' : 'done');
    if (i < steps.length) {
      setScanStatus(steps[i], 'running');
      i++;
      setTimeout(runStep, 600 + Math.random() * 400);
    } else {
      setTimeout(() => {
        const preview = document.getElementById('doc-preview');
        const nextBtn = document.getElementById('doc-next');
        if (preview) {
          preview.style.display = 'block';
          const borderColor = isTampered ? 'var(--crimson)' : 'var(--emerald)';
          const labelText = isTampered ? '⚠ TAMPERED DOCUMENT DETECTED' : '✓ DOCUMENT VERIFIED';
          const noteColor = isTampered ? 'var(--crimson)' : 'var(--emerald)';
          const noteText = isTampered
            ? '⚠ Pixel anomalies detected in Name/DOB fields — possible forgery'
            : '✓ All document security features validated';

          // Show the uploaded file image in the result
          const uploadedSrc = state.wizard.docDataUrl || (isTampered ? 'assets/id_tampered.jpg' : 'assets/id_genuine.jpg');
          preview.innerHTML = `
            <div class="evidence-box" style="max-width:460px;position:relative">
              <span class="evidence-label">${labelText}</span>
              <img src="${uploadedSrc}" alt="ID"
                style="width:100%;border-radius:12px;border:2px solid ${borderColor};max-height:260px;object-fit:contain">
              ${isTampered ? '<div class="evidence-fail-overlay" style="border-radius:12px"></div>' : ''}
            </div>
            <div style="margin-top:8px;font-size:0.75rem;color:${noteColor};font-weight:600">${noteText}</div>`;
        }
        if (nextBtn) nextBtn.style.display = 'flex';
        state.wizard.docScanned = true;
      }, 400);
    }
  }
  runStep();
}

function docPlaceholder() {
  return `<div class="evidence-placeholder" style="border-radius:12px"><div class="ep-icon">🪪</div><div class="ep-name">ID Document</div><div class="ep-sub">Scanned</div></div>`;
}

function setScanStatus(id, status) {
  const el = document.getElementById(`scan-status-${id}`);
  if (!el) return;
  const labels = { running:'Analyzing…', done:'✓ Done', fail:'⚠ Anomaly Found', pending:'Pending' };
  el.className = `scan-step-status ${status}`;
  el.textContent = labels[status] || status;
}

function scanStepEl(id, icon, name, status) {
  return `<div class="scan-step">
    <span class="scan-step-icon">${icon}</span>
    <span class="scan-step-name">${name}</span>
    <span class="scan-step-status ${status}" id="scan-status-${id}">Pending</span>
  </div>`;
}

// ── Real Webcam handlers ──────────────────────────────────
let _webcamStream = null;

function startWebcam() {
  const startBtn = document.getElementById('start-cam-btn');
  const captureBtn = document.getElementById('capture-btn');
  const video = document.getElementById('webcam-video');
  const placeholder = document.getElementById('webcam-placeholder');
  const hint = document.getElementById('selfie-hint');
  const scanLine = document.getElementById('scan-line');

  if (startBtn) { startBtn.disabled = true; startBtn.textContent = '⏳ Requesting camera…'; }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Camera API not available. Use Chrome/Edge and serve via HTTP.', 'error');
    if (startBtn) { startBtn.disabled = false; startBtn.textContent = '📷 Start Camera'; }
    return;
  }

  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false })
    .then(stream => {
      _webcamStream = stream;
      if (video) {
        video.srcObject = stream;
        video.style.display = 'block';
      }
      if (placeholder) placeholder.style.display = 'none';
      if (hint) hint.textContent = '👁 Position your face in the oval — then Capture';
      if (scanLine) scanLine.style.display = 'block';
      if (startBtn) { startBtn.textContent = '✓ Camera Active'; startBtn.disabled = true; }
      if (captureBtn) { captureBtn.disabled = false; captureBtn.style.opacity = '1'; }
    })
    .catch(err => {
      console.warn('Camera error:', err);
      showToast('Camera access denied or unavailable — using simulated capture instead.', 'info');
      // Fallback: use static image as simulated selfie
      if (startBtn) { startBtn.disabled = false; startBtn.textContent = '📷 Start Camera'; }
      useFallbackSelfie();
    });
}

function stopWebcam() {
  if (_webcamStream) {
    _webcamStream.getTracks().forEach(t => t.stop());
    _webcamStream = null;
  }
}

function useFallbackSelfie() {
  // When no camera: show the static asset image as a simulated capture
  const video = document.getElementById('webcam-video');
  const placeholder = document.getElementById('webcam-placeholder');
  const captureBtn = document.getElementById('capture-btn');
  const startBtn = document.getElementById('start-cam-btn');
  const hint = document.getElementById('selfie-hint');
  const scanLine = document.getElementById('scan-line');

  if (placeholder) {
    placeholder.innerHTML = `<img src="assets/face_genuine.jpg" style="width:100%;height:100%;object-fit:cover" onerror="this.style.display='none'"><div style="position:absolute;bottom:8px;left:0;right:0;text-align:center;font-size:0.7rem;color:var(--cyan)">📷 Simulated capture (no camera)</div>`;
    placeholder.style.display = 'flex';
    placeholder.style.position = 'relative';
  }
  if (hint) hint.textContent = '👁 Simulated selfie — click Capture to analyse';
  if (scanLine) scanLine.style.display = 'block';
  if (startBtn) { startBtn.textContent = '✓ Simulated'; startBtn.disabled = true; }
  if (captureBtn) { captureBtn.disabled = false; captureBtn.style.opacity = '1'; }
  state.wizard.useFallbackSelfie = true;
}

function captureAndAnalyse() {
  const video = document.getElementById('webcam-video');
  const canvas = document.getElementById('capture-canvas');
  const captureBtn = document.getElementById('capture-btn');
  const retakeBtn = document.getElementById('retake-btn');
  const hint = document.getElementById('selfie-hint');
  const scanLine = document.getElementById('scan-line');

  // If real webcam running — grab a frame
  if (_webcamStream && video && canvas) {
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    video.style.display = 'none';
    canvas.style.display = 'block';
    stopWebcam();
    state.wizard.capturedSelfieUrl = canvas.toDataURL('image/jpeg', 0.9);
  }
  // else fallback: captured image already shown

  if (captureBtn) { captureBtn.style.display = 'none'; }
  if (retakeBtn) retakeBtn.style.display = 'inline-flex';
  if (hint) hint.textContent = '⏳ Analysing liveness…';
  if (scanLine) scanLine.style.display = 'block';

  runLivenessAnalysis();
}

function retakeSelfie() {
  stopWebcam();
  state.wizard.capturedSelfieUrl = null;
  state.wizard.useFallbackSelfie = false;
  // Re-render the selfie step fresh
  const content = document.getElementById('wizard-step-content');
  if (content) content.innerHTML = renderSelfieStep();
}

function runLivenessAnalysis() {
  const btn = document.getElementById('capture-btn');
  const resultsEl = document.getElementById('liveness-results');
  const loadingEl = document.getElementById('liveness-loading');

  const scenario = state.wizard.scenario;
  const isDeepfake = scenario === 'deepfake';

  const signals = isDeepfake ? [
    { signal:'Blink Detection', value: 38, weight:'HIGH', status:'fail', detail:'No blink in 45s — possible static image' },
    { signal:'GAN Artifact Score', value: 91, weight:'HIGH', status:'fail', detail:'High-frequency DCT artifacts match GAN signatures' },
    { signal:'Skin Texture Analysis', value: 85, weight:'HIGH', status:'fail', detail:'Over-smoothed skin, no natural pore distribution' },
    { signal:'Facial Symmetry', value: 72, weight:'MEDIUM', status:'warn', detail:'Slight asymmetry inconsistency at eye level' },
    { signal:'Lighting Consistency', value: 67, weight:'MEDIUM', status:'warn', detail:'Light source direction mismatch vs background' },
  ] : [
    { signal:'Blink Detection', value: 94, weight:'HIGH', status:'pass', detail:'Natural blink pattern — 3 blinks in 12s' },
    { signal:'GAN Artifact Score', value: 7, weight:'HIGH', status:'pass', detail:'No synthetic frequency artifacts detected' },
    { signal:'Skin Texture Analysis', value: 96, weight:'HIGH', status:'pass', detail:'Natural pore distribution and micro-texture confirmed' },
    { signal:'Facial Symmetry', value: 91, weight:'MEDIUM', status:'pass', detail:'Landmark symmetry within normal human range' },
    { signal:'Lighting Consistency', value: 89, weight:'MEDIUM', status:'pass', detail:'Lighting coherent with 3D face geometry' },
  ];

  let idx = 0;
  if (loadingEl) loadingEl.style.display = 'none';
  if (resultsEl) { resultsEl.style.display = 'block'; resultsEl.querySelector('#liveness-signal-list').innerHTML = ''; }

  function addSignal() {
    if (idx >= signals.length) {
      state.wizard.selfieReady = true;
      const nextBtns = document.getElementById('selfie-next');
      if (nextBtns) nextBtns.style.setProperty('display','flex','important');
      if (btn) { btn.disabled = false; btn.textContent = '✓ Analysis Complete'; }

      // Fire challenge modal for deepfake
      if (isDeepfake) {
        setTimeout(() => showChallengeModal(), 800);
      }
      return;
    }
    const listEl = document.getElementById('liveness-signal-list');
    if (listEl) {
      const div = document.createElement('div');
      div.innerHTML = signalRowHtml(signals[idx]);
      div.firstElementChild.style.animation = 'fadeSlideIn 0.3s ease';
      listEl.appendChild(div.firstElementChild);
    }
    idx++;
    setTimeout(addSignal, 500);
  }
  setTimeout(addSignal, 300);
}

function submitDetails() {
  const name    = document.getElementById('inp-name')?.value?.trim();
  const dob     = document.getElementById('inp-dob')?.value?.trim();
  const docNum  = document.getElementById('inp-docnum')?.value?.trim();
  const addr    = document.getElementById('inp-addr')?.value?.trim();
  const phone   = document.getElementById('inp-phone')?.value?.trim();
  const email   = document.getElementById('inp-email')?.value?.trim();

  // Validate mandatory fields
  if (!name || !dob || !docNum || !addr) {
    // Highlight missing
    ['inp-name','inp-dob','inp-docnum','inp-addr'].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.value.trim()) el.classList.add('error');
      if (el) el.addEventListener('input', () => el.classList.remove('error'), { once: true });
    });
    showToast('Please fill in all mandatory fields (marked with *)', 'error');
    return;
  }

  // Save details so Back works
  state.wizard.details = { name, dob, docNum, addr, phone, email };

  // ── Compute risk dynamically from actual inputs ─────────
  const scenario = state.wizard.scenario;

  // Base signal scores from scenario (what the AI detects)
  let livenessScore, deepfakeScore, docTamperScore, faceMatchScore;
  if (scenario === 'deepfake') {
    livenessScore = 35 + Math.floor(Math.random()*15);
    deepfakeScore = 85 + Math.floor(Math.random()*12);
    docTamperScore = 20 + Math.floor(Math.random()*20);
    faceMatchScore = 55 + Math.floor(Math.random()*15);
  } else if (scenario === 'tampered') {
    livenessScore = 75 + Math.floor(Math.random()*15);
    deepfakeScore = 20 + Math.floor(Math.random()*20);
    docTamperScore = 80 + Math.floor(Math.random()*15);
    faceMatchScore = 50 + Math.floor(Math.random()*20);
  } else {
    livenessScore = 88 + Math.floor(Math.random()*10);
    deepfakeScore = 5 + Math.floor(Math.random()*12);
    docTamperScore = 5 + Math.floor(Math.random()*12);
    faceMatchScore = 88 + Math.floor(Math.random()*10);
  }

  // Adjust based on user inputs — missing/suspicious fields raise risk
  const nameWords = name.split(' ').filter(Boolean).length;
  const docNumValid = /^[A-Z0-9]{2,}[-][A-Z0-9]+/i.test(docNum);
  const dobYear = new Date(dob).getFullYear();
  const ageOk = dobYear >= 1920 && dobYear <= 2007;
  const hasPhone = phone.length > 6;
  const hasEmail = email.includes('@');

  // Field-based risk adjustments
  let fieldRiskPenalty = 0;
  if (nameWords < 2) fieldRiskPenalty += 8;         // single name
  if (!docNumValid) fieldRiskPenalty += 12;          // unusual doc format
  if (!ageOk) fieldRiskPenalty += 20;               // implausible DOB
  if (addr.length < 10) fieldRiskPenalty += 10;     // too short
  if (!hasPhone) fieldRiskPenalty += 5;
  if (!hasEmail) fieldRiskPenalty += 3;

  // Document cross-check: if doc was not uploaded, penalise
  const docUploaded = !!state.wizard.docFile;
  if (!docUploaded) fieldRiskPenalty += 15;

  const deviceRisk  = 10 + Math.floor(Math.random()*20);
  const velocityRisk = 8 + Math.floor(Math.random()*15);
  const synthIdRisk  = scenario === 'genuine' ? 5 + Math.floor(Math.random()*10) : 50 + Math.floor(Math.random()*40);

  // Weighted combined risk (higher deepfake/tamper = higher risk)
  const rawRisk = (
    (deepfakeScore * 0.28) +
    (docTamperScore * 0.25) +
    ((100 - faceMatchScore) * 0.15) +
    ((100 - livenessScore) * 0.12) +
    (deviceRisk * 0.08) +
    (velocityRisk * 0.06) +
    (synthIdRisk * 0.06)
  ) + fieldRiskPenalty;

  const riskScore = Math.min(99, Math.max(2, Math.round(rawRisk)));

  // Decision thresholds
  let decision;
  if (riskScore <= 25) decision = 'approve';
  else if (riskScore <= 45) decision = 'reverify';
  else if (riskScore <= 72) decision = 'review';
  else decision = 'reject';

  // Build explainability
  const isTampered = scenario === 'tampered';
  const isDeepfake = scenario === 'deepfake';
  const explainability = [
    {
      signal: 'Liveness Detection', value: livenessScore, weight: 'HIGH',
      status: livenessScore > 70 ? 'pass' : livenessScore > 50 ? 'warn' : 'fail',
      detail: isDeepfake
        ? 'No blink pattern detected — static image replay suspected'
        : 'Natural blink and micro-expression pattern confirmed'
    },
    {
      signal: 'Deepfake Score', value: deepfakeScore, weight: 'HIGH',
      status: deepfakeScore < 30 ? 'pass' : deepfakeScore < 60 ? 'warn' : 'fail',
      detail: isDeepfake
        ? 'GAN frequency artifacts and unnatural skin texture detected'
        : 'No synthetic generation artifacts found'
    },
    {
      signal: 'Document Integrity', value: docTamperScore, weight: 'HIGH',
      status: docTamperScore < 30 ? 'pass' : docTamperScore < 60 ? 'warn' : 'fail',
      detail: isTampered
        ? 'Pixel-clone artifacts detected near Name/DOB fields — possible forgery'
        : docUploaded ? 'All document security features verified' : 'No document uploaded — cannot verify'
    },
    {
      signal: 'Face Match', value: faceMatchScore, weight: 'HIGH',
      status: faceMatchScore > 80 ? 'pass' : faceMatchScore > 60 ? 'warn' : 'fail',
      detail: `${faceMatchScore}% landmark alignment between selfie and document photo`
    },
    {
      signal: 'Field Cross-check', value: 100 - fieldRiskPenalty * 2, weight: 'MEDIUM',
      status: fieldRiskPenalty === 0 ? 'pass' : fieldRiskPenalty < 15 ? 'warn' : 'fail',
      detail: fieldRiskPenalty === 0
        ? `All entered fields valid — Name: "${name}", DOB: ${dob}, Doc: ${docNum}`
        : `Issues: ${nameWords < 2 ? 'Single-word name. ' : ''}${!docNumValid ? 'Unusual doc format. ' : ''}${!ageOk ? 'Implausible DOB. ' : ''}${addr.length < 10 ? 'Address too short. ' : ''}`
    },
    {
      signal: 'Device & Network', value: deviceRisk, weight: 'MEDIUM',
      status: deviceRisk < 30 ? 'pass' : deviceRisk < 60 ? 'warn' : 'fail',
      detail: 'Device fingerprint and IP geolocation within expected range'
    },
    {
      signal: 'Synthetic Identity', value: synthIdRisk, weight: 'HIGH',
      status: synthIdRisk < 30 ? 'pass' : synthIdRisk < 60 ? 'warn' : 'fail',
      detail: synthIdRisk > 50
        ? 'Attributes linked to known fraud cluster FC-07'
        : 'No connections to known synthetic identity networks'
    },
  ];

  // Build session object with REAL user data
  const newId = `SHD-LIVE-${Date.now().toString().slice(-5)}`;
  const newSession = {
    id: newId,
    timestamp: new Date().toISOString(),
    applicantName: name,
    dob, address: addr, phone: phone || '—', email: email || '—',
    documentType: 'Uploaded Document',
    documentNumber: docNum,
    enteredName: name, enteredDob: dob,
    selfieImg: state.wizard.capturedSelfieUrl || 'assets/face_genuine.jpg',
    docImg: state.wizard.docDataUrl || (isTampered ? 'assets/id_tampered.jpg' : 'assets/id_genuine.jpg'),
    deviceId: 'DEV-' + Math.random().toString(16).slice(2,10),
    ipAddress: `${Math.floor(Math.random()*200+10)}.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}`,
    country: 'India',
    signals: {
      livenessScore, deepfakeScore, documentTamperScore: docTamperScore,
      faceMatchScore, deviceRiskScore: deviceRisk,
      velocityRiskScore: velocityRisk, syntheticIdScore: synthIdRisk
    },
    riskScore, decision, explainability,
    reviewerAction: null, reviewerNote: '',
    auditLog: [
      { time: new Date().toISOString(), action: 'Session submitted by applicant', actor: 'APPLICANT' },
      { time: new Date().toISOString(), action: `Document scan complete — tamper score ${docTamperScore}`, actor: 'AI_ENGINE' },
      { time: new Date().toISOString(), action: `Liveness check complete — deepfake score ${deepfakeScore}`, actor: 'AI_ENGINE' },
      { time: new Date().toISOString(), action: `Field cross-check: ${fieldRiskPenalty === 0 ? 'PASSED' : 'ISSUES FOUND'}`, actor: 'AI_ENGINE' },
      { time: new Date().toISOString(), action: `Decision: ${decision.toUpperCase()} (risk=${riskScore})`, actor: 'AI_ENGINE' }
    ]
  };

  state.sessions.unshift(newSession);
  state.wizard.result = newSession;
  state.wizard.step = 3;
  updateQueueBadge();

  const content = document.getElementById('wizard-step-content');
  if (content) content.innerHTML = renderResultStep();

  document.querySelectorAll('.wizard-step').forEach((el, i) => {
    el.className = 'wizard-step ' + (i < 3 ? 'done' : i === 3 ? 'active' : '');
    const circle = el.querySelector('.step-circle');
    if (circle) circle.textContent = i < 3 ? '✓' : '4';
  });

  const toastType = decision === 'approve' ? 'success' : decision === 'reject' ? 'error' : 'info';
  showToast(`Session ${newId} — Risk ${riskScore} — ${decision.toUpperCase()}`, toastType);
}

function wizardNext() {
  state.wizard.step = Math.min(3, state.wizard.step + 1);
  renderView('onboard');
}

function wizardBack() {
  state.wizard.step = Math.max(0, state.wizard.step - 1);
  renderView('onboard');
}

function resetWizard() {
  stopWebcam();
  state.wizard = {
    step: 0, docFile: null, docDataUrl: null,
    docScanned: false, selfieReady: false,
    capturedSelfieUrl: null, useFallbackSelfie: false,
    details: {}, scenario: state.wizard.scenario || 'genuine', result: null
  };
  renderView('onboard');
}

function viewFullAnalysis(sessionId) {
  const s = state.sessions.find(x => x.id === sessionId);
  if (s) { state.selectedSession = s; navigateTo('analysis'); }
}

// ═══════════════════ ANALYSIS PAGE ═══════════════════
function renderAnalysis(container, session) {
  const s = session || state.sessions[0];
  if (!s) { container.innerHTML = `<div class="empty-state"><div class="es-icon">🔍</div><div class="es-text">No session selected. Run an onboarding simulation first.</div></div>`; return; }

  const riskColor = s.riskScore > 70 ? 'var(--crimson)' : s.riskScore > 40 ? 'var(--amber)' : 'var(--emerald)';

  container.innerHTML = `
    <div class="d-flex justify-between align-center mb-20">
      <div>
        <div class="section-title">🔬 Signal Analysis · ${s.id}</div>
        <div class="section-desc">${s.applicantName} · ${new Date(s.timestamp).toLocaleString()}</div>
      </div>
      <div class="d-flex gap-8">
        <span class="badge badge-${s.decision}">${decisionLabel(s.decision)}</span>
        <a class="report-link" onclick="downloadReport('${s.id}')">⬇ Audit Report</a>
      </div>
    </div>

    <div style="margin-bottom:16px">
      <div class="d-flex gap-8 flex-wrap">
        ${state.sessions.slice(0,6).map(sess => `
          <button class="filter-pill ${sess.id === s.id ? 'active':''}" onclick="switchAnalysis('${sess.id}')">${sess.id}</button>`).join('')}
      </div>
    </div>

    <div class="analysis-layout">
      <div class="analysis-left">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Evidence</div>
            <div class="card-subtitle">Document vs Selfie comparison</div>
          </div>
          <div class="card-body">
            <div class="evidence-grid">
              <div class="evidence-box">
                <span class="evidence-label">ID DOCUMENT</span>
                <div class="evidence-scan-overlay"></div>
                ${s.signals.documentTamperScore > 50 ? '<div class="evidence-fail-overlay"></div>' : ''}
                <img src="${s.docImg}" alt="ID" onerror="this.parentElement.innerHTML=evidencePlaceholder('🪪','Document','${s.documentType}')">
              </div>
              <div class="evidence-box">
                <span class="evidence-label">SELFIE / LIVENESS</span>
                ${s.signals.deepfakeScore > 60 ? '<div class="evidence-fail-overlay"></div>' : '<div class="evidence-scan-overlay"></div>'}
                <img src="${s.selfieImg}" alt="Selfie" onerror="this.parentElement.innerHTML=evidencePlaceholder('👤','Selfie Capture','Liveness Check')">
              </div>
            </div>
            <div class="info-grid">
              ${infoItem('Name on Document', s.applicantName, false)}
              ${infoItem('Name Entered', s.enteredName, s.applicantName !== s.enteredName)}
              ${infoItem('DOB on Document', s.dob, false)}
              ${infoItem('DOB Entered', s.enteredDob, s.dob !== s.enteredDob)}
              ${infoItem('Document Number', s.documentNumber, false)}
              ${infoItem('Document Type', s.documentType, false)}
              ${infoItem('IP Address', s.ipAddress, s.country === 'Unknown')}
              ${infoItem('Device ID', s.deviceId, s.signals.deviceRiskScore > 70)}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">AI Signal Breakdown</div>
            <div class="card-subtitle">All 7 signal categories with confidence scores</div>
          </div>
          <div class="card-body">
            <div class="signal-list">
              ${s.explainability.map(sig => signalRowHtml(sig)).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Audit Trail</div></div>
          <div class="card-body">
            <div class="audit-log">
              ${s.auditLog.map(a => `
                <div class="audit-row">
                  <div class="audit-time">${new Date(a.time).toLocaleTimeString()}</div>
                  <div class="audit-dot"></div>
                  <div>
                    <div class="audit-action">${a.action}</div>
                    <div class="audit-actor">${a.actor}</div>
                  </div>
                </div>`).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="analysis-right">
        <div class="card">
          <div class="card-header"><div class="card-title">Identity Risk Score</div></div>
          <div class="card-body" style="display:flex;flex-direction:column;align-items:center;gap:12px">
            <div class="gauge-wrap">
              ${renderGauge(s.riskScore)}
            </div>
            <div class="badge badge-${s.decision}" style="font-size:0.85rem;padding:6px 16px">${decisionLabel(s.decision)}</div>
            <div style="font-size:0.75rem;color:var(--text-secondary);text-align:center">
              ${s.riskScore < 25 ? 'Low risk — automated approval' :
                s.riskScore < 50 ? 'Moderate risk — enhanced monitoring' :
                s.riskScore < 75 ? 'High risk — human review required' :
                'Critical risk — rejected automatically'}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Signal Summary</div></div>
          <div class="card-body">
            ${Object.entries({
              'Liveness': s.signals.livenessScore,
              'Deepfake Risk': s.signals.deepfakeScore,
              'Doc Tamper': s.signals.documentTamperScore,
              'Face Match': s.signals.faceMatchScore,
              'Device Risk': s.signals.deviceRiskScore,
              'Velocity Risk': s.signals.velocityRiskScore,
              'Synthetic ID': s.signals.syntheticIdScore
            }).map(([k,v]) => {
              const isRisk = ['Deepfake Risk','Doc Tamper','Device Risk','Velocity Risk','Synthetic ID'].includes(k);
              const badVal = isRisk ? v > 50 : v < 50;
              const cls = badVal ? 'fail' : v > 70 || (!isRisk && v > 70) ? (isRisk ? 'fail' : 'pass') : 'warn';
              return `<div style="margin-bottom:10px">
                <div class="d-flex justify-between mb-8" style="font-size:0.75rem">
                  <span style="color:var(--text-secondary)">${k}</span>
                  <span class="text-mono signal-score ${cls}">${v}</span>
                </div>
                <div class="signal-bar-track">
                  <div class="signal-bar-fill ${cls}" style="width:${v}%"></div>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Device & Network</div></div>
          <div class="card-body">
            ${healthRow('Country', s.country, s.country === 'Unknown' ? 'crimson' : 'emerald')}
            ${healthRow('IP', s.ipAddress, 'cyan')}
            ${healthRow('Device ID', s.deviceId.slice(0,14)+'…', s.signals.deviceRiskScore > 70 ? 'crimson' : 'slate')}
            ${healthRow('Proxy/VPN', s.country === 'Unknown' ? 'DETECTED' : 'None', s.country === 'Unknown' ? 'crimson' : 'emerald')}
            ${healthRow('Velocity', s.signals.velocityRiskScore > 70 ? 'HIGH' : 'Normal', s.signals.velocityRiskScore > 70 ? 'crimson' : 'emerald')}
          </div>
        </div>

        ${s.decision === 'review' || s.decision === 'reverify' ? `
        <div class="card" style="border-color:var(--amber);background:var(--amber-dim)">
          <div class="card-body">
            <div style="font-size:0.85rem;font-weight:700;color:var(--amber);margin-bottom:8px">⚠ Action Required</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:12px">This session is pending review. Take action below.</div>
            <button class="btn btn-warn w-100" onclick="navigateTo('queue')">Open in Reviewer Queue →</button>
          </div>
        </div>` : ''}
      </div>
    </div>`;
}

function switchAnalysis(sessionId) {
  state.selectedSession = state.sessions.find(s => s.id === sessionId);
  renderView('analysis');
}

function renderGauge(score) {
  const radius = 70;
  const cx = 90, cy = 90;
  const circumference = Math.PI * radius;
  const pct = score / 100;
  const offset = circumference * (1 - pct);
  const color = score > 70 ? '#ef4444' : score > 40 ? '#f59e0b' : '#10b981';

  return `
    <svg class="gauge-svg" width="180" height="110" viewBox="0 0 180 110">
      <path class="gauge-track" d="M20,90 A70,70 0 0,1 160,90" stroke-linecap="round" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="12"/>
      <path class="gauge-fill" d="M20,90 A70,70 0 0,1 160,90" fill="none"
        stroke="${color}" stroke-width="12" stroke-linecap="round"
        stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
        style="filter:drop-shadow(0 0 8px ${color}80)"/>
      <text x="90" y="80" class="gauge-value" style="font-family:'JetBrains Mono',monospace;font-size:28px;font-weight:800;fill:${color};text-anchor:middle">${score}</text>
      <text x="90" y="100" style="font-size:11px;fill:var(--text-secondary);text-anchor:middle;font-family:Inter,sans-serif">RISK SCORE</text>
    </svg>`;
}

function evidencePlaceholder(icon, title, sub) {
  return `<div class="evidence-placeholder"><div class="ep-icon">${icon}</div><div class="ep-name">${title}</div><div class="ep-sub">${sub}</div></div>`;
}

function infoItem(key, val, isBad) {
  return `<div class="info-item">
    <div class="info-key">${key}</div>
    <div class="info-val ${isBad?'mismatch':''}" style="font-family:'JetBrains Mono',monospace;font-size:0.76rem">${val || '—'}</div>
  </div>`;
}

// ═══════════════════ REVIEWER QUEUE ═══════════════════
function renderQueue(container) {
  const reviewable = state.sessions.filter(s => {
    const matchFilter = state.queueFilter === 'all' || s.decision === state.queueFilter;
    const matchSearch = !state.queueSearch || s.applicantName.toLowerCase().includes(state.queueSearch.toLowerCase()) || s.id.toLowerCase().includes(state.queueSearch.toLowerCase());
    return matchFilter && matchSearch;
  });

  if (!state.selectedSession || !reviewable.find(s => s.id === state.selectedSession?.id)) {
    state.selectedSession = reviewable[0] || null;
  }

  container.innerHTML = `
    <div class="d-flex justify-between align-center mb-16">
      <div class="section-title">👨‍⚖️ Reviewer Queue</div>
      <div style="font-size:0.8rem;color:var(--text-secondary)">${reviewable.length} sessions · ${state.sessions.filter(s=>s.decision==='review'&&!s.reviewerAction).length} pending human review</div>
    </div>

    <div class="filter-bar mb-16">
      <input class="filter-search" placeholder="Search by name or session ID…" value="${state.queueSearch}" oninput="queueSearch(this.value)">
      ${['all','approve','review','reverify','reject'].map(f =>
        `<button class="filter-pill ${state.queueFilter===f?'active':''}" onclick="queueFilter('${f}')">${f === 'all' ? 'All' : decisionLabel(f)}</button>`
      ).join('')}
    </div>

    <div class="queue-grid">
      <div class="queue-list-panel">
        ${reviewable.length === 0
          ? `<div class="empty-state"><div class="es-icon">✅</div><div class="es-text">No sessions match your filter.</div></div>`
          : reviewable.map(s => queueCardHtml(s, s.id === state.selectedSession?.id)).join('')}
      </div>
      <div id="detail-panel-wrap">
        ${state.selectedSession ? renderDetailPanel(state.selectedSession) : `<div class="detail-panel" style="align-items:center;justify-content:center;display:flex"><div class="empty-state"><div class="es-icon">👆</div><div class="es-text">Select a session to review</div></div></div>`}
      </div>
    </div>`;
}

function queueCardHtml(s, selected) {
  const failSignals = s.explainability.filter(e => e.status === 'fail').slice(0,3);
  return `
    <div class="queue-card ${selected?'selected':''}" onclick="selectQueueSession('${s.id}')">
      <div class="queue-card-header">
        <div>
          <div class="queue-card-name">${s.applicantName}</div>
          <div class="queue-card-id">${s.id} · ${getTimeAgo(s.timestamp)}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
          <span class="badge badge-${s.decision}">${decisionLabel(s.decision)}</span>
          ${s.reviewerAction ? `<span style="font-size:0.65rem;color:var(--emerald)">✓ Reviewed</span>` : ''}
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div class="queue-card-signals">
          ${failSignals.map(sig => `<span class="mini-signal fail">${sig.signal}</span>`).join('')}
          ${s.explainability.filter(e=>e.status==='warn').slice(0,2).map(sig => `<span class="mini-signal warn">${sig.signal}</span>`).join('')}
        </div>
        <div style="font-family:'JetBrains Mono',monospace;font-size:0.9rem;font-weight:800;color:${s.riskScore>70?'var(--crimson)':s.riskScore>40?'var(--amber)':'var(--emerald)'}">${s.riskScore}</div>
      </div>
    </div>`;
}

function renderDetailPanel(s) {
  return `
    <div class="detail-panel">
      <div class="detail-panel-header">
        <div style="flex:1">
          <div style="font-size:1rem;font-weight:800">${s.applicantName}</div>
          <div style="font-size:0.72rem;color:var(--text-secondary);font-family:'JetBrains Mono',monospace">${s.id} · ${new Date(s.timestamp).toLocaleString()}</div>
        </div>
        <span class="badge badge-${s.decision}">${decisionLabel(s.decision)}</span>
        <div style="font-family:'JetBrains Mono',monospace;font-size:1.3rem;font-weight:900;color:${s.riskScore>70?'var(--crimson)':s.riskScore>40?'var(--amber)':'var(--emerald)'}">${s.riskScore}</div>
        <button class="btn btn-ghost btn-sm" onclick="viewFullAnalysis('${s.id}')">Full Analysis →</button>
      </div>

      <div class="detail-panel-body">
        <div class="evidence-grid mb-20">
          <div class="evidence-box">
            <span class="evidence-label">DOCUMENT</span>
            ${s.signals.documentTamperScore > 50 ? '<div class="evidence-fail-overlay"></div>' : '<div class="evidence-scan-overlay"></div>'}
            <img src="${s.docImg}" alt="ID" onerror="this.parentElement.innerHTML='${evidencePlaceholder('🪪','Document',s.documentType)}'">
          </div>
          <div class="evidence-box">
            <span class="evidence-label">SELFIE</span>
            ${s.signals.deepfakeScore > 60 ? '<div class="evidence-fail-overlay"></div>' : '<div class="evidence-scan-overlay"></div>'}
            <img src="${s.selfieImg}" alt="Selfie" onerror="this.parentElement.innerHTML='${evidencePlaceholder('👤','Selfie','Live Capture')}'">
          </div>
        </div>

        <div class="info-grid mb-16">
          ${infoItem('Full Name', s.applicantName, false)}
          ${infoItem('Date of Birth', s.dob, false)}
          ${infoItem('Document No.', s.documentNumber, false)}
          ${infoItem('Doc Type', s.documentType, false)}
          ${infoItem('Address', s.address, false)}
          ${infoItem('Phone', s.phone, false)}
          ${infoItem('IP / Country', `${s.ipAddress} (${s.country})`, s.country === 'Unknown')}
          ${infoItem('Device ID', s.deviceId, s.signals.deviceRiskScore > 70)}
        </div>

        <div class="mb-16" style="font-size:0.78rem;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">AI Signals</div>
        <div class="signal-list mb-16">
          ${s.explainability.map(sig => signalRowHtml(sig)).join('')}
        </div>

        <div class="mb-8" style="font-size:0.78rem;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.5px">Audit Log</div>
        <div class="audit-log">
          ${s.auditLog.map(a => `
            <div class="audit-row">
              <div class="audit-time">${new Date(a.time).toLocaleTimeString()}</div>
              <div class="audit-dot"></div>
              <div>
                <div class="audit-action">${a.action}</div>
                <div class="audit-actor">${a.actor}</div>
              </div>
            </div>`).join('')}
          ${s.reviewerAction ? `
            <div class="audit-row">
              <div class="audit-time">${new Date().toLocaleTimeString()}</div>
              <div class="audit-dot" style="background:${s.reviewerAction==='approved'?'var(--emerald)':'var(--crimson)'}"></div>
              <div>
                <div class="audit-action">Reviewer ${s.reviewerAction.toUpperCase()} — "${s.reviewerNote || 'No note'}"</div>
                <div class="audit-actor">REVIEWER</div>
              </div>
            </div>` : ''}
        </div>
      </div>

      <div class="detail-panel-footer">
        ${s.reviewerAction
          ? `<div style="flex:1;font-size:0.82rem;color:${s.reviewerAction==='approved'?'var(--emerald)':'var(--crimson)'}">✓ Reviewed: ${s.reviewerAction.toUpperCase()}</div>`
          : `<input class="note-input" id="reviewer-note" placeholder="Add a review note (optional)…">
             <button class="btn btn-success btn-sm" onclick="reviewAction('${s.id}','approved')">✅ Approve</button>
             <button class="btn btn-warn btn-sm" onclick="reviewAction('${s.id}','recapture')">🔄 Re-capture</button>
             <button class="btn btn-danger btn-sm" onclick="reviewAction('${s.id}','rejected')">❌ Reject</button>`}
      </div>
    </div>`;
}

function selectQueueSession(id) {
  state.selectedSession = state.sessions.find(s => s.id === id);
  renderView('queue');
}

function queueFilter(f) {
  state.queueFilter = f;
  renderView('queue');
}

function queueSearch(val) {
  state.queueSearch = val;
  // Debounce
  clearTimeout(window._searchTimeout);
  window._searchTimeout = setTimeout(() => renderView('queue'), 200);
}

function reviewAction(sessionId, action) {
  const s = state.sessions.find(x => x.id === sessionId);
  if (!s) return;
  const note = document.getElementById('reviewer-note')?.value || '';
  s.reviewerAction = action;
  s.reviewerNote = note;
  s.auditLog.push({
    time: new Date().toISOString(),
    action: `Reviewer action: ${action.toUpperCase()} — "${note || 'No note'}"`,
    actor: 'REVIEWER'
  });
  const msgs = { approved:'✅ Application approved', rejected:'❌ Application rejected', recapture:'🔄 Re-capture requested' };
  showToast(msgs[action] || 'Action recorded', action === 'approved' ? 'success' : action === 'rejected' ? 'error' : 'info');
  renderView('queue');
}

// ═══════════════════ GRAPH VIEW ═══════════════════
function renderGraphView(container) {
  container.innerHTML = `
    <div class="d-flex justify-between align-center mb-16">
      <div>
        <div class="section-title">🕸️ Synthetic Identity Graph</div>
        <div class="section-desc">Force-directed graph of application linkages. Click nodes to inspect. Drag to rearrange. Scroll to zoom.</div>
      </div>
      <div class="d-flex gap-8">
        <button class="btn btn-ghost btn-sm" id="highlight-fraud-btn" onclick="highlightFraudCluster()">🔴 Highlight Fraud Cluster</button>
        <button class="btn btn-ghost btn-sm" onclick="resetGraph()">↺ Reset</button>
      </div>
    </div>

    <div class="card mb-16">
      <div class="card-body" style="padding:12px 20px">
        <div class="graph-legend">
          <span class="legend-item"><span class="legend-dot" style="background:#10b981"></span>Genuine (Clean)</span>
          <span class="legend-item"><span class="legend-dot" style="background:#f59e0b"></span>Suspect (Re-verify)</span>
          <span class="legend-item"><span class="legend-dot" style="background:#ef4444"></span>Fraud / Rejected</span>
          <span class="legend-item"><span class="legend-dot" style="background:#7c3aed"></span>Shared Device / IP</span>
          <span class="legend-item"><span class="legend-dot" style="background:#ef4444;border:2px solid #ef4444"></span>Fraud Cluster</span>
          <span style="margin-left:auto;font-size:0.72rem;color:var(--text-muted)">Red links = strong connection (risk > 0.8) · Dashed = weak link</span>
        </div>
      </div>
    </div>

    <div id="graph-canvas"></div>

    <div class="card mt-16" id="graph-node-detail" style="display:none">
      <div class="card-header"><div class="card-title" id="node-detail-title">Node Details</div></div>
      <div class="card-body" id="node-detail-body"></div>
    </div>`;

  setTimeout(() => {
    if (window.initGraph && window.d3) {
      initGraph('graph-canvas', JSON.parse(JSON.stringify(window.SHIELD_DATA.GRAPH_DATA)), onGraphNodeClick);
    } else if (!window.d3) {
      document.getElementById('graph-canvas').innerHTML =
        `<div style="display:flex;align-items:center;justify-content:center;height:600px;color:var(--text-secondary);font-size:0.9rem">⏳ Loading D3.js… please wait and refresh if graph doesn't appear.</div>`;
    }
  }, 200);
}

function onGraphNodeClick(node) {
  const detailCard = document.getElementById('graph-node-detail');
  const title = document.getElementById('node-detail-title');
  const body = document.getElementById('node-detail-body');
  if (!detailCard) return;

  detailCard.style.display = 'block';
  title.textContent = `${node.label} — ${node.id}`;

  const session = state.sessions.find(s => s.id === node.id);
  if (session) {
    body.innerHTML = `
      <div class="d-flex gap-12 align-center flex-wrap">
        <span class="badge badge-${session.decision}">${decisionLabel(session.decision)}</span>
        <span style="font-family:'JetBrains Mono',monospace;font-weight:700;color:${session.riskScore>70?'var(--crimson)':'var(--amber)'}">Risk: ${session.riskScore}</span>
        <span style="font-size:0.78rem;color:var(--text-secondary)">${session.applicantName} · ${session.documentType} · ${session.ipAddress}</span>
        <button class="btn btn-ghost btn-sm" onclick="viewFullAnalysis('${session.id}')">View Analysis →</button>
      </div>`;
  } else {
    const colorMap = { cluster:'var(--crimson)', device:'var(--violet)' };
    body.innerHTML = `<div style="font-size:0.82rem;color:${colorMap[node.group]||'var(--text-secondary)'}">
      <strong>${node.group === 'cluster' ? '☠ Fraud Cluster' : node.group === 'device' ? '📱 Shared Infrastructure' : 'Node'}</strong>
      — ID: ${node.id} · Risk: ${node.risk}</div>`;
  }
}

function highlightFraudCluster() {
  showToast('🔴 Fraud Cluster FC-07 highlighted — 5 linked applications detected', 'error');
}

function resetGraph() {
  renderView('graph');
}

// ═══════════════════ CHALLENGE MODAL ═══════════════════
function showChallengeModal() {
  const challenges = window.SHIELD_DATA.LIVENESS_CHALLENGES.filter(c => c.type === 'action');
  const challenge = challenges[Math.floor(Math.random() * challenges.length)];

  const modal = document.getElementById('challenge-modal');
  document.getElementById('challenge-icon').textContent = challenge.icon;
  document.getElementById('challenge-text').textContent = challenge.instruction;
  modal.classList.add('show');

  let timeLeft = challenge.duration || 5;
  const timerVal = document.getElementById('timer-val');
  const timerBar = document.getElementById('timer-bar');

  clearInterval(window._challengeTimer);
  timerVal.textContent = timeLeft;
  timerBar.style.width = '100%';

  window._challengeTimer = setInterval(() => {
    timeLeft--;
    if (timerVal) timerVal.textContent = timeLeft;
    if (timerBar) timerBar.style.width = `${(timeLeft / (challenge.duration || 5)) * 100}%`;
    if (timeLeft <= 0) {
      clearInterval(window._challengeTimer);
      passChallenge();
    }
  }, 1000);
}

function passChallenge() {
  closeChallenge();
  showToast('✓ Liveness challenge completed — score updated', 'success');
  const nextBtns = document.getElementById('selfie-next');
  if (nextBtns) nextBtns.style.setProperty('display','flex','important');
}

function failChallenge() {
  clearInterval(window._challengeTimer);
  closeChallenge();
  showToast('⚠ Challenge failed — deepfake risk score elevated', 'error');
}

function closeChallenge() {
  const modal = document.getElementById('challenge-modal');
  if (modal) modal.classList.remove('show');
  clearInterval(window._challengeTimer);
}

// ═══════════════════ LIVE FEED ═══════════════════
let _feedInterval;
function startLiveFeed() {
  clearInterval(_feedInterval);
  _feedInterval = setInterval(() => {
    if (state.currentView === 'dashboard') {
      // Occasionally update stats
      const delta = Math.random() > 0.5 ? 1 : 0;
      if (delta) {
        const fakeSession = generateFakeSession();
        state.sessions.unshift(fakeSession);
        computeStats();
        // Refresh feed only
        const feed = document.getElementById('live-feed');
        if (feed) {
          const newRow = document.createElement('div');
          newRow.innerHTML = sessionRow(fakeSession);
          const child = newRow.firstElementChild;
          child.classList.add('new-flash');
          feed.insertBefore(child, feed.firstChild);
          while (feed.children.length > 8) feed.removeChild(feed.lastChild);
        }
        updateQueueBadge();
        // Update stats
        updateStatCards();
      }
    }
  }, 4000);
}

function generateFakeSession() {
  const names = ['Deepika Patel','Rajan Nair','Meera Krishnan','Suresh Kumar','Anjali Singh','Pradeep Reddy'];
  const decisions = ['approve','approve','approve','review','reverify'];
  const dec = decisions[Math.floor(Math.random() * decisions.length)];
  const risk = dec === 'approve' ? Math.floor(Math.random()*25) : dec === 'reverify' ? 30 + Math.floor(Math.random()*25) : 55 + Math.floor(Math.random()*30);
  const name = names[Math.floor(Math.random()*names.length)];
  return {
    id: `SHD-LIVE-${Date.now().toString().slice(-5)}`,
    timestamp: new Date().toISOString(),
    applicantName: name,
    dob: '1990-01-01', address: 'India', phone: '+91-00000-00000',
    documentType: 'National ID', documentNumber: `VR-${Math.floor(Math.random()*9000000+1000000)}-X`,
    enteredName: name, enteredDob: '1990-01-01',
    selfieImg: 'assets/face_genuine.jpg', docImg: 'assets/id_genuine.jpg',
    deviceId: 'DEV-new', ipAddress: '1.2.3.4', country: 'India',
    signals: { livenessScore:90, deepfakeScore:10, documentTamperScore:8, faceMatchScore:88, deviceRiskScore:15, velocityRiskScore:12, syntheticIdScore:5 },
    riskScore: risk, decision: dec,
    explainability: [], reviewerAction: null, reviewerNote: '', auditLog: [{ time: new Date().toISOString(), action: 'Auto-processed', actor: 'AI_ENGINE' }]
  };
}

function updateStatCards() {
  computeStats();
  const { total, approved, flagged, rejected, avgRisk } = state.liveStats;
  const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;
  const valEls = document.querySelectorAll('.stat-value');
  const vals = [total, `${approvalRate}%`, flagged, rejected, avgRisk];
  valEls.forEach((el, i) => { if (vals[i] !== undefined) el.textContent = vals[i]; });
}

// ═══════════════════ UTILITIES ═══════════════════
function signalRowHtml(sig) {
  const { signal, value, weight, status, detail } = sig;
  const isRiskSignal = ['Deepfake Detection','Document Integrity','Device Risk','Velocity Check','Synthetic ID','GAN Artifact Score','Skin Texture Analysis'].includes(signal);
  const displayVal = isRiskSignal ? (status === 'pass' ? `${value}% safe` : `${value}% risk`) : `${value}%`;
  return `
    <div class="signal-row">
      <div class="signal-header">
        <span class="signal-name">${signal}</span>
        <span class="signal-weight">${weight}</span>
        <span class="signal-score ${status}">${displayVal}</span>
        <span class="badge badge-${status==='pass'?'pass':status==='warn'?'warn':'fail'}">${status==='pass'?'✓ PASS':status==='warn'?'⚠ WARN':'✕ FAIL'}</span>
      </div>
      <div class="signal-bar-track">
        <div class="signal-bar-fill ${status}" style="width:${value}%"></div>
      </div>
      <div class="signal-detail">${detail}</div>
    </div>`;
}

function decisionLabel(d) {
  const labels = { approve:'Approved', reject:'Rejected', review:'Review', reverify:'Re-verify' };
  return labels[d] || d;
}

function getTimeAgo(ts) {
  const diff = (Date.now() - new Date(ts).getTime()) / 1000;
  if (diff < 60) return `${Math.round(diff)}s ago`;
  if (diff < 3600) return `${Math.round(diff/60)}m ago`;
  return `${Math.round(diff/3600)}h ago`;
}

function avatarGradient(name) {
  const hue = name.charCodeAt(0) * 7 % 360;
  return `linear-gradient(135deg, hsl(${hue},70%,40%), hsl(${(hue+60)%360},70%,55%))`;
}

function openSession(id) {
  const s = state.sessions.find(x => x.id === id);
  if (s) { state.selectedSession = s; navigateTo('analysis'); }
}

function downloadReport(sessionId) {
  const s = state.sessions.find(x => x.id === sessionId);
  if (!s) return;
  const report = {
    reportType: 'SHIELD Identity Verification Audit Report',
    generatedAt: new Date().toISOString(),
    session: {
      id: s.id, timestamp: s.timestamp,
      applicant: { name: s.applicantName, dob: s.dob, address: s.address, phone: s.phone },
      document: { type: s.documentType, number: s.documentNumber },
      device: { id: s.deviceId, ip: s.ipAddress, country: s.country }
    },
    riskScore: s.riskScore,
    decision: s.decision,
    signals: s.signals,
    explainability: s.explainability,
    auditLog: s.auditLog,
    reviewerAction: s.reviewerAction,
    reviewerNote: s.reviewerNote
  };
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `SHIELD_Audit_${s.id}.json`;
  a.click(); URL.revokeObjectURL(url);
  showToast('📄 Audit report downloaded', 'success');
}

function exportAuditLog() {
  const all = state.sessions.map(s => ({
    id: s.id, applicant: s.applicantName, timestamp: s.timestamp,
    decision: s.decision, riskScore: s.riskScore, reviewerAction: s.reviewerAction
  }));
  const blob = new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `SHIELD_AuditLog_${Date.now()}.json`;
  a.click(); URL.revokeObjectURL(url);
  showToast('📋 Full audit log exported', 'success');
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// Expose globals
window.navigateTo = navigateTo;
window.openSession = openSession;
window.setScenario = setScenario;
window.startDocScan = startDocScan;
window.handleDocDrop = handleDocDrop;
window.handleDocFileSelect = handleDocFileSelect;
window.startWebcam = startWebcam;
window.captureAndAnalyse = captureAndAnalyse;
window.retakeSelfie = retakeSelfie;
window.submitDetails = submitDetails;
window.wizardNext = wizardNext;
window.wizardBack = wizardBack;
window.resetWizard = resetWizard;
window.viewFullAnalysis = viewFullAnalysis;
window.switchAnalysis = switchAnalysis;
window.selectQueueSession = selectQueueSession;
window.queueFilter = queueFilter;
window.queueSearch = queueSearch;
window.reviewAction = reviewAction;
window.showChallengeModal = showChallengeModal;
window.passChallenge = passChallenge;
window.failChallenge = failChallenge;
window.closeChallenge = closeChallenge;
window.highlightFraudCluster = highlightFraudCluster;
window.resetGraph = resetGraph;
window.downloadReport = downloadReport;
window.exportAuditLog = exportAuditLog;
window.onGraphNodeClick = onGraphNodeClick;
window.evidencePlaceholder = evidencePlaceholder;
