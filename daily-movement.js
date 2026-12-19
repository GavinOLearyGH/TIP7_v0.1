/* TIP7 Phase 2A — presentation and optional screen wake lock.
 * The original inline engine, programme, storage and Coach handoff stay unchanged.
 */
(() => {
  'use strict';
  const titleCase = value => value.charAt(0) + value.slice(1).toLowerCase();
  const showBase = show, homeBase = renderHome, completeBase = renderComplete, sessionBase = renderSession;
  const extraScreens = ['library', 'progress'];
  let returnControl = null;
  const groups = new Map();
  days.forEach((day, dayIndex) => day.ex.forEach((movement, movementIndex) => {
    if (!groups.has(movement.name)) groups.set(movement.name, []);
    groups.get(movement.name).push({ day, dayIndex, movement, movementIndex });
  }));
  const library = [...groups].sort(([a], [b]) => a.localeCompare(b));

  function el(tag, text, cls) {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function decorateHome() {
    const idx = nextDayIndex(), all = idx === days.length, done = alreadyToday();
    $('todayTitle').textContent = all ? 'Foundation complete' : titleCase(days[idx].theme);
    $('todayLabel').textContent = all ? 'Foundation · Level 1' : 'Foundation · Day ' + (idx + 1) + ' · ' + days[idx].dimension.toLowerCase();
    $('todayPill').hidden = !all && !done;
    $('todayPill').textContent = all ? '7 / 7' : 'Tomorrow';
    $('startBtn').textContent = all ? 'Foundation complete' : done ? 'Done for today ✓' : 'Start TIP7';
    $('homeNote').hidden = true;
    if (all) {
      $('todayPurpose').textContent = 'You completed all seven Foundation circuits.';
      $('todayMeta').textContent = 'Further levels are in development.';
    } else if (done) {
      $('todayPurpose').textContent = 'Today’s circuit is complete. Your next circuit unlocks tomorrow.';
      $('todayMeta').textContent = '12 movements · 8 minutes including preparation';
    }
    [...$('weekGrid').children].forEach((dot, i) => {
      const status = state.completed.includes(i) ? 'completed' : i === idx && !done ? 'available' : 'locked';
      dot.setAttribute('role','img'); dot.setAttribute('aria-label', 'Day ' + (i + 1) + ': ' + status);
    });
  }
  function paintProgress() {
    const snapshot = load(), idx = nextDayIndex(), done = alreadyToday();
    $('totalDone').textContent = snapshot.lifetime || snapshot.completed.length;
    $('currentStreak').textContent = calcStreak();
    $('bestStreak').textContent = snapshot.best || 0;
    $('progressCount').textContent = snapshot.completed.length + ' / 7';
    const list = $('weekList');
    list.replaceChildren();
    for (let i=0; i<days.length; i++) {
      const day = days[i], finished = snapshot.completed.includes(i);
      const row = el('article', undefined, 'week-row');
      const body = el('div');
      body.append(el('strong', 'Day ' + (i+1) + ' · ' + titleCase(day.theme)),el('small', day.dimension + ' · ' + day.purpose));
      if (finished && snapshot.dates[i]) body.append(el('small', 'Completed ' + snapshot.dates[i]));
      if (finished && snapshot.feel[i]) body.append(el('small', 'Check-in: ' + snapshot.feel[i]));
      const status = finished ? 'Completed' : i === idx ? (done ? 'Tomorrow' : 'Available') : 'Locked';
      row.append(body, el('span', status, 'status' + (finished?' done':'')));
      list.append(row);
    }
    $('resetBtn').hidden = !snapshot.onboarded;
  }
  function paintLibrary() {
    const query = $('movementSearch').value.trim().toLowerCase();
    const words = query.split(/\s+/).filter(Boolean);
    const matching = library.filter(([name, entries]) => {
      const search = [name,...entries.map(e=>'day '+(e.dayIndex+1)+' '+e.day.theme+' '+e.day.dimension)].join(' ').toLowerCase();
      return words.every(word => search.includes(word));
    });
    const list = $('movementList');
    list.replaceChildren();
    $('movementCount').textContent = matching.length + ' of ' + library.length + ' movements';
    if (!matching.length) list.append(el('p', 'No matching movements. Try a different search.', 'daily-empty'));
    for (const [name, entries] of matching) {
      const card = el('details', undefined, 'movement-card');
      const summary = el('summary');
      summary.append(el('strong',name),el('small','Foundation · Day '+[...new Set(entries.map(e=>e.dayIndex+1))].join(', ')));
      card.append(summary);
      const details = el('div',undefined,'daily-detail movement-variants');
      for (const {day,dayIndex,movement,movementIndex} of entries) {
        const part = el('section',undefined,'movement-variant');
        part.append(el('h3','Day '+(dayIndex+1)+' · '+titleCase(day.theme)+' · Movement '+(movementIndex+1)),
          el('p', movement.how),el('p','Cue: '+movement.cue,'movement-cue'),el('p','Existing circuit interval: '+WORK+' seconds','meta'));
        details.append(part);
      }
      card.append(details);
      list.append(card);
    }
  }
  function decorateWelcome() {
    $('welcomeTitle').textContent = state.onboarded ? 'How TIP7 works' : 'Your daily movement';
    $('welcomePromise').textContent = state.onboarded ? 'Foundation is your seven-circuit programme.' : 'Stretch & strength for your golf body.';
    $('welcomeCardTitle').textContent = 'Seven circuits. One day at a time.';
    $('welcomeCardCopy').textContent = state.onboarded ? 'Your completed circuits stay saved even if you miss a day.' : 'Start with Open, the first Stretch circuit.';
    $('welcomeBtn').textContent = state.onboarded ? 'Back to daily movement' : 'Begin Foundation';
    $('welcomeHow').open = !!state.onboarded;
  }

  // Optional screen wake lock — never starts/resumes a timer, never blocks a session.
  // Guard pending requests if a golfer pauses, leaves or completes during acquisition.
  let lock = null, pending = false, unavailable = false, needsLock = false, generation = 0;
  async function syncWakeLock() {
    const shouldHold = !$('session').classList.contains('hidden') && !paused && !document.hidden;
    if (shouldHold !== needsLock) { needsLock = shouldHold; generation++; unavailable = false; }
    if (!shouldHold) {
      const old = lock; lock = null;
      if (old && !old.released) { try { await old.release(); } catch {} }
      return;
    }
    if (!navigator.wakeLock?.request || lock || pending || unavailable) return;
    pending = true;
    const requestGeneration = generation;
    try {
      const acquired = await navigator.wakeLock.request('screen');
      if (!needsLock || generation !== requestGeneration) { try { await acquired.release(); } catch {} }
      else {
        lock = acquired;
        acquired.addEventListener('release', () => { if (lock === acquired) { lock = null; unavailable = true; } });
      }
    } catch { if (generation === requestGeneration) unavailable = true; }
    finally {
      pending = false;
      if (generation !== requestGeneration && needsLock) void syncWakeLock();
    }
  }
  show = function(id) {
    for (const name of extraScreens) $(name).classList.add('hidden');
    if (extraScreens.includes(id)) {
      showBase(state.onboarded ? 'home' : 'welcome');
      $('home').classList.add('hidden'); $('welcome').classList.add('hidden');
      $(id).classList.remove('hidden');
      if (id === 'library') { $('movementSearch').value = ''; paintLibrary(); }
      else paintProgress();
      $(id+'Title').focus({preventScroll:true}); scrollTo(0,0);
    } else {
      if (id === 'welcome') decorateWelcome();
      showBase(id);
    }
    void syncWakeLock();
  };
  renderHome = function() { homeBase(); decorateHome(); };
  renderSession = function() { sessionBase(); void syncWakeLock(); };
  renderComplete = function() {
    completeBase();
    const all = state.completed.length === days.length;
    $('completeTitle').textContent = all ? 'Foundation complete' : 'Session complete';
    $('completeCopy').textContent = all ? 'Seven Foundation circuits completed.' : 'Your next circuit unlocks tomorrow.';
    $('completeCoachLink').hidden = $('coach7Home').hidden && $('coach7Welcome').hidden;
  };
  function open(id, from) { returnControl = from; show(id); }
  function back() {
    const origin = returnControl; returnControl = null;
    if (state.onboarded) { show('home'); renderHome(); }
    else show('welcome');
    if (origin && origin.getClientRects().length) origin.focus({preventScroll:true});
  }
  for (const prefix of ['welcome','home']) {
    $(prefix+'Library').onclick = event => open('library',event.currentTarget);
    $(prefix+'Progress').onclick = event => open('progress',event.currentTarget);
  }
  $('libraryBack').onclick = back;
  $('progressBack').onclick = back;
  $('movementSearch').addEventListener('input',paintLibrary);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !$('progress').classList.contains('hidden')) { state=load(); paintProgress(); }
    void syncWakeLock();
  });
  // Boot already ran in the original engine before the sidecar loaded.
  if (state.onboarded) decorateHome();
  else decorateWelcome();
})();
