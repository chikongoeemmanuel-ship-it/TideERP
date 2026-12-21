/**
 * Tide ERP — Standalone Platform Control Center (Privacy-Isolated)
 *
 * STRICT PRIVACY GUARANTEE:
 * - Reads ONLY `tide_erp_platform_registry` and `tide_erp_platform_config`.
 * - NEVER reads `tide_erp_tenants`, `tide_erp_modules`, `tide_erp_branches`, `products`, or `tide_erp_accounts`.
 * - Explicitly allowlists ONLY non-personal tenant metadata fields:
 *   workspaceId, companyName, companyAddress, businessType, branchCount,
 *   status, planTier, maxBranches, suspensionReason, adminNote, registeredAt, lastActiveAt.
 */
(function () {
  'use strict';

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDaFgbjKDUHGS4hbBTb4sjJ76nK24ozkls",
    authDomain: "tideerp.firebaseapp.com",
    projectId: "tideerp",
    storageBucket: "tideerp.firebasestorage.app",
    messagingSenderId: "519899083425",
    appId: "1:519899083425:web:a91554721d225a731476e0"
  };

  const REGISTRY_COL = 'tide_erp_platform_registry';
  const CONFIG_COL = 'tide_erp_platform_config';
  const AUTH_DOC_ID = 'auth';
  const SESSION_KEY = 'tide-platform-admin-session';
  const THEME_KEY = 'tide-platform-theme';

  let db = null;
  let records = [];
  let unsubRegistry = null;
  let activeDialogHandler = null;
  let authDocCache = null;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  // Strict privacy allowlist sanitizer — strips any unexpected/personal fields automatically
  function sanitizeRegistryRecord(docId, raw = {}) {
    const mode = ['retail', 'wholesale', 'hybrid'].includes(String(raw.businessType || '').toLowerCase())
      ? String(raw.businessType).toLowerCase()
      : 'hybrid';
    return {
      workspaceId: String(raw.workspaceId || docId || '').trim(),
      companyName: String(raw.companyName || 'Unnamed Company').trim(),
      companyAddress: String(raw.companyAddress || '').trim(),
      businessType: mode,
      branchCount: Math.max(1, Number(raw.branchCount) || 1),
      status: raw.status === 'Suspended' ? 'Suspended' : 'Active',
      planTier: ['Free', 'Standard', 'Enterprise'].includes(raw.planTier) ? raw.planTier : 'Standard',
      maxBranches: Math.max(0, Number(raw.maxBranches) || 0),
      suspensionReason: String(raw.suspensionReason || '').trim(),
      adminNote: String(raw.adminNote || '').trim(),
      registeredAt: String(raw.registeredAt || ''),
      lastActiveAt: String(raw.lastActiveAt || '')
    };
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.style.display = 'none'; }, 3200);
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return String(iso).slice(0, 10);
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(dt);
  }

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function randomSalt() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return [...arr].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function hashPasscode(passcode, salt) {
    return sha256Hex(`tide-platform::${salt}::${passcode}`);
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'light';
    document.documentElement.dataset.theme = saved === 'dark' ? 'dark' : 'light';
    const btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = saved === 'dark' ? '☀ Light' : '☾ Dark';
  }

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    initTheme();
  }

  function setGateError(msg) {
    const el = document.getElementById('gate-err');
    if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; }
    else { el.hidden = false; el.textContent = msg; }
  }

  function initFirebase() {
    if (db) return db;
    if (typeof firebase === 'undefined') throw new Error('Firebase SDK not loaded');
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    db = firebase.firestore();
    return db;
  }

  async function loadAuthDoc() {
    const snap = await db.collection(CONFIG_COL).doc(AUTH_DOC_ID).get();
    authDocCache = (snap && snap.exists) ? snap.data() : null;
    return authDocCache;
  }

  function unlockShell() {
    document.getElementById('platform-gate').hidden = true;
    document.getElementById('platform-shell').hidden = false;
    startLiveRegistry();
  }

  function lockShell() {
    sessionStorage.removeItem(SESSION_KEY);
    if (unsubRegistry) { try { unsubRegistry(); } catch {} unsubRegistry = null; }
    document.getElementById('platform-shell').hidden = true;
    document.getElementById('platform-gate').hidden = false;
    document.getElementById('unlock-pass').value = '';
    setGateError('');
    showAuthStep();
  }

  async function showAuthStep() {
    const title = document.getElementById('gate-title');
    const desc = document.getElementById('gate-desc');
    const setupForm = document.getElementById('setup-form');
    const unlockForm = document.getElementById('unlock-form');
    try {
      const authDoc = await loadAuthDoc();
      if (!authDoc || !authDoc.hash || !authDoc.salt) {
        title.textContent = 'First-Time Platform Owner Setup';
        desc.textContent = 'Create a secure Platform Owner Passcode. Only you will be able to unlock this console.';
        setupForm.hidden = false;
        unlockForm.hidden = true;
        document.getElementById('setup-pass')?.focus();
      } else {
        const savedToken = sessionStorage.getItem(SESSION_KEY);
        if (savedToken && savedToken === authDoc.hash) {
          unlockShell();
          return;
        }
        title.textContent = 'Unlock Platform Control Center';
        desc.textContent = 'Enter your Platform Owner Passcode to manage registered company accounts.';
        setupForm.hidden = true;
        unlockForm.hidden = false;
        document.getElementById('unlock-pass')?.focus();
      }
    } catch (err) {
      title.textContent = 'Connection Error';
      desc.textContent = 'Could not connect to Firestore Platform Registry.';
      setGateError(err?.message || 'Network unavailable');
    }
  }

  function filteredRecords() {
    const q = String(document.getElementById('search-input')?.value || '').trim().toLowerCase();
    const st = document.getElementById('filter-status')?.value || '';
    const mode = document.getElementById('filter-mode')?.value || '';
    return records.filter(r => {
      if (st && r.status !== st) return false;
      if (mode && r.businessType !== mode) return false;
      if (q && !`${r.companyName} ${r.workspaceId} ${r.companyAddress} ${r.planTier}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => (b.lastActiveAt || b.registeredAt || '').localeCompare(a.lastActiveAt || a.registeredAt || ''));
  }

  function renderRegistry() {
    const total = records.length;
    const active = records.filter(r => r.status === 'Active').length;
    const suspended = records.filter(r => r.status === 'Suspended').length;
    const branches = records.reduce((s, r) => s + r.branchCount, 0);

    document.getElementById('kpi-total').textContent = String(total);
    document.getElementById('kpi-active').textContent = String(active);
    document.getElementById('kpi-suspended').textContent = String(suspended);
    document.getElementById('kpi-branches').textContent = String(branches);

    const list = filteredRecords();
    const tbody = document.getElementById('registry-tbody');
    const mob = document.getElementById('registry-mob-cards');

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty">${records.length ? 'No companies match your search or filter.' : 'No registered companies in the platform registry yet. Companies appear here automatically on registration or next login.'}</td></tr>`;
      mob.innerHTML = `<div class="empty">${records.length ? 'No matching companies.' : 'No registered companies yet.'}</div>`;
      return;
    }

    tbody.innerHTML = list.map(r => {
      const isSusp = r.status === 'Suspended';
      const branchLabel = r.maxBranches > 0 ? `${r.branchCount} / ${r.maxBranches} max` : `${r.branchCount} branch${r.branchCount === 1 ? '' : 'es'}`;
      return `
        <tr>
          <td>
            <strong>${esc(r.companyName)}</strong>
            <span class="ws-id">${esc(r.workspaceId)}</span>
            ${r.adminNote ? `<small style="display:block;color:var(--muted);margin-top:2px">Note: ${esc(r.adminNote)}</small>` : ''}
          </td>
          <td><span class="pill mode">${esc(r.businessType)}</span></td>
          <td><strong>${esc(branchLabel)}</strong></td>
          <td>${esc(r.companyAddress || '—')}</td>
          <td><span class="pill plan">${esc(r.planTier)}</span></td>
          <td>
            <span class="pill ${isSusp ? 'suspended' : 'active'}">${esc(r.status)}</span>
            ${isSusp && r.suspensionReason ? `<small style="display:block;color:var(--danger);margin-top:2px;max-width:160px">${esc(r.suspensionReason)}</small>` : ''}
          </td>
          <td>
            <div style="font-size:12px">Reg: ${formatDate(r.registeredAt)}</div>
            <div style="font-size:11px;color:var(--muted)">Active: ${formatDate(r.lastActiveAt)}</div>
          </td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn sm" data-act="manage" data-ws="${esc(r.workspaceId)}">✎ Manage</button>
              <button type="button" class="btn sm ${isSusp ? 'ok' : 'danger'}" data-act="toggle-status" data-ws="${esc(r.workspaceId)}">${isSusp ? '▶ Activate' : '⏸ Suspend'}</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    mob.innerHTML = list.map(r => {
      const isSusp = r.status === 'Suspended';
      const branchLabel = r.maxBranches > 0 ? `${r.branchCount} / ${r.maxBranches} branches` : `${r.branchCount} branch${r.branchCount === 1 ? '' : 'es'}`;
      return `
        <article class="mob-card${isSusp ? ' is-suspended' : ''}">
          <div class="mob-card-top">
            <div>
              <strong>${esc(r.companyName)}</strong>
              <span class="ws-id">${esc(r.workspaceId)}</span>
            </div>
            <span class="pill ${isSusp ? 'suspended' : 'active'}">${esc(r.status)}</span>
          </div>
          <div class="mob-card-meta">
            <span>📍 ${esc(r.companyAddress || 'No address set')}</span>
            <span>🏢 ${esc(branchLabel)} · Active: ${formatDate(r.lastActiveAt)}</span>
            ${r.adminNote ? `<span>📝 ${esc(r.adminNote)}</span>` : ''}
          </div>
          <div class="mob-card-pills">
            <span class="pill mode">${esc(r.businessType)}</span>
            <span class="pill plan">${esc(r.planTier)}</span>
          </div>
          <div class="mob-card-actions">
            <button type="button" class="btn sm" data-act="manage" data-ws="${esc(r.workspaceId)}">✎ Manage</button>
            <button type="button" class="btn sm ${isSusp ? 'ok' : 'danger'}" data-act="toggle-status" data-ws="${esc(r.workspaceId)}">${isSusp ? '▶ Activate' : '⏸ Suspend'}</button>
          </div>
        </article>
      `;
    }).join('');
  }

  function startLiveRegistry() {
    if (unsubRegistry) { try { unsubRegistry(); } catch {} }
    const statusPill = document.getElementById('live-status');
    unsubRegistry = db.collection(REGISTRY_COL).onSnapshot(snap => {
      records = snap.docs.map(d => sanitizeRegistryRecord(d.id, d.data()));
      renderRegistry();
      if (statusPill) { statusPill.textContent = '● Live Sync'; statusPill.className = 'pill active'; }
    }, err => {
      console.warn('Registry snapshot error:', err);
      if (statusPill) { statusPill.textContent = '● Offline / Error'; statusPill.className = 'pill suspended'; }
    });
  }

  async function refreshRegistryOnce() {
    try {
      const snap = await db.collection(REGISTRY_COL).get({ source: 'server' });
      records = snap.docs.map(d => sanitizeRegistryRecord(d.id, d.data()));
      renderRegistry();
      showToast(`Refreshed (${records.length} companies)`);
    } catch {
      showToast('Could not refresh from server');
    }
  }

  function openDialog(title, bodyHtml, submitLabel, onSubmit) {
    const dlg = document.getElementById('ctrl-dialog');
    document.getElementById('dlg-title').textContent = title;
    document.getElementById('dlg-body').innerHTML = bodyHtml;
    document.getElementById('dlg-submit').textContent = submitLabel || 'Save Changes';
    activeDialogHandler = onSubmit;
    if (!dlg.open) dlg.showModal();
  }

  function closeDialog() {
    const dlg = document.getElementById('ctrl-dialog');
    if (dlg.open) dlg.close();
    activeDialogHandler = null;
  }

  function openManageCompanyDialog(wsId) {
    const rec = records.find(r => r.workspaceId === wsId);
    if (!rec) return;
    openDialog(
      `Manage · ${rec.companyName}`,
      `
        <div class="field">
          <label>Workspace ID &amp; Metadata (Read-Only from Tenant)</label>
          <div style="font-size:12.5px;color:var(--muted);padding:8px 10px;border-radius:9px;background:var(--subtle);border:1px solid var(--line)">
            <div><strong>ID:</strong> <code>${esc(rec.workspaceId)}</code></div>
            <div><strong>Branches:</strong> ${rec.branchCount} · <strong>Mode:</strong> ${esc(rec.businessType)}</div>
            <div><strong>Address:</strong> ${esc(rec.companyAddress || '—')}</div>
          </div>
        </div>
        <div class="field">
          <label for="m-plan">Plan Tier</label>
          <select id="m-plan" name="planTier">
            ${['Free', 'Standard', 'Enterprise'].map(p => `<option value="${p}" ${rec.planTier === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="m-max-branches">Max Allowed Branches (0 = Unlimited)</label>
          <input id="m-max-branches" name="maxBranches" type="number" min="0" step="1" value="${rec.maxBranches}">
        </div>
        <div class="field">
          <label for="m-status">Account Status</label>
          <select id="m-status" name="status">
            <option value="Active" ${rec.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Suspended" ${rec.status === 'Suspended' ? 'selected' : ''}>Suspended</option>
          </select>
        </div>
        <div class="field">
          <label for="m-reason">Suspension Notice (shown to company only if Suspended)</label>
          <input id="m-reason" name="suspensionReason" type="text" value="${esc(rec.suspensionReason)}" placeholder="e.g. Subscription renewal required">
        </div>
        <div class="field">
          <label for="m-note">Internal Platform Note (non-personal)</label>
          <input id="m-note" name="adminNote" type="text" value="${esc(rec.adminNote)}" placeholder="e.g. Annual billing · Tier 2">
        </div>
      `,
      'Save Controls',
      async (fd) => {
        const update = {
          planTier: fd.get('planTier') || 'Standard',
          maxBranches: Math.max(0, Math.floor(Number(fd.get('maxBranches')) || 0)),
          status: fd.get('status') === 'Suspended' ? 'Suspended' : 'Active',
          suspensionReason: String(fd.get('suspensionReason') || '').trim(),
          adminNote: String(fd.get('adminNote') || '').trim()
        };
        await db.collection(REGISTRY_COL).doc(wsId).set(update, { merge: true });
        showToast(`✓ Updated controls for ${rec.companyName}`);
      }
    );
  }

  function openToggleStatusDialog(wsId) {
    const rec = records.find(r => r.workspaceId === wsId);
    if (!rec) return;
    if (rec.status === 'Suspended') {
      db.collection(REGISTRY_COL).doc(wsId).set({ status: 'Active', suspensionReason: '' }, { merge: true })
        .then(() => showToast(`▶ Reactivated ${rec.companyName}`))
        .catch(() => showToast('Failed to update status'));
      return;
    }
    openDialog(
      `Suspend · ${rec.companyName}`,
      `
        <p style="margin:0 0 12px;font-size:13px;color:var(--muted)">Suspending pauses workspace access for this company without deleting or exposing any of their data.</p>
        <div class="field">
          <label for="s-reason">Message shown to company (optional)</label>
          <input id="s-reason" name="suspensionReason" type="text" placeholder="e.g. Subscription paused — please contact Tide ERP support">
        </div>
      `,
      'Confirm Suspension',
      async (fd) => {
        await db.collection(REGISTRY_COL).doc(wsId).set({
          status: 'Suspended',
          suspensionReason: String(fd.get('suspensionReason') || '').trim()
        }, { merge: true });
        showToast(`⏸ Suspended ${rec.companyName}`);
      }
    );
  }

  function openChangePasscodeDialog() {
    openDialog(
      'Change Platform Passcode',
      `
        <div class="field"><label for="cp-cur">Current Passcode</label><input id="cp-cur" name="cur" type="password" required></div>
        <div class="field"><label for="cp-new">New Passcode (min 8 chars)</label><input id="cp-new" name="next" type="password" minlength="8" required></div>
        <div class="field"><label for="cp-conf">Confirm New Passcode</label><input id="cp-conf" name="conf" type="password" minlength="8" required></div>
      `,
      'Update Passcode',
      async (fd) => {
        const cur = String(fd.get('cur') || '');
        const next = String(fd.get('next') || '');
        const conf = String(fd.get('conf') || '');
        if (!authDocCache) await loadAuthDoc();
        const curHash = await hashPasscode(cur, authDocCache.salt);
        if (curHash !== authDocCache.hash) { showToast('Current passcode is incorrect'); return false; }
        if (next.length < 8) { showToast('New passcode must be at least 8 characters'); return false; }
        if (next !== conf) { showToast('Passcodes do not match'); return false; }
        const salt = randomSalt();
        const hash = await hashPasscode(next, salt);
        await db.collection(CONFIG_COL).doc(AUTH_DOC_ID).set({ salt, hash, updatedAt: new Date().toISOString() }, { merge: true });
        authDocCache = { salt, hash };
        sessionStorage.setItem(SESSION_KEY, hash);
        showToast('✓ Platform passcode updated');
      }
    );
  }

  function exportRegistryCsv() {
    const list = filteredRecords();
    const header = ['Workspace ID', 'Company Name', 'Business Mode', 'Branches', 'Max Branches', 'Address', 'Plan', 'Status', 'Registered At', 'Last Active At'];
    const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      header.map(csvCell).join(','),
      ...list.map(r => [
        r.workspaceId, r.companyName, r.businessType, r.branchCount,
        r.maxBranches || 'Unlimited', r.companyAddress, r.planTier, r.status,
        r.registeredAt, r.lastActiveAt
      ].map(csvCell).join(','))
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tide-platform-registry-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported privacy-safe registry CSV');
  }

  // Expose minimal test hooks on window for automated verification (read-only metadata only)
  window.__tidePlatform = {
    sanitizeRegistryRecord,
    setTestRecords(list) {
      records = (list || []).map((r, i) => sanitizeRegistryRecord(r.workspaceId || `ws_${i}`, r));
      renderRegistry();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    try {
      initFirebase();
      showAuthStep();
    } catch (err) {
      setGateError(err?.message || 'Failed to initialize platform');
    }

    document.getElementById('setup-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setGateError('');
      const p1 = document.getElementById('setup-pass').value;
      const p2 = document.getElementById('setup-pass-confirm').value;
      if (p1.length < 8) { setGateError('Passcode must be at least 8 characters.'); return; }
      if (p1 !== p2) { setGateError('Passcodes do not match.'); return; }
      try {
        const existing = await loadAuthDoc();
        if (existing?.hash) { setGateError('Platform passcode already initialized. Please sign in.'); showAuthStep(); return; }
        const salt = randomSalt();
        const hash = await hashPasscode(p1, salt);
        await db.collection(CONFIG_COL).doc(AUTH_DOC_ID).set({ salt, hash, createdAt: new Date().toISOString() });
        authDocCache = { salt, hash };
        sessionStorage.setItem(SESSION_KEY, hash);
        unlockShell();
        showToast('✓ Platform Owner Passcode saved');
      } catch (err) {
        setGateError(err?.message || 'Could not save passcode');
      }
    });

    document.getElementById('unlock-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setGateError('');
      const pass = document.getElementById('unlock-pass').value;
      try {
        const authDoc = authDocCache || await loadAuthDoc();
        if (!authDoc?.hash || !authDoc?.salt) { showAuthStep(); return; }
        const candidate = await hashPasscode(pass, authDoc.salt);
        if (candidate !== authDoc.hash) { setGateError('Incorrect Platform Owner Passcode.'); return; }
        sessionStorage.setItem(SESSION_KEY, authDoc.hash);
        unlockShell();
      } catch (err) {
        setGateError(err?.message || 'Verification failed');
      }
    });

    document.getElementById('btn-theme')?.addEventListener('click', toggleTheme);
    document.getElementById('btn-passcode')?.addEventListener('click', openChangePasscodeDialog);
    document.getElementById('btn-signout')?.addEventListener('click', lockShell);
    document.getElementById('btn-refresh')?.addEventListener('click', refreshRegistryOnce);
    document.getElementById('btn-export')?.addEventListener('click', exportRegistryCsv);

    ['search-input', 'filter-status', 'filter-mode'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', renderRegistry);
      document.getElementById(id)?.addEventListener('change', renderRegistry);
    });

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      const ws = btn.dataset.ws;
      if (act === 'manage') openManageCompanyDialog(ws);
      else if (act === 'toggle-status') openToggleStatusDialog(ws);
    });

    document.getElementById('dlg-close')?.addEventListener('click', closeDialog);
    document.getElementById('dlg-cancel')?.addEventListener('click', closeDialog);
    document.getElementById('ctrl-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeDialogHandler) return;
      try {
        const res = await activeDialogHandler(new FormData(e.target));
        if (res !== false) closeDialog();
      } catch (err) {
        showToast(err?.message || 'Action failed');
      }
    });
  });
})();
