/* 직접 넣은 곡의 빠르기와 첫 박 자리를 소리에서 찾는다. 파일은 이 기기 안에서만 읽는다. */
const RATE = 11025, SIZE = 512, HOP = 110, FPS = RATE / HOP, BANDS = 20;
const rest = () => new Promise(r => setTimeout(r));

/** 512칸 푸리에 변환. 두 칸씩 접어 가며 제자리에서 계산한다. */
const COS = Float32Array.from({ length: SIZE / 2 }, (_, i) => Math.cos(2 * Math.PI * i / SIZE)), SIN = COS.map((_, i) => -Math.sin(2 * Math.PI * i / SIZE));
const FLIP = Uint16Array.from({ length: SIZE }, (_, i) => parseInt(i.toString(2).padStart(9, '0').split('').reverse().join(''), 2));
function fft(re, im) {
  for (let n = 2; n <= SIZE; n *= 2) for (let i = 0; i < SIZE; i += n) for (let j = 0, half = n / 2, w = SIZE / n; j < half; j++) {
    const a = i + j, b = a + half, c = COS[j * w], s = SIN[j * w], x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
  }
}
/** 1초에 약 100번, 소리가 얼마나 새로 튀어나왔는지 잰다. 낮은 소리는 따로도 돌려준다. */
async function onsets(sound) {
  const count = Math.floor((sound.length - SIZE) / HOP), all = new Float32Array(count), low = new Float32Array(count), re = new Float32Array(SIZE), im = new Float32Array(SIZE), was = new Float32Array(BANDS);
  const hann = Float32Array.from({ length: SIZE }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / SIZE)), edge = Array.from({ length: BANDS + 1 }, (_, i) => Math.round(2 + (SIZE / 2 - 2) * (Math.exp(3.2 * i / BANDS) - 1) / (Math.exp(3.2) - 1) + i * .6));
  for (let f = 0; f < count; f++) {
    for (let i = 0; i < SIZE; i++) { re[FLIP[i]] = sound[f * HOP + i] * hann[i]; } im.fill(0); fft(re, im);
    for (let b = 0; b < BANDS; b++) {
      let e = 0; for (let i = edge[b]; i <= Math.min(SIZE / 2 - 1, Math.max(edge[b], edge[b + 1] - 1)); i++) e += re[i] * re[i] + im[i] * im[i];
      const v = Math.log1p(30 * Math.sqrt(e)), up = f ? Math.max(0, v - was[b]) : 0; was[b] = v; all[f] += up; if (b < 4) low[f] += up;
    }
    if (f % 1500 === 1499) await rest();
  }
  return [level(all), level(low)];
}
/** 둘레보다 튀는 만큼만 남긴다 */
function level(x) {
  const n = x.length, w = 40, sum = new Float64Array(n + 1), out = new Float32Array(n); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + x[i]; let sq = 0;
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); out[i] = Math.max(0, x[i] - (sum[b] - sum[a]) / (b - a)); sq += out[i] ** 2; }
  const k = 1 / (Math.sqrt(sq / n) || 1); return out.map(v => Math.min(6, v * k));
}
/** 소리(한 줄, 11025Hz)에서 { bpm, at }을 찾는다. at은 첫 박이 오는 초. 박이 뚜렷하지 않으면 null */
export async function findBeat(sound) {
  if (sound.length < RATE * 6) return null; const [all, low] = await onsets(sound), n = all.length, mean = all.reduce((a, v) => a + v, 0) / n; if (!mean) return null;
  const x = all.map(v => v - mean), top = Math.min(n - 2, Math.ceil(FPS * 60 / 50 * 4) + 2), ac = new Float32Array(top + 2);
  for (let l = 0; l < ac.length; l++) { let s = 0; for (let i = 0; i + l < n; i++) s += x[i] * x[i + l]; ac[l] = s / (n - l); if (l % 60 === 59) await rest(); }
  const at = l => { const a = Math.floor(l); return a + 1 < ac.length ? (ac[a] * (a + 1 - l) + ac[a + 1] * (l - a)) / ac[0] : 0; };
  // 한 박, 두 박, 네 박 뒤에도 되풀이되는 빠르기를 고른다. 춤추기 좋은 1분 100박 안팎에 점수를 더 준다
  let best = 0, bpm = 0; for (let b = 55; b <= 170; b += .25) { const l = FPS * 60 / b, s = (at(l) + at(2 * l) + .5 * at(3 * l) + at(4 * l) + .5 * at(l / 2)) * Math.exp(-.5 * (Math.log2(b / 100) / .75) ** 2); if (s > best) { best = s; bpm = b; } }
  if (best < .06) return null; await rest();
  // 곡 전체에서 어긋나지 않게 빠르기를 잘게 다시 맞춘다
  const line = f => { let t = 0; for (const [h, w] of [[1, 1], [2, .7], [4, .4]]) { const d = 2 * Math.PI * f * h / FPS, c = Math.cos(d), s = Math.sin(d); let p = 1, q = 0, a = 0, b = 0; for (let i = 0; i < n; i++) { a += x[i] * p; b += x[i] * q; const r = p * c - q * s; q = p * s + q * c; p = r; } t += w * Math.hypot(a, b); } return t; };
  let f0 = bpm / 60, fine = f0, peak = 0; const gap = .12 / (n / FPS); let turns = 0; for (let f = f0 * .985; f <= f0 * 1.015; f += gap) { const s = line(f); if (s > peak) { peak = s; fine = f; } if (++turns % 15 === 0) await rest(); }
  // 박이 떨어지는 자리. 낮은 북소리가 나는 쪽을 앞세운다
  const per = FPS / fine, bins = 48, fold = new Float32Array(bins); for (let i = 0; i < n; i++) fold[Math.floor((i / per % 1) * bins)] += all[i] + low[i];
  let spot = 0, high = -1; for (let i = 0; i < bins; i++) { const v = fold[i] + .6 * (fold[(i + 1) % bins] + fold[(i + bins - 1) % bins]); if (v > high) { high = v; spot = i; } }
  return { bpm: +(fine * 60).toFixed(3), at: +(((spot + .5) / bins * per + SIZE / 2 / HOP * 1.35) / FPS % (1 / fine)).toFixed(3) };
}
/** 음악 파일(Blob)에서 찾는다. 긴 곡은 앞부분만 본다. */
export async function beatOf(file) {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext, part = file.size > 8 * 2 ** 20 ? file.slice(0, 8 * 2 ** 20) : file;
  const got = await new Offline(1, 1, RATE).decodeAudioData(await part.arrayBuffer()), n = Math.min(got.length, RATE * 240), one = new Float32Array(n), many = Math.min(2, got.numberOfChannels);
  for (let c = 0; c < many; c++) { const d = got.getChannelData(c); for (let i = 0; i < n; i++) one[i] += d[i] / many; }
  return findBeat(one);
}
