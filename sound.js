/* 배경음악과 날씨 소리. 기본 곡과 날씨 소리는 파일 없이 여기서 바로 연주한다.
   직접 넣은 곡은 <audio>로 튼다. 방이 보일 때만 소리가 난다. */

/* ---------- 곡 ----------
   악보 한 칸이 8분음표. '-'는 이어서 소리 내기, '.'은 쉬기. A와 B를 여덟 마디씩 적는다. */
export const SONGS = {
  slow: { name: '느린 오후', gain: 1, bpm: 76, swing: .16, lead: 'ep', beat: 'lofi',
    chords: ['Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7 Dm7 G7', 'Am7 Em7 Fmaj7 Cmaj7 Am7 Em7 Fmaj7 G7'],
    tune: ['A4 - C5 - E5 - - C5|D5 - B4 - G4 - - .|A4 - C5 - F5 - E5 -|E5 - - - . . G4 -|A4 - C5 - E5 - G5 -|G5 - E5 - D5 - B4 -|C5 - A4 - F4 - A4 -|B4 - - - D5 - . .',
      'E5 - - D5 C5 - A4 -|B4 - - - G4 - B4 -|C5 - - A4 C5 - E5 -|G4 - - - - - . .|E5 - - G5 A5 - G5 -|E5 - D5 - B4 - - -|A4 - C5 - E5 - D5 -|B4 - D5 - F5 - - .'] },
  stroll: { name: '살금살금 산책', gain: 1.9, bpm: 106, swing: .1, lead: 'pluck', beat: 'bounce',
    chords: ['G Em7 C D7 G Em7 D7 G', 'C G Am Em7 C G Am D7'],
    tune: ['G4 . B4 . D5 . B4 .|E5 - D5 . B4 - . .|C5 . E5 . G5 . E5 .|F#5 - D5 . A4 - . .|G4 . B4 . D5 . G5 .|E5 . D5 . B4 . G4 .|A4 . C5 . F#5 . D5 .|G5 - - . G4 . . .',
      'E5 - G5 . E5 . C5 .|D5 - B4 . G4 - . .|C5 - E5 . A5 . E5 .|G5 - E5 . B4 - . .|E5 . C5 . G4 . C5 .|B4 . D5 . G5 - . .|A4 . C5 . E5 . C5 .|D5 . F#5 . A5 . . .'] },
  star: { name: '별빛 아래', gain: 1, bpm: 80, swing: 0, lead: 'bell', beat: 'waltz', steps: 6,
    chords: ['Dmaj7 Bm7 Gmaj7 A Dmaj7 F#m7 Gmaj7 A', 'Gmaj7 A F#m7 Bm7 Gmaj7 A Dmaj7 Dmaj7'],
    tune: ['A4 - D5 - F#5 -|F#5 - - - D5 -|B4 - D5 - G5 -|E5 - - - - -|A5 - F#5 - D5 -|C#5 - - - A4 -|B4 - D5 - F#5 -|E5 - C#5 - - -',
      'G5 - - - F#5 -|E5 - - - C#5 -|A5 - - - F#5 -|D5 - - - - -|B4 - D5 - G5 -|E5 - C#5 - E5 -|D5 - - - A4 -|D5 - - - . .'] },
  rain: { name: '비 오는 창가', gain: 1, bpm: 70, swing: .14, lead: 'ep', beat: 'lofi',
    chords: ['Am7 Fmaj7 Cmaj7 G Am7 Fmaj7 Dm7 E7', 'Fmaj7 G Em7 Am7 Dm7 G7 Cmaj7 E7'],
    tune: ['E5 - - - C5 - B4 -|A4 - - - C5 - - -|G4 - - - E5 - D5 -|D5 - B4 - - - . .|C5 - - - E5 - A5 -|A5 - G5 - E5 - C5 -|D5 - - - F5 - A4 -|B4 - - - G#4 - - -',
      'C5 - E5 - A5 - G5 -|D5 - - - B4 - D5 -|E5 - - - G4 - B4 -|C5 - - - A4 - - -|F5 - E5 - D5 - A4 -|B4 - D5 - F5 - D5 -|E5 - - - C5 - G4 -|G#4 - B4 - E5 - - -'] },
  dot: { name: '도트 모험', gain: 2.8, bpm: 120, swing: 0, lead: 'chip', beat: 'chip',
    chords: ['C Am F G C Am F G', 'F G Em Am F G C C'],
    tune: ['C5 C5 . E5 G5 . E5 .|A5 . G5 E5 C5 . . .|F5 F5 . A5 C6 . A5 .|G5 . F5 . D5 . B4 .|C5 C5 . E5 G5 . C6 .|A5 . C6 A5 E5 . . .|F5 . A5 . G5 . F5 .|D5 . G5 . G5 . . .',
      'A5 - F5 . C5 . F5 .|G5 - D5 . B4 . D5 .|E5 . G5 . B5 . G5 .|A5 - - . E5 . . .|F5 . A5 . C6 . A5 .|B5 . G5 . D5 . G5 .|C6 - G5 . E5 . G5 .|C5 - - - . . . .'] },
  cocoa: { name: '따뜻한 코코아', gain: 1.7, bpm: 94, swing: 0, lead: 'pluck', beat: 'bossa',
    chords: ['Fmaj7 Dm7 Gm7 C7 Fmaj7 Dm7 Gm7 C7', 'Bbmaj7 C7 Am7 Dm7 Gm7 C7 Fmaj7 Fmaj7'],
    tune: ['A4 - C5 - - E5 - C5|D5 - - A4 - - F4 -|G4 - Bb4 - - D5 - F5|E5 - - C5 - - . .|A5 - G5 - - E5 - C5|D5 - F5 - - A5 - .|G5 - F5 - - D5 - Bb4|C5 - - - - E5 . .',
      'D5 - - F5 - - A5 -|G5 - - E5 - - C5 -|E5 - - C5 - - A4 -|F5 - - D5 - - . .|Bb4 - D5 - - F5 - G5|E5 - - Bb4 - - C5 -|A4 - - C5 - - F5 -|E5 - - - . . . .'] },
};
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
const pitch = (n, sharp) => SEMI[n] + (sharp === '#' ? 1 : sharp === 'b' ? -1 : 0), hz = m => 440 * 2 ** ((m - 69) / 12);
export const midi = s => { const [, n, a, o] = s.match(/^([A-G])([#b]?)(\d)$/); return pitch(n, a) + (+o + 1) * 12; };
/** 화음 이름을 [근음, 가운데 음역에 모은 구성음]으로 */
export const chordOf = s => { const [, n, a, q] = s.match(/^([A-G])([#b]?)(.*)$/), root = pitch(n, a); return [root, QUAL[q].map(i => 53 + ((root + i - 53) % 12 + 12) % 12).sort((x, y) => x - y)]; };
/** 악보를 [{ step, note, len }]으로 풀어 둔다 */
export const scoreOf = text => { const out = []; text.split('|').flatMap(b => b.trim().split(/\s+/)).forEach((s, step) => { if (s === '-') { if (out.length) out.at(-1).len++; } else if (s !== '.') out.push({ step, note: midi(s), len: 1 }); }); return out; };
const FORM = ['intro', 'A', 'B', 'A', 'rest', 'B', 'A'];

/* ---------- 악기 ---------- */
let hiss = null;
const noiseOf = ac => { if (hiss?.sampleRate === ac.sampleRate) return hiss; const n = ac.sampleRate * 4; hiss = ac.createBuffer(1, n, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return hiss; };
export function band(ac, out) {
  const wet = ac.createGain(), room = ac.createConvolver(), n = Math.round(ac.sampleRate * 1.5), ir = ac.createBuffer(2, n, ac.sampleRate);
  for (const ch of [0, 1]) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  room.buffer = ir; wet.gain.value = .16; wet.connect(room).connect(out);
  const env = (t, a, v, d) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; };
  const osc = (type, f, t, a, v, d, to, slide) => { const o = ac.createOscillator(), g = env(t, a, v, d); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + a + d + .03); };
  const soft = (freq, wetly = true) => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.connect(out); if (wetly) f.connect(wet); return f; };
  const warm = soft(1900), bright = soft(5200), dull = soft(900), low = soft(520, false), chip = soft(2600);
  const puff = (t, type, freq, v, d) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = env(t, .002, v, d); s.buffer = noiseOf(ac); f.type = type; f.frequency.value = freq; s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3); s.stop(t + d + .05); };
  return {
    ep(m, t, d, v = 1) { const f = hz(m); osc('sine', f, t, .008, .2 * v, d + .7, warm); osc('sine', f * 2, t, .006, .055 * v, d * .5 + .2, warm); osc('triangle', f, t, .012, .05 * v, d + .3, warm); },
    pluck(m, t, d, v = 1) { const f = hz(m); osc('triangle', f, t, .004, .23 * v, .32 + d * .35, bright); osc('sine', f * 3, t, .002, .03 * v, .09, bright); },
    bell(m, t, d, v = 1) { const f = hz(m); osc('sine', f, t, .003, .19 * v, 1.5, bright); osc('sine', f * 3.01, t, .002, .035 * v, .5, bright); osc('sine', f * 5.4, t, .001, .012 * v, .16, bright); },
    chip(m, t, d, v = 1) { osc('square', hz(m), t, .004, .075 * v, d * .8 + .08, chip); },
    pad(m, t, d, v = 1) { osc('triangle', hz(m), t, .09, .055 * v, d, dull); osc('sine', hz(m), t, .05, .035 * v, d, dull); },
    stab(m, t, d, v = 1) { osc('triangle', hz(m), t, .006, .06 * v, d, warm); },
    bass(m, t, d, v = 1) { osc('triangle', hz(m), t, .01, .2 * v, d, low); osc('sine', hz(m + 12), t, .01, .05 * v, d * .8, warm); },
    kick(t, v = 1) { osc('sine', 125, t, .002, .3 * v, .2, out, 46); }, hat(t, v = 1) { puff(t, 'highpass', 7200, .035 * v, .035); }, snare(t, v = 1) { puff(t, 'bandpass', 1700, .1 * v, .11); }, tock(t, v = 1) { osc('sine', 1150, t, .001, .05 * v, .045, bright); },
    crackle(t) { puff(t, 'highpass', 2600, .02 + Math.random() * .035, .006); },
  };
}
/** 곡의 한 칸을 연주한다 */
export function strike(I, song, step, t, len, box) {
  const s = song.ready ??= { score: song.tune.map(scoreOf), chords: song.chords.map(c => c.split(' ').map(chordOf)) }, per = song.steps ?? 8, part = FORM[Math.floor(step / (per * 8))], at = step % (per * 8), bar = Math.floor(at / per), k = at % per;
  const n = part === 'B' ? 1 : 0, [root, tones] = s.chords[n][bar], low = 40 + (root + 8) % 12, lead = I[box === 'musicbox' ? 'bell' : song.lead], quiet = box === 'musicbox';
  const push = (song.swing && k % 2 ? song.swing * len : 0); t += push;
  if (part === 'A' || part === 'B') for (const q of s.score[n]) if (q.step === at) lead(q.note, t, q.len * len, 1);
  if (part === 'rest' && k % 2 === 0) lead(tones[[0, 2, 1, tones.length - 1][(k / 2 + bar) % 4]] + 12, t, len * 2, .5);
  if (quiet) { if (k % 2 === 0) I.bell(tones[(k / 2) % tones.length], t, len, .4); return; }
  const chord = (how, d, v) => tones.forEach((m, i) => I[how](m, t + (how === 'stab' ? i * .008 : 0), d, v));
  if (song.beat === 'lofi') { if (!k) chord('pad', len * 8.4, 1); if (k === 3 || k === 6) chord('stab', len * 1.4, .55); if (!k || k === 5) I.bass(low, t, len * 2.4); if (!k || k === 5) I.kick(t, .8); if (k === 2 || k === 6) I.snare(t, .6); I.hat(t, k % 2 ? .5 : .85); }
  if (song.beat === 'bounce') { if (k % 4 === 0) I.bass(k ? low + 7 : low, t, len * 1.1); if (k % 4 === 2) chord('stab', len * .8, 1); if (!k) I.kick(t, .5); if (k % 4 === 2) I.tock(t); if (k % 2) I.hat(t, .4); }
  if (song.beat === 'waltz') { if (!k) { I.bass(low, t, len * 5); chord('pad', len * 6.3, .8); } if (k) I.ep(tones[(k - 1) % tones.length], t, len, .28); }
  if (song.beat === 'chip') { if (k % 2 === 0) I.chip(low + 12 + (k % 4 ? 7 : 0), t, len * .8, .7); if (k % 2) I.chip(tones[(k >> 1) % tones.length], t, len * .5, .35); if (k % 4 === 0) I.kick(t, .6); if (k === 2 || k === 6) I.snare(t, .5); I.hat(t, .45); }
  if (song.beat === 'bossa') { if ([0, 3, 4, 7].includes(k)) I.bass(k === 3 || k === 4 ? low + 7 : low, t, len * 1.3, .85); if ((bar % 2 ? [2, 5] : [0, 3, 6]).includes(k)) chord('stab', len * 1.2, .95); if ([0, 3, 6].includes(k)) I.tock(t, .8); I.hat(t, k % 2 ? .3 : .5); }
}
/** 전주는 네 마디만 쓴다 */
export const startOf = song => (song.steps ?? 8) * 4;
export const lengthOf = song => (song.steps ?? 8) * 8 * FORM.length, stepOf = song => 30 / song.bpm;

/* ---------- 날씨 소리 ----------
   바람, 비는 잡음을 걸러 이어서 내고, 빗방울과 새, 풀벌레는 한 번씩 낸다. */
const AIR = { rain1: { rain: .16, drops: 5 }, rain2: { rain: .3, drops: 9 }, rain3: { rain: .46, drops: 14, wind: .1 }, storm: { rain: .44, drops: 13, wind: .16 }, snow: { wind: .15, hush: .12 }, wind: { wind: .3 }, breeze: { wind: .15 }, fog: { hush: .24 }, birds: { wind: .07, birds: 1 }, cicada: { cicada: .12, wind: .04 }, cricket: { cricket: 1, wind: .05 }, fire: {} };
export const AIRS = Object.keys(AIR);
export function outdoors(ac, out) {
  const bed = (type, freq, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseOf(ac); s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, Math.random() * 3); return { f, g }; };
  const rainLow = bed('bandpass', 700, .5), rainHigh = bed('bandpass', 3800, .4), wind = bed('bandpass', 420, 1.4), hush = bed('lowpass', 480, .3), cicada = bed('bandpass', 5200, 7);
  const lfo = (rate, depth, to) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(to); o.start(); return g; };
  lfo(.11, 170, wind.f.frequency); const gust = lfo(.07, 0, wind.g.gain), buzz = lfo(46, 0, cicada.g.gain);
  const chirp = (t, f, to, d, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); };
  let now = {}, fire = false, next = { drop: 0, bird: 0, cricket: 0, spark: 0 };
  return {
    set(kind, hearth) {
      const w = now = AIR[kind] ?? {}, t = ac.currentTime, to = (p, v) => p.setTargetAtTime(v, t, .8); fire = hearth;
      to(rainLow.g.gain, (w.rain ?? 0) * .55); to(rainHigh.g.gain, (w.rain ?? 0) * .5); to(wind.g.gain, w.wind ?? 0); to(gust.gain, (w.wind ?? 0) * .55); to(hush.g.gain, w.hush ?? 0); to(cicada.g.gain, w.cicada ?? 0); to(buzz.gain, (w.cicada ?? 0) * .8);
    },
    /** 앞으로 ahead초 안에 날 작은 소리들을 정해 둔다 */
    tick(ahead = .6) {
      const t = ac.currentTime, end = t + ahead; for (const k in next) next[k] = Math.max(next[k], t);
      while (now.drops && next.drop < end) { const f = 900 + Math.random() * 1900; chirp(next.drop, f, f * 1.25, .03 + Math.random() * .03, .008 + Math.random() * .02); next.drop += -Math.log(1 - Math.random()) / now.drops; }
      while (now.birds && next.bird < end) { let q = next.bird + .1; const f = 2300 + Math.random() * 1300, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++, q += .11 + Math.random() * .05) chirp(q, f * (i % 2 ? 1.12 : 1), f * (i % 2 ? .92 : 1.25), .08, .1); next.bird = q + 2.2 + Math.random() * 5; }
      while (now.cricket && next.cricket < end) { for (let i = 0; i < 3; i++) chirp(next.cricket + i * .055, 4100, 4050, .04, .055); next.cricket += .62 + Math.random() * .25 + (Math.random() < .12 ? 1.5 : 0); }
      while (fire && next.spark < end) { chirp(next.spark, 1300 + Math.random() * 1500, 500, .012, .03 + Math.random() * .05); next.spark += -Math.log(1 - Math.random()) / 5; }
    },
    thunder() {
      const t = ac.currentTime + .05; for (const [freq, v, d, late] of [[190, .85, 2.8, 0], [420, .3, .9, 0], [150, .5, 2.4, .7]]) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseOf(ac); f.type = 'lowpass'; f.frequency.setValueAtTime(freq * 1.8, t + late); f.frequency.exponentialRampToValueAtTime(freq * .5, t + late + d); g.gain.setValueAtTime(.0001, t + late); g.gain.linearRampToValueAtTime(v, t + late + .12); g.gain.exponentialRampToValueAtTime(.0001, t + late + d); s.connect(f).connect(g).connect(out); s.start(t + late, Math.random()); s.stop(t + late + d + .05); }
    },
  };
}

/* ---------- 틀고 멈추기 ---------- */
let ac = null, tuneOut, airOut, I, sky, clock = 0, sleepy = 0;
let want = { tune: false, vol: .5, list: [], box: '', air: '', airVol: .5, fire: false };
let cur = null, step = 0, due = 0, file = null, fade = 0, gapless = 0;
/** 곡이 바뀌면 부른다 */
export const Listen = { change() {} };
function wake() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
    const cap = ac.createDynamicsCompressor(); cap.threshold.value = -12; cap.ratio.value = 4; cap.connect(ac.destination);
    tuneOut = ac.createGain(); airOut = ac.createGain(); tuneOut.gain.value = airOut.gain.value = 0; tuneOut.connect(cap); airOut.connect(cap); I = band(ac, tuneOut); sky = outdoors(ac, airOut);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {}); return true;
}
// 화면을 한 번도 누르지 않아 브라우저가 소리를 막았으면 다음에 누를 때 이어서 낸다
addEventListener('pointerdown', () => { if (want.tune || want.air) { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); if (want.tune && cur?.path && file?.paused) file.play().catch(() => {}); } }, { capture: true, passive: true });
const curve = v => v * v;
function pick(dir = 0) {
  const { list } = want; if (!list.length) return (cur = null); const i = list.findIndex(s => s.id === cur?.id);
  cur = dir ? list[((i < 0 ? 0 : i + dir) % list.length + list.length) % list.length] : list[Math.floor(Math.random() * list.length)]; step = cur.path ? 0 : startOf(SONGS[cur.id]); due = 0; load(); Listen.change(cur);
}
function load() {
  if (file) { file.pause(); file.removeAttribute('src'); file.load(); file = null; } if (!cur?.path) return;
  const mine = file = new Audio(cur.path); mine.loop = want.list.length < 2; mine.volume = 0; fade = 0; mine.onended = () => mine === file && pick(1);
  // 파일이 없거나 못 여는 곡은 건너뛴다. 남은 곡이 모두 그러면 멈춘다
  mine.onerror = () => { if (mine !== file) return; Listen.broken?.(cur); if (++gapless < want.list.length) pick(1); }; mine.onplaying = () => { gapless = 0; };
}
function beat() {
  if (!ac) return; const now = ac.currentTime, playing = want.tune && cur, dt = .15;
  tuneOut.gain.setTargetAtTime(playing && !cur.path ? curve(want.vol) * 2.6 * SONGS[cur.id].gain : 0, now, .25); airOut.gain.setTargetAtTime(want.air ? curve(want.airVol) * 2.4 : 0, now, .35);
  if (file) { fade = Math.max(0, Math.min(1, fade + (playing ? dt : -dt) / .7)); file.volume = Math.min(1, curve(want.vol) * fade); if (playing && file.paused && !file.error && !file.ended) file.play().catch(() => {}); if (!playing && !fade && !file.paused) file.pause(); }
  if (playing && !cur.path && ac.state === 'running') {
    const song = SONGS[cur.id], len = stepOf(song); if (due < now) due = now + .08;
    while (due < now + .7) { strike(I, song, step, due, len, want.box); if (['turntable', 'gramophone'].includes(want.box)) for (let i = 0; i < 3; i++) Math.random() < .5 && I.crackle(due + Math.random() * len); due += len; if (++step >= lengthOf(song)) { step = startOf(song); if (want.list.length > 1) { pick(1); break; } } }
  }
  if (want.air) sky.tick();
  if (want.tune || want.air) sleepy = 0; else if ((sleepy += dt) > 1.6) { clearInterval(clock); clock = 0; file?.pause(); ac.suspend().catch(() => {}); }
}
/** 지금 나야 할 소리를 알려 준다. 달라진 것만 바꾸고 부드럽게 이어 준다. */
export function sound(next) {
  const was = want; want = { ...want, ...next }; if (!want.tune && !want.air && !clock) return;
  if ((want.tune || want.air) && !wake()) return;
  if (want.tune && !want.list.some(s => s.id === cur?.id)) { gapless = 0; pick(); }
  if (file) file.loop = want.list.length < 2;
  if (!was.tune && want.tune) { due = 0; const per = SONGS[cur?.id]?.steps ?? 8; step -= step % per; }
  if (want.air && (was.air !== want.air || was.fire !== want.fire || !clock)) sky.set(want.air, want.fire);
  clock ||= setInterval(beat, 150);
}
export const skip = dir => { gapless = 0; pick(dir); };
export const playing = () => (want.tune ? cur : null);
export const thunder = () => { if (want.air && ac?.state === 'running') sky.thunder(); };
export const peek = () => ({ ctx: ac?.state, want, cur, step, clock: !!clock, file: file && [file.paused, file.currentTime, file.volume, file.error?.code], tune: tuneOut?.gain.value, air: airOut?.gain.value });
