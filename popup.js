/* ═══════════════════════════════════════════════════
   popup.js  —  DummyJSON AutoFill Extension
   Fetches https://dummyjson.com/users/{id}
   Previews all fields in tabs → sends to content.js
═══════════════════════════════════════════════════ */

const BASE = 'https://dummyjson.com/users/';

let userId  = 1;
let userData = null;

/* ── DOM ──────────────────────────────────────────── */
const userIdEl    = document.getElementById('userId');
const endpointUrl = document.getElementById('endpointUrl');
const decBtn      = document.getElementById('decBtn');
const incBtn      = document.getElementById('incBtn');
const fetchBtn    = document.getElementById('fetchBtn');
const statusRow   = document.getElementById('statusRow');
const userCard    = document.getElementById('userCard');
const uAvatar     = document.getElementById('uAvatar');
const uName       = document.getElementById('uName');
const uEmail      = document.getElementById('uEmail');
const uMeta       = document.getElementById('uMeta');
const tabs        = document.getElementById('tabs');
const previewWrap = document.getElementById('previewWrap');
const fillBtn     = document.getElementById('fillBtn');
const fillResult  = document.getElementById('fillResult');

/* ── Helpers ──────────────────────────────────────── */
function setStatus(type, msg) {
  const icons = {
    idle:    `<span class="s-idle"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/></svg>${msg}</span>`,
    loading: `<span class="s-loading"><span class="spin"></span>${msg}</span>`,
    ok:      `<span class="s-ok">${msg}</span>`,
    err:     `<span class="s-err">${msg}</span>`,
  };
  statusRow.innerHTML = icons[type] || msg;
}

function initials(name) {
  return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function resetUI() {
  userData = null;
  userCard.classList.add('hidden');
  tabs.classList.add('hidden');
  previewWrap.classList.add('hidden');
  fillBtn.classList.add('hidden');
  fillResult.classList.add('hidden');
}

function updateEndpoint() {
  endpointUrl.textContent = `${BASE}${userId}`;
}

/* ── ID controls ──────────────────────────────────── */
decBtn.addEventListener('click', () => {
  if (userId <= 1) return;
  userId--; userIdEl.textContent = userId;
  updateEndpoint(); resetUI();
  setStatus('idle', 'Click Fetch to load user data');
});

incBtn.addEventListener('click', () => {
  if (userId >= 100) return;
  userId++; userIdEl.textContent = userId;
  updateEndpoint(); resetUI();
  setStatus('idle', 'Click Fetch to load user data');
});

/* ── Fetch ────────────────────────────────────────── */
fetchBtn.addEventListener('click', async () => {
  resetUI();
  setStatus('loading', `Fetching user #${userId}…`);
  fetchBtn.disabled = true;

  try {
    const res  = await fetch(`${BASE}${userId}`);
    if (!res.ok) throw new Error(`HTTP ${res.status} — ${res.statusText}`);
    const user = await res.json();
    userData = user;

    renderUserCard(user);
    renderPreviews(user);

    setStatus('ok', `${user.firstName} ${user.lastName} — loaded`);
    userCard.classList.remove('hidden');
    tabs.classList.remove('hidden');
    previewWrap.classList.remove('hidden');
    fillBtn.classList.remove('hidden');

  } catch (err) {
    setStatus('err', err.message);
  } finally {
    fetchBtn.disabled = false;
  }
});

/* ── Render user card ─────────────────────────────── */
function renderUserCard(u) {
  uAvatar.src = u.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.firstName+' '+u.lastName)}&size=96&background=f5c842&color=0a0908&bold=true`;
  uAvatar.onerror = () => { uAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(u.firstName+' '+u.lastName)}&size=96&background=f5c842&color=0a0908&bold=true`; };
  uName.textContent  = `${u.firstName} ${u.lastName}`;
  uEmail.textContent = u.email;
  uMeta.textContent  = `${u.company?.title || ''}  ·  ${u.company?.name || ''}`;
}

/* ── Build preview rows ───────────────────────────── */
function makeRows(pairs) {
  return pairs.filter(([,v]) => v !== undefined && v !== '' && v !== null)
    .map(([k,v]) => `<div class="prow"><span class="pk">${k}</span><span class="pv">${v}</span></div>`)
    .join('');
}

function renderPreviews(u) {
  document.getElementById('tab-identity').innerHTML = makeRows([
    ['firstName',  u.firstName],
    ['lastName',   u.lastName],
    ['maidenName', u.maidenName],
    ['username',   u.username],
    ['email',      u.email],
    ['phone',      u.phone],
    ['password',   u.password],
    ['birthDate',  u.birthDate],
    ['gender',     u.gender],
    ['role',       u.role],
  ]);

  document.getElementById('tab-physical').innerHTML = makeRows([
    ['age',        u.age],
    ['bloodGroup', u.bloodGroup],
    ['height',     u.height],
    ['weight',     u.weight],
    ['eyeColor',   u.eyeColor],
    ['hairColor',  u.hair?.color],
    ['hairType',   u.hair?.type],
  ]);

  document.getElementById('tab-address').innerHTML = makeRows([
    ['street',     u.address?.address],
    ['city',       u.address?.city],
    ['state',      u.address?.state],
    ['stateCode',  u.address?.stateCode],
    ['postalCode', u.address?.postalCode],
    ['country',    u.address?.country],
    ['lat',        u.address?.coordinates?.lat],
    ['lng',        u.address?.coordinates?.lng],
  ]);

  document.getElementById('tab-company').innerHTML = makeRows([
    ['company',    u.company?.name],
    ['department', u.company?.department],
    ['title',      u.company?.title],
    ['coStreet',   u.company?.address?.address],
    ['coCity',     u.company?.address?.city],
    ['coState',    u.company?.address?.state],
    ['coPostal',   u.company?.address?.postalCode],
    ['university', u.university],
    ['ein',        u.ein],
  ]);

  document.getElementById('tab-finance').innerHTML = makeRows([
    ['cardType',   u.bank?.cardType],
    ['cardNumber', u.bank?.cardNumber],
    ['cardExpire', u.bank?.cardExpire],
    ['currency',   u.bank?.currency],
    ['iban',       u.bank?.iban],
    ['coin',       u.crypto?.coin],
    ['wallet',     u.crypto?.wallet],
    ['network',    u.crypto?.network],
  ]);

  document.getElementById('tab-extra').innerHTML = makeRows([
    ['ip',         u.ip],
    ['macAddress', u.macAddress],
    ['ssn',        u.ssn],
    ['userAgent',  u.userAgent ? u.userAgent.slice(0, 40) + '…' : undefined],
  ]);
}

/* ── Tab switching ────────────────────────────────── */
tabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.preview').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add('active');
});

/* ── Fill form on active tab ──────────────────────── */
fillBtn.addEventListener('click', async () => {
  if (!userData) return;
  fillBtn.disabled = true;
  fillResult.classList.add('hidden');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error('No active tab found.');

    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });

    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'DUMMYJSON_FILL',
      user:   userData,
    });

    fillResult.className = `fill-result ${response?.success ? 'ok' : 'err'}`;
    fillResult.textContent = response?.success
      ? `✓ ${response.filled} field(s) filled — including avatar!`
      : `✗ ${response?.error || 'Fill failed'}`;
    fillResult.classList.remove('hidden');

  } catch (err) {
    fillResult.className = 'fill-result err';
    fillResult.textContent = `✗ ${err.message}`;
    fillResult.classList.remove('hidden');
  } finally {
    fillBtn.disabled = false;
  }
});