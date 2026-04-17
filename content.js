/* ═══════════════════════════════════════════════════════════════
   content.js  —  DummyJSON AutoFill Extension
   Injected into http://127.0.0.1:5500/index.html
   Maps every DummyJSON user field → your form's input IDs
   Also handles:
     - <select> elements
     - <textarea>
     - file upload (avatar) via DataTransfer trick
     - multi-step form: navigates through all steps to fill them
═══════════════════════════════════════════════════════════════ */

if (!window.__dummyFillRegistered) {
  window.__dummyFillRegistered = true;

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action !== 'DUMMYJSON_FILL') return;
    runFill(msg.user).then(sendResponse);
    return true;
  });
}

/* ── Entry point ────────────────────────────────────────────── */
async function runFill(user) {
  try {
    let filled = 0;

    /* Step through all 6 form steps so hidden fields become visible */
    await fillAllSteps(user, (n) => filled += n);

    /* Avatar upload (fetched from URL → injected as File) */
    const avatarFilled = await fillAvatar(user);
    filled += avatarFilled;

    return { success: true, filled };
  } catch (err) {
    console.error('[DummyFill]', err);
    return { success: false, error: err.message };
  }
}

/* ── Navigate through every step and fill fields ────────────── */
async function fillAllSteps(user, countCb) {
  /*
    Your form has 6 steps (data-step="0"…"5").
    Each step section has class .form-step.
    The "Next" button has id="nextBtn".
    We fill the current visible step, click Next, fill the next, etc.
    At the last step we don't click Next (there's a Submit button instead).
  */

  const totalSteps = 6;

  /* Map: step index → fill function */
  const stepFillers = [
    fillStepIdentity,
    fillStepPhysical,
    fillStepAddress,
    fillStepCompany,
    fillStepFinance,
    fillStepExtra,
  ];

  /* Jump to step 0 first in case user navigated away */
  await goToStep(0);
  await wait(120);

  for (let i = 0; i < totalSteps; i++) {
    /* Fill the current step */
    const n = stepFillers[i](user);
    countCb(n);
    await wait(80);

    /* Click Next (except on the last step) */
    if (i < totalSteps - 1) {
      const nextBtn = document.getElementById('nextBtn');
      if (nextBtn && !nextBtn.classList.contains('hidden')) {
        nextBtn.click();
        await wait(150);
      }
    }
  }
}

/* ── Jump to a specific step by clicking step dots ──────────── */
async function goToStep(n) {
  /* Try clicking the step dot for step n */
  const dot = document.querySelector(`.step-dot[data-step="${n}"]`);
  if (dot) { dot.click(); await wait(100); return; }

  /* Fallback: click prev button until we're at step 0 */
  for (let i = 0; i < 10; i++) {
    const prev = document.getElementById('prevBtn');
    if (!prev || prev.disabled) break;
    prev.click();
    await wait(80);
  }
}

/* ── STEP 0: Identity ───────────────────────────────────────── */
function fillStepIdentity(user) {
  return fillFields([
    ['firstName',  user.firstName],
    ['lastName',   user.lastName],
    ['maidenName', user.maidenName],
    ['username',   user.username],
    ['email',      user.email],
    ['phone',      user.phone],
    ['password',   user.password],
    ['birthDate',  formatDate(user.birthDate)],
    ['gender',     user.gender],
    ['role',       user.role],
  ]);
}

/* ── STEP 1: Physical ───────────────────────────────────────── */
function fillStepPhysical(user) {
  return fillFields([
    ['age',          user.age],
    ['bloodGroup',   user.bloodGroup],
    ['height',       user.height],
    ['weight',       user.weight],
    ['eyeColor',     user.eyeColor],
    ['hairColor',    user.hair?.color],
    ['hairType',     user.hair?.type],
    /* Extra fields with sensible defaults from user data */
    ['dominantHand', 'right'],
    ['skinTone',     guessSkinTone(user.eyeColor)],
    ['fitnessLevel', 'moderate'],
  ]);
}

/* ── STEP 2: Address ────────────────────────────────────────── */
function fillStepAddress(user) {
  return fillFields([
    ['address',       user.address?.address],
    ['city',          user.address?.city],
    ['state',         user.address?.state],
    ['stateCode',     user.address?.stateCode],
    ['postalCode',    user.address?.postalCode],
    ['country',       user.address?.country],
    ['lat',           user.address?.coordinates?.lat],
    ['lng',           user.address?.coordinates?.lng],
    ['timezone',      'UTC-5'],
    ['residenceType', 'house'],
  ]);
}

/* ── STEP 3: Company ────────────────────────────────────────── */
function fillStepCompany(user) {
  return fillFields([
    ['companyName',    user.company?.name],
    ['department',     user.company?.department],
    ['title',          user.company?.title],
    ['companyAddress', user.company?.address?.address],
    ['companyCity',    user.company?.address?.city],
    ['companyState',   user.company?.address?.state],
    ['companyPostal',  user.company?.address?.postalCode],
    ['companyCountry', user.company?.address?.country],
    ['university',     user.university],
    ['ein',            user.ein],
    ['employmentType', 'full-time'],
    ['yearsAtCompany', 3],
  ]);
}

/* ── STEP 4: Finance ────────────────────────────────────────── */
function fillStepFinance(user) {
  return fillFields([
    ['cardType',      user.bank?.cardType],
    ['cardNumber',    formatCardNumber(user.bank?.cardNumber)],
    ['cardExpire',    user.bank?.cardExpire],
    ['currency',      user.bank?.currency],
    ['iban',          user.bank?.iban],
    ['creditScore',   720],
    ['annualIncome',  75000],
    ['cryptoCoin',    user.crypto?.coin],
    ['cryptoNetwork', user.crypto?.network],
    ['cryptoWallet',  user.crypto?.wallet],
  ]);
}

/* ── STEP 5: Extra ──────────────────────────────────────────── */
function fillStepExtra(user) {
  return fillFields([
    ['ip',             user.ip],
    ['macAddress',     user.macAddress],
    ['ssn',            user.ssn],
    ['userAgent',      user.userAgent],
    ['language',       'en'],
    ['notifications',  'all'],
    ['twoFA',          'false'],
    ['accountStatus',  'active'],
    ['bio',            `${user.firstName} ${user.lastName} works at ${user.company?.name || 'a company'} as ${user.company?.title || 'an employee'}.`],
  ]);
}

/* ── Core field filler ──────────────────────────────────────── */
function fillFields(pairs) {
  let count = 0;

  for (const [id, value] of pairs) {
    if (value === undefined || value === null || value === '') continue;

    const el = document.getElementById(id);
    if (!el) {
      console.warn(`[DummyFill] No element #${id}`);
      continue;
    }

    const tag = el.tagName.toLowerCase();

    if (tag === 'select') {
      fillSelect(el, String(value));
    } else if (tag === 'textarea') {
      setNative(el, String(value));
    } else if (el.type === 'date') {
      setNative(el, String(value));
    } else {
      setNative(el, String(value));
    }

    count++;
  }

  highlightFilled();
  return count;
}

/* ── Set value + fire React/Vue events ──────────────────────── */
function setNative(el, value) {
  const proto = el.tagName === 'TEXTAREA'
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;

  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;

  el.dispatchEvent(new Event('input',  { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/* ── Fill <select> by matching value or text ────────────────── */
function fillSelect(el, value) {
  const lower = value.toLowerCase();

  /* Try exact value match first */
  for (const opt of el.options) {
    if (opt.value.toLowerCase() === lower) {
      el.value = opt.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
  }

  /* Try partial text match */
  for (const opt of el.options) {
    if (opt.text.toLowerCase().includes(lower) || lower.includes(opt.value.toLowerCase())) {
      el.value = opt.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
  }
}

/* ── Avatar upload from URL ─────────────────────────────────── */
async function fillAvatar(user) {
  const input = document.getElementById('avatar');
  const zone  = document.getElementById('avatarZone');
  if (!input) return 0;

  /* Use the dummyjson image URL directly */
  const imageUrl = user.image;
  if (!imageUrl) return 0;

  /* Show loading overlay */
  let overlay = null;
  if (zone) overlay = showOverlay(zone, 'Fetching avatar…');

  try {
    const res  = await fetch(imageUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();

    const filename = `${user.username}_avatar.${blob.type.split('/')[1] || 'jpg'}`;
    const file = new File([blob], filename, { type: blob.type, lastModified: Date.now() });

    /* Inject via DataTransfer — only legal way to set input.files */
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;

    /* Fire change so the page's upload zone reacts */
    input.dispatchEvent(new Event('change', { bubbles: true }));

    /* Also manually update the visible preview */
    updateAvatarPreview(zone, file, imageUrl);

    return 1;
  } catch (err) {
    console.warn('[DummyFill] Avatar fetch failed:', err.message);
    return 0;
  } finally {
    if (overlay) overlay.remove();
  }
}

/* ── Update upload zone preview manually ────────────────────── */
function updateAvatarPreview(zone, file, src) {
  if (!zone) return;

  const idle    = document.getElementById('avatarIdle');
  const preview = document.getElementById('avatarPreview');
  const img     = document.getElementById('avatarImg');
  const nameEl  = document.getElementById('avatarName');
  const sizeEl  = document.getElementById('avatarSize');

  if (img)     img.src            = src;
  if (nameEl)  nameEl.textContent = file.name;
  if (sizeEl)  sizeEl.textContent = formatBytes(file.size);
  if (idle)    idle.classList.add('hidden');
  if (preview) preview.classList.remove('hidden');
  zone.classList.add('has-file');
}

/* ── Loading overlay ────────────────────────────────────────── */
function showOverlay(zone, text) {
  if (!document.getElementById('__df_overlay_style')) {
    const s = document.createElement('style');
    s.id = '__df_overlay_style';
    s.textContent = `
      .__df_overlay{position:absolute;inset:0;background:rgba(10,9,8,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-radius:inherit;z-index:10;}
      .__df_spin{width:18px;height:18px;border:2px solid rgba(245,200,66,.2);border-top-color:#f5c842;border-radius:50%;animation:__df_spin .6s linear infinite;}
      .__df_txt{font-size:11px;color:#f5c842;font-family:monospace;}
      @keyframes __df_spin{to{transform:rotate(360deg)}}
    `;
    document.head.appendChild(s);
  }
  const div = document.createElement('div');
  div.className = '__df_overlay';
  div.innerHTML = `<div class="__df_spin"></div><span class="__df_txt">${text}</span>`;
  zone.style.position = 'relative';
  zone.appendChild(div);
  return div;
}

/* ── Green pulse on filled text/email inputs ────────────────── */
function highlightFilled() {
  if (!document.getElementById('__df_hl_style')) {
    const s = document.createElement('style');
    s.id = '__df_hl_style';
    s.textContent = `
      @keyframes __df_pulse{0%{box-shadow:0 0 0 0 rgba(245,200,66,.5);border-color:rgba(245,200,66,.7)}70%{box-shadow:0 0 0 5px rgba(245,200,66,0)}100%{box-shadow:none}}
      .__df_hl{animation:__df_pulse .85s ease forwards!important}
    `;
    document.head.appendChild(s);
  }
  document.querySelectorAll('input:not([type=file]), textarea').forEach(el => {
    if (el.value) {
      el.classList.add('__df_hl');
      setTimeout(() => el.classList.remove('__df_hl'), 950);
    }
  });
}

/* ── Utilities ──────────────────────────────────────────────── */
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

function formatDate(d) {
  /* DummyJSON returns "1996-5-30" — HTML date input needs "1996-05-30" */
  if (!d) return '';
  const parts = d.split('-');
  if (parts.length !== 3) return d;
  return `${parts[0]}-${parts[1].padStart(2,'0')}-${parts[2].padStart(2,'0')}`;
}

function formatCardNumber(n) {
  if (!n) return '';
  return n.replace(/\D/g,'').replace(/(.{4})/g,'$1 ').trim();
}

function formatBytes(b) {
  if (b < 1024) return b + ' B';
  if (b < 1048576) return (b/1024).toFixed(1) + ' KB';
  return (b/1048576).toFixed(2) + ' MB';
}

function guessSkinTone(eyeColor) {
  /* Simple heuristic from eye color */
  const light = ['blue','green','gray','hazel'];
  if (light.includes((eyeColor||'').toLowerCase())) return 'Light';
  return 'Medium';
}