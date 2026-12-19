/* TIP7 Phase 2B — presentation + optional audio guidance only.
   The original movement definitions, timer, storage and handoff stay untouched. */
(() => {
  'use strict';
  const renderBase = renderSession, showBase = show, soundBase = $('soundBtn').onclick;
  const supportsVoice = Boolean(window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function');
  let voiceEnabled = false, utterance = null, previous = null, voiceFailed = false;
  // Only placements with an explicit mid-interval instruction in the original
  // written programme get a halfway cue. No bilateral timing is inferred.
  function halfwayCue(ex) {
    const how = ex.how;
    if (how.includes('Change direction halfway')) return 'Change direction';
    if (how.includes('Change arm halfway')) return 'Change arm';
    if (how.includes('Switch legs halfway')) return 'Switch legs';
    if (how.includes('Then for 15 seconds rotate hips')) return 'Rotate hips beneath a quieter chest';
    if (/Switch (?:sides )?halfway\.|Hold 15 seconds, then switch\.|Work one side for 15 seconds then switch\./i.test(how)) return 'Switch sides';
    return '';
  }
  function cancelVoice() {
    if (!utterance) return;
    utterance = null;
    try { window.speechSynthesis.cancel(); } catch {}
  }
  function updateVoice() {
    const control = $('voiceBtn');
    control.disabled = !supportsVoice || !audioOn;
    control.textContent = voiceEnabled ? 'Voice on' : 'Voice off';
    control.setAttribute('aria-pressed', String(voiceEnabled));
    $('voiceStatus').textContent = !supportsVoice ? 'Spoken guidance is not supported here. On-screen guidance and sound cues remain available.'
      : !audioOn ? 'Turn sound on to use spoken guidance.'
      : voiceFailed ? 'The device could not play speech. Sound cues and on-screen guidance remain available.'
      : 'Optional movement names and cues, using your device’s available voice.';
  }
  function speak(text) {
    if (!supportsVoice || !voiceEnabled || !audioOn || paused || document.hidden) return;
    cancelVoice();
    try {
      const u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'en-IE';
      // Prefer a device-local English voice where one is available.
      const voices = window.speechSynthesis.getVoices?.() || [];
      const local = voices.find(v => v.localService && /^en[-_]IE$/i.test(v.lang)) || voices.find(v => v.localService && /^en(?:[-_]|$)/i.test(v.lang));
      if (local) { u.voice = local; u.lang = local.lang; }
      u.rate = 1;
      u.onend = () => { if (utterance === u) utterance = null; };
      u.onerror = () => {
        if (utterance !== u) return;
        utterance = null; voiceEnabled = false; voiceFailed = true; updateVoice();
      };
      utterance = u;
      window.speechSynthesis.speak(u);
    } catch { utterance = null; voiceEnabled = false; voiceFailed = true; updateVoice(); }
  }
  function clock(seconds) {
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  function paint() {
    const day = days[currentDay], movement = day.ex[step];
    const prep = phase === 'prepare', half = halfwayCue(movement);
    const seconds = (day.ex.length - step - 1) * (WORK + PREP) + remaining + (prep ? WORK : 0);
    const total = day.ex.length * (WORK + PREP);
    const pct = 100 * (total - seconds) / total;
    const secondHalf = !prep && !!half && remaining <= WORK / 2;
    $('stepLabel').textContent = 'Movement ' + (step+1) + ' of ' + day.ex.length;
    $('circuitTime').textContent = clock(seconds);
    $('progressFill').style.width = pct + '%';
    $('progressTrack').setAttribute('aria-valuenow', String(Math.round(pct)));
    $('progressTrack').setAttribute('aria-valuetext', clock(seconds)+' remaining in the circuit');
    $('phaseFill').style.width = 100 * remaining / (prep ? PREP : WORK) + '%';
    $('session').classList.toggle('halfway-state', secondHalf && !paused);
    $('phaseHint').textContent = paused ? 'Timer stopped · resume when ready'
      : prep ? 'Movement starts automatically'
      : half ? (secondHalf ? half : 'Halfway cue at 15 seconds')
      : step === day.ex.length-1 ? 'Final movement' : 'Next movement follows automatically';
    const following = day.ex[step+1];
    const label = document.createElement('span'); label.className = 'guided-next-label';
    label.textContent = following ? 'Next movement' : 'After this movement';
    const title = document.createElement('strong');
    title.textContent = following ? following.name : 'Session complete';
    $('nextUp').replaceChildren(label, title);
    const current = {day:currentDay, step, phase, remaining, paused};
    const changed = !previous || previous.day !== currentDay || previous.step !== step || previous.phase !== phase || previous.remaining < remaining;
    const resumed = previous?.paused && !paused;
    const halfway = !paused && !prep && !!half && remaining === WORK/2 && previous?.remaining === WORK/2+1 && !previous.paused && !changed;
    if (!secondHalf || changed) $('halfwayAnnouncement').textContent = '';
    if (paused || document.hidden) cancelVoice();
    else if (changed || resumed) {
      if (prep) speak('Prepare. ' + movement.name + '.');
      else if (resumed) speak('Resume. ' + movement.name + '.');
      else speak('Begin. ' + movement.cue);
    } else if (halfway) {
      $('halfwayAnnouncement').textContent = half;
      // Distinct short cue, only on a real crossing of the existing midpoint.
      // Original countdown/transition beeps, intervals and credit are unchanged.
      beep(760, .1, .09);
      speak(half + '.');
    }
    previous = current;
  }
  renderSession = function() { renderBase(); paint(); };
  show = function(id) {
    if (id !== 'session') { cancelVoice(); previous = null; $('halfwayAnnouncement').textContent = ''; }
    showBase(id);
    updateVoice();
  };
  $('soundBtn').onclick = function(event) {
    soundBase.call(this,event);
    if (!audioOn) cancelVoice();
    updateVoice();
  };
  $('voiceBtn').onclick = () => {
    if (!supportsVoice || !audioOn) return;
    voiceEnabled = !voiceEnabled; voiceFailed = false;
    if (!voiceEnabled) cancelVoice();
    updateVoice();
  };
  document.addEventListener('visibilitychange', () => { if(document.hidden) cancelVoice(); });
  window.addEventListener('pagehide', cancelVoice);
  updateVoice();
})();
