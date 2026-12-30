// 현장 녹음은 해당 날씨가 될 때만 불러온다. 재생 중에는 외부 서버에 연결하지 않는다.
const scenes = {
  rain1: [['rain1', .68]], rain2: [['rain2', .92]], rain3: [['rain3', 1], ['wind', .28]],
  storm: [['storm', .68], ['rain3', .57], ['wind', .4]], wind: [['wind', .83]], snow: [['snow', .48]],
  fog: [['fog', .31], ['breeze', .22]], breeze: [['breeze', .56]], birds: [['birds', .46], ['breeze', .34]],
  cicada: [['summer', .55]], cricket: [['cricket', .44]],
};
export const AIRS = Object.keys(scenes);

// 디코더별 MP3 앞뒤 여백을 떼고, 마지막 2.5초를 첫 부분과 겹쳐서 이어 준다.
function seamless(ac, input) {
  const sampleRate = input.sampleRate, pad = Math.round(.1 * sampleRate);
  const overlap = Math.round(2.5 * sampleRate), size = input.length - 2 * pad - overlap;
  if (size < overlap) throw new Error('Short ambience');
  const buffer = ac.createBuffer(1, size, sampleRate);
  const src = input.getChannelData(0), dst = buffer.getChannelData(0);
  dst.set(src.subarray(pad, pad + size));
  for (let i = 0; i < overlap; i++) {
    const theta = i / (overlap - 1) * Math.PI / 2;
    dst[i] = src[pad + size + i] * Math.cos(theta) + dst[i] * Math.sin(theta);
  }
  return buffer;
}

export function fieldAudio(ac, out, fallback) {
  const active = new Map(), pending = new Map();
  let kind = '', fire = false, thunderClip, lastThunder = -Infinity;
  let wanted = new Map();
  const missing = new Set();
  function retire(id) {
    const item = active.get(id);
    if (!item) return;
    active.delete(id);
    item.level.gain.setTargetAtTime(0, ac.currentTime, .65);
    item.src.stop(ac.currentTime + 4);
  }
  function install(id, buffer) {
    const src = ac.createBufferSource(), level = ac.createGain();
    src.buffer = buffer;
    src.loop = true;
    level.gain.value = 0;
    src.connect(level).connect(out);
    src.onended = () => { src.disconnect(); level.disconnect(); };
    src.start(0, Math.random() * buffer.duration);
    active.set(id, { src, level });
  }
  function mix() {
    const ready = (scenes[kind] || []).some(([id]) => active.has(id));
    // 파일을 못 열었을 때만 기존 합성음을 쓴다.
    const failed = (scenes[kind] || []).every(([id]) => missing.has(id));
    fallback.set(!ready && failed ? kind : '', fire && missing.has('fire'));
    for (const [id, item] of active) {
      if (wanted.has(id)) item.level.gain.setTargetAtTime(wanted.get(id), ac.currentTime, .65);
      else retire(id);
    }
  }
  async function request(id) {
    if (active.has(id) || pending.has(id) || (id === 'thunder' && thunderClip)) return;
    const ctrl = new AbortController();
    pending.set(id, ctrl);
    try {
      const res = await fetch(new URL('./ambience/' + id + '.mp3', import.meta.url), { signal: ctrl.signal });
      if (!res.ok) throw new Error(String(res.status));
      const decoded = await ac.decodeAudioData(await res.arrayBuffer());
      if (ctrl.signal.aborted || !wanted.has(id)) return;
      if (id === 'thunder') thunderClip = decoded;
      else install(id, seamless(ac, decoded));
      mix();
    } catch (e) {
      if (!ctrl.signal.aborted) {
        missing.add(id);
        mix();
        console.warn('[WaitingPet] 환경음 불러오기 실패', id, e);
      }
    } finally {
      if (pending.get(id) === ctrl) pending.delete(id);
    }
  }
  return {
    set(next, hearth) {
      kind = next;
      missing.clear();
      fire = !!(next && hearth);
      wanted = new Map(scenes[next] || []);
      if (fire) wanted.set('fire', .53);
      if (next === 'storm') wanted.set('thunder', 0);
      else thunderClip = null;
      for (const [id, ctrl] of pending) if (!wanted.has(id)) { ctrl.abort(); pending.delete(id); }
      mix();
      for (const id of wanted.keys()) request(id);
    },
    tick(ahead, tune) { fallback.tick(ahead, tune); },
    thunder() {
      if (kind !== 'storm' || ac.currentTime - lastThunder < 8) return;
      lastThunder = ac.currentTime;
      if (!thunderClip) return fallback.thunder();
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = thunderClip;
      src.playbackRate.value = .94 + Math.random() * .1;
      g.gain.value = .62;
      src.connect(g).connect(out);
      src.onended = () => { src.disconnect(); g.disconnect(); };
      src.start();
    },
  };
}
