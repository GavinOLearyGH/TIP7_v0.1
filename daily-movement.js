/* TIP7 Phase 2A.1 — first-time experience, presentation and optional wake lock.
 * The original inline engine, programme, storage and Coach handoff stay unchanged.
 */
(() => {
  'use strict';
  const showBase = show, homeBase = renderHome, completeBase = renderComplete, sessionBase = renderSession;
  const extraScreens = ['library', 'progress', 'setup'];
  let returnControl = null, setupDayIndex = -1, previewOpen = false;
  // Display-only names and summaries. Original theme IDs, exercises and handoff keys
  // remain immutable. Requirements are drawn from the existing circuit instructions,
  // not new exercise prescriptions or professionally reviewed content.
  const presentation = [
    {title:'Mobility & Flexibility', purpose:'Explore comfortable movement through the hips, shoulders and rotation.', requirements:['Space for standing, seated and floor movements.','A chair if you need it for Deep Squat Shift.']},
    {title:'Strength & Stability', purpose:'Explore controlled bodyweight movements and steady golf posture.', requirements:['Space for standing and floor movements.','A wall for Wall Push-Up and Wall Sit.','Support if needed for Reverse Lunge.']},
    {title:'Rotation & Mobility', purpose:'Explore comfortable turning movements through the hips and torso.', requirements:['Space for standing, seated and floor movements.','Support if needed for Squat Pry.']},
    {title:'Lower Body Strength', purpose:'Explore controlled leg, hip and trunk movements.', requirements:['Space for standing and floor movements.','A wall for Wall Push-Up and Single-Leg Hinge balance.']},
    {title:'Full Body Mobility', purpose:'Explore mobility through the shoulders, hips, ankles and trunk.', requirements:['Space for standing, seated and floor movements.']},
    {title:'Balance & Control', purpose:'Explore steady, controlled movement and balance.', requirements:['Space for standing and floor movements.','A stable chair for Sit-to-Stand; the circuit lists a bodyweight squat alternative.','A wall for Wall Push-Up and Wall Sit. Support if needed for Reverse Lunge.']},
    {title:'Full Body Foundation', purpose:'Bring Stretch and Strength movements together in the final Foundation circuit.', requirements:['Space for standing, seated and floor movements.','A wall for Wall Push-Up.']}
  ];
  const displayTitle = index => presentation[index].title;
  const duration = (WORK+PREP)*days[0].ex.length/60;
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
  function decorateCoach() {
    for (const id of ['coach7Home','coach7Welcome']) {
      for (const item of $(id).querySelectorAll('[data-coach-days] li')) {
        const match = item.textContent.match(/^Day (\d+) · [^·]+ · (.+)$/);
        if (match && presentation[Number(match[1])-1]) item.textContent = 'Day '+match[1]+' · '+displayTitle(Number(match[1])-1)+' · '+match[2];
      }
    }
  }
  function available() { return nextDayIndex() < days.length && !alreadyToday(); }
  function decorateHome() {
    const idx = nextDayIndex(), all = idx === days.length, done = alreadyToday();
    $('todayTitle').textContent = all ? 'Foundation complete' : displayTitle(idx);
    $('todayLabel').textContent = all ? 'Foundation · Level 1' : 'Foundation · Day '+(idx+1)+' of '+days.length;
    $('todayPill').hidden = !all && !done;
    $('todayPill').textContent = all ? '7 / 7' : 'Tomorrow';
    $('startBtn').textContent = all ? 'Foundation complete' : done ? 'Done for today ✓' : "Start today's session";
    $('startBtn').disabled = all || done;
    $('previewBtn').hidden = all || done;
    $('homeNote').hidden = true;
    $('todayPurpose').textContent = all ? 'You completed all seven Foundation circuits.' : done ? 'Today’s circuit is complete. Your next circuit unlocks tomorrow.' : presentation[idx].purpose;
    $('todayMeta').textContent = all ? 'Further levels are in development.' : duration+' min including preparation · '+days[idx].ex.length+' movements';
    $('weekCount').textContent = state.completed.length+' of '+days.length+' completed';
    $('weekGrid').setAttribute('aria-valuenow',String(state.completed.length));
    $('weekGrid').setAttribute('aria-valuetext',state.completed.length+' of '+days.length+' circuits completed');
    $('weekGrid').replaceChildren(...days.map((_,i) => {
      const dot=el('span',undefined,'daydot'+(state.completed.includes(i)?' done':''));
      dot.setAttribute('aria-hidden','true'); return dot;
    }));
    $('foundationNote').textContent = all ? 'All seven Foundation circuits completed.' : "One circuit each day. Missed days don't erase progress.";
    decorateCoach();
  }
  function paintSetup(index) {
    const day = days[index], view = presentation[index];
    $('setupDay').textContent = 'Foundation · Day '+(index+1)+' of '+days.length;
    $('setupTitle').textContent = view.title;
    $('setupPurpose').textContent = view.purpose;
    $('prepRequirements').replaceChildren(...view.requirements.map(s=>el('li',s)));
    $('previewDetails').classList.remove('hidden');
    $('previewDetails').open = previewOpen;
    $('previewList').replaceChildren(...day.ex.map((movement,i)=>{
      const row=el('li',undefined,'preview-row');
      row.append(el('strong',(i+1)+'. '+movement.name),el('span',WORK+' sec'));
      return row;
    }));
  }
  function paintProgress() {
    state = load();
    const snapshot = state, idx = nextDayIndex(), done = alreadyToday();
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
      body.append(el('strong', 'Day ' + (i+1) + ' · ' + displayTitle(i)),el('small', day.dimension + ' · ' + presentation[i].purpose));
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
      const search = [name,...entries.map(e=>'day '+(e.dayIndex+1)+' '+e.day.theme+' '+displayTitle(e.dayIndex)+' '+e.day.dimension)].join(' ').toLowerCase();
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
        part.append(el('h3','Day '+(dayIndex+1)+' · '+displayTitle(dayIndex)+' · Movement '+(movementIndex+1)),
          el('p', movement.how),el('p','Cue: '+movement.cue,'movement-cue'),el('p','Circuit interval: '+WORK+' seconds','meta'));
        details.append(part);
      }
      card.append(details);
      list.append(card);
    }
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
      showBase('home');
      $('home').classList.add('hidden'); $('welcome').classList.add('hidden');
      $(id).classList.remove('hidden');
      if (id === 'library') { $('movementSearch').value = ''; paintLibrary(); }
      else if (id === 'progress') paintProgress();
      else {
        paintSetup(setupDayIndex);
        $('setupSoundSlot').appendChild($('soundBtn'));
      }
      $(id+'Title').focus({preventScroll:true}); scrollTo(0,0);
    } else {
      showBase(id);
    }
    decorateCoach();
    void syncWakeLock();
  };
  renderHome = function() {
    state = load();
    // Reading/browsing a first-time home must not create a progress record.
    // Existing onboarded users retain the original renderHome persistence behaviour.
    if (state.onboarded) homeBase();
    decorateHome();
  };
  boot = function() { state=load(); show('home'); renderHome(); };
  renderSession = function() { sessionBase(); $('dayLabel').textContent = 'DAY '+(currentDay+1)+' · '+displayTitle(currentDay); void syncWakeLock(); };
  renderComplete = function() {
    completeBase();
    const all = state.completed.length === days.length;
    $('completeTitle').textContent = all ? 'Foundation complete' : 'Session complete';
    $('completeCopy').textContent = all ? 'Seven Foundation circuits completed.' : 'Your next circuit unlocks tomorrow.';
    $('summary').querySelector('.summary-line strong').textContent = displayTitle(currentDay);
    $('completeCoachLink').hidden = $('coach7Home').hidden && $('coach7Welcome').hidden;
  };
  function open(id, from) { returnControl = from; show(id); }
  function back() {
    const origin = returnControl; returnControl = null; setupDayIndex=-1;
    boot();
    if (origin && origin.getClientRects().length && !origin.disabled) origin.focus({preventScroll:true});
  }
  function openSetup(from, expand) {
    state=load();
    if (!available()) { boot(); return; }
    setupDayIndex=nextDayIndex(); previewOpen=expand; open('setup',from);
  }
  $('startBtn').onclick = event => openSetup(event.currentTarget,false);
  $('previewBtn').onclick = event => openSetup(event.currentTarget,true);
  $('beginSessionBtn').onclick = () => {
    state=load();
    // Recheck the exact circuit in case another tab or day changed progress.
    if (!available() || nextDayIndex()!==setupDayIndex) { back(); return; }
    if (!state.onboarded) { state.onboarded=true; save(); }
    setupDayIndex=-1; returnControl=null; startSession();
  };
  $('tipHomeLink').onclick = event => { event.preventDefault(); if (tick===null) { returnControl=null; setupDayIndex=-1; boot(); } };
  $('homeLibrary').onclick = event => open('library',event.currentTarget);
  $('homeProgress').onclick = event => open('progress',event.currentTarget);
  $('howBtn').onclick = () => show('welcome');
  $('welcomeBtn').onclick = () => { show('progress'); $('howBtn').focus({preventScroll:true}); };
  $('libraryBack').onclick = back;
  $('progressBack').onclick = back;
  $('setupBack').onclick = back;
  $('movementSearch').addEventListener('input',paintLibrary);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !$('progress').classList.contains('hidden')) paintProgress();
    void syncWakeLock();
  });
  // Present the same home for new and returning users. No onboarding or timer
  // starts until the golfer explicitly begins a session from preparation.
  boot();
})();
