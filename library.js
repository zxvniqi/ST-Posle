// 기본 목록도 사용자가 순서를 바꾸거나 지울 수 있다. 지운 목록은 되살리지 않는다.
// 편하게 시작해 가운데가 조금 밝고 끝은 차분하도록, 빠르기와 조성이 비슷한 곡끼리 이어 둔 순서다.
const presets = [
  { id: 'wp-original', name: '오리지널', ids: ["sunday", "cocoa", "soda", "stroll", "slow", "dot", "rain", "star"] },
  { id: 'wp-lofi', name: '로파이', ids: ["coffee", "reminders", "ease", "tranquil", "france", "shimmer", "waiting", "again", "calm", "bubbles", "ocean", "downtime", "still"] },
  { id: 'wp-piano', name: '피아노', ids: ["bicycle", "bach14", "drift", "winter", "letter", "autumn", "piano1", "secret", "annabelle", "breeze", "guessing"] },
  { id: 'wp-classical', name: '클래식', ids: ["bach01", "bach14", "noct92", "waltz691", "waltz692", "bach08", "waltz642", "bach20", "waltzam", "raindrop", "bach32"] },
  { id: 'wp-jazz', name: '기타 재즈', ids: ["jazz1", "happy", "busted", "just", "broke", "come", "jazz3", "cool", "jazz", "once", "jazz4"] },
  { id: 'wp-musicbox', name: '오르골', ids: ["box1", "smb8", "smb16", "smb17", "smb5", "smb1", "smb15", "smb9", "smb7", "pluto", "box5", "box3"] },
];
/** 첫 판의 목록. 사용자가 손대지 않은 목록인지 가릴 때만 쓴다. */
const first = {
  'wp-original': ["slow", "stroll", "sunday", "dot", "cocoa", "soda", "rain", "star"],
  'wp-lofi': ["still", "again", "downtime", "lofi"],
  'wp-piano': ["piano1", "drift", "bach14"],
  'wp-classical': ["bach01", "bach08", "bach14", "bach20"],
  'wp-jazz': ["jazz1", "jazz", "jazz3"],
  'wp-musicbox': ["box1", "box3", "pluto", "box5"],
};
export function installPlaylists(settings) {
  const had = settings.audioLibrary || 0;
  if (had >= 3) return;
  if (had < 2) for (const list of presets) {
    const mine = settings.lists.find(l => l.id === list.id);
    if (!mine) { if (!had) settings.lists.push({ ...list, ids: [...list.ids] }); continue; }
    // 그대로 둔 목록은 새 순서로 바꾸고, 직접 고친 목록은 고친 대로 두고 새 곡만 뒤에 붙인다
    const untouched = mine.ids.join() === first[list.id].join();
    mine.ids = untouched ? [...list.ids] : [...mine.ids, ...list.ids.filter(id => !first[list.id].includes(id) && !mine.ids.includes(id))];
  }
  // 뺀 곡(Sleep)은 직접 만든 목록에서도 지운다
  for (const list of settings.lists) list.ids = list.ids.filter(id => id !== 'lofi');
  settings.audioLibrary = 3;
}

export const recordings = {
  sunday: { name: "늦잠 자는 일요일", file: 'music/sunday.mp3', time: 152, pulse: 83.972, at: 0.709 },
  soda: { name: "딸기 크림 소다", file: 'music/soda.mp3', time: 152, pulse: 95.982, at: 0.116 },
  coffee: { name: "Morning Coffee", file: 'music/coffee.mp3', time: 192, pulse: 85.001, at: 0.009 },
  reminders: { name: "Reminders", file: 'music/reminders.mp3', time: 144, pulse: 83.001, at: 0.009 },
  ease: { name: "Ease into Night", file: 'music/ease.mp3', time: 152, pulse: 79.001, at: 0.023 },
  tranquil: { name: "Tranquil Mindscape", file: 'music/tranquil.mp3', time: 153, pulse: 71.021, at: 0.04 },
  france: { name: "One Night In France", file: 'music/france.mp3', time: 195, pulse: 84.982, at: 0.009 },
  shimmer: { name: "Shimmer", file: 'music/shimmer.mp3', time: 179, pulse: 85.014, at: 0.009 },
  waiting: { name: "Waiting Around", file: 'music/waiting.mp3', time: 151, pulse: 95.01, at: 0.038 },
  again: { name: "Yet Again", file: 'music/again.mp3', time: 136, pulse: 81.004, at: 0.008 },
  calm: { name: "Calm Currents", file: 'music/calm.mp3', time: 148, pulse: 78.001, at: 0.392 },
  bubbles: { name: "Bubbles", file: 'music/bubbles.mp3', time: 148, pulse: 65.001, at: 0.022 },
  ocean: { name: "Ocean Breeze", file: 'music/ocean.mp3', time: 197, pulse: 85.003, at: 0.024 },
  downtime: { name: "Down Time", file: 'music/downtime.mp3', time: 130, pulse: 87.022, at: 0.024 },
  still: { name: "Still Life", file: 'music/still.mp3', time: 135, pulse: 76.474, at: 0.775 },
  bicycle: { name: "Rusty Bicycle", file: 'music/bicycle.mp3', time: 123, pulse: 120.029, at: 0.182 },
  bach14: { name: "골드베르크 · 변주 13", file: 'music/bach14.mp3', time: 254, pulse: 94.048, at: 0.384 },
  drift: { name: "Drifting Piano", file: 'music/drift.mp3', time: 110, pulse: 100.0, at: 0.013 },
  winter: { name: "Winter Rain", file: 'music/winter.mp3', time: 160, pulse: 119.839, at: 0.381 },
  letter: { name: "Poetic Love Letter", file: 'music/letter.mp3', time: 166, pulse: 116.005, at: 0.252 },
  autumn: { name: "Autumn Wind", file: 'music/autumn.mp3', time: 128, pulse: 113.32, at: 0.004 },
  piano1: { name: "Game Travel 1", file: 'music/piano1.mp3', time: 117, pulse: 93.024, at: 0.025 },
  secret: { name: "A Secret Comes Out", file: 'music/secret.mp3', time: 110, pulse: 86.628, at: 0.37 },
  annabelle: { name: "Annabelle's Theme", file: 'music/annabelle.mp3', time: 115, pulse: 105.258, at: 0.263 },
  breeze: { name: "On A Breeze", file: 'music/breeze.mp3', time: 111, pulse: 99.07, at: 0.34 },
  guessing: { name: "Guessing Game", file: 'music/guessing.mp3', time: 159, pulse: 94.398, at: 0.237 },
  jazz1: { name: "Busted Guitar 1", file: 'music/jazz1.mp3', time: 123, pulse: 89.997, at: 0.344 },
  happy: { name: "Poor, But Happy", file: 'music/happy.mp3', time: 128, pulse: 90.001, at: 0.663 },
  busted: { name: "Busted Jazz", file: 'music/busted.mp3', time: 149, pulse: 90.001, at: 0.011 },
  just: { name: "Just You and Me", file: 'music/just.mp3', time: 99, pulse: 79.965, at: 0.383 },
  broke: { name: "So Broke", file: 'music/broke.mp3', time: 221, pulse: 80.004, at: 0.008 },
  come: { name: "Come Again", file: 'music/come.mp3', time: 181, pulse: 79.994, at: 0.727 },
  jazz3: { name: "Busted Guitar 3", file: 'music/jazz3.mp3', time: 162, pulse: 79.999, at: 0.211 },
  cool: { name: "Keeping Cool", file: 'music/cool.mp3', time: 152, pulse: 85.004, at: 0.156 },
  jazz: { name: "Busted Guitar 2", file: 'music/jazz.mp3', time: 164, pulse: 84.998, at: 0.362 },
  once: { name: "Once in a While", file: 'music/once.mp3', time: 107, pulse: 95.975, at: 0.051 },
  jazz4: { name: "Busted Guitar 4", file: 'music/jazz4.mp3', time: 256, pulse: 80.006, at: 0.039 },
  box1: { name: "Music Box 1", file: 'music/box1.mp3', time: 78, pulse: 100.04, at: 0.025 },
  smb8: { name: "Simple Music Box 8", file: 'music/smb8.mp3', time: 69, pulse: 85.959, at: 0.678 },
  smb16: { name: "Simple Music Box 16", file: 'music/smb16.mp3', time: 76, pulse: 92.05, at: 0.337 },
  smb17: { name: "Simple Music Box 17", file: 'music/smb17.mp3', time: 78, pulse: 100.033, at: 0.013 },
  smb5: { name: "Simple Music Box 5", file: 'music/smb5.mp3', time: 88, pulse: 100.961, at: 0.582 },
  smb1: { name: "Simple Music Box 1", file: 'music/smb1.mp3', time: 124, pulse: 93.982, at: 0.623 },
  smb15: { name: "Simple Music Box 15", file: 'music/smb15.mp3', time: 101, pulse: 116.015, at: 0.263 },
  smb9: { name: "Simple Music Box 9", file: 'music/smb9.mp3', time: 221, pulse: 114.014, at: 0.015 },
  smb7: { name: "Simple Music Box 7", file: 'music/smb7.mp3', time: 77, pulse: 113.966, at: 0.519 },
  pluto: { name: "A Small Town on Pluto", file: 'music/pluto.mp3', time: 228, pulse: 90.007, at: 0.177 },
  box5: { name: "Music Box 5", file: 'music/box5.mp3', time: 60, pulse: 84.062, at: 0.039 },
  box3: { name: "Music Box 3", file: 'music/box3.mp3', time: 57, pulse: 72.066, at: 0.04 },
  bach01: { name: "골드베르크 · 아리아", file: 'music/bach01.mp3', time: 300, pulse: 83.715, at: 0.621 },
  noct92: { name: "쇼팽 · 녹턴 9-2", file: 'music/noct92.mp3', time: 269, pulse: 114.493, at: 0.321 },
  waltz691: { name: "쇼팽 · 왈츠 69-1", file: 'music/waltz691.mp3', time: 248, pulse: 141.851, at: 0.203 },
  waltz692: { name: "쇼팽 · 왈츠 69-2", file: 'music/waltz692.mp3', time: 216, pulse: 157.98, at: 0.122 },
  bach08: { name: "골드베르크 · 변주 7", file: 'music/bach08.mp3', time: 132, pulse: 120.407, at: 0.244 },
  waltz642: { name: "쇼팽 · 왈츠 64-2", file: 'music/waltz642.mp3', time: 229, pulse: 115.707, at: 0.48 },
  bach20: { name: "골드베르크 · 변주 18", file: 'music/bach20.mp3', time: 109, pulse: 145.801, at: 0.336 },
  waltzam: { name: "쇼팽 · 왈츠 가단조", file: 'music/waltzam.mp3', time: 129, pulse: 126.794, at: 0.105 },
  raindrop: { name: "쇼팽 · 빗방울 전주곡", file: 'music/raindrop.mp3', time: 293, pulse: 78.931, at: 0.182 },
  bach32: { name: "골드베르크 · 마지막 아리아", file: 'music/bach32.mp3', time: 169, pulse: 73.859, at: 0.412 },
};
