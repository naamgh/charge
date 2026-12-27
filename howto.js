// How to: 3D demos for Charge's exercises.
// The animations, bodies and player come from TalktoFit 3D Exercises by Mustafa Cihat Aykaş (MIT),
// https://github.com/cihataykas/talktofit-3d-exercises. Gym machines from gym3d by devteamdrew (MIT).
// Licences are in howto/LICENSES.txt. Only Charge's exercises are included, on the male body.
//
// HOWTO_MAP: Charge exercise id -> [demo id, name of the demo when it is only the closest match]

const HOWTO_MAP = {
  pogo_hops: ["pogo-hops"],
  drop_jump: ["box-jump", "Box Jump"],
  deadlift: ["barbell-deadlift"],
  hack_squat: ["machine-hack-squat"],
  hip_thrust: ["barbell-hip-thrust"],
  sl_rdl: ["single-leg-dumbbell-romanian-deadlift"],
  bulgarian: ["dumbbell-bulgarian-split-squat"],
  sl_calf: ["dumbbell-single-leg-calf-raise"],
  soleus: ["machine-seated-calf-raise"],
  tib_raise: ["tibialis-raise"],
  spanish_squat: ["wall-sit", "Wall Sit"],
  soleus_hold: ["bent-knee-soleus-raise"],
  sl_bridge_hold: ["single-leg-glute-bridge"],
  copenhagen: ["copenhagen-plank"],
  hip_flexor: ["lying-straight-leg-raise"],
  cossack: ["cossack-squat"],
  db_bench: ["dumbbell-bench-press"],
  cable_row: ["machine-seated-cable-row"],
  skipping: ["jump-rope"],
  sl_pogo: ["single-leg-hop"],
  box_jump: ["box-jump"],
  squat_jump: ["jump-squats"],
  lateral_bound: ["skater-bound"],
  trap_bar_dl: ["trap-bar-deadlift"],
  rdl: ["barbell-romanian-deadlift"],
  v_squat: ["pendulum-squat-v-squat"],
  back_squat: ["barbell-squat"],
  leg_press: ["machine-leg-press"],
  goblet_squat: ["dumbbell-goblet-squat"],
  smith_hip_thrust: ["barbell-hip-thrust", "Barbell Hip Thrust"],
  glute_bridge: ["barbell-glute-bridge"],
  b_stance_rdl: ["kickstand-dumbbell-romanian-deadlift"],
  reverse_lunge: ["dumbbell-reverse-lunge"],
  step_up: ["dumbbell-step-up-high"],
  sl_leg_press: ["machine-45-degree-single-leg-press"],
  standing_calf: ["standing-calf-raise-machine"],
  sl_bent_calf: ["bent-knee-soleus-raise"],
  tib_wall: ["tibialis-raise"],
  wall_sit: ["wall-sit"],
  split_hold: ["split-squat-isometric-hold"],
  adductor_machine: ["machine-hip-adduction"],
  sl_hip_thrust: ["single-leg-hip-thrust"],
  hanging_knee: ["hanging-knee-raises"],
  bench_press: ["barbell-bench-press"],
  push_up: ["push-up"],
  db_row: ["dumbbell-row-unilateral"],
  lat_pulldown: ["lat-pulldown"],
  pull_up: ["pull-ups"]
};

const HOWTO_BASE = 'howto';
const HOWTO_BUNDLE = 'howto/howto.bundle.js?v=1';
let howtoLib = null;      // Promise of window.ChargeHowTo
let howtoCatalog = null;  // Promise of { id: entry }
let howtoPlayer = null;
let howtoState = null;

function howtoAvailable(exId) { return !!HOWTO_MAP[exId]; }

function howtoLoadLib() {
  if (window.ChargeHowTo) return Promise.resolve(window.ChargeHowTo);
  if (!howtoLib) {
    howtoLib = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = HOWTO_BUNDLE;
      s.onload = () => window.ChargeHowTo ? resolve(window.ChargeHowTo) : reject(new Error('Player did not load'));
      s.onerror = () => reject(new Error('Could not download the 3D player'));
      document.head.appendChild(s);
    });
    howtoLib.catch(() => { howtoLib = null; });
  }
  return howtoLib;
}

function howtoLoadCatalog() {
  if (!howtoCatalog) {
    howtoCatalog = fetch(`${HOWTO_BASE}/data/catalog.json`).then(r => {
      if (!r.ok) throw new Error('Could not download the exercise list');
      return r.json();
    }).then(list => Object.fromEntries(list.map(e => [e.id, e])));
    howtoCatalog.catch(() => { howtoCatalog = null; });
  }
  return howtoCatalog;
}

function howtoEsc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Open the How to sheet for one of Charge's exercises.
async function openHowTo(exId, name, cue) {
  const map = HOWTO_MAP[exId];
  if (!map) return;
  closeHowTo();
  const [demoId, similar] = map;
  const root = document.createElement('div');
  root.id = 'howto';
  root.innerHTML = `
    <div class="sheet-back howto-back" data-howto="close"></div>
    <section class="sheet howto" role="dialog" aria-modal="true" aria-label="How to: ${howtoEsc(name)}">
      <div class="row between" style="align-items:flex-start">
        <div>
          <div class="eyebrow">How to</div>
          <h2>${howtoEsc(name)}</h2>
          ${similar ? `<div class="muted" style="font-size:13px">No exact demo, so this shows the closest one: ${howtoEsc(similar)}.</div>` : ''}
        </div>
        <button class="btn btn-sm btn-ghost" data-howto="close" aria-label="Close">✕</button>
      </div>
      <div class="howto-stage">
        <canvas aria-label="3D demo of ${howtoEsc(similar || name)}. Drag to turn it."></canvas>
        <div class="howto-msg mono">Loading 3D demo...</div>
      </div>
      <div class="howto-bar">
        <button class="btn btn-sm" data-howto="play" aria-pressed="true">Pause</button>
        <div class="seg howto-speed" role="group" aria-label="Speed">
          <button data-howto="speed" data-v="1" aria-pressed="true">1×</button>
          <button data-howto="speed" data-v="0.5" aria-pressed="false">½×</button>
        </div>
      </div>
      <div class="howto-forms"></div>
      <div class="howto-muscles"></div>
      ${cue ? `<div class="note"><strong style="color:var(--text);font-weight:500">${howtoEsc(cue)}</strong></div>` : ''}
      <p class="muted" style="font-size:12px;margin:0">Drag to turn the body. Tap a muscle to show it on its own. 3D demo by TalktoFit (MIT).</p>
    </section>`;
  document.body.appendChild(root);
  document.body.classList.add('howto-open');
  root.addEventListener('click', howtoClick);
  document.addEventListener('keydown', howtoKey);

  const msg = root.querySelector('.howto-msg');
  howtoState = { demoId, entry: null, mistake: null, wrong: true, muscle: 0 };
  try {
    const [lib, catalog] = await Promise.all([howtoLoadLib(), howtoLoadCatalog()]);
    if (!document.getElementById('howto') || howtoState?.demoId !== demoId) return;
    const entry = catalog[demoId];
    if (!entry) throw new Error('This demo is missing');
    howtoState.entry = entry;
    const canvas = root.querySelector('canvas');
    howtoPlayer = new lib.ExercisePlayer(canvas, {
      data: `${HOWTO_BASE}/data`,
      accent: 0xCE4832,
      background: null,
      onMuscle: m => howtoSelectMuscle(m),
    });
    const ok = await howtoPlayer.load(demoId, 'male', entry.muscles.map(m => m.share));
    if (!ok) return;
    msg.remove();
    howtoRenderForms();
    howtoRenderMuscles();
  } catch (err) {
    msg.textContent = navigator.onLine === false
      ? 'You are offline. Open this demo once online and it will work offline after that.'
      : `Could not load the demo. ${err.message || ''}`;
  }
}

function howtoRenderForms() {
  const box = document.querySelector('#howto .howto-forms');
  const e = howtoState?.entry;
  if (!box || !e) return;
  const cur = howtoState.mistake;
  const chips = [`<button class="howto-chip ${!cur ? 'on good' : ''}" data-howto="form" data-v="">Good form</button>`]
    .concat(e.mistakes.map(m => `<button class="howto-chip ${cur === m.id ? 'on bad' : ''}" data-howto="form" data-v="${howtoEsc(m.id)}">${howtoEsc(m.label)}</button>`));
  const toggle = cur ? `<button class="link" data-howto="flip">${howtoState.wrong ? 'Show it done right' : 'Show the mistake again'}</button>` : '';
  box.innerHTML = e.mistakes.length ? `<div class="eyebrow">Common mistakes</div><div class="howto-chips">${chips.join('')}</div>${toggle}` : '';
}

function howtoRenderMuscles() {
  const box = document.querySelector('#howto .howto-muscles');
  const e = howtoState?.entry;
  if (!box || !e) return;
  const sel = howtoState.muscle;
  box.innerHTML = `<div class="eyebrow">Muscles</div><div class="howto-chips">
    <button class="howto-chip ${sel === 0 ? 'on' : ''}" data-howto="muscle" data-v="0">All</button>
    ${e.muscles.map((m, i) => `<button class="howto-chip ${sel === i + 1 ? 'on' : ''}" data-howto="muscle" data-v="${i + 1}">${howtoEsc(m.name)}</button>`).join('')}
  </div>`;
}

function howtoSelectMuscle(m) {
  if (!howtoPlayer || !howtoState) return;
  howtoState.muscle = howtoState.muscle === m ? 0 : m;
  howtoPlayer.select(howtoState.muscle);
  howtoRenderMuscles();
}

function howtoClick(ev) {
  const el = ev.target.closest('[data-howto]');
  if (!el) return;
  const act = el.dataset.howto;
  if (act === 'close') return closeHowTo();
  if (!howtoPlayer || !howtoState) return;
  if (act === 'play') {
    if (howtoPlayer.playing) howtoPlayer.pause(); else howtoPlayer.play();
    el.textContent = howtoPlayer.playing ? 'Pause' : 'Play';
    el.setAttribute('aria-pressed', String(howtoPlayer.playing));
  } else if (act === 'speed') {
    howtoPlayer.speed = Number(el.dataset.v);
    document.querySelectorAll('#howto [data-howto="speed"]').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
  } else if (act === 'form') {
    const m = howtoState.entry.mistakes.find(x => x.id === el.dataset.v) || null;
    howtoState.mistake = m ? m.id : null;
    howtoState.wrong = true;
    howtoPlayer.compare(m ? { id: m.id, region: m.region } : null);
    howtoRenderForms();
  } else if (act === 'flip') {
    const m = howtoState.entry.mistakes.find(x => x.id === howtoState.mistake);
    if (!m) return;
    howtoState.wrong = !howtoState.wrong;
    howtoPlayer.compare({ id: m.id, region: m.region }, howtoState.wrong);
    howtoRenderForms();
  } else if (act === 'muscle') {
    const m = Number(el.dataset.v);
    if (m) howtoSelectMuscle(m); else { howtoState.muscle = 0; howtoPlayer.select(0); howtoRenderMuscles(); }
  }
}

function howtoKey(ev) { if (ev.key === 'Escape') closeHowTo(); }

function closeHowTo() {
  if (howtoPlayer) { try { howtoPlayer.dispose(); } catch (e) { /* already gone */ } }
  howtoPlayer = null;
  howtoState = null;
  document.removeEventListener('keydown', howtoKey);
  document.getElementById('howto')?.remove();
  document.body.classList.remove('howto-open');
}
