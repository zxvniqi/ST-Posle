// 기본 목록도 사용자가 순서를 바꾸거나 지울 수 있다. 기존 목록은 건드리지 않는다.
const presets = [
  { id: 'wp-original', name: '오리지널', ids: ["slow", "stroll", "sunday", "dot", "cocoa", "soda", "rain", "star"] },
  { id: 'wp-lofi', name: '로파이', ids: ["still", "again", "downtime", "lofi"] },
  { id: 'wp-piano', name: '피아노', ids: ["piano1", "drift", "bach14"] },
  { id: 'wp-classical', name: '클래식', ids: ["bach01", "bach08", "bach14", "bach20"] },
  { id: 'wp-jazz', name: '기타 재즈', ids: ["jazz1", "jazz", "jazz3"] },
  { id: 'wp-musicbox', name: '오르골', ids: ["box1", "box3", "pluto", "box5"] },
];
export function installPlaylists(settings) {
  if (settings.audioLibrary >= 1) return;
  const existing = new Set(settings.lists.map(list => list.id));
  for (const list of presets) {
    if (!existing.has(list.id)) settings.lists.push({ ...list, ids: [...list.ids] });
  }
  settings.audioLibrary = 1;
}

export const recordings = {
  sunday: { name: "늦잠 자는 일요일", file: 'music/sunday.mp3', time: 152, pulse: 83.972, at: 0.709 },
  soda: { name: "딸기 크림 소다", file: 'music/soda.mp3', time: 152, pulse: 95.982, at: 0.116 },
  still: { name: "Still Life", file: 'music/still.mp3', time: 135, pulse: 76.474, at: 0.775 },
  again: { name: "Yet Again", file: 'music/again.mp3', time: 136, pulse: 81.004, at: 0.008 },
  downtime: { name: "Down Time", file: 'music/downtime.mp3', time: 130, pulse: 87.022, at: 0.024 },
  lofi: { name: "Sleep", file: 'music/lofi.mp3', time: 198, pulse: 120.01, at: 0.047 },
  piano1: { name: "Game Travel 1", file: 'music/piano1.mp3', time: 117, pulse: 93.024, at: 0.025 },
  drift: { name: "Drifting Piano", file: 'music/drift.mp3', time: 110, pulse: 100.0, at: 0.013 },
  bach01: { name: "골드베르크 · 아리아", file: 'music/bach01.mp3', time: 300, pulse: 83.715, at: 0.621 },
  bach08: { name: "골드베르크 · 변주 7", file: 'music/bach08.mp3', time: 132, pulse: 120.407, at: 0.244 },
  bach14: { name: "골드베르크 · 변주 13", file: 'music/bach14.mp3', time: 254, pulse: 94.048, at: 0.384 },
  bach20: { name: "골드베르크 · 변주 19", file: 'music/bach20.mp3', time: 109, pulse: 145.801, at: 0.336 },
  jazz1: { name: "Busted Guitar 1", file: 'music/jazz1.mp3', time: 123, pulse: 89.997, at: 0.344 },
  jazz: { name: "Busted Guitar 2", file: 'music/jazz.mp3', time: 164, pulse: 84.998, at: 0.362 },
  jazz3: { name: "Busted Guitar 3", file: 'music/jazz3.mp3', time: 162, pulse: 79.999, at: 0.211 },
  box1: { name: "Music Box 1", file: 'music/box1.mp3', time: 78, pulse: 100.04, at: 0.025 },
  box3: { name: "Music Box 3", file: 'music/box3.mp3', time: 57, pulse: 72.066, at: 0.04 },
  box5: { name: "Music Box 5", file: 'music/box5.mp3', time: 60, pulse: 84.062, at: 0.039 },
  pluto: { name: "A Small Town on Pluto", file: 'music/pluto.mp3', time: 228, pulse: 90.007, at: 0.177 },
};
