/* 背景音乐：用 Web Audio API 合成一段循环的生日快乐旋律，不依赖任何音频文件，
 * 随导出的单文件贺卡一起离线可用。浏览器要求首次交互后才能出声，因此在第一次
 * 点击 / 触摸 / 按键时解锁；右上角悬浮按钮可随时开关。 */
(function () {
 'use strict';
 if (typeof window === 'undefined' || typeof document === 'undefined') return;
 const AC = window.AudioContext || window.webkitAudioContext;
 if (!AC || !document.body || !document.createElement) return;

 const beat = 0.52; // 每拍秒数，偏舒缓
 const leadLevel = 0.16; // 主旋律总音量
 const midi = n => 440 * Math.pow(2, (n - 69) / 12);

 // [MIDI 音高, 拍数]，生日快乐主题旋律
 const melody = [
  [67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2],
  [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2],
  [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
  [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 2]
 ];
 // 铺底和弦：{ 起点拍, 音符[MIDI...] }，随乐句推进
 const chords = [
  { at: 0, notes: [60, 64, 67] },
  { at: 6, notes: [65, 69, 72] },
  { at: 12, notes: [60, 64, 67] },
  { at: 19, notes: [67, 71, 74] }
 ];
 const totalBeats = melody.reduce((s, n) => s + n[1], 0);

 let ctx = null, master = null, unlocked = false, started = false;
 let enabled = true, songTimer = null;

 function ensureCtx() {
  if (ctx) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
 }

 function tone(freq, start, dur, type, peak, release) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.04);
  gain.gain.setValueAtTime(peak, Math.max(start + 0.04, start + dur - release));
  gain.gain.linearRampToValueAtTime(0, start + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + dur + 0.05);
 }

 function scheduleSong() {
  if (!ctx) return;
  const t0 = ctx.currentTime + 0.12;
  let beatAt = 0;
  for (const [note, beats] of melody) {
   const start = t0 + beatAt * beat;
   const dur = beats * beat;
   tone(midi(note), start, dur, 'sine', 0.16, 0.16);
   tone(midi(note + 12), start, dur, 'sine', 0.05, 0.16); // 高八度轻润色
   beatAt += beats;
  }
  for (const chord of chords) {
   const start = t0 + chord.at * beat;
   const dur = beat * (chord.at === 19 ? 6 : 6);
   for (const note of chord.notes) tone(midi(note), start, dur, 'triangle', 0.045, 0.3);
  }
  const songMs = (totalBeats * beat + 0.2) * 1000;
  clearTimeout(songTimer);
  songTimer = setTimeout(() => { if (enabled) scheduleSong(); }, songMs);
 }

 function fadeMaster(to) {
  if (!ctx) return;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(to, now + 0.35);
 }

 function unlock() {
  ensureCtx();
  if (ctx.state === 'suspended') ctx.resume();
  unlocked = true;
  if (enabled && !started) { started = true; scheduleSong(); fadeMaster(leadLevel); }
 }

 // 悬浮开关按钮
 const btn = document.createElement('button');
 btn.type = 'button';
 btn.className = 'music-toggle is-on';
 btn.setAttribute('aria-pressed', 'true');
 btn.setAttribute('aria-label', '关闭背景音乐');
 btn.innerHTML = '<svg class="music-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 18.5V6.2l10-2.2v11.4"/><circle cx="6.6" cy="18.5" r="2.6"/><circle cx="16.6" cy="15.4" r="2.6"/></svg>';
 document.body.appendChild(btn);

 function renderState() {
  btn.classList.toggle('is-on', enabled);
  btn.classList.toggle('is-off', !enabled);
  btn.setAttribute('aria-pressed', String(enabled));
  btn.setAttribute('aria-label', enabled ? '关闭背景音乐' : '打开背景音乐');
 }

 btn.addEventListener('click', () => {
  enabled = !enabled;
  ensureCtx();
  if (enabled) {
   if (ctx.state === 'suspended') ctx.resume();
   unlocked = true;
   if (!started) { started = true; scheduleSong(); }
   fadeMaster(leadLevel);
  } else {
   fadeMaster(0);
  }
  renderState();
 });

 // 首次交互解锁（浏览器自动播放限制）
 const opener = () => { unlock(); };
 ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
  document.addEventListener(ev, opener, { once: true, passive: true }));

 // 切到后台时暂停，回到前台再恢复
 document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend();
  else if (enabled && ctx.state === 'suspended') ctx.resume();
 });
})();
