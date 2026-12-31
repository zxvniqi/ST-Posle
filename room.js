/* 펫이 사는 방: 그림, 움직임, 창.
   실리태번과 만나는 일(저장, 답변 감지, 편지 고르기)은 index.js가 Hook으로 넘겨준다.
   화면은 섀도 DOM 안에 있어서 테마 CSS와 서로 영향을 주지 않는다. */
import { CITIES, SKY, weather, refresh } from './weather.js';
import { SONGS, atEnd, Listen, sound, skip, jump, seek, onward, progress, tempo, beatNow, playing, thunder } from './sound.js';
import { PICKS } from './field.js';
import { NOTES } from './notes.js';
const css = await (await fetch(new URL('./room.css', import.meta.url))).text();
const DEN = `<div class="den gone" id="den"><div>
  <canvas class="room" id="room" aria-label="펫의 방"></canvas>
  <div class="say" id="say" role="status"></div>
  <div id="naming" hidden><input id="call" maxlength="10" autocomplete="off" placeholder="이름을 지어 주세요" aria-label="펫 이름"><button id="ok">완료</button></div>
  <button id="peek" hidden><span id="mark"></span>답변 보기</button>
  <div class="shelf" id="shelf">
    <button class="who" id="who" title="도감과 가게 열기"><span class="top"><span id="name"></span><span id="flu" hidden></span></span><div class="pips" id="pips"></div></button>
    <div class="acts">
      <button data-act="pat" title="쓰다듬기" aria-label="쓰다듬기"></button>
      <button data-act="snack" title="간식 주기" aria-label="간식 주기"></button>
      <button data-act="ball" title="놀기" aria-label="놀기"></button>
    </div>
    <div class="tray" id="tray"></div>
  </div>
  <div class="paper" id="record" hidden></div>
  <div class="paper" id="paper" hidden><p></p><small></small><div><button data-do="keep">간직하기</button><button data-do="fold">그냥 접기</button></div></div>
</div></div>`;
/** 플레이리스트 아이콘 */
const LIST = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h15M4 11.5h8M4 17h6"/><path d="M17.5 17.5v-7l3.5 1.2"/><circle cx="15.6" cy="17.6" r="1.9"/></svg>';
const WIN = `<div class="veil" id="veil" hidden></div>
<section class="win" id="win" role="dialog" aria-label="펫" hidden>
  <div class="head" id="head"><button data-tab="dex">도감</button><button data-tab="shop">가게</button><button data-tab="closet">옷장</button><button data-tab="box">편지함</button><span class="coins" id="coins"></span><button class="x list-tab" data-tab="songs" title="플레이리스트" aria-label="플레이리스트">${LIST}</button><button class="x gear" data-tab="set" title="설정" aria-label="설정"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-2.9-1.08l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.09 14H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.18-2.8l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9.9 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.8 1.18l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.91 10H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button><button class="x" data-tab="" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>
  <div class="body" id="body"></div>
</section>`;
/** 방이 닫힌 뒤에도 음악을 들을 때 화면에 뜨는 재생기 */
const MINI = `<div class="mini" id="mini" role="group" aria-label="음악 재생" hidden>
  <canvas id="dancer" width="64" height="44"></canvas><div id="grab" role="button" aria-label="재생바 접기와 펼치기"></div>
  <div class="deck"><div class="song"><button id="title" title="곡 보기"></button><button id="pick" title="플레이리스트 고르기" aria-label="플레이리스트 고르기">${LIST}</button><button id="off" title="음악 끄기" aria-label="음악 끄기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>
  <input id="seek" type="range" min="0" max="1000" value="0" aria-label="재생 위치"><div class="keys" id="keys"></div></div>
  <div class="lists" id="lists" hidden></div>
</div>`;
function shell(className, html) {
  const host = document.createElement('div'); host.className = className;
  host.attachShadow({ mode: 'open' }).innerHTML = `<style>${css}</style>${html}`;
  // 방 안에서 누르고 쓰는 것이 채팅의 단축키나 넘기기로 번지지 않게 한다
  for (const type of ['click', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'keydown', 'keyup', 'keypress']) host.addEventListener(type, e => { if (e.key !== 'Escape') e.stopPropagation(); }, { passive: true });
  return host;
}
/** 채팅 안에 붙는 방과, 따로 여는 창 */
export const denHost = shell('waitingpet_den', DEN), winHost = shell('waitingpet_win', WIN), miniHost = shell('waitingpet_mini', MINI);
const $ = q => denHost.shadowRoot.querySelector(q) ?? winHost.shadowRoot.querySelector(q) ?? miniHost.shadowRoot.querySelector(q);

/* ---------- 전환 ----------
   나타나고 바뀌고 사라질 때의 짧은 움직임. 기기에서 움직임 줄이기를 켜 두면 바로 바뀐다. */
const calm = matchMedia('(prefers-reduced-motion: reduce)'), leaving = new Map();
/** 방금 나타난 것을 from 모습에서 제 모습으로 옮긴다. */
function enter(node, from, ms = 200) { stay(node); if (!calm.matches) node.animate([from, {}], { duration: ms, easing: 'cubic-bezier(.2, .8, .3, 1)' }); }
/** to 모습으로 사라지게 한 뒤 done을 부른다. 사라지는 동안에는 눌리지 않는다. */
function leave(node, to, ms, done) {
  stay(node); if (calm.matches) return done();
  node.inert = true; const anim = node.animate([{}, to], { duration: ms, easing: 'ease-in', fill: 'forwards' });
  leaving.set(node, { anim, timer: setTimeout(() => { done(); stay(node); }, ms) });
}
/** 사라지던 것을 멈추고 제 모습으로 돌린다. */
function stay(node) { const now = leaving.get(node); if (!now) return; clearTimeout(now.timer); now.anim.cancel(); node.inert = false; leaving.delete(node); }

/* ---------- 상태 ---------- */
/** index.js가 채워 넣는다. */
export const Hook = { flush() {}, letter: () => null, record: () => ({}), together: () => null, myName: () => '', chatNow: () => '', visit() {}, release() {}, part() {}, gone() {}, chatOpen: () => false, colors: () => ({}), ask: () => true, option: () => true, addSongs: async () => {}, dropSong: async () => {}, setCover: async () => {} };
/** 아직 펫이 없는 채팅에서 쓰는 빈 자리 */
const NOBODY = () => ({ id: '고양이/cheese', stage: 0, grown: 0, secret: true, crack: 0, name: '', wear: ['', '', '', '', ''], crave: '', coins: 0, food: {}, flu: 0, water: 0 });
/** 새 채팅에서 가지고 시작하는 코인과 간식 */
export const purse = () => ({ coins: 10, food: Object.fromEntries(Object.keys(FOODS).map(f => [f, 1])) });
/** P: 이 채팅의 펫과 코인, 간식. B: 모든 채팅이 같이 쓰는 가구, 도감, 편지함 */
let P = NOBODY(), B = { own: [], use: {}, dex: {}, box: [] };
export function bind(pet, bag) { P = pet ?? NOBODY(); B = bag ?? B; look = trying = null; }
/** 화면에서 고르는 것과 펫의 상태를 한 이름으로 쓴다. */
const S = { win: '', hour: 'auto', season: 'auto', slot: '머리', shelf: 'food', test: false, miss: false };
for (const k of ['id', 'stage', 'grown', 'secret', 'crack']) Object.defineProperty(S, k, { get: () => P[k], set: v => { P[k] = v; } });
const BAG = {
  get coins() { return P.coins; }, set coins(n) { P.coins = n; },
  get food() { return P.food; },
  get use() { return B.use; }, set use(v) { B.use = v; },
  own: { has: k => B.own.includes(k), add: k => { B.own.includes(k) || B.own.push(k); } },
};
/** 도감 한 칸. 좋아하는 간식은 마지막으로 알아낸 것을 적어 둔다. */
const EMPTY = Object.freeze({ met: 0, stamps: Object.freeze([]), love: '', hate: '' });
function DEX(id, make) {
  const e = B.dex[id] ?? (make ? (B.dex[id] = { met: 0, stamps: [], love: '', hate: '' }) : EMPTY);
  return make ? e : { ...e, knowLove: !!e.love, knowHate: !!e.hate };
}
/** 이 채팅의 펫. 취향은 채팅마다 다르고, 도장과 만난 횟수는 도감에 쌓인다. */
const MINE = {
  get love() { return P.love; }, get hate() { return P.hate; }, get crave() { return P.crave; },
  get knowLove() { return !!P.knowLove; }, set knowLove(v) { P.knowLove = v; DEX(P.id, true).love = P.love; },
  get knowHate() { return !!P.knowHate; }, set knowHate(v) { P.knowHate = v; DEX(P.id, true).hate = P.hate; },
  get met() { return DEX(P.id).met; }, set met(n) { DEX(P.id, true).met = n; },
  get stamps() { return DEX(P.id, true).stamps; },
};
const me = () => MINE;
/** 다음에 조를 때까지 받을 답변 수. 5개에서 10개 사이 아무 때나. */
function term() { return 5 + Math.floor(Math.random() * 6); }

const PIPS = 5;
/** 하트 다섯 칸을 채우는 데 드는 답변 수: 알, 아기 */
const NEED = [3, 30];
/** 다 자란 뒤에는 답변 하나, 쓰다듬기 한 번에 하트 8분의 1칸 */
const SLOW = 1 / 8;
const full = () => S.grown > PIPS - .001;

const ROOM = { 고양이: 'cat', 강아지: 'dragon', 토끼: 'rabbit', 햄스터: 'cat', '곰, 여우, 돼지': 'shroom', 새: 'slime', 판타지: 'ghost', 창작: 'rabbit' };
/** 드물게 나오는 펫 */
const RARE = ['판타지/unicorn', '판타지/gumiho', '판타지/wisp', '창작/alien', '창작/can'];

/* ---------- pixels ---------- */
const cv = $('#room'), g = cv.getContext('2d');
let W = 150;
const H = 84, FLOOR = 53, FEET = 73;
let c = g;
const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
function grid(rows, x, y, pal) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = pal[row[i]]; col && px(Math.round(x) + i, Math.round(y) + j, 1, 1, col); } });
}
const HEART = ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'];
const ICONS = {
  pat: { rows: ['..KKK...KKK..', '.KRRRK.KRRRK.', 'KRWWRRKRRRRRK', 'KRWRRRRRRRRRK', 'KRRRRRRRRRRRK', 'KRRRRRRRRRRDK', '.KRRRRRRRRDK.', '..KRRRRRRDK..', '...KRRRRDK...', '....KRRDK....', '.....KDK.....', '......K......'], pal: { K: '#7b3040', R: '#f07f8f', W: '#ffe3e4', D: '#d75f74' } },
  ball: { rows: ['....KKKKK....', '..KKYYYWWKK..', '.KYYYYYWWWBK.', '.KRYYYYWWBBK.', 'KRRRYYYWBBBBK', 'KRRRRYYBBBBBK', 'KRRRRRWBBBBBK', 'KWWWWWYYWWWWK', 'KWWWWYYYYWWWK', '.KWWYYYYYYWK.', '.KWYYYYYYYYK.', '..KKYYYYYKK..', '....KKKKK....'], pal: { K: '#4f4658', R: '#ef7b6d', Y: '#f7cf6a', B: '#6fa9d8', W: '#fff8ea' } },
  fish: { rows: ['.............', '....KKKKK..KK', '..KKBBBBBKKBK', '.KBBBBBBBBBBK', 'KBEBBLBLBBBBK', 'KBBBBBLBBBBBK', '.KWWWWWWWWBBK', '..KKWWWWWKKBK', '....KKKKK..KK'], pal: { K: '#3f566f', B: '#86b6d6', L: '#6798bd', W: '#dcecf3', E: '#26323f' } },
  berry: { rows: ['.....KKK.....', '...KKGGGKK...', '..KGGGLGGGK..', '.KRKGKKGKRRK.', 'KRRRKRRKRRRRK', 'KRWRRRRRWRRRK', 'KRRRRWRRRRRDK', '.KRRRRRRRRDK.', '.KRRWRRRWRDK.', '..KRRRRRRDK..', '...KRRWRDK...', '....KKDKK....', '......K......'], pal: { K: '#74303c', R: '#ec6a72', D: '#cb4a5c', W: '#ffe9b5', G: '#7dba6a', L: '#a6d989' } },
  cookie: { rows: ['....KKKKK....', '..KKCCCCCKK..', '.KCCLCCCDCCK.', '.KCDCCCCCCCK.', 'KCCCCCDDCCCSK', 'KCLCCCDDCCCSK', 'KCCCCCCCCDCSK', 'KCCDDCCCCCCSK', 'KCCDDCCCDCCSK', '.KCCCCCCCCSK.', '.KCCCDCCCSSK.', '..KKCSSSSKK..', '....KKKKK....'], pal: { K: '#6e4a30', C: '#e2b277', L: '#f3d3a2', S: '#c89259', D: '#6e4a30' } },
};
Object.assign(ICONS, {
  carrot: { rows: ['.........G.G.', '......G.GGG..', '.......GGGGG.', '.....KKKGGG..', '....KOOOKG...', '...KOOOOOK...', '..KOOWOOOK...', '..KOWOOOK....', '.KOOODOK.....', '.KOOOOK......', 'KODOOK.......', 'KOOKK........', '.KK..........'], pal: { K: '#8a4a26', O: '#f39a4c', W: '#ffc98c', D: '#d97a32', G: '#7dba6a' } },
  pepper: { rows: ['.........KK..', '........KGK..', '.....KKKGGK..', '....KRGGGGK..', '...KRRRGGRK..', '..KRWRRRRRK..', '..KRWRRRRDK..', '..KRRRRRDK...', '.KRRRRRDK....', '.KRRRDKK.....', 'KRRDKK.......', 'KDKK.........', '.K...........'], pal: { K: '#6d2a2a', R: '#e4504a', W: '#ffb0a0', D: '#bd3a3e', G: '#6fae5e' } },
  milk: { rows: ['...KKKKKKK...', '...KBBBBBK...', '...KKKKKKK...', '..KWWWWWLLK..', '.KWWWWWLLLLK.', '.KKKKKKKKKKK.', '.KWWWWWWLLLK.', '.KWBBBWWLLLK.', '.KWBBBWWLLLK.', '.KWWWWWWLLLK.', '.KBBBBBBDDDK.', '.KBBBBBBDDDK.', '.KKKKKKKKKKK.'], pal: { K: '#4d5f78', W: '#ffffff', L: '#dbe6ef', B: '#7fb4dc', D: '#5f97c2' } },
  coin: { rows: ['..KKKKK..', '.KYYYYYK.', 'KYWYYYYDK', 'KYWYDYYDK', 'KYYYDYYDK', 'KYYYDYYDK', 'KYYYYYYDK', '.KDDDDDK.', '..KKKKK..'], pal: { K: '#8a5a1e', Y: '#f8cd55', W: '#fff4c4', D: '#d99a2f' } },
  letter: { rows: ['.KKKKKKKKKKKKK.', 'KFFFFFFFFFFFFFK', 'KSFFFFFFFFFFFSK', 'KWSSFFFFFFFSSWK', 'KWWWSSFFFSSWWWK', 'KWWWWWLRRWWWWWK', 'KWWWWWRRRWWWWWK', 'KWWWWWRRDWWWWWK', 'KWWWWWWWWWWWWWK', 'KPPPPPPPPPPPPPK', '.KKKKKKKKKKKKK.'], pal: { K: '#d3a0a4', F: '#ffffff', W: '#fff3ee', S: '#edc9c6', P: '#fae0dc', R: '#d9667d', L: '#f2a3b1', D: '#b94c64' } },
  seal: { rows: ['..RRR..', '.RLLRR.', 'RLRRRRR', 'RLRRRDR', 'RRRRRDD', '.RRDDD.', '..DDD..'], pal: { R: '#d9667d', L: '#f4adb9', D: '#bd4f67' } },
  present: { rows: ['....KKK.......KKK....', '...KRRRK.....KRRRK...', '...KRDRRK.K.KRRDRK...', '....KRRRRKRKRRRRK....', '.....KKKRRRRRKKK.....', '.KKKKKKKKRRRKKKKKKKK.', 'KPPPPPPPPRRRPPPPPPPPK', 'KPPPPPPPPRDRPPPPPPPQK', 'KQQQQQQQQRDRQQQQQQQQK', '.KKKKKKKKRDRKKKKKKKK.', '.KCCCCCCCRRRCCCCCCSK.', '.KCPCCCPCRRRCPCCCPSK.', '.KCCCCCCCRRRCCCCCCSK.', '.KCCCPCCCRRRCCCPCCSK.', '.KCCCCCCCRDRCCCCCCSK.', '.KCPCCCPCRDRCPCCCPSK.', '.KSSSSSSSDDDSSSSSSSK.', '..KKKKKKKKKKKKKKKKK..'], pal: { K: '#d093a0', R: '#f28da3', D: '#dc7089', P: '#ffd0da', Q: '#f8b9c7', C: '#fffaf4', S: '#f4e2dc' } },
  plant: { rows: ['.....GG......', '..GG.GGG.....', '.GGGGGLG.GG..', '..GLGGLGGGGG.', '...GGGGGLGG..', '.GG.GGGGLG...', 'GGGGGGLGG.GG.', '.GGGLGLGGGGG.', '....GGGGG....', '..KKKKKKKKK..', '..KOOOOODDK..', '...KOOODDK...', '...KKKKKKK...'], pal: { K: '#7a4a34', O: '#dd8f66', D: '#c27450', G: '#6fae6c', L: '#a0d692' } },
  bear: { rows: ['..KK.....KK..', '.KBBKKKKKBBK.', '.KBBBBBBBBBK.', '..KBEBBBEBK..', '..KBBLLLBBK..', '..KBBLELBBK..', '...KBBLBBK...', '..KBRRRRRBK..', '.KBBBLLLBBBK.', '.KBKBLLLBKBK.', '..KKBBBBBKK..', '.KLLBKKKBLLK.', '..KKK...KKK..'], pal: { K: '#6e4a30', B: '#c99562', L: '#f1d9b4', E: '#3d2c2c', R: '#e2566b' } },
});
const FOODS = { fish: ['생선', 4], berry: ['딸기', 3], cookie: ['쿠키', 2], carrot: ['당근', 2], pepper: ['고추', 3], milk: ['우유', 3] };
/* ---------- 모든 채팅이 같이 쓰는 것 ---------- */
const BARE = { wall: '', floor: '', curtain: '', rug: '', hang: '', top: '', lamp: '', bed: '', music: '', prop: [] };
const pick1 = a => a[Math.floor(Math.random() * a.length)];

/* ---------- the room ---------- */
const ROOMS = {
  cat: { wall: '#f4dfc3', line: '#eed3b1', board: '#fff6e8', floor: '#d3a274', seam: '#c18f61', rug: '#7fa89a', rug2: '#a9c9bb', cloth: '#e58f72', cloth2: '#cf775c' },
  slime: { wall: '#d6ebe2', line: '#c6e1d6', board: '#f7fffb', floor: '#c9ad8c', seam: '#b69a78', rug: '#f0b98d', rug2: '#fad9ba', cloth: '#6fb3c0', cloth2: '#589aa8' },
  ghost: { wall: '#ddd5ec', line: '#d0c6e3', board: '#faf7ff', floor: '#a99aae', seam: '#96879c', rug: '#8d83b8', rug2: '#b5acd8', cloth: '#d99ab5', cloth2: '#c1809d' },
  rabbit: { wall: '#f8dfe0', line: '#f3d2d4', board: '#fff7f5', floor: '#d8b08c', seam: '#c49a75', rug: '#9fc48e', rug2: '#c6dfb5', cloth: '#f0b26a', cloth2: '#d99a52' },
  dragon: { wall: '#e3e2c9', line: '#d9d7b8', board: '#fbfaec', floor: '#b88e6e', seam: '#a37a5b', rug: '#cf7460', rug2: '#eba58c', cloth: '#6f9c86', cloth2: '#5a8571' },
  shroom: { wall: '#d5e0cc', line: '#c8d6bd', board: '#f6faee', floor: '#a98766', seam: '#957454', rug: '#c9a86a', rug2: '#e6cd97', cloth: '#c97b6d', cloth2: '#b06558' },
  egg: { wall: '#efe4d6', line: '#e8d9c7', board: '#fffaf2', floor: '#c9a385', seam: '#b68f71', rug: '#c7a9b5', rug2: '#e2ccd3', cloth: '#e0a3ae', cloth2: '#cc8997' },
};
/** 알일 때는 방 색으로 정체가 드러나지 않게 따로 둔다. */
const roomOf = () => ROOMS[S.stage && !(hatch && !hatch.shown) ? ROOM[groupOf()] : 'egg'];
/* ---------- 바깥 날씨: 기기의 실제 날짜와 시각을 따른다 ---------- */
const mixc = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const seasonOf = d => ['winter', 'spring', 'summer', 'autumn'][Math.floor(((d.getMonth() + 1) % 12) / 3)];
/** 그날 해가 뜨고 지는 시각(분). 서울 기준. */
function sunOf(d) {
  const n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12) - new Date(d.getFullYear(), 0, 0, 12)) / 864e5), R = Math.PI / 180, B = 2 * Math.PI * (n - 81) / 364;
  const dec = -23.44 * R * Math.cos(2 * Math.PI * (n + 10) / 365), lat = 37.57 * R, ha = Math.acos((Math.sin(-.833 * R) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec))) / R * 4;
  const noon = 752 - (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)); return { rise: noon - ha, set: noon + ha };
}
const LIGHT = { night: ['#1f2a5c', '#46508e', 1, 0], dawn: ['#a9b8ee', '#ffc6b4', .1, .35], day: ['#93cff2', '#d6eefb', 0, 0], dusk: ['#b48fd6', '#ffa67c', .2, .9] };
const LAND = {
  spring: { sky: ['#a5d8f4', '#e6f4fb'], far: '#b5dca8', near: '#8fcb8a', leaf: '#ffb3cd', leaf2: '#ffd9e6', trunk: '#a47a62' },
  summer: { sky: ['#74c3f0', '#c6ebfb'], far: '#7fc98c', near: '#55b06c', leaf: '#4aa862', leaf2: '#7ccf83', trunk: '#8a6248' },
  autumn: { sky: ['#9fcbe9', '#f2ecdc'], far: '#e3b96a', near: '#cf9550', leaf: '#ea7f45', leaf2: '#ffb65c', trunk: '#8a5a42' },
  winter: { sky: ['#b3cfe6', '#e6eef6'], far: '#dbe7f2', near: '#f6faff', leaf: '#f6faff', leaf2: '#ffffff', trunk: '#8d7468' },
};
let ENV = null, envAt = '', bolt = -9, nextBolt = 0;
/** 지금 바깥 모습. 조작부에서 고른 시간과 계절이 있으면 그걸 쓴다. */
function env() {
  const now = new Date(), key = [Math.floor(now / 1000), S.hour, S.season].join(); if (key === envAt) return ENV; envAt = key;
  // 실제 날씨를 켜면 고른 도시의 시각과 해 뜨고 지는 때를 따른다
  const w = S.hour === 'auto' && Hook.option('weather') ? weather(Hook.option('place')) : null, d = w ? new Date(+now + (w.shift + now.getTimezoneOffset() * 60) * 1000) : now;
  const season = S.season === 'auto' ? seasonOf(w?.south ? new Date(+d + 182 * 864e5) : d) : S.season;
  const sun = w ? { rise: w.rise, set: w.set } : sunOf(S.season === 'auto' || season === seasonOf(d) ? d : new Date(d.getFullYear(), { spring: 3, summer: 6, autumn: 9, winter: 0 }[season], 18));
  const m = { auto: d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60, dawn: sun.rise, day: 780, dusk: sun.set, night: 1380 }[S.hour];
  const keys = [[sun.rise - 60, 'night'], [sun.rise, 'dawn'], [sun.rise + 70, 'day'], [sun.set - 80, 'day'], [sun.set, 'dusk'], [sun.set + 60, 'night']];
  // 첫 칸보다 이르거나 마지막 칸보다 늦으면 한밤이다
  const i = keys.findIndex(k => m < k[0]), a = keys[i > 0 ? i - 1 : 0], b = i > 0 ? keys[i] : a, k = i > 0 ? (m - a[0]) / (b[0] - a[0]) : 0;
  const land = LAND[season], [p, q] = [a, b].map(([, n]) => (n === 'day' ? [...land.sky, 0, 0] : LIGHT[n]));
  const [cover, gloom] = w ? { cloud: [.55, .1], fog: [.7, .12], snow: [.6, .1], rain: [.7, .18 + w.much * .03], storm: [.85, .38] }[w.kind] ?? [0, 0] : [0, 0];
  const night = p[2] + (q[2] - p[2]) * k, dark = Math.max(night, gloom), warm = (p[3] + (q[3] - p[3]) * k) * (1 - cover);
  const veil = (col, day, eve) => mixc(col, mixc(day, eve, night), cover);
  // 달 모양은 음력 날짜를 따라 차고 기운다
  const moon = ((((now - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) / 29.530588) % 1 + 1) % 1;
  const damp = ['rain', 'storm'].includes(w?.kind) ? .22 * (1 - night) : 0, tone = col => mixc(mixc(mixc(col, '#ff9f78', warm * .28), '#27305c', dark * .62), '#6d84a0', damp);
  return (ENV = { w, cover, night, season, sun, m, top: veil(mixc(p[0], q[0], k), { storm: '#5f6b84', rain: '#8296b0' }[w?.kind] ?? '#a3b1c4', '#242a49'), low: veil(mixc(p[1], q[1], k), { storm: '#98a4b6', rain: '#b7c5d4' }[w?.kind] ?? '#d3dae2', '#3b4165'), dark, warm, moon, land: Object.fromEntries(Object.entries(land).filter(([n]) => n !== 'sky').map(([n, col]) => [n, tone(col)])), tone });
}
const disc = (x, y, r, col) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r + .8 - j * j)); px(x - w, y + j, w * 2 + 1, 1, col); } };
/** 비나 눈을 흩뿌린 긴 두루마리. 가까운 것끼리 늘 거리를 두어서 뭉치거나 줄을 서지 않는다. 창 여섯 개 길이라 되풀이가 눈에 띄지 않는다. */
const SCROLLS = new Map();
function scroll(n, w, h) {
  const key = `${n},${w},${h}`, long = h * 6; if (SCROLLS.has(key)) return SCROLLS.get(key);
  const list = [], gap = (a, b, size) => { const d = Math.abs(a - b); return Math.min(d, size - d); };
  while (list.length < n * 6) {
    let best, far = -1;
    for (let k = 0; k < 24; k++) { const x = Math.random() * w, y = Math.random() * long; let near = Infinity; for (const p of list) near = Math.min(near, gap(x, p[0], w) ** 2 + gap(y, p[1], long) ** 2); if (near > far) { far = near; best = [x, y]; } }
    list.push(best);
  }
  SCROLLS.set(key, list); return list;
}
/** 지금 창에 보이는 것들의 [x, y, 번호]. 모두 같은 빠르기로 내려와야 사이가 벌어지거나 겹치지 않는다. slide는 옆으로 밀린 거리 */
function falling(n, t, speed, w, h, slide = 0) {
  const out = []; scroll(n, w, h).forEach(([a, b], i) => { const y = (b + t * speed) % (h * 6); if (y < h) out.push([((a + slide) % w + w) % w, y, i]); }); return out;
}
/** 창밖. 왼쪽 위가 (X, Y). */
function drawOutside(X, Y, w, h, t) {
  const e = env(), l = e.land, s = e.season;
  c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip();
  for (let j = 0; j < h; j += 3) px(X, Y + j, w, 3, mixc(e.top, e.low, Math.min(1, j / 22)));
  if (e.cover > .4) { /* 구름에 가려 해도 달도 안 보인다 */ }
  else if (e.dark > .55) {
    c.globalAlpha = Math.min(1, (e.dark - .55) * 2.4);
    [[7, 4], [14, 9], [10, 15], [22, 14], [30, 17], [20, 3]].forEach(([x, y], i) => (Math.floor(t * 1.4 + i) % 5) && px(X + x, Y + y, 1, 1, '#fdf3c4'));
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { if (i * i + j * j > 18) continue; const half = Math.sqrt(18 - j * j), edge = Math.cos(e.moon * 2 * Math.PI) * half; (e.moon < .5 ? i >= edge - .3 : i <= -edge + .3) && px(X + 26 + i, Y + 7 + j, 1, 1, '#fff3c0'); }
    c.globalAlpha = 1;
  } else {
    const k = Math.max(0, Math.min(1, (e.m - e.sun.rise) / (e.sun.set - e.sun.rise))); disc(Math.round(X + 7 + k * 22), Math.round(Y + 19 - Math.sin(k * Math.PI) * 14), 3, mixc('#fff2ac', '#ffd08a', e.warm));
  }
  c.globalAlpha = 1 - e.dark * .8;
  for (const [off, y, big] of [[0, 7, s === 'summer'], [30, 14, 0]]) { const x = X - 16 + ((t * 2.2 + off) % (w + 20)), col = mixc(mixc('#ffffff', '#ffd0c0', e.warm * .8), '#b4bfcd', e.cover); px(x, y + Y, 14, 4, col); px(x + 3, y + Y - 2, 7, 2, col); if (big) { px(x + 5, y + Y - 4, 5, 2, col); px(x - 2, y + Y + 2, 18, 2, col); } }
  const sky0 = e.w?.kind; if (e.cover > .4) for (let i = 0; i < 5; i++) { const x = X - 18 + ((t * (1 + i % 2) + i * 13) % (w + 22)), y = Y + [1, 4, 0, 6, 3][i], col = mixc(i % 2 ? '#c3ccd8' : '#adb8c7', '#5b6382', Math.max({ storm: .6, rain: .25 }[sky0] ?? 0, e.night * .6)); px(x, y, 17, 4, col); px(x + 3, y - 2, 10, 2, col); px(x + 2, y + 4, 12, 1, col); }
  c.globalAlpha = 1;
  for (let i = 0; i < w; i++) { const y = Math.round(23 - Math.sin((i + 4) / 11) * 2); px(X + i, Y + y, 1, h - y, l.far); const z = Math.round(26 - Math.sin((i + 15) / 9) * 1.2); px(X + i, Y + z, 1, h - z, l.near); }
  // 나무
  const tx = X + 26, ty = Y + 13;
  px(tx, ty + 4, 2, 10, l.trunk);
  if (s === 'winter') { [[-1, 5], [-2, 4], [-3, 3], [2, 3], [3, 2], [4, 1], [0, 1], [0, 2], [0, 3], [-1, 0], [1, -1]].forEach(([a, b]) => px(tx + a, ty + b, 1, 1, l.trunk)); [[-4, 2, 2], [3, 0, 3], [-2, -1, 2], [1, -2, 2]].forEach(([a, b, n]) => px(tx + a, ty + b, n, 1, l.leaf2)); }
  else { disc(tx, ty, 5, l.leaf); disc(tx - 4, ty + 2, 3, l.leaf); disc(tx + 4, ty + 2, 3, l.leaf); disc(tx - 1, ty - 2, 2, l.leaf2); px(tx + 3, ty + 1, 2, 1, l.leaf2); px(tx - 5, ty + 1, 2, 1, l.leaf2); }
  // 왼쪽 마당
  const T = e.tone;
  if (s === 'spring') for (const [a, b, col] of [[6, 25, '#ff9fb4'], [10, 26, '#ffe27d'], [13, 24, '#ffffff']]) { px(X + a, Y + b, 2, 2, T(col)); px(X + a, Y + b + 2, 1, 2, T('#5fa667')); }
  if (s === 'summer') for (const [a, b] of [[7, 19], [12, 21]]) { px(X + a + 1, Y + b + 3, 1, 7, T('#3f8f55')); px(X + a, Y + b, 3, 3, T('#ffd23e')); px(X + a - 1, Y + b + 1, 5, 1, T('#ffd23e')); px(X + a + 1, Y + b - 1, 1, 5, T('#ffd23e')); px(X + a + 1, Y + b + 1, 1, 1, T('#8a5a34')); }
  if (s === 'autumn') { px(X + 7, Y + 23, 7, 4, T('#f0853f')); px(X + 8, Y + 22, 5, 6, T('#f0853f')); px(X + 10, Y + 22, 1, 6, T('#d56b2c')); px(X + 10, Y + 20, 1, 2, T('#6f8f4e')); [[4, 27], [17, 27], [21, 28], [30, 28]].forEach(([a, b], i) => px(X + a, Y + b, 2, 1, T(i % 2 ? '#ea7f45' : '#ffc65c'))); }
  if (s === 'winter') { disc(X + 10, Y + 24, 3, T('#ffffff')); disc(X + 10, Y + 19, 2, T('#ffffff')); px(X + 7, Y + 26, 7, 1, T('#dbe7f2')); px(X + 9, Y + 19, 1, 1, T('#5b4a52')); px(X + 11, Y + 19, 1, 1, T('#5b4a52')); px(X + 8, Y + 21, 5, 1, T('#f08a94')); px(X + 8, Y + 16, 5, 1, T('#7f8fc4')); px(X + 9, Y + 15, 3, 1, T('#7f8fc4')); }
  // 흩날리는 것
  const sky = e.w?.kind, wet = sky === 'rain' || sky === 'storm', gust = Math.min(1.6, (e.w?.wind ?? 0) / 22);
  // 실제 날씨를 켜면 눈은 정말 눈이 올 때만 내린다
  const fall = e.w && (wet || sky === 'snow' || s === 'winter') ? null : { spring: [7, 5, 2.2], autumn: [6, 6, 3], winter: [15, 5, 1.2] }[s];
  if (sky === 'snow') for (const [x, y, i] of falling(8 + e.w.much * 7, t, 4.5 + e.w.much, w, h + 4, t * (.3 + gust))) px(X + x + Math.sin(t * .9 + i) * .8, Y + y - 2, 1, 1, '#ffffff');
  if (wet) {
    const col = mixc('#f2faff', '#8e9cc4', e.night * .6);
    for (const [x, y] of falling(6 + e.w.much * 7, t, 54, w, h + 8)) px(X + x, Y + y - 4, 1, 3, col);
    for (let i = 0; i < e.w.much * 2; i++) { const q = (t * 2.3 + i * .37) % 1; q < .3 && px(X + (i * 13.1 + Math.floor(t * 2.3 + i * .37) * 7) % w, Y + 26 + i % 4, 2, 1, col); }
  }
  if (sky === 'fog') for (let i = 0; i < 5; i++) { c.globalAlpha = .3; const x = Math.sin(t * .12 + i * 1.9) * 9; px(X + x - 10, Y + 7 + i * 5, w + 20 - i % 2 * 12, 4, mixc('#f4f6f8', '#7a80a0', e.night)); c.globalAlpha = 1; }
  if (sky === 'storm') { const q = t - bolt; if (q >= 0 && (q < .1 || (q > .18 && q < .3))) { c.globalAlpha = .55; px(X, Y, w, h, '#fffbe2'); c.globalAlpha = 1; [[21, 3, 2, 5], [19, 8, 3, 2], [18, 10, 2, 4], [20, 13, 3, 2], [19, 15, 2, 4], [18, 19, 1, 3]].forEach(([a, b, u, v]) => px(X + a, Y + b, u, v, '#fff27a')); } }
  if (fall) for (const [a, y, i] of falling(fall[0], t, fall[1] + .5, w, h + 4, t * (s === 'winter' ? .4 : 1.6))) { const x = a + Math.sin(t * .9 + i) * fall[2], col = s === 'winter' ? '#ffffff' : s === 'spring' ? T(i % 2 ? '#ffc0d4' : '#ffe3ec') : T(i % 2 ? '#ea7f45' : '#ffc65c'); px(X + x, Y + y - 2, s === 'winter' ? 1 : 2, 1, col); }
  if (s === 'summer' && e.dark > .6) for (let i = 0; i < 5; i++) { const on = Math.sin(t * 1.7 + i * 2.1); on > 0 && px(X + 6 + (i * 6.3 + Math.sin(t * .6 + i) * 3) % 26, Y + 18 + Math.sin(t * .8 + i * 1.7) * 4, 1, 1, '#eaff8a'); }
  if (s === 'winter') px(X, Y + h - 1, w, 1, T('#ffffff'));
  c.restore();
}
/** 선반 화분도 계절을 따라 바뀐다. */
const POT = { spring: ['#8fcb8a', '#ffb3cd'], summer: ['#6fb974', '#94cd8f'], autumn: ['#d9924e', '#f4bd62'], winter: ['#5f9a7c', '#f08a94'] };
function drawPot(x) {
  const [a, b] = POT[env().season], s = env().season;
  px(x + 3, 11, 2, 7, '#5f9a63');
  if (s === 'winter') { px(x + 3, 6, 2, 2, a); px(x + 2, 8, 4, 3, a); px(x + 1, 11, 6, 3, a); px(x, 14, 8, 3, a); px(x + 3, 5, 2, 1, '#ffe08a'); px(x + 4, 9, 1, 1, b); px(x + 2, 12, 1, 1, b); px(x + 5, 13, 1, 1, '#ffe9a0'); px(x + 1, 15, 1, 1, '#ffe9a0'); px(x + 4, 15, 1, 1, b); return; }
  px(x - 1, 10, 4, 3, a); px(x + 5, 8, 4, 3, a); px(x + 2, 6, 3, 4, b); px(x + 6, 13, 3, 2, a);
  if (s === 'spring') { px(x - 1, 9, 2, 2, b); px(x + 7, 7, 2, 2, b); px(x + 3, 7, 1, 1, '#fff3b0'); }
}
/** 햇살, 노을빛, 밤 어둠과 등불 */
function drawLight() {
  const e = env(), a = e.dark, day = 1 - a;
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(19, 7, 26, 30); c.clip('evenodd');
  if (a < .6 && e.cover < .4) { c.fillStyle = mixc('#fff8dc', '#ffb88a', e.warm); c.globalAlpha = (.3 + e.warm * .12) * day; for (const o of [0, 17]) for (let y = 0; y < 17; y++) c.fillRect(30 + o + Math.round(y * .9), FLOOR + 3 + y, 14, 1); }
  if (e.warm > 0) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = e.warm * .55; c.fillStyle = '#ffd3b4'; c.fillRect(0, 0, W, H); }
  if (a > 0) {
    c.globalAlpha = a; c.globalCompositeOperation = 'multiply'; c.fillStyle = '#a29fd8'; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'soft-light';
    const [gx, gy, gk, rgb] = GLOW[using().lamp] ?? GLOW[''], cx = gx(W);
    if (lampSet !== false) for (const [n, q] of [[52, .3], [40, .35], [28, .45], [17, .5]]) { const r = Math.round(n * gk); c.fillStyle = `rgba(${rgb}, ${q})`; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); c.fillRect(cx - w, gy + y, w * 2, 1); } }
  }
  c.restore();
}

/* ---------- 그림 벽지 ----------
   벽 한 폭을 풍경화 한 장으로 채운다. 점이 많아서 한 번 그린 것을 간직해 두고 쓴다. */
const MURALS = {}, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const mural = (id, draw) => () => { const k = id + W; if (!MURALS[k]) { const s = document.createElement('canvas'), keep = c; s.width = W; s.height = FLOOR; c = s.getContext('2d'); draw(); c = keep; MURALS[k] = s; } c.drawImage(MURALS[k], 0, 0); };
const rand = (i, q = 0) => { const v = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return v - Math.floor(v); };
/** 위에서 아래로 번지는 하늘. 색과 색 사이는 점을 섞어 잇는다. */
function skyOf(cols, y0 = 0, y1 = 49) { for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const v = (y - y0) / (y1 - y0) * (cols.length - 1), i = Math.floor(v), f = v - i, soft = Math.max(0, Math.min(1, (f - .35) / .3)); px(x, y, 1, 1, cols[Math.min(cols.length - 1, i + (soft * 16 > BAYER[(y % 4) * 4 + x % 4] + .5 ? 1 : 0))]); } }
/** 뭉게구름. 한쪽이 높고 반대쪽으로 갈수록 낮고 얇아진다. dir이 -1이면 왼쪽으로 얇아진다. */
function cloudAt(x, base, w, h, dir, light, shade, seed = 1) {
  const puffs = []; for (let u = 0, k = 0; u < w; k++) { const r = Math.max(1.5, h * (.62 - .5 * (u / w)) * (.75 + rand(k, seed) * .5)); puffs.push([u, base - h * (1 - u / w) ** 1.25 * .55 - r * .1, r]); u += r * 1.15; }
  const top = u => { let t = base; for (const [a, b, r] of puffs) { const d = u - a; if (Math.abs(d) < r) t = Math.min(t, b - Math.sqrt(r * r - d * d)); } return Math.round(t); };
  for (let u = -Math.round(h * .6); u < w; u++) { const t = top(u), b = base + Math.round(Math.sin(u * .45 + seed) * .8 + (u < w * .7 ? 1 : 0)), t2 = Math.max(t + 2, top(u + 3) + Math.round(h * .3)); if (t >= base && u > w * .9) { px(x + u * dir, base, 1, 1, light); continue; } for (let y = t; y <= b; y++) px(x + u * dir, y, 1, 1, y < t2 ? light : shade); }
}
/** 울퉁불퉁한 산등성이 */
const ridge = (y, a, seed, col, f = 1) => { for (let x = 0; x < W; x++) { const t = Math.round(y + Math.sin(x * .055 * f + seed) * a + Math.sin(x * .13 * f + seed * 2.3) * a * .4); px(x, t, 1, FLOOR - t, col); } };
/** 뾰족한 나무가 늘어선 숲 */
function pines(y, h, col, seed, gap = 5) { for (let x = -2, k = 0; x < W + 4; k++) { const n = Math.round(h * (.55 + rand(k, seed) * .6)), b = Math.round(y + Math.sin(x * .05 + seed) * 2.5); for (let j = 0; j < n; j++) { const v = Math.min(3, Math.floor(j * .32) + (j % 3 === 2 ? 1 : 0)) * (j ? 1 : 0); px(x - v, b - n + j, v * 2 + 1, 1, col); } px(x - 4, b, 9, FLOOR - b, col); x += Math.round(gap * (.6 + rand(k, seed + 5) * .8)); } }
const spark = (x, y, col, big) => { px(x, y, 1, 1, col); if (big) { px(x - 1, y, 3, 1, col); px(x, y - 1, 1, 3, col); } };
const SCENES = {
  night: ['밤하늘', 50, () => {
    skyOf(['#46549c', '#5068b0', '#6783c4', '#8ba9e0', '#a9d2ef', '#c4eff5']);
    for (let i = 0; i < W / 4; i++) spark(Math.round(rand(i, 1) * W), Math.round(rand(i, 2) * 27), ['#fff', '#ffe9b8', '#b8d4ff'][i % 3], i % 7 === 0);
    const mx = Math.round(W * .56) + 2; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) i * i + j * j < 19 && (i + 2) ** 2 + (j + 1) ** 2 > 14 && px(mx + i, 8 + j, 1, 1, '#c9f0fb');
    cloudAt(W + 1, 19, 34, 12, -1, '#b9ebfa', '#93cbee', 3); cloudAt(-2, 20, 38, 13, 1, '#b9ebfa', '#93cbee', 8); cloudAt(W + 2, 37, 56, 15, -1, '#dcf3ef', '#aadaf0', 5); cloudAt(56, 32, 22, 8, 1, '#dcf3ef', '#aadaf0', 2);
    ridge(44, 1.6, 1, '#6a5a9c'); pines(47, 6, '#4b4284', 2, 4); pines(50, 7, '#33285e', 7, 5);
  }],
  sunset: ['노을 바다', 50, () => {
    skyOf(['#7d78bd', '#b088c4', '#e59ab8', '#fbb59b', '#ffd49a', '#ffeab8'], 0, 34);
    const sx = Math.round(W * .62); for (let j = -7; j <= 0; j++) { const v = Math.round(Math.sqrt(56 - j * j)); px(sx - v, 33 + j, v * 2 + 1, 1, j < -3 ? '#fff6cf' : '#ffe59a'); }
    cloudAt(W + 1, 17, 46, 11, -1, '#ffd9d0', '#e7a0bd', 4); cloudAt(-2, 13, 34, 9, 1, '#ffd0d0', '#c98fc0', 6); cloudAt(58, 25, 18, 5, 1, '#fff0d4', '#f7b6ae', 1);
    skyOf(['#f0a4a6', '#b98dc0', '#8380bd', '#6a70b0'], 34, 53);
    for (let y = 34; y < 53; y++) { const v = 2 + Math.round(rand(y, 3) * 5 + (y - 34) * .25); px(sx - v, y, v * 2, 1, y % 3 === 1 ? '#c795bd' : '#ffe2a8'); }
    for (let i = 0; i < W / 3; i++) { const y = 36 + Math.floor(rand(i, 7) * 15); px(Math.round(rand(i, 8) * W), y, 2 + Math.round(rand(i, 9) * 4), 1, y < 42 ? '#ffc9b8' : '#a7a0d6'); }
  }],
  forest: ['안개 숲', 45, () => {
    skyOf(['#f3f6e4', '#e0eedd', '#c9e2d6', '#b4d6ce']); disc(Math.round(W * .57), 12, 5, '#fffdf0');
    pines(34, 15, '#b2d3c9', 3, 6); skyFog(30, '#d9ebe0'); pines(42, 20, '#86b5ab', 8, 8); skyFog(40, '#c3dfd4'); pines(50, 24, '#55897f', 12, 12); pines(53, 9, '#3f6f68', 4, 6);
    for (const [x, y] of [[.6, 20], [.64, 18], [.67, 21]]) { const a = Math.round(W * x); px(a - 2, y, 2, 1, '#5d8a84'); px(a, y + 1, 1, 1, '#5d8a84'); px(a + 1, y, 2, 1, '#5d8a84'); }
  }],
  summer: ['여름 들판', 45, () => {
    skyOf(['#6db7ec', '#8ccbf3', '#aedff8', '#d3f1fa']);
    cloudAt(W + 4, 36, 60, 26, -1, '#ffffff', '#c9e6f8', 5); cloudAt(-4, 34, 74, 18, 1, '#ffffff', '#c9e6f8', 2); 
    ridge(38, 2, 2, '#8fcfae', .8); ridge(42, 2, 5, '#7cc47f', 1); ridge(47, 1.5, 1, '#5fae66', .7);
    const tx = Math.round(W * .6); px(tx, 34, 2, 9, '#8a6a4e'); disc(tx, 31, 5, '#4f9c5c'); disc(tx - 2, 29, 3, '#74bd74');
    for (let i = 0; i < W / 3; i++) { const y = 45 + Math.floor(rand(i, 4) * 5); px(Math.round(rand(i, 3) * W), y, 1, 1, ['#fff', '#ffe27a', '#ffb3c8'][i % 3]); }
  }],
  blossom: ['벚꽃 가지', 50, () => {
    skyOf(['#fdf3ea', '#fcebe6', '#f9e1e2']);
    const limb = (x, y, a, n, w) => { for (let i = 0; i < n; i++) { px(x, y, w, w, i % 5 ? '#8d6a5e' : '#a5806f'); x += Math.cos(a); y += Math.sin(a); a += (rand(i, n + w) - .5) * .5; if (w > 1 && i % 11 === 8) limb(x, y, a + (i % 2 ? .8 : -.8), Math.round(n * .38), 1); if (i > 4 && i % 4 === 1) bloom(Math.round(x + (rand(i, 6) - .5) * 5), Math.round(y + (rand(i, 7) - .5) * 5), rand(i, 9)); } };
    const bloom = (x, y, k) => { if (k < .25) { px(x, y, 2, 2, '#f29db4'); return; } const a = k < .6 ? '#ffd3de' : '#ffc0d0'; px(x - 1, y - 2, 3, 5, a); px(x - 2, y - 1, 5, 3, a); px(x - 1, y - 2, 1, 1, '#fff'); px(x + 1, y - 1, 1, 1, '#fff2f4'); px(x, y, 1, 1, '#e8718f'); };
    limb(W + 1, 5, 2.85, Math.round(W * .5), 2); limb(-1, 47, -.35, Math.round(W * .5), 2); 
    const bx = Math.round(W * .57) + 1, by = 33; px(bx - 3, by, 7, 4, '#7fb0d8'); px(bx + 2, by - 3, 4, 4, '#7fb0d8'); px(bx - 6, by + 1, 4, 2, '#5b8fbe'); px(bx - 2, by + 1, 4, 2, '#5b8fbe'); px(bx, by + 3, 4, 2, '#fff4e4'); px(bx + 4, by - 2, 1, 1, '#4b4048'); px(bx + 6, by - 1, 2, 1, '#f0a85c'); px(bx, by + 5, 1, 1, '#8d6a5e'); px(bx + 2, by + 5, 1, 1, '#8d6a5e'); for (let x = bx - 8; x <= W; x++) { const y = by + 6 - Math.round((x - bx) * .07 + Math.sin(x * .3) * .6); px(x, y, 1, x > bx + 10 ? 2 : 1, x % 6 ? '#8d6a5e' : '#a5806f'); if (x > bx + 7 && x % 6 === 1) bloom(x, y + (x % 4 ? -2 : 3), rand(x, 2)); } bloom(bx - 8, by + 5, .5);
    for (let i = 0; i < W / 7; i++) px(Math.round(rand(i, 11) * W), Math.round(8 + rand(i, 12) * 40), 2, 1, '#ffc6d4');
  }],
  snow: ['설산', 45, () => {
    skyOf(['#8fb3e4', '#b1ccf0', '#d6dff5', '#f7e4ea', '#fdeee2'], 0, 40);
    const peak = (x, y, h, a, b) => { for (let j = 0; j < h; j++) { const l = Math.round(j * 1.15 + rand(j, x) * 1.5), r = Math.round(j * 1.3 + rand(j, y) * 1.5), snow = j < h * .42 + rand(j, 5) * 3; px(x - l, y + j, l, 1, snow ? '#ffffff' : a); px(x, y + j, r, 1, snow ? '#d5e1f4' : b); if (!snow && j < h * .7) { px(x - Math.round(l * .5), y + j, 2, 1, '#fff'); px(x + Math.round(r * .4), y + j, 2, 1, '#d5e1f4'); } } };
    peak(Math.round(W * .84), 14, 32, '#a3b6d8', '#8598c4'); peak(Math.round(W * .2), 17, 30, '#a3b6d8', '#8598c4'); peak(Math.round(W * .56) + 1, 7, 40, '#94a8d0', '#7588b8'); pines(43, 8, '#5f7f9f', 3, 4);
    for (let y = 44; y < 53; y++) px(0, y, W, 1, y % 3 ? '#b7d2ec' : '#d5e6f5'); for (let i = 0; i < W / 5; i++) px(Math.round(rand(i, 2) * W), 45 + Math.floor(rand(i, 3) * 5), 4, 1, '#eef6fc');
  }],
  aurora: ['오로라', 60, () => {
    skyOf(['#2d3a74', '#35508a', '#3f6d9c', '#5c93ae']); for (let i = 0; i < W / 4; i++) spark(Math.round(rand(i, 21) * W), Math.round(rand(i, 22) * 34), i % 3 ? '#fff' : '#cfe3ff', i % 9 === 0);
    for (const [y, a, s, n, cols] of [[24, 5, 1, 19, ['#9ff5d0', '#6edfc0', '#59b9c0']], [14, 4, 3.4, 12, ['#e3b4f5', '#b58ce0', '#7f7cc8']]]) for (let x = 0; x < W; x++) { const b = Math.round(y + Math.sin(x * .06 + s) * a + Math.sin(x * .15 + s) * a * .35), h = Math.round(n * (.65 + .35 * Math.sin(x * .33 + s) * Math.sin(x * .09))); for (let j = 0; j < h; j++) { const f = j / h; if (1 - f > BAYER[((b - j + 64) % 4) * 4 + x % 4] / 16 * .9) px(x, b - j, 1, 1, cols[Math.min(2, Math.floor(f * 3))]); } }
    ridge(43, 2, 3, '#3b5a86'); pines(48, 9, '#26406a', 5, 5); pines(52, 8, '#1c2e52', 9, 5);
  }],
};
function skyFog(y, col) { for (let j = 0; j < 12; j++) for (let x = 0; x < W; x++) (j < 6 ? j : 12 - j) / 6.5 * 14 > BAYER[((y + j) % 4) * 4 + x % 4] && px(x, y + j, 1, 1, col); }

/* ---------- 방 꾸미기 ----------
   자리마다 하나씩 고른다(소품만 둘까지). 첫 번째 ''는 펫마다 다른 기본 모습. [이름, 값, 그리는 함수] */
const TINY = { flower: ['.P.', 'PYP', '.P.'], puff: ['......WWWW............', '....WWWWWWWW..WWW.....', '...WWWWWWWWWWWWWWW....', '.WWWWWWWWWWWWWWWWWWW..', 'WWWWWWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWWWW', '.WWWSSWWWWWSSSWWWWSSW.', '...SSSSS..SSSSSSS.S...'], puffy: ['....WWW......', '..WWWWWWWW...', '.WWWWWWWWWWW.', 'WWWWWWWWWWWWW', '.WWSSWWWWSSW.', '...SSS.SSS...'], cloud: ['..WWW....', '.WWWWWW..', 'WWWWWWWWW'], star: ['.Y.', 'YYY', '.Y.'] };
const each = (dx, dy, f, h = FLOOR - 4, y0 = 4) => { for (let y = y0, k = 0; y < h; y += dy, k++) for (let x = (k % 2) * (dx >> 1) - 2; x < W; x += dx) f(x, y, k); };
const wallOf = col => px(0, 0, W, FLOOR, col);
/** 납작하게 누운 러그. f(u, v)는 -1에서 1 사이 자리의 색, 바깥은 '' */
function rugOf(f, half = 42, tall = 8) { const m = Math.min(half, Math.round(W * .32)); for (let y = -tall; y <= tall; y++) for (let x = -m; x <= m; x++) { const col = f((x + .001) / (m + .5), y / (tall + .5)); col && px(W / 2 + x, FEET + y, 1, 1, col); } }
/** 네모난 러그. 앞쪽이 조금 넓고 양 끝에 술이 달린다. f(x, y, 가로 절반, 세로 절반) */
function matOf(f, half = 38, tall = 8) { const m = Math.min(half, Math.round(W * .31)); for (let y = -tall; y <= tall; y++) { const s = Math.round(y / 4); for (let x = -m; x <= m; x++) px(W / 2 + x + (x / m) * s, FEET + y, 2, 1, f(x, y, m, tall)); if (y % 2 === 0) for (const k of [-1, 1]) px(W / 2 + k * (m + s + 2) - (k < 0 ? 1 : 0), FEET + y, 3, 1, '#fff6ea'); } }
const oval = (u, v, x, y, a, b) => ((u - x) / a) ** 2 + ((v - y) / b) ** 2 < 1;
const CUR = { x: 10, r: 46, y: 3, h: 34 };
/** 창 양옆에 늘어진 커튼 두 장. paint(i, j)가 칸마다 색을 준다. 하늘이 커튼과 비슷한 색일 때도 묻히지 않게 안쪽 끝에 그늘을 둔다. */
function panels(paint, w = 8, h = CUR.h) {
  for (const side of [0, 1]) for (let j = 0; j < h; j++) {
    const at = i => (side ? CUR.r + 7 - i : CUR.x + i); let end = -1;
    for (let i = 0; i < w; i++) { const col = paint(i, j); if (col) { lx(at(i), CUR.y + j, 1, 1, col); end = i; } }
    if (end >= 0) px(at(end + 1), CUR.y + j, 1, 1, 'rgba(62, 40, 58, .3)');
  }
}
const DECO = {
  wall: { name: '벽지', items: {
    '': ['줄무늬', 0, r => { wallOf(r.wall); for (let x = 4; x < W; x += 12) px(x, 0, 4, FLOOR, r.line); }],
    panel: ['몰딩', 35, () => { wallOf('#cfe3d8'); px(0, 27, W, FLOOR, '#fffaf2'); px(0, 27, W, 1, '#e2d3c0'); px(0, 29, W, 1, '#e2d3c0'); for (let x = 3; x < W; x += 20) { px(x, 32, 16, 14, '#e2d3c0'); px(x + 1, 33, 14, 12, '#fffaf2'); px(x + 2, 34, 13, 11, '#f3e9dc'); } }],
    brick: ['벽돌', 35, () => { wallOf('#e2a68e'); for (let y = 0, k = 0; y < FLOOR; y += 6, k++) { px(0, y, W, 1, '#f7e0d2'); for (let x = (k % 2) * 7; x < W; x += 14) px(x, y, 1, 6, '#f7e0d2'); } }],
    dots: ['물방울', 20, () => { wallOf('#f7c6d2'); each(10, 6, (x, y) => px(x, y, 2, 2, '#fff')); }],
    floral: ['꽃무늬', 30, () => { wallOf('#f7ebc8'); each(18, 9, (x, y, k) => { grid(TINY.flower, x, y, { P: k % 2 ? '#f08ba6' : '#8fb0e6', Y: '#ffd152' }); px(x + 3, y + 3, 2, 1, '#7dba6a'); }); }],
    check: ['체크', 25, () => { wallOf('#f2f4dc'); for (let x = 0; x < W; x += 10) px(x, 0, 5, FLOOR, 'rgba(134, 190, 140, .45)'); for (let y = 0; y < FLOOR; y += 10) px(0, y, W, 5, 'rgba(134, 190, 140, .45)'); }],
    ...Object.fromEntries(Object.entries(SCENES).map(([id, [name, n, draw]]) => [id, [name, n, mural(id, draw)]])),
  } },
  floor: { name: '바닥', items: {
    '': ['나무 마루', 0, r => plank(r.floor, r.seam)],
    white: ['하얀 마루', 20, () => plank('#f3e8dc', '#d6c3b0')],
    herring: ['헤링본', 35, () => { for (let y = FLOOR; y < H; y++) for (let x = 0; x < W; x++) { const s = Math.floor(x / 8) % 2, k = (y + (s ? x % 8 : 7 - x % 8)) % 6; px(x, y, 1, 1, !k ? '#a97750' : s ? '#d9ab7c' : '#cc9a6a'); } }],
    pink: ['분홍 타일', 25, () => tile('#fff6f4', '#f5a9b8')],
    mint: ['민트 타일', 25, () => tile('#f7fffa', '#8fd3bd')],
    carpet: ['카펫', 30, () => { px(0, FLOOR, W, H - FLOOR, '#d8a5cc'); for (let y = FLOOR + 1, k = 0; y < H; y += 2, k++) for (let x = (k * 3) % 5; x < W; x += 5) px(x, y, 1, 1, '#e8c2df'); }],
    tatami: ['다다미', 30, () => { px(0, FLOOR, W, H - FLOOR, '#d3cb85'); for (let y = FLOOR + 1; y < H; y += 2) px(0, y, W, 1, '#dfd89b'); px(0, FLOOR + 14, W, 2, '#6d8f62'); for (let x = 24; x < W; x += 58) { px(x, FLOOR, 2, 14, '#6d8f62'); px(x + 28, FLOOR + 16, 2, H, '#6d8f62'); } }],
    grass: ['잔디', 40, () => { px(0, FLOOR, W, H - FLOOR, '#8ccb78'); for (let y = FLOOR + 2, k = 0; y < H; y += 4, k++) for (let x = (k * 5) % 9; x < W; x += 9) { px(x, y, 1, 2, '#64ad5a'); px(x + 2, y + 1, 1, 1, '#64ad5a'); if ((x + k * 7) % 5 === 0) grid(TINY.flower, x + 4, y, { P: '#fff', Y: '#ffd23e' }); } }],
    cloud: ['구름 위', 45, () => { px(0, FLOOR, W, H - FLOOR, '#8cc4ee'); for (const [n, a, y, d] of [['puffy', 2, 1, 44], ['puff', 18, 7, 58], ['puffy', 0, 14, 58], ['puff', -8, 22, 52], ['puffy', 24, 23, 52]]) for (let x = a; x < W; x += d) grid(TINY[n], x, FLOOR + y, { W: '#fff', S: '#d3e8f8' }); }],
  } },
  curtain: { name: '커튼', items: {
    '': ['민무늬', 0, r => panels((i, j) => (i === 2 || i === 5 ? r.cloth2 : r.cloth))],
    lace: ['레이스', 30, () => panels((i, j) => (i === 9 ? (j % 4 < 2 ? '#fff' : '') : i > 6 ? ((j + i) % 4 ? '#fff' : '#e6d5dd') : i % 3 === 1 ? '#eee2e8' : '#fff'), 10)],
    check: ['체크', 25, () => panels((i, j) => (((i >> 1) % 2) + ((j >> 1) % 2) === 2 ? '#e4697f' : ((i >> 1) + (j >> 1)) % 2 ? '#f5a9b6' : '#fff5f2'))],
    floral: ['꽃무늬', 30, () => { panels((i, j) => { const a = i - 1 - (Math.floor(j / 7) % 2) * 3, b = j % 7 - 1, d = Math.abs(a - 1) + Math.abs(b - 1); return a >= 0 && a < 3 && b >= 0 && b < 3 && d < 2 ? (d ? '#f08ba6' : '#ffd152') : '#fff3d6'; }); }],
    tied: ['리본 묶음', 40, () => { panels((i, j) => { const w = j < 20 ? 14 - Math.round((j / 20) ** 2 * 10) : 4 + Math.min(4, Math.round((j - 20) * .4)); return i < w ? (i % 4 === 2 ? '#d98fc0' : '#f0b3d8') : ''; }, 14); for (const x of [CUR.x, CUR.r + 2]) { lx(x, 22, 6, 2, '#fff'); lx(x + 1, 21, 1, 4, '#fff'); lx(x + 4, 21, 1, 4, '#fff'); lx(x + 2, 22, 2, 2, '#ffd98a'); } }],
    cafe: ['카페 커튼', 30, () => { for (let i = 0; i < 44; i++) { const h = 9 + [0, 1, 2, 2, 1, 0][i % 6]; lx(CUR.x + i, CUR.y, 1, h, Math.floor(i / 3) % 2 ? '#fff' : '#8fc4e4'); } }],
    star: ['별 커튼', 35, () => panels((i, j) => { const b = j % 8 - 2, a = i - 1 - (Math.floor(j / 8) % 2) * 3; return Math.abs(a - 1) + Math.abs(b - 1) < 2 ? '#ffe27a' : i === 7 ? '#5a6cb4' : '#7488cf'; })],
    double: ['겹커튼', 40, () => { c.globalAlpha = .6; panels((i, j) => (i < 8 ? '' : (i % 3 ? '#fff' : '#e9dff0')), 15); c.globalAlpha = 1; panels((i, j) => (i === 7 ? '#ffe2a8' : i % 3 === 1 ? '#a97cae' : '#c59ac9')); for (let i = 0; i < 44; i++) lx(CUR.x + i, CUR.y, 1, 4 + [0, 1, 2, 3, 3, 3, 2, 1][i % 8], i % 8 === 0 ? '#a97cae' : '#c59ac9'); for (let i = 0; i < 44; i++) lx(CUR.x + i, CUR.y + 4 + [0, 1, 2, 3, 3, 3, 2, 1][i % 8], 1, 1, '#ffe2a8'); }],
    blind: ['블라인드', 25, () => { for (let j = 0; j < 16; j++) lx(14, CUR.y + j, 36, 1, j % 3 === 2 ? '#c7a27c' : '#f2dcbc'); lx(14, CUR.y + 16, 36, 1, '#b98c62'); lx(45, CUR.y + 17, 1, 6, '#fff'); lx(44, CUR.y + 23, 3, 2, '#f08ba6'); }],
    none: ['커튼 없음', 0, () => {}],
  } },
  rug: { name: '러그', items: {
    '': ['둥근 러그', 0, r => rugOf((u, v) => { const d = u * u + v * v; return d > 1 ? '' : d > .74 ? r.rug : d > .56 ? r.rug2 : r.rug; })],
    check: ['체크', 25, () => rugOf((u, v) => (Math.abs(u) > .93 ? (Math.round(v * 8) % 2 ? '#fff' : '') : Math.abs(v) > .98 ? '' : (Math.floor(u * 6 + 6) + Math.floor(v * 3 + 3)) % 2 ? '#fff6e6' : '#f0a868'), 38, 8)],
    stripe: ['줄무늬', 25, () => matOf((x, y, m) => ['#f7b7c6', '#fff6ee', '#a9d5c6', '#fff6ee', '#ffdf9a', '#fff6ee'][Math.floor((x + m) / 5) % 6])],
    persian: ['페르시안', 45, () => matOf((x, y, m, t) => { const a = m - Math.abs(x), b = t - Math.abs(y), e = Math.min(a, b), d = Math.abs(x) / 20 + Math.abs(y) / 6; return e < 1 ? '#c46a72' : e < 2 ? '#ffe5b8' : e < 3 ? ((x + y + 90) % 4 < 2 ? '#7fa7c9' : '#c46a72') : d < .25 ? '#ffe5b8' : d < .55 ? '#7fa7c9' : d < .75 ? '#ffe5b8' : a + b * 2 < 15 ? '#7fa7c9' : (Math.abs(x) % 8 === 0 && Math.abs(y) % 4 === 2) ? '#ffe5b8' : '#dd8a8c'; })],
    fur: ['털 러그', 35, () => rugOf((u, v) => { const n = Math.round(u * 42) * 7 + Math.round(v * 9) * 13, d = Math.hypot(u, v) + ((n % 5 + 5) % 5) * .025; return d > 1 ? '' : d > .9 ? '#dcc7b4' : (n % 11 + 11) % 11 < 2 ? '#e6d5c5' : (n % 13 + 13) % 13 < 2 ? '#fff' : '#fbf3ea'; }, 42, 9)],
    braid: ['엮은 러그', 30, () => rugOf((u, v) => { const d = Math.hypot(u, v), k = Math.floor(d * 6), a = Math.floor((Math.atan2(v, u) + 4) * (k + 1.5) * 1.6 + k); return d > 1 ? '' : [['#f3d9a8', '#e8c68a'], ['#f2a9b0', '#e8929c'], ['#fff3e0', '#eedcc2'], ['#9cc7c0', '#83b5ad'], ['#f3d9a8', '#e8c68a'], ['#f2a9b0', '#e8929c']][Math.min(5, k)][a % 2]; }, 42, 9)],
    patch: ['조각보', 35, () => matOf((x, y, m, t) => { const i = Math.floor((x + m) / 10), j = Math.floor((y + t) / 6), p = (x + m) % 10, q = (y + t) % 6, k = (i * 3 + j * 5) % 5; if (!p || !q) return '#fffaf2'; return k === 0 ? (p % 4 === 2 && q % 3 === 1 ? '#fff' : '#f4a9b8') : k === 1 ? '#ffe3a0' : k === 2 ? (q % 2 ? '#a9cdec' : '#c9e0f4') : k === 3 ? (p % 3 ? '#b5dcb8' : '#e6f5e2') : '#d3bdec'; })],
    moon: ['별과 달', 35, () => rugOf((u, v) => { const d = u * u + v * v; if (d > 1) return ''; if (d > .8) return '#ffe27a'; return oval(u, v, -.2, 0, .34, .56) && !oval(u, v, -.02, -.12, .3, .5) ? '#ffe27a' : [[.35, -.3], [.55, .15], [.2, .45], [-.62, -.1]].some(([a, b]) => Math.abs(u - a) < .035 && Math.abs(v - b) < .09) ? '#fff' : '#7c8fd6'; }, 42, 9)],
  } },
  hang: { name: '벽 장식', items: {
    '': ['하트 액자', 0, x => { px(x - 8, 13, 17, 15, '#a8764f'); px(x - 7, 14, 15, 13, '#fff7ea'); grid(HEART, x - 2, 18, { R: '#ec8a8f' }); }],
    clock: ['시계', 25, x => { const d = new Date(), y = 20; disc(x, y, 7, '#b07a52'); disc(x, y, 6, '#fffaf0'); for (const [a, b] of [[0, -5], [5, 0], [0, 5], [-5, 0]]) px(x + a, y + b, 1, 1, '#c9a07c'); const hand = (t, n, col) => { for (let i = 0; i <= n; i++) px(x + Math.sin(t * 2 * Math.PI) * i, y - Math.cos(t * 2 * Math.PI) * i, 1, 1, col); }; hand(d.getMinutes() / 60, 4, '#8a6558'); hand((d.getHours() % 12 + d.getMinutes() / 60) / 12, 3, '#e2566b'); }],
    wreath: ['꽃 리스', 30, x => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, X = x + Math.cos(a) * 6, Y = 20 + Math.sin(a) * 6; px(X - 1, Y - 1, 3, 2, i % 2 ? '#7dba6a' : '#a0d28a'); } [[0, -6, '#f08ba6'], [5, 3, '#ffd152'], [-5, 3, '#b79af0'], [-5, -3, '#fff'], [5, -3, '#f5a06a']].forEach(([a, b, col]) => px(x + a - 1, 20 + b - 1, 2, 2, col)); px(x - 3, 27, 2, 4, '#f08ba6'); px(x + 1, 27, 2, 4, '#f08ba6'); }],
    mirror: ['거울', 30, x => { for (let j = -10; j <= 10; j++) { const w = Math.round(Math.sqrt(1 - (j / 10.6) ** 2) * 7); px(x - w, 21 + j, w * 2 + 1, 1, '#e3b45c'); if (Math.abs(j) < 9) { const v = Math.max(0, w - 2); px(x - v, 21 + j, v * 2 + 1, 1, '#c5e3f0'); } } for (let i = 0; i < 5; i++) px(x - 3 + i, 20 - i, 1, 2, '#fff'); px(x - 1, 9, 3, 2, '#f08ba6'); }],
    poster: ['달 포스터', 25, x => { px(x - 7, 11, 15, 19, '#5a6cb4'); px(x - 6, 12, 13, 17, '#7488cf'); disc(x, 19, 4, '#ffe88a'); disc(x + 2, 18, 3, '#7488cf'); px(x - 4, 26, 1, 1, '#fff'); px(x + 4, 25, 1, 1, '#fff'); px(x - 4, 14, 1, 1, '#fff'); px(x - 1, 10, 3, 2, '#f7b7c6'); }],
    photos: ['사진 세 장', 30, x => { for (let i = -11; i <= 11; i++) px(x + i, 13 + Math.round((1 - (i / 11) ** 2) * 2), 1, 1, '#a8764f'); [[-10, 14, '#a5d8f4'], [-3, 16, '#ffb9cb'], [4, 14, '#bfe0a6']].forEach(([a, y, col], i) => { px(x + a, y, 7, 9, '#fff'); px(x + a + 1, y + 1, 5, 5, col); px(x + a + 2, y + 3, 3, 3, ['#fff', '#fff6d0', '#f7a35c'][i]); px(x + a + 3, y - 1, 1, 2, '#e2566b'); }); }],
    dream: ['드림캐처', 35, x => { for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; px(x + Math.cos(a) * 6, 17 + Math.sin(a) * 6, 1, 1, '#a884d6'); } for (let i = -4; i <= 4; i++) { px(x + i, 17 + i, 1, 1, '#d9c8f0'); px(x + i, 17 - i, 1, 1, '#d9c8f0'); } px(x, 17, 1, 1, '#ffd152'); [[-4, 23, 4, '#f7b7c6'], [0, 24, 6, '#fff'], [4, 23, 4, '#a5d8f4']].forEach(([a, y, h, col]) => { px(x + a, y, 1, 3, '#a884d6'); px(x + a - 1, y + 2, 3, h, col); px(x + a, y + 2 + h, 1, 1, col); }); }],
  } },
  top: { name: '천장', items: {
    '': ['없음', 0, () => {}],
    lights: ['전구', 30, () => { rope('#7a6a5a'); for (let x = 5, i = 0; x < W; x += 9, i++) { const y = sag(x) + 1, on = (Math.floor(time * 1.5) + i) % 4, col = BULBS[i % 4]; px(x - 1, y, 3, 3, col); px(x, y + 3, 1, 1, col); if (on) { px(x, y + 1, 1, 1, '#fffbe6'); if (env().dark > .5) { c.globalAlpha = .25; px(x - 2, y - 1, 5, 6, col); c.globalAlpha = 1; } } } }],
    flags: ['깃발', 25, () => { rope('#a8764f'); for (let x = 3, i = 0; x < W; x += 9, i++) for (let k = 0; k < 4; k++) lx(x + k, sag(x + 3) + 1 + k, 7 - k * 2, 1, ['#f7a8b8', '#ffe08a', '#a8d8c0', '#a9c8f0'][i % 4]); }],
    hearts: ['하트 줄', 25, () => { rope('#c98a9a'); for (let x = 5, i = 0; x < W; x += 12, i++) grid(HEART, x - 2, sag(x) + 1, { R: lit(i % 2 ? '#fff' : '#f58fa8') }); }],
    mobile: ['별 모빌', 35, () => { for (let x = 6, i = 0; x < W; x += 13, i++) { const h = [5, 11, 7, 3][i % 4], s = Math.round(Math.sin(time * .9 + i)); lx(x, 0, 1, h, '#c9b8e0'); i % 4 === 1 ? (lx(x - 1 + s, h, 3, 5, '#ffe27a'), lx(x + 1 + s, h + 1, 1, 3, '#fff6d0')) : (lx(x - 2 + s, h + 1, 5, 1, '#ffe27a'), lx(x - 1 + s, h, 3, 3, '#ffe27a'), lx(x + s, h - 1, 1, 5, '#ffe27a')); } }],
    ivy: ['덩굴', 30, () => { rope('#5f9a5a'); for (let x = 2, i = 0; x < W; x += 4, i++) { const n = [2, 5, 3, 8, 4, 1][i % 6]; for (let k = 0; k < n; k++) lx(x + (k % 2 ? 1 : -1), sag(x) + 1 + k, 2, 1, (i + k) % 3 ? '#7dba6a' : '#a6d989'); if (i % 5 === 2) lx(x, sag(x) + n + 1, 2, 2, '#ffb3cd'); } }],
  } },
  lamp: { name: '조명', items: {
    '': ['스탠드', 0, on => { pole(); lx(W - 20, 31, 12, 2, on ? '#ffe9a8' : '#f6ead2', on); lx(W - 21, 33, 14, 3, on ? '#ffe9a8' : '#f6ead2', on); lx(W - 22, 36, 16, 3, on ? '#ffd676' : '#e9d9ba', on); }],
    fire: ['벽난로', 60, () => {
      const x = W - 35; lx(x, 34, 32, 3, '#fff4e4'); lx(x, 36, 32, 1, '#d9bfa4'); lx(x + 2, 37, 28, 23, '#d99a84');
      for (let y = 37, k = 0; y < 60; y += 4, k++) { lx(x + 2, y + 3, 28, 1, '#f0cdbb'); for (let a = (k % 2) * 4 + 3; a < 28; a += 8) lx(x + 2 + a, y, 1, 3, '#f0cdbb'); }
      for (let j = 0; j < 17; j++) { const v = [5, 7, 8][j] ?? 9; lx(x + 16 - v, 43 + j, v * 2, 1, '#5d4048'); } lx(x, 60, 32, 2, '#c9a08a');
      for (let i = -6; i <= 6; i++) { const h = Math.max(1, Math.round(9 - Math.abs(i) * 1.15 + Math.sin(time * 7 + i * 1.9) * 1.6)); px(x + 15 + i, 57 - h, 1, h, '#ff9a52'); if (h > 4) px(x + 15 + i, 57 - h + 3, 1, h - 3, '#ffd05e'); if (h > 7) px(x + 15 + i, 54, 1, 3, '#fff3b8'); }
      lx(x + 8, 57, 16, 2, '#8a5a44'); lx(x + 10, 56, 4, 1, '#a87258'); lx(x + 18, 56, 4, 1, '#a87258'); }],
    candle: ['촛불', 25, on => { stand(); [[-22, 9, '#fff6e6'], [-16, 13, '#ffd3dc'], [-10, 7, '#fff6e6']].forEach(([a, h, col], i) => { lx(W + a, 48 - h, 4, h, col); lx(W + a, 48 - h, 1, h + 0, '#fffdf8'); lx(W + a - 1, 47, 6, 1, '#d9b06a'); lx(W + a + 1, 47 - h, 1, 1, '#7a5a4a'); const f = Math.round(Math.sin(time * 6 + i * 2)) > 0 ? 1 : 0; if (on) { px(W + a + 1, 43 - h - f, 2, 4 + f, '#ffb04e'); px(W + a + 1, 45 - h, 1, 2, '#fff3b8'); } }); }],
    lava: ['라바 램프', 40, on => { stand(); const x = W - 14; lx(x - 2, 25, 5, 2, '#b9a6d9'); for (let j = 0; j < 16; j++) { const v = 2 + Math.round(Math.min(j, 13) / 5); lx(x - v, 27 + j, v * 2 + 1, 1, on ? '#c9a2ff' : '#dccbf2', on); } const blob = on ? '#ff8fc4' : '#f5a3c8'; for (const [k, a, b] of [[0, 32, 2.5], [2.5, 37, 2]]) { const y = Math.round(a + Math.sin(time * .5 + k) * b), z = k ? -1 : 0; lx(x + z, y - 1, 2, 4, blob, on); lx(x + z - 1, y, 4, 2, blob, on); } lx(x - 3, 41, 7, 2, blob, on); lx(x - 1, 40, 3, 1, blob, on); lx(x - 4, 43, 9, 1, '#d9ccec'); lx(x - 3, 44, 7, 1, '#b9a6d9'); lx(x - 4, 45, 9, 2, '#b9a6d9'); }],
    chandelier: ['샹들리에', 60, on => { const x = hangX(); lx(x, 0, 1, 6, '#c79a4a'); lx(x - 1, 6, 3, 3, '#e8c06a'); for (const i of [-9, -5, 0, 5, 9]) { lx(x + i, 8, 1, 4, on ? '#ffeaa0' : '#fff6da', on); if (on) px(x + i, 7, 1, 1, '#fffbe6'); lx(x + i - 1, 12, 3, 1, '#c79a4a'); } lx(x - 9, 13, 19, 1, '#e8c06a'); lx(x - 7, 14, 15, 1, '#c79a4a'); for (let i = -8; i <= 8; i += 4) { lx(x + i, 15, 1, 2, '#bfe3f2', on); lx(x + i, 17 + (i % 8 ? 0 : 1), 1, 1, '#ffffff', on); } lx(x, 15, 1, 5, '#bfe3f2', on); }],
    lantern: ['종이등', 35, on => { lx(W - 14, 0, 1, 24, '#8a6a52'); for (let j = -8; j <= 8; j++) { const w = Math.round(Math.sqrt(1 - (j / 8.6) ** 2) * 9); lx(W - 14 - w, 32 + j, w * 2 + 1, 1, on ? (j % 3 ? '#fff0b8' : '#ffd98a') : j % 3 ? '#fff8ea' : '#e6d6bd', on); } lx(W - 16, 23, 5, 1, '#8a6a52'); lx(W - 16, 41, 5, 1, '#8a6a52'); lx(W - 14, 42, 1, 5, '#e2566b'); }],
    projector: ['별빛 조명', 55, on => { if (on) for (let i = 0; i < 34; i++) { const rnd = q => { const v = Math.sin(i * 127.1 + q) * 43758.5; return v - Math.floor(v); }, x = (rnd(1) * (W + 10) + time * 1.6) % (W + 10) - 5, y = Math.round(3 + rnd(9) * 42); if (x > 6 && x < 58 && y < 42) continue; c.globalAlpha = .45 + .4 * Math.sin(time * 1.3 + i * 2); const col = ['#fff6c0', '#ffc4e4', '#b8e4ff', '#d8c8ff'][i % 4]; px(x, y, 1, 1, col); if (i % 3 === 0) { px(x - 1, y, 3, 1, col); px(x, y - 1, 1, 3, col); } } c.globalAlpha = 1; stand(); const x = W - 14; for (let j = -5; j <= 4; j++) { const v = Math.round(Math.sqrt(1 - (j / 5.6) ** 2) * 5); lx(x - v, 41 + j, v * 2 + 1, 1, on ? '#a9b6ff' : '#8f9ad6', on); } for (const [a, b] of [[-3, 0], [0, -3], [2, 1], [-1, 2], [3, -2]]) lx(x + a, 41 + b, 1, 1, on ? '#fffbe0' : '#e6e9ff', on); lx(x - 4, 45, 9, 2, '#f4eefc'); }],
  } },
  bed: { name: '침대', items: {
    '': ['방석', 0, r => { for (let y = -5; y <= 5; y++) { const v = Math.round(Math.sqrt(1 - (y / 5.7) ** 2) * 16); px(21 - v, FLOOR + 10 + y, v * 2, 1, y > 2 ? r.cloth2 : r.cloth); } for (let y = -3; y <= 2; y++) { const v = Math.round(Math.sqrt(1 - ((y + .5) / 3.4) ** 2) * 11); px(21 - v, FLOOR + 9 + y, v * 2, 1, y < -1 ? '#e6d3bd' : '#fbeedd'); } }],
    basket: ['바구니', 30, () => { ring(21, 60, 17, 5, '#a8713f'); ring(21, 60, 14, 3, '#ffd9df'); ring(21, 61, 10, 2, '#fff'); for (let j = 0; j < 9; j++) { const v = 17 - (j > 6 ? j - 5 : 0); for (let i = -v; i <= v; i++) j >= Math.round(Math.sqrt(1 - (i / 17.6) ** 2) * 4) - 1 && px(21 + i, 60 + j, 1, 1, j === 8 ? '#a8713f' : (Math.floor((i + 40) / 3) + (j >> 1)) % 2 ? '#e0ad72' : '#bd8550'); } }],
    donut: ['도넛', 30, () => { ring(21, 63, 17, 6, '#c98a5a'); ring(21, 62, 16, 5, '#ffa9c0'); ring(21, 62, 6, 2, '#b87a4c'); [[-11, 0, '#fff'], [-6, -3, '#ffe27a'], [2, -4, '#8fd3f0'], [9, -2, '#fff'], [11, 1, '#ffe27a'], [5, 3, '#fff'], [-4, 3, '#8fd3f0'], [-9, 2, '#ffe27a']].forEach(([a, b, col]) => px(21 + a, 62 + b, 2, 1, col)); }],
    cloud: ['구름', 30, () => { for (const [a, b, w, h] of [[-9, 1, 8, 5], [9, 1, 8, 5], [0, -1, 11, 6], [0, 3, 14, 4]]) ring(21 + a, 62 + b, w + 1, h + 1, '#b7d6ef'); for (const [a, b, w, h] of [[-9, 1, 8, 5], [9, 1, 8, 5], [0, -1, 11, 6], [0, 3, 14, 4]]) ring(21 + a, 62 + b, w, h, '#ffffff'); ring(21, 61, 9, 2, '#e2f0fb'); }],
    bed: ['작은 침대', 40, () => {
      const O = '#9c6840', M = '#d9a270', L = '#f3cfa4', D = '#bf8656', cx = 21, bar = (y, half, col, cut = 0) => px(cx - half + cut, y, half * 2 - cut * 2, 1, col);
      for (let y = 71; y < 75; y++) bar(y, 19 - (y > 73 ? 2 : 0), 'rgba(60, 35, 30, .13)');
      // 머리판. 뒤쪽에 서 있어서 윗면 두께가 보인다
      [[44, 11], [45, 13]].forEach(([y, n]) => bar(y, n, O)); bar(45, 11, L); for (let y = 46; y < 58; y++) { bar(y, 14, O); bar(y, 13, y < 48 ? L : M); }
      bar(48, 13, D); for (let k = -10; k < 11; k += 5) px(cx + k, 49, 1, 7, D);
      // 위에서 내려다본 매트리스 윗면. 앞으로 올수록 넓어진다
      const half = y => 13 + Math.round((y - 53) * .3);
      for (let y = 53; y < 66; y++) { bar(y, half(y), '#e4d5cf'); bar(y, half(y) - 1, '#fffaf5'); }
      // 매트리스 앞면과 나무 틀, 다리
      for (let y = 66; y < 70; y++) bar(y, 17, y === 69 ? '#cdbbb6' : '#eee0da');
      bar(69, 18, O); bar(70, 18, L); bar(71, 18, M); bar(72, 18, O); for (const x of [cx - 18, cx + 15]) { px(x, 70, 3, 5, O); px(x + 1, 70, 1, 4, M); }
      // 베개. 머리판에 기대어 도톰하다
      bar(50, 8, '#fff'); bar(51, 10, '#fff'); for (let y = 52; y < 56; y++) bar(y, 10, y > 54 ? '#efe2ea' : '#fff'); bar(56, 9, '#cfbcc9'); px(cx - 4, 53, 3, 1, '#ecdfe7'); px(cx + 3, 52, 2, 1, '#ecdfe7');
      // 이불 윗면: 가운데가 봉긋해서 밝고 양옆은 그늘
      for (let y = 58; y < 66; y++) { const n = half(y) + 1; bar(y, n, '#e895a7'); bar(y, n - 2, '#f6adbd'); bar(y, n - 5, '#fcc3ce'); }
      bar(57, half(57), '#fff'); bar(58, half(58) + 1, '#fff8f5'); bar(59, half(59) + 1, '#fff8f5'); bar(60, half(60) + 1, '#e895a7');
      for (const [x, y] of [[-9, 63], [-2, 62], [6, 63], [-5, 65], [2, 65], [10, 65]]) px(cx + x, y, 2, 1, '#fff');
      // 앞으로 흘러내린 이불 앞면: 모서리는 밝고 아래는 짙고, 밑단은 물결
      bar(65, 18, '#ffd6de'); for (let x = -18; x < 18; x++) { const f = (x + 18) % 9, h = f < 6 ? 3 : 2; px(cx + x, 66, 1, h, f === 7 || f === 8 ? '#d97f93' : '#ee9db0'); px(cx + x, 66 + h, 1, 1, '#cf7488'); }
    }],
    tent: ['텐트', 45, () => { for (let j = 0; j < 24; j++) { const w = Math.round(j * .68) + 1; for (let i = -w; i <= w; i++) px(21 + i, 45 + j, 1, 1, Math.floor((i + 40) / 4) % 2 ? '#fff6e6' : '#f5b0a4'); if (j > 7) { const v = Math.round((j - 7) * .45); px(21 - v, 45 + j, v * 2 + 1, 1, '#a8705f'); } } ring(21, 67, 8, 2, '#ffe3b8'); px(20, 42, 3, 3, '#ffd152'); }],
  } },
  prop: { name: '소품', items: { plant: ['화분', 15], bear: ['곰 인형', 35], cactus: ['선인장', 20], books: ['책더미', 20], bowl: ['어항', 40], toys: ['장난감 상자', 30], duck: ['오리', 25], cake: ['케이크', 35], gift: ['선물 더미', 30] } },
};
Object.assign(ICONS, {
  cactus: { rows: ['.....KKK.....', '....KGPGK....', '.KK.KGGGK....', 'KGGKKLGGK.KK.', 'KGGKKGGGKKGGK', 'KGGGGGLGKKGGK', '.KGGGGGGGGGGK', '..KKKLGGGGGK.', '....KGGLKKK..', '..KKKKKKKKK..', '..KOOOOOODK..', '...KOOOODK...', '...KKKKKKK...'], pal: { K: '#5a7a5a', G: '#8fcf8a', L: '#d9f2c4', P: '#ff8fae', O: '#f0b08a', D: '#d98f6a' } },
  books: { rows: ['..KKKKKKKK...', '..KRRRRRRWK..', '..KRYYRRRWK..', '.KKKKKKKKKKK.', '.KBBBBBBBBWK.', '.KBBBYYBBBWK.', 'KKKKKKKKKKKKK', 'KGGGGGGGGGGWK', 'KGYYYGGGGGGWK', 'KKKKKKKKKKKKK'], pal: { K: '#7a5a68', R: '#f29aa8', B: '#8fb8e6', G: '#9bd0a4', Y: '#ffe9a8', W: '#fffaf0' } },
  bowl: { rows: ['...KKKKKKK...', '..KWWWWWWWK..', '.KLLLLLLLLLK.', 'KBBBBBBBBBGBK', 'KBWBOOBOBBGBK', 'KBBOOOOOBGBBK', 'KBBEOOBOBGBBK', 'KBBBOBBBBBGBK', '.KSSSSSSSSSK.', '..KSPSSPSSK..', '...KKKKKKK...'], pal: { K: '#7d9db5', W: '#f4fbff', L: '#d4eefa', B: '#aadcf2', O: '#ff9a5c', E: '#5a3a2c', G: '#74bd7c', S: '#f3dca8', P: '#f7a8b8' } },
  toys: { rows: ['....RR...YY..', '...RRRR.YYYY.', '.B.RRRR.YYYY.', 'BBB.RR.G.YY..', '.B..R..GG.Y..', 'KKKKKKKKKKKKK', 'KPPPPPPPPPPPK', 'KPPPPWPWPPPPK', 'KPPPWWWWWPPPK', 'KPPPPWWWPPPPK', 'KPPPPPWPPPPPK', 'KKKKKKKKKKKKK'], pal: { K: '#a86a80', P: '#f7b7c6', W: '#fff', R: '#f08080', Y: '#ffd866', B: '#8fb8e6', G: '#8fcf8a' } },
  duck: { rows: ['....KKKK.....', '...KYYYYK....', '..KYYYEYK....', '..KYYYYOOK...', '..KYYYYKK....', 'K..KYYYK.....', 'KKKYYYYYKK...', 'KYYYYLYYYYK..', 'KYYYLLLYYYK..', '.KYYYYYYYK...', '..KKKKKKK....'], pal: { K: '#c9973c', Y: '#ffdf6e', L: '#fff0ae', E: '#5a3a2c', O: '#ff9a4c' } },
  cake: { rows: ['......R......', '.....RRR.....', '....KKKKK....', '..KKWWWWWKK..', '.KWWPWWWPWWK.', '.KPWPPWPPWPK.', '.KSSSSSSSSSK.', '.KRSRRSRRSRK.', '.KSSSSSSSSSK.', 'KKKKKKKKKKKKK', '.KLLLLLLLLLK.', '....KLLLK....', '...KKKKKKK...'], pal: { K: '#b58a80', R: '#f0697a', W: '#fffdf8', P: '#ffc0d0', S: '#f9dfa8', L: '#dff0f7' } },
  gift: { rows: ['...RR.RR.....', '..RKKRKKR....', '...RRRRR.....', '.KKKKKKKKKK..', '.KPPPRRPPPK..', '.KKKKKKKKKK..', '..KPPRRPPK...', '..KPPRRPPK...', 'KKKKKKKKKKKKK', 'KYYYYBBYYYYYK', 'KKKKKKKKKKKKK', '.KYYYBBYYYYK.', '.KYYYBBYYYYK.', '.KKKKKKKKKKK.'], pal: { K: '#b5788a', R: '#f0697a', P: '#ffd3de', B: '#7fb6e6', Y: '#fff0b8' } },
});
/* ---------- 음악 소품 ----------
   벽 앞에 하나 놓는다. f는 소리가 나는 동안 도는 그림 번호(0~3). */
const PLAYERS = {
  radio: ['라디오', 0, '#a8706a', (r, e, p, f) => { r(4, 21, 19, 2, '#e8c79c'); r(6, 23, 2, 5, '#d3a878'); r(19, 23, 2, 5, '#d3a878'); for (let i = 0; i < 5; i++) p(19 + i, 9 - i, '#c9b7b0'); r(4, 10, 19, 11, '#f7b8b0'); r(4, 10, 19, 1, '#ffd8d0'); r(4, 20, 19, 1, '#e39a94'); e(10, 15, 4, 4, '#fff4e6'); for (const [x, y] of [[8, 14], [10, 13], [12, 14], [9, 16], [11, 16], [10, 18]]) p(x, y, '#d9b9a6'); r(16, 12, 6, 3, '#fff0c0'); r(17 + f, 12, 1, 3, '#ef6f80'); e(17, 18, 1, 1, '#fffaf2'); e(20, 18, 1, 1, '#fffaf2'); }],
  cassette: ['카세트', 30, '#6f86a8', (r, e, p, f) => { r(5, 23, 17, 5, '#f4e2c8'); r(5, 25, 17, 1, '#e0c6a2'); p(13, 24, '#c99a6c'); p(13, 27, '#c99a6c'); r(6, 7, 15, 1, '#8ea6c8'); r(6, 8, 1, 3, '#8ea6c8'); r(20, 8, 1, 3, '#8ea6c8'); r(2, 11, 23, 12, '#a9c8ea'); r(2, 11, 23, 1, '#cfe3f7'); for (const x of [6, 21]) { e(x, 17, 3, 3, '#5f7294'); e(x, 17, f % 2 ? 2 : 1, f % 2 ? 2 : 1, '#dfeaf8'); } r(10, 15, 8, 6, '#fff4e0'); r(11, 16, 6, 3, '#ffb6c4'); p(12 + f % 2, 17, '#fff'); p(15 + f % 2, 17, '#fff'); for (const [i, col] of ['#ff9fae', '#ffe08a', '#a8dcb8', '#fff'].entries()) r(10 + i * 2, 13, 1, 1, col); }],
  turntable: ['턴테이블', 45, '#8f6a58', (r, e, p, f) => { r(3, 15, 22, 11, '#e2b88c'); r(3, 15, 22, 1, '#f5d8b3'); r(4, 26, 2, 2, '#b98a62'); r(22, 26, 2, 2, '#b98a62'); r(5, 18, 18, 7, '#a87c5c'); for (const [i, col] of ['#f7a8b4', '#ffe3a0', '#a9cdea', '#fff3e2', '#b5dcb4', '#d3bfec', '#f7a8b4', '#fff3e2'].entries()) r(6 + i * 2, 19 + i % 2, 1, 6 - i % 2, col); r(4, 12, 20, 3, '#fff4e4'); e(11, 11, 7, 2, '#6a5f78'); e(11, 11, 4, 1, '#857a94'); e(11, 11, 2, .6, '#ff9cab'); p([5, 9, 17, 13][f], [11, 9, 11, 13][f], '#c9c0d6'); r(21, 8, 1, 4, '#b9aebf'); p(20, 9, '#b9aebf'); p(19, 10, '#b9aebf'); p(18, 10, '#ef8fa3'); }],
  gramophone: ['축음기', 55, '#a87a4a', (r, e, p, f) => { r(6, 20, 15, 7, '#cf9a6c'); r(6, 20, 15, 1, '#eac196'); r(5, 27, 17, 1, '#b27e54'); r(9, 23, 9, 2, '#e2b083'); e(12, 19, 6, 1, '#6a5f78'); p([7, 11, 17, 13][f], 19, '#c9c0d6'); r(22, 21, 2, 1, '#b9aebf'); p(24, [20, 21, 22, 21][f], '#ef8fa3'); r(18, 13, 2, 7, '#e5b45c'); r(16, 12, 3, 2, '#e5b45c'); e(10, 8, 8, 7, '#f7d07c'); e(9, 8, 6, 5, '#ffe9b8'); e(10, 9, 3, 3, '#f2c266'); e(11, 10, 1, 1, '#b9803e'); for (const [x, y] of [[4, 4], [15, 3], [3, 12], [14, 14]]) p(x, y, '#fff6dc'); }],
  musicbox: ['오르골', 40, '#b3945c', (r, e, p, f) => {
    // 흰 받침에 금테를 두르고, 유리 덮개 안에서 금빛 별이 돈다
    const W0 = '#fffdf9', S0 = '#f0e8dc', G = '#e8c46c', H = '#fff0b8', D = '#cfa24c', A = '#eef5f8';
    e(13, 8, 8, 7, A); r(5, 8, 17, 11, A); r(7, 5, 1, 9, '#ffffff'); r(8, 3, 1, 3, '#ffffff'); r(20, 8, 1, 9, '#dde9ef'); r(12, 0, 3, 1, G); p(13, -1, H);
    const star = [['.....G.....', '....GHG....', '....HHG....', 'GGGHHGGGGGG', '.GHHGGGGGD.', '..GGGGGGD..', '..GGGGGGD..', '.GGGD.GGGD.', '.GD.....DD.'], ['...G...', '..GHG..', '..HHG..', 'GGHHGGG', '.GHGGD.', '.GGGGD.', '.GGGGD.', '.GD.GD.', '.D...D.'], ['.G.', '.H.', '.H.', 'GHD', 'GHD', 'GHD', '.G.', '.G.', '.D.'], ['...G...', '..GHG..', '..GHH..', 'GGGHHGG', '.DGGHG.', '.DGGGG.', '.DGGGG.', '.DG.DG.', '.D...D.']][f];
    r(13, 14, 1, 5, D); star.forEach((row, j) => [...row].forEach((k, i) => k !== '.' && p(13 - (row.length >> 1) + i, 5 + j, { G, H, D }[k])));
    for (const [n, [x, y]] of [[7, 15], [19, 4], [19, 15]].entries()) p(x, y, (n + f) % 2 ? G : '#f6e6b8');
    r(3, 19, 21, 1, G); r(3, 19, 7, 1, H); r(4, 20, 19, 6, W0); r(20, 20, 3, 6, S0); r(2, 26, 23, 1, G); r(2, 26, 8, 1, H); r(4, 27, 3, 1, D); r(20, 27, 3, 1, D);
    for (const x of [6, 17]) { p(x, 22, G); p(x + 1, 23, G); p(x + 2, 23, G); p(x + 3, 22, G); p(x, 24, '#f3dca2'); p(x + 3, 24, '#f3dca2'); } p(13, 21, G); r(12, 22, 3, 2, G); p(13, 22, H); p(13, 24, G);
    r(25, 22, 2, 1, D); p(26, 21 + f % 2, D); p(26, 20 + f % 2 * 3, H);
  }],
  suitcase: ['가방 턴테이블', 35, '#7d9c93', (r, e, p, f) => {
    // 여행 가방 뚜껑을 열면 나오는 턴테이블
    const M = '#b5e0d0', L = '#d8f2e8', D = '#8fc4b2', G = '#e6c37a';
    r(4, 2, 19, 13, M); r(4, 2, 19, 1, L); r(6, 4, 15, 10, '#fff8ec'); r(6, 10, 15, 4, '#f3e3cc'); r(6, 10, 15, 1, '#e2cba9'); r(11, 5, 5, 4, '#ffc9d3'); r(12, 6, 3, 2, '#fff');
    r(2, 15, 23, 4, '#fff3e0'); r(2, 15, 23, 1, '#fffcf4'); e(10, 16, 7, 1.6, '#5f566e'); e(10, 16, 4, .6, '#837996'); r(9, 16, 3, 1, '#ff9cab'); p([5, 8, 15, 12][f], [16, 15, 16, 17][f], '#c9c0d6');
    r(20, 13, 2, 3, G); p(19, 14, '#b9aebf'); p(18, 15, '#b9aebf'); p(17, 15, '#ef8fa3'); p(22, 17, '#ef8fa3');
    r(2, 19, 23, 8, M); r(2, 19, 23, 1, L); r(2, 26, 23, 1, D); r(2, 25, 2, 2, G); r(23, 25, 2, 2, G); r(2, 19, 2, 2, G); r(23, 19, 2, 2, G); r(6, 19, 3, 3, G); r(18, 19, 3, 3, G); p(7, 20, '#fff2c8'); p(19, 20, '#fff2c8'); r(10, 22, 7, 1, '#c99a6c'); r(10, 23, 1, 1, '#c99a6c'); r(16, 23, 1, 1, '#c99a6c');
  }],
  vintage: ['빈티지 라디오', 50, '#8a5f45', (r, e, p, f) => {
    // 윗부분이 둥근 옛날 나무 라디오
    const B = '#cf9a6d', L = '#e9bf94', D = '#a87350';
    e(13, 10, 10, 9, B); r(3, 10, 21, 16, B); for (let i = 0; i < 9; i++) p(5 + i, [8, 6, 5, 4, 3, 3, 2, 2, 2][i], L); r(2, 26, 23, 1, D); r(4, 27, 3, 1, D); r(20, 27, 3, 1, D);
    e(13, 11, 7, 6, '#fff1d6'); r(6, 11, 15, 5, '#fff1d6'); for (const x of [8, 11, 15, 18]) r(x, x === 8 || x === 18 ? 8 : 6, 1, x === 8 || x === 18 ? 8 : 10, D); r(6, 11, 15, 1, D); r(13, 5, 1, 11, D);
    r(6, 18, 15, 6, '#8f6048'); r(7, 19, 13, 4, '#ffe9a8'); for (let x = 8; x < 20; x += 2) p(x, 19, '#c99a5c'); r(9 + f, 20, 1, 3, '#ef6f80'); r(7, 22, 13, 1, '#f7d888'); p(4, 21, '#f3d9a4'); p(4, 22, '#c99a5c'); p(22, 21, '#f3d9a4'); p(22, 22, '#c99a5c');
  }],
  jukebox: ['주크박스', 70, '#a8607a', (r, e, p, f) => { e(13, 9, 10, 9, '#ff9fb4'); r(3, 9, 21, 18, '#ff9fb4'); r(3, 27, 21, 1, '#c97a92'); e(13, 10, 7, 6, '#fff1c4'); r(6, 10, 15, 7, '#fff1c4'); e(13, 9, 4, 2, '#6a5f78'); e(13, 9, 1, .6, '#ffb0c0'); for (const [i, [x, y]] of [[4, 14], [4, 9], [7, 4], [13, 1], [19, 4], [22, 9], [22, 14]].entries()) r(x, y, 1, 2, ['#ffe98a', '#a9e4f5', '#c8f0c0', '#fff'][(i + f) % 4]); r(8, 14, 11, 2, '#f7c9d4'); for (let x = 8; x < 19; x += 2) p(x, 14, '#fff'); r(6, 19, 15, 7, '#ffe3a8'); for (let x = 7; x < 21; x += 3) r(x, 19, 1, 7, '#f0a07c'); e(13, 22, 2, 2, '#ff7f9a'); p(13, 21, '#fff'); }],
};
const playerArt = {};
function player(id, f = 0) { return (playerArt[id + f] ??= giftArt([0, PLAYERS[id][2], (a, b, d) => PLAYERS[id][3](a, b, d, f)])); }
const PLAYER_LOW = 62;
/** 음악 소품이 놓인 자리: [왼쪽 x, 폭, 위 y, 아래 y] */
function playerAt(id = using().music) { const s = player(id), x = (W >= 130 ? hangAt() + 14 : Math.round(W / 2) + 6) - (s.width >> 1); return [x, s.width, PLAYER_LOW - s.height, PLAYER_LOW]; }
function drawPlayer(id) { const on = !trial && playing(), s = player(id, on ? Math.floor(time * 4) % 4 : 0), [x, w, y] = playerAt(id); px(x + 1, PLAYER_LOW - 1, w - 2, 2, 'rgba(50, 30, 30, .17)'); c.drawImage(s, x + wobble('music'), y); }
DECO.music = { name: '음악', items: { '': ['없음', 0, () => {}], ...Object.fromEntries(Object.entries(PLAYERS).map(([id, [name, price]]) => [id, [name, price, () => drawPlayer(id)]])) } };
ICONS.note = { rows: ['.....KKKKKKK.', '....KPPPPPPPK', '....KPPPPPPPK', '....KPKKKKKPK', '....KPK...KPK', '....KPK...KPK', '..KKKPK.KKKPK', '.KPPPPKKPPPPK', 'KPPPPPKPPPPPK', 'KPPPPK.KPPPK.', '.KKKK...KKK..'], pal: { K: '#c78a9b', P: '#ffc3d0' } };
/** 새 답변을 알리는 말풍선 */
ICONS.reply = { rows: ['.KKKKKKKKK.', 'KWWWWWWWWWK', 'KWWWWWWWWWK', 'KWRWWRWWRWK', 'KWWWWWWWWWK', 'KWWWWWWWWWK', '.KKWWKKKKK.', '..KWK......', '..KK.......'], pal: { K: '#b8667c', W: '#ffffff', R: '#ef7f97' } };
const BULBS = ['#f7cf5a', '#ef8b7d', '#8fd08a', '#8cc4ee'];
const sag = x => 1 + Math.round(Math.sin((x % 28) / 28 * Math.PI) * 4);
const rope = col => { for (let x = 0; x < W; x++) lx(x, sag(x), 1, 1, col); };
const ring = (x, y, a, b, col) => { for (let j = -b; j <= b; j++) { const v = Math.round(Math.sqrt(1 - (j / (b + .6)) ** 2) * a); px(x - v, y + j, v * 2 + 1, 1, col); } };
const stand = () => { lx(W - 25, 48, 23, 2, '#d3a06c'); lx(W - 25, 50, 23, 1, '#a8764f'); lx(W - 23, 51, 2, 11, '#a8764f'); lx(W - 6, 51, 2, 11, '#a8764f'); };
const hangX = () => (W < 130 ? 63 : 76);
/** 밤에 방을 밝히는 빛: [가로, 세로, 크기, 색] */
const GLOW = { '': [W => W - 14, 38, 1, '255, 206, 110'], fire: [W => W - 19, 52, 1.15, '255, 168, 84'], candle: [W => W - 14, 36, .85, '255, 196, 110'], lava: [W => W - 14, 36, .9, '255, 130, 214'], chandelier: [() => hangX(), 12, 1.5, '255, 220, 140'], lantern: [W => W - 14, 32, 1.05, '255, 212, 130'], projector: [W => W - 14, 38, 1.3, '150, 160, 255'] };
const pole = () => { lx(W - 15, 38, 2, 22, '#8a6a52'); lx(W - 19, 59, 10, 2, '#8a6a52'); };
function plank(a, b) { px(0, FLOOR, W, H - FLOOR, a); for (let y = FLOOR + 7, k = 0; y < H; y += 8, k++) { px(0, y, W, 1, b); for (let x = (k % 2) * 22 + 10; x < W; x += 44) px(x, y - 7, 1, 7, b); } }
function tile(a, b) { for (let y = FLOOR, k = 0; y < H; y += 6, k++) for (let x = 0, i = 0; x < W; x += 9, i++) px(x, y, 9, 6, (i + k) % 2 ? a : b); }
/** 방 전체에 씌우는 빛을 색 하나에 미리 입힌다. 창 앞에 걸린 것은 빛을 씌운 뒤에 그리기 때문이다. */
let litOf = null, litMap = new Map();
function lit(col) {
  const e = env(); if (litOf !== e) { litOf = e; litMap = new Map(); }
  if (!litMap.has(col)) { const mul = (q, m, a) => '#' + [1, 3, 5].map(i => { const v = parseInt(q.slice(i, i + 2), 16); return Math.round(v * (1 - a) + v * parseInt(m.slice(i, i + 2), 16) / 255 * a).toString(16).padStart(2, '0'); }).join(''); const full = col.length === 4 ? '#' + [...col.slice(1)].map(q => q + q).join('') : col; litMap.set(col, mul(mul(mixc(full, '#fffaf8', .42 - e.dark * .3), '#ffd3b4', e.warm * .55), '#a29fd8', e.dark)); }
  return litMap.get(col);
}
const lx = (x, y, w, h, col, glow) => px(x, y, w, h, glow ? col : lit(col));
/** 지금 방에 놓인 것. 가게에서 미리 볼 때는 trial이 대신한다. */
let trial = null, lampOn = false;
/** 조명을 직접 켜거나 껐을 때. null이면 어두워질 때 저절로 켜진다. */
let lampSet = null;
const using = () => trial ?? BAG.use;
const paint = (slot, arg) => (DECO[slot].items[using()[slot]] ?? DECO[slot].items[''])[2](arg);
function drawRoom(t) {
  const r = roomOf(), u = using();
  paint('wall', r); px(0, FLOOR - 4, W, 4, r.board); px(0, FLOOR - 1, W, 1, r.seam); paint('floor', r);
  const wx = 14, wy = 7, ww = 36, wh = 30;
  px(wx - 3, wy - 3, ww + 6, wh + 6, '#a8764f'); px(wx - 2, wy - 2, ww + 4, wh + 4, '#c89467'); drawOutside(wx, wy, ww, wh, t);
  px(wx - 5, wy + wh + 3, ww + 10, 3, '#d9a678'); px(wx - 5, wy + wh + 5, ww + 10, 1, '#a8764f');
  // 좁은 방에서는 고른 벽 장식이 선반 자리에 걸린다
  const wide = W >= 130, sx = W - 46;
  if (wide || !u.hang) {
    px(sx, 24, 34, 3, '#c89467'); px(sx, 26, 34, 1, '#a8764f'); px(sx + 4, 27, 2, 2, '#a8764f'); px(sx + 28, 27, 2, 2, '#a8764f');
    [['#d9796b', 3, 11], ['#f0c46c', 3, 9], ['#6f9fb8', 4, 12], ['#8fb488', 3, 10]].reduce((x, [col, w, h]) => { px(x, 24 - h, w, h, col); px(x, 24 - h + 2, w, 1, 'rgba(255,255,255,.55)'); return x + w; }, sx + 3);
    px(sx + 22, 18, 8, 6, '#e9e0d2'); px(sx + 22, 18, 8, 1, '#fffaf0'); px(sx + 29, 19, 1, 5, '#cfc3b0'); drawPot(sx + 22);
    for (let i = 0; i < Math.min(4, trial ? 0 : P.water ?? 0); i++) px(sx + [22, 28, 24, 29][i], [13, 15, 8, 11][i], 2, 2, ['#ff8fa8', '#ffd84d'][i % 2]);
  }
  if (wide || u.hang) paint('hang', (wide ? Math.round((58 + sx) / 2) : sx + 14) + wobble('hang'));
  paint('rug', r); paint('bed', r); paint('music', r);
  u.prop.forEach((id, k) => { const s = thing(id), x = k ? (u.lamp === 'fire' ? W - 50 : W - 39) : u.bed === 'bed' ? 41 : 38, y = k ? 63 : 66; const z = id.startsWith('선물/') ? x - ((s.width - 13) >> 1) + (k ? -2 : 4) : x; px(z, y - 1, s.width - 1, 2, 'rgba(50, 30, 30, .17)'); c.drawImage(s, z + wobble(id), y - s.height); });
  c.fillStyle = `rgba(255, 250, 248, ${.42 - env().dark * .3})`; c.fillRect(0, 0, W, H);
}
/** 빛을 씌운 뒤에 그리는 것: 창살, 커튼, 조명, 천장 */
function drawFront() {
  const on = lampOn || (lampSet ?? env().dark > .16), r = roomOf();
  lx(31, 7, 2, 30, '#c89467'); lx(14, 21, 36, 2, '#c89467');
  paint('curtain', r); using().curtain === 'none' || lx(7, 1, 50, 2, '#8a5d3c');
  paint('lamp', on); paint('top');
}
/** 다른 크기의 화면에 방을 한 장 그린다. */
function roomShot(w, use, front = true) {
  const s = document.createElement('canvas'), keep = [c, W, trial]; s.width = w; s.height = H; c = s.getContext('2d'); W = w; trial = use;
  try { drawRoom(time); if (front) { drawLight(); drawFront(); } } finally { [c, W, trial] = keep; }
  return s;
}
const LAMPS = { fire: [163, 32, 36, 32], candle: [174, 28, 26, 34], lava: [174, 22, 26, 40], chandelier: [62, 0, 29, 22], projector: [174, 32, 26, 30] };
const CROP = { wall: [58, 3, 24, 18], floor: [60, 54, 32, 24], curtain: [6, 0, 52, 44], rug: [54, 63, 92, 21], hang: [94, 7, 26, 28], top: [56, 0, 44, 16], lamp: [174, 21, 26, 41], bed: [1, 42, 41, 34] };
/** 가게 칸에 넣을 그림. 그 물건을 놓은 방에서 그 자리만 오려 온다. */
function decoIcon(slot, id) {
  if (slot === 'prop') return picture(id);
  if (slot === 'music') return id ? picture(`음악/${id}`, 1.5) : picture('note');
  const s = document.createElement('canvas'), [x, y, w, h] = (slot === 'lamp' && LAMPS[id]) || CROP[slot], keep = [S.hour, S.season]; s.width = w; s.height = h; S.hour = 'day'; lampOn = slot === 'lamp';
  const at = slot === 'wall' ? { hang: '' } : slot === 'floor' ? { rug: 'none' } : {};
  if (SCENES[id] && slot === 'wall') { const k = [c, W]; W = 116; c = document.createElement('canvas').getContext('2d'); DECO.wall.items[id][2](); [c, W] = k; s.width = 66; s.height = 46; s.getContext('2d').drawImage(MURALS[id + 116], -50, -3); s.className = 'shot'; s.style.width = '66px'; S.hour = keep[0]; return s; }
  if (slot === 'wall') { const k = [c, W]; c = s.getContext('2d'); W = 60; c.translate(-6, id === 'panel' ? -20 : -3); DECO.wall.items[id][2](roomOf()); [c, W] = k; }
  else if (slot === 'floor') { const k = [c, W]; c = s.getContext('2d'); W = 60; c.translate(-6, -FLOOR - 2); DECO.floor.items[id][2](roomOf()); [c, W] = k; }
  else s.getContext('2d').drawImage(roomShot(200, { ...BARE, [slot]: id }, slot !== 'rug' && slot !== 'bed' && slot !== 'hang'), x, y, w, h, 0, 0, w, h);
  S.hour = keep[0]; lampOn = false; const m = Math.min(2, 66 / w, 40 / h); s.className = 'shot'; s.style.width = `${Math.round(w * (m >= 1.5 ? m : Math.max(1, m)) * (w > 66 ? 66 / w : 1))}px`; return s;
}

/* ---------- 펫이 주는 선물 ----------
   간식 도장 여섯 개를 다 모으면 받는 가구. 가게에서는 팔지 않고, 펫마다 물건이 다르다.
   채운 자리만 그리면 옅은 윤곽선은 둘레에 저절로 둘러진다. r 네모, e 동그라미, p 점. */
const GIFTS = {
  '고양이/cheese': ['캣타워', '#b98a62', (r, e, p) => { r(5, 25, 16, 2, '#e8c79c'); r(7, 15, 3, 10, '#d8b48a'); for (let y = 16; y < 25; y += 2) r(7, y, 3, 1, '#c49a6c'); r(16, 8, 3, 17, '#d8b48a'); for (let y = 9; y < 25; y += 2) r(16, y, 3, 1, '#c49a6c'); r(3, 13, 11, 2, '#ffe2b0'); r(12, 6, 11, 2, '#ffe2b0'); r(13, 5, 9, 1, '#fff3da'); r(4, 12, 9, 1, '#fff3da'); r(21, 8, 1, 4, '#c49a6c'); e(21, 13, 1.5, 1.5, '#ff9cab'); }],
  '고양이/mackerel': ['생선 쿠션', '#7f9fb8', (r, e, p) => { e(11, 21, 8, 5, '#a9cbe4'); e(11, 23, 6, 3, '#e6f2fa'); r(18, 20, 2, 3, '#a9cbe4'); r(20, 17, 3, 3, '#8ab4d4'); r(20, 23, 3, 3, '#8ab4d4'); r(20, 19, 2, 5, '#8ab4d4'); p(6, 20, '#4a5a6a'); p(6, 19, '#fff'); for (const x of [10, 13, 16]) { p(x, 18, '#7fabcf'); p(x + 1, 19, '#7fabcf'); p(x, 20, '#7fabcf'); } }],
  '고양이/tuxedo': ['피아노', '#6d6078', (r, e, p) => { r(5, 9, 16, 17, '#94879f'); r(5, 9, 16, 1, '#b3a7bf'); r(4, 17, 18, 2, '#b3a7bf'); r(5, 19, 16, 3, '#fffdf8'); for (const x of [7, 9, 12, 14, 16, 19]) r(x, 19, 1, 2, '#6d6078'); r(9, 11, 8, 5, '#fff8ea'); r(10, 12, 6, 1, '#cbbfd4'); r(10, 14, 6, 1, '#cbbfd4'); r(8, 24, 10, 2, '#7f7289'); p(12, 24, '#ffd97a'); p(14, 24, '#ffd97a'); }],
  '고양이/calico': ['털실 바구니', '#b08a68', (r, e, p) => { e(8, 16, 4, 4, '#ffb3c4'); e(17, 16, 4, 4, '#b9d8f2'); e(13, 13, 4, 4, '#ffe08a'); for (const [x, y, c] of [[6, 15, '#ff8fa9'], [8, 14, '#ff8fa9'], [17, 13, '#8dbce4'], [19, 15, '#8dbce4'], [12, 11, '#f2c04e'], [14, 13, '#f2c04e'], [12, 14, '#f2c04e']]) r(x, y, 2, 1, c); for (let y = 18; y < 27; y++) { const v = y > 24 ? 7 : 8; for (let x = -v; x < v; x++) p(13 + x, y, ((x + 20) >> 1) + (y >> 1) & 1 ? '#e6bd8c' : '#d3a26e'); } r(5, 18, 16, 1, '#f5d9b3'); }],
  '고양이/siamese': ['도자기 꽃병', '#8ba3c4', (r, e, p) => { for (const [x, y] of [[8, 9], [17, 8], [13, 6]]) { r(13 + (x > 13) - (x < 13), y + 2, 1, 14 - y, '#86b98a'); e(x, y, 2.4, 2.4, '#ffd3de'); p(x, y, '#ffd97a'); } r(9, 12, 2, 1, '#86b98a'); r(15, 11, 2, 1, '#86b98a'); r(11, 15, 5, 3, '#f4f9ff'); e(13, 22, 5, 5, '#f4f9ff'); r(9, 20, 9, 1, '#8fb4e0'); r(9, 24, 9, 1, '#8fb4e0'); for (const x of [10, 13, 16]) { p(x, 22, '#6f9bd2'); p(x - 1, 22, '#b4cdea'); p(x + 1, 22, '#b4cdea'); } }],
  '고양이/blue': ['마트료시카', '#b0708a', (r, e, p) => { e(13, 13, 5, 5, '#f28da3'); e(13, 21, 6.5, 6, '#f28da3'); e(13, 13, 3, 3, '#ffe9d9'); r(10, 10, 7, 2, '#a87458'); p(12, 13, '#5a4048'); p(15, 13, '#5a4048'); p(11, 14, '#ffb3b8'); p(16, 14, '#ffb3b8'); r(11, 17, 5, 1, '#ffd97a'); e(13, 22, 4, 3.6, '#fff4e4'); e(13, 22, 1.5, 1.5, '#8fb8e6'); p(13, 22, '#ffd97a'); p(10, 23, '#8fcf8a'); p(16, 23, '#8fcf8a'); }],
  '강아지/shiba': ['오뚝이', '#b8606a', (r, e, p) => { e(13, 19, 8, 8, '#ef7f86'); e(13, 17, 5.5, 4.5, '#ffeedd'); r(9, 14, 3, 1, '#5a4048'); r(15, 14, 3, 1, '#5a4048'); e(10, 17, 1.4, 1.4, '#fff'); e(16, 17, 1.4, 1.4, '#fff'); p(10, 17, '#5a4048'); p(16, 17, '#5a4048'); r(12, 19, 3, 1, '#d9667d'); r(12, 23, 3, 1, '#ffd97a'); r(13, 22, 1, 4, '#ffd97a'); r(7, 22, 2, 1, '#ffd97a'); r(18, 22, 2, 1, '#ffd97a'); }],
  '강아지/maltese': ['화장대 거울', '#c493a4', (r, e, p) => { e(13, 12, 7, 8, '#ffd3de'); e(13, 12, 5, 6, '#e2f2fb'); r(10, 8, 1, 4, '#fff'); r(11, 7, 1, 2, '#fff'); r(15, 13, 1, 3, '#fff'); r(12, 20, 3, 5, '#ffd3de'); r(8, 25, 11, 2, '#ffd3de'); r(11, 3, 5, 2, '#ff9cb4'); p(13, 3, '#ffd3de'); }],
  '강아지/poodle': ['에펠탑', '#8f7a9c', (r, e, p) => { const c = '#c6b2d2', l = '#e2d4ea'; r(13, 2, 1, 5, c); r(12, 6, 3, 6, c); r(11, 12, 5, 1, l); for (let y = 13; y < 27; y++) { const a = Math.round((y - 12) * .42) + 2, w = y < 18 ? 2 : 3; r(13 - a, y, w, 1, c); r(14 + a - w, y, w, 1, c); if (y < 18 && y % 2) p(13, y, c); } r(9, 18, 9, 2, l); r(7, 26, 4, 1, l); r(16, 26, 4, 1, l); p(13, 1, '#ffd97a'); }],
  '강아지/corgi': ['애프터눈 티', '#b993a5', (r, e, p) => { r(13, 6, 1, 20, '#e8c06a'); e(13, 5, 1.6, 1.6, '#ffd97a'); r(9, 12, 9, 1, '#fff'); r(7, 19, 13, 1, '#fff'); r(4, 26, 19, 1, '#fff'); for (const [x, y, c, t] of [[10, 9, '#ffc0d0', '#ef6f80'], [15, 9, '#ffe9a8', '#ef6f80'], [8, 16, '#e3b27a', '#fff3da'], [12, 16, '#cfe8c4', '#fff'], [16, 16, '#e3b27a', '#fff3da'], [5, 23, '#fff3da', '#f28da3'], [10, 23, '#c9a2d8', '#fff'], [15, 23, '#fff3da', '#f28da3'], [19, 23, '#c9a2d8', '#fff']]) { r(x, y, 3, 3, c); r(x, y, 3, 1, t); } }],
  '강아지/golden': ['우체통', '#b0555f', (r, e, p) => { r(11, 21, 5, 6, '#c9a084'); e(13, 11, 6, 6, '#f08a90'); r(7, 11, 13, 10, '#f08a90'); r(7, 20, 13, 1, '#d96f78'); r(9, 11, 9, 2, '#7a3d48'); r(10, 9, 7, 3, '#fffaf2'); p(13, 10, '#f28da3'); r(10, 15, 7, 4, '#ffe3e4'); r(11, 16, 5, 1, '#d96f78'); r(21, 8, 1, 6, '#ffd97a'); r(20, 8, 3, 2, '#ffd97a'); }],
  '강아지/husky': ['눈썰매', '#a5785a', (r, e, p) => { r(4, 25, 17, 1, '#8fb0d2'); r(21, 23, 1, 2, '#8fb0d2'); r(22, 20, 1, 3, '#8fb0d2'); for (const x of [6, 11, 16]) r(x, 21, 1, 4, '#8fb0d2'); r(4, 19, 16, 2, '#e0ad7c'); r(4, 19, 16, 1, '#f3cfa4'); r(5, 14, 6, 5, '#b9d8f2'); r(5, 16, 6, 1, '#fff'); r(8, 13, 1, 6, '#fff'); r(12, 15, 6, 4, '#ffc0cd'); r(12, 17, 6, 1, '#fff'); r(4, 9, 1, 10, '#e0ad7c'); r(3, 9, 2, 1, '#e0ad7c'); }],
  '토끼/white': ['괘종시계', '#8f654a', (r, e, p) => { r(12, 2, 3, 2, '#dcae80'); r(9, 4, 9, 2, '#dcae80'); r(8, 6, 11, 20, '#d09c6c'); r(7, 25, 13, 2, '#dcae80'); e(13, 10, 3.6, 3.6, '#fffaf0'); r(13, 8, 1, 3, '#7a5a4a'); r(13, 10, 3, 1, '#7a5a4a'); r(10, 15, 7, 9, '#8f654a'); r(11, 16, 5, 7, '#fbe6cb'); r(13, 16, 1, 4, '#d9a540'); e(13, 21, 1.5, 1.5, '#ffd152'); }],
  '토끼/dutch': ['풍차', '#a98a80', (r, e, p) => { for (let y = 10; y < 27; y++) { const v = 3 + Math.round((y - 10) * .2); r(13 - v, y, v * 2 + 1, 1, y % 4 ? '#fff4e6' : '#f1dcc8'); } r(10, 7, 7, 3, '#f0a08c'); r(11, 6, 5, 1, '#f0a08c'); r(12, 22, 3, 5, '#c98a6a'); r(12, 15, 3, 3, '#b9dcf0'); for (let i = 1; i < 8; i++) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { p(13 + a * i, 10 + b * i, '#c49a7c'); if (i > 2) { p(13 + a * i, 10 + b * (i - 1), '#fff'); p(13 + a * i, 10 + b * (i - 2), '#dcebf6'); } } e(13, 10, 1.2, 1.2, '#ffd97a'); }],
  '토끼/lop': ['축음기', '#a5754a', (r, e, p) => { e(16, 9, 6, 6, '#ffd48a'); e(17, 8, 4, 4, '#f2b45c'); e(17, 8, 1.6, 1.6, '#c98540'); r(11, 13, 3, 2, '#ffd48a'); r(9, 15, 3, 4, '#ffd48a'); r(5, 20, 16, 6, '#c98f64'); r(5, 20, 16, 1, '#e3b48a'); r(4, 26, 18, 1, '#e3b48a'); r(7, 19, 12, 1, '#5d4a58'); r(10, 23, 6, 1, '#f2d2ac'); r(21, 22, 2, 1, '#ffd48a'); }],
  '토끼/hare': ['그루터기 집', '#8d6a50', (r, e, p) => { r(6, 14, 15, 13, '#c89a72'); r(4, 24, 19, 3, '#c89a72'); e(13, 13, 7.5, 3, '#f6dcb8'); e(13, 13, 4.5, 1.6, '#e5bf92'); e(13, 13, 1.5, .5, '#f6dcb8'); e(13, 23, 3, 4, '#7d5a48'); r(10, 23, 7, 4, '#7d5a48'); p(15, 23, '#ffd97a'); r(8, 18, 1, 5, '#a97c58'); r(19, 17, 1, 6, '#a97c58'); r(4, 21, 3, 3, '#a5d08c'); r(20, 11, 2, 3, '#a5d08c'); r(21, 9, 2, 3, '#8fc078'); p(5, 20, '#ff9cb4'); }],
  '햄스터/golden': ['쳇바퀴', '#9a8fb8', (r, e, p) => { e(13, 14, 9, 9, '#d5cbef'); e(13, 14, 7, 7, '#faf6ff'); for (let a = 0; a < 8; a++) for (let i = 2; i < 7; i++) p(13 + Math.round(Math.cos(a * Math.PI / 4) * i), 14 + Math.round(Math.sin(a * Math.PI / 4) * i), '#e2daf4'); e(13, 14, 1.5, 1.5, '#ffb3c4'); for (let i = 0; i < 9; i++) { p(12 - (i >> 1), 18 + i, '#b3a6dc'); p(14 + (i >> 1), 18 + i, '#b3a6dc'); } r(6, 26, 15, 1, '#b3a6dc'); }],
  '햄스터/winter': ['해바라기', '#b98a3e', (r, e, p) => { for (let a = 0; a < 12; a++) e(13 + Math.cos(a * Math.PI / 6) * 6, 9 + Math.sin(a * Math.PI / 6) * 6, 1.7, 1.7, a % 2 ? '#ffd152' : '#ffe28a'); e(13, 9, 4.4, 4.4, '#a8714c'); for (const [x, y] of [[11, 8], [14, 7], [13, 10], [16, 9], [11, 11], [14, 12]]) p(x, y, '#d0a070'); r(13, 16, 1, 6, '#86b98a'); r(9, 18, 4, 2, '#a5d08c'); r(14, 17, 4, 2, '#a5d08c'); r(8, 21, 11, 2, '#f5b79c'); r(9, 23, 9, 4, '#eda184'); }],
  '햄스터/pearl': ['진주 조개', '#b98aa8', (r, e, p) => { e(13, 14, 9, 7, '#ffd0de'); for (const x of [6, 9, 13, 17, 20]) r(x, 9 + Math.abs(x - 13) / 2, 1, 9 - Math.abs(x - 13) / 2, '#f4adc4'); r(4, 18, 19, 3, '#fff0f4'); e(13, 23, 9, 3.4, '#ffd0de'); r(5, 23, 17, 1, '#f4adc4'); e(13, 18, 3.4, 3.4, '#fbf6ff'); e(14, 19, 2, 2, '#e4daf2'); p(11, 16, '#fff'); p(12, 16, '#fff'); }],
  '곰, 여우, 돼지/brown': ['꿀단지', '#b07a3e', (r, e, p) => { e(13, 20, 8, 7, '#f6bf66'); r(8, 10, 11, 3, '#fbe0ac'); r(7, 12, 13, 2, '#fbe0ac'); for (const [x, h] of [[7, 3], [9, 6], [11, 4], [14, 7], [16, 3], [18, 5]]) r(x, 13, 2, h, '#ffdf7c'); r(9, 20, 9, 4, '#fff6e2'); r(11, 21, 5, 1, '#d99a4a'); r(12, 22, 3, 1, '#d99a4a'); r(16, 4, 1, 7, '#c98f5c'); e(16, 4, 1.6, 2, '#e0ad72'); }],
  '곰, 여우, 돼지/polar': ['이글루', '#93b0cc', (r, e, p) => { for (let y = 0; y < 14; y++) { const v = Math.round(Math.sqrt(1 - ((13 - y) / 14) ** 2) * 11); r(13 - v, 13 + y, v * 2, 1, y % 4 === 3 ? '#c4dcef' : '#f4faff'); } for (const [x, y] of [[9, 14], [16, 14], [6, 18], [12, 18], [18, 18], [4, 22], [21, 22]]) r(x, y, 1, 2, '#c4dcef'); e(13, 22, 5, 4, '#dcebf8'); r(8, 22, 11, 5, '#dcebf8'); e(13, 23, 3, 3, '#6f8cab'); r(10, 23, 7, 4, '#6f8cab'); }],
  '곰, 여우, 돼지/panda': ['대나무', '#6f9a70', (r, e, p) => { for (const [x, y, c] of [[8, 6, '#a9d890'], [13, 2, '#bfe6a6'], [17, 8, '#a9d890']]) { r(x, y, 2, 22 - y, c); for (let k = y + 4; k < 21; k += 5) r(x, k, 2, 1, '#7fb374'); } for (const [x, y] of [[5, 7], [10, 5], [15, 4], [19, 9], [19, 14], [5, 13]]) { r(x, y, 3, 1, '#8cc57e'); r(x + (x < 13 ? 0 : 1), y + 1, 2, 1, '#8cc57e'); } r(6, 21, 15, 2, '#d8d0e0'); r(7, 23, 13, 4, '#c2b8cc'); }],
  '곰, 여우, 돼지/fox': ['단풍나무', '#b0604a', (r, e, p) => { e(13, 9, 8, 6, '#f59a6c'); e(8, 13, 4, 3.4, '#f07f5c'); e(18, 13, 4, 3.4, '#f07f5c'); e(12, 7, 4, 3, '#ffc27a'); for (const [x, y] of [[8, 9], [16, 7], [18, 12], [12, 12], [9, 14]]) r(x, y, 2, 1, '#ffd99a'); r(12, 15, 3, 7, '#a87456'); p(11, 16, '#a87456'); p(15, 17, '#a87456'); r(6, 22, 15, 1, '#a5c98a'); r(6, 23, 15, 3, '#8fa8c4'); r(8, 26, 3, 1, '#8fa8c4'); r(16, 26, 3, 1, '#8fa8c4'); p(8, 22, '#f07f5c'); p(18, 22, '#ffc27a'); }],
  '곰, 여우, 돼지/arctic': ['스노볼', '#8f9cc0', (r, e, p) => { e(13, 13, 8, 8, '#dbecfa'); e(13, 18, 6.4, 3, '#fff'); r(12, 9, 3, 2, '#8fc0a0'); r(11, 11, 5, 2, '#8fc0a0'); r(10, 13, 7, 3, '#8fc0a0'); r(12, 9, 3, 1, '#fff'); r(13, 16, 1, 2, '#a87456'); for (const [x, y] of [[8, 9], [17, 8], [19, 13], [8, 14], [15, 6]]) p(x, y, '#fff'); r(7, 8, 1, 3, '#fff'); r(7, 21, 13, 2, '#e6c8d8'); r(6, 23, 15, 4, '#d3a9c0'); r(11, 24, 5, 1, '#ffe08a'); }],
  '곰, 여우, 돼지/pig': ['돼지 저금통', '#d8849a', (r, e, p) => { e(12, 19, 8, 6, '#ffc3d0'); r(6, 24, 3, 3, '#f7a9bb'); r(15, 24, 3, 3, '#f7a9bb'); r(3, 18, 3, 4, '#ff9fb6'); p(4, 19, '#c46a82'); p(4, 21, '#c46a82'); r(6, 11, 3, 3, '#ff9fb6'); p(8, 17, '#5a4048'); r(12, 13, 5, 1, '#c46a82'); p(20, 16, '#f7a9bb'); p(21, 15, '#f7a9bb'); p(20, 14, '#f7a9bb'); e(14, 8, 3, 3, '#ffd152'); r(14, 7, 1, 3, '#d99a2f'); r(13, 16, 4, 1, '#ffe0e7'); }],
  '새/chick': ['알 둥지', '#a5805a', (r, e, p) => { e(9, 17, 3.4, 4.6, '#fff8e6'); e(17, 17, 3.4, 4.6, '#d3ecf5'); e(13, 15, 3.6, 5, '#ffe3ea'); for (const [x, y, c] of [[8, 16, '#ffd97a'], [12, 12, '#ff9cb4'], [14, 15, '#ff9cb4'], [17, 15, '#8fc4dc']]) p(x, y, c); for (let y = 19; y < 27; y++) { const v = Math.round(10 - Math.max(0, y - 21) * .7); for (let x = -v; x <= v; x++) p(13 + x, y, (x * 3 + y * 5 + 90) % 7 < 2 ? '#b98d5e' : (x + y * 2 + 90) % 5 < 2 ? '#f0d09c' : '#ddb47c'); } p(2, 20, '#ddb47c'); p(24, 19, '#ddb47c'); }],
  '새/tit': ['새집', '#94705a', (r, e, p) => { r(12, 19, 3, 8, '#c49a7a'); r(8, 26, 11, 1, '#a5d08c'); r(7, 9, 13, 10, '#ffe9c8'); for (let i = 0; i < 6; i++) r(12 - i * 1.6, 3 + i, 3 + i * 3.2, 1, '#a9c6e8'); r(4, 9, 19, 2, '#8fb2dc'); e(13, 14, 2.4, 2.4, '#8a6450'); r(12, 18, 3, 1, '#c49a7a'); r(8, 16, 2, 2, '#ffb3c4'); r(17, 16, 2, 2, '#ffb3c4'); p(9, 25, '#ff9cb4'); p(17, 25, '#ffd97a'); }],
  '새/cockatiel': ['새장', '#b0914e', (r, e, p) => { r(12, 1, 3, 1, '#ffdf8a'); r(12, 3, 3, 1, '#ffdf8a'); p(12, 2, '#ffdf8a'); p(14, 2, '#ffdf8a'); for (let y = 4; y < 24; y++) { const v = y < 11 ? Math.round(Math.sqrt(1 - ((11 - y) / 8) ** 2) * 8) : 8; r(13 - v, y, v * 2 + 1, 1, '#f3f9fb'); p(13 - v, y, '#ecc566'); p(13 + v, y, '#ecc566'); for (const q of [-.5, 0, .5]) p(13 + Math.round(v * q), y, '#ecc566'); } r(5, 12, 17, 1, '#ffdf8a'); r(10, 19, 7, 1, '#c98f64'); e(13, 17, 2, 2, '#ffd0dc'); r(4, 24, 19, 3, '#ffdf8a'); r(4, 26, 19, 1, '#ecc566'); }],
  '새/penguin': ['빙수', '#8aa6c0', (r, e, p) => { e(13, 12, 7, 6, '#f6fbff'); e(13, 9, 5, 3.6, '#ffb8c6'); for (const [x, h] of [[8, 3], [11, 5], [14, 4], [17, 3]]) r(x, 10, 2, h, '#ffb8c6'); e(13, 4, 1.8, 1.8, '#ef6f80'); r(14, 1, 1, 2, '#86b98a'); r(18, 7, 2, 4, '#e3b27a'); r(5, 16, 17, 2, '#d5ebf7'); r(6, 18, 15, 3, '#bcdcf0'); r(8, 21, 11, 2, '#bcdcf0'); r(12, 23, 3, 2, '#d5ebf7'); r(9, 25, 9, 2, '#d5ebf7'); r(8, 18, 1, 3, '#fff'); }],
  '판타지/ghost': ['유령 등불', '#8a7cb8', (r, e, p) => { r(12, 2, 3, 1, '#b3a6dc'); p(11, 3, '#b3a6dc'); p(15, 3, '#b3a6dc'); r(9, 5, 9, 2, '#b3a6dc'); r(7, 7, 13, 2, '#c9bfec'); r(8, 9, 11, 13, '#fff3c0'); e(13, 16, 3.6, 5, '#fff'); r(10, 17, 7, 4, '#fff'); p(11, 21, '#fff'); p(13, 21, '#fff'); p(15, 21, '#fff'); p(12, 15, '#6d6078'); p(15, 15, '#6d6078'); p(11, 17, '#ffc4d1'); p(16, 17, '#ffc4d1'); r(8, 9, 1, 13, '#c9bfec'); r(18, 9, 1, 13, '#c9bfec'); r(7, 22, 13, 2, '#c9bfec'); r(9, 24, 9, 3, '#b3a6dc'); }],
  '판타지/dragon': ['보물 상자', '#8d6248', (r, e, p) => { r(4, 7, 18, 5, '#d39a68'); r(5, 6, 16, 1, '#e6b888'); r(6, 8, 14, 4, '#8d6248'); e(13, 16, 8, 4, '#ffd152'); for (const [x, y, c] of [[7, 14, '#fff0b0'], [11, 12, '#fff0b0'], [16, 13, '#fff0b0'], [9, 15, '#8fd3f0'], [14, 14, '#ff9cb4'], [18, 15, '#a5e0b4']]) r(x, y, 2, 2, c); r(3, 17, 20, 10, '#d39a68'); r(3, 17, 20, 2, '#e6b888'); r(6, 17, 2, 10, '#ffd97a'); r(18, 17, 2, 10, '#ffd97a'); r(11, 18, 5, 5, '#ffd97a'); r(13, 20, 1, 2, '#8d6248'); r(3, 26, 20, 1, '#b97f52'); }],
  '판타지/slime': ['물약 솥', '#6b6480', (r, e, p) => { e(13, 19, 9, 7, '#978fb0'); r(4, 13, 19, 2, '#b8b0cf'); e(13, 13, 7.5, 2, '#b4eec4'); e(9, 11, 2.2, 2.2, '#cdf7d6'); e(16, 9, 2.6, 2.6, '#b4eec4'); e(12, 6, 1.6, 1.6, '#cdf7d6'); p(15, 8, '#fff'); p(8, 10, '#fff'); r(7, 17, 2, 4, '#b8b0cf'); r(5, 25, 3, 2, '#978fb0'); r(18, 25, 3, 2, '#978fb0'); r(18, 14, 2, 4, '#b4eec4'); }],
  '판타지/unicorn': ['회전목마', '#b88ab0', (r, e, p) => { p(13, 1, '#ffd97a'); for (let y = 0; y < 7; y++) { const v = Math.round(y * 1.5) + 1; for (let x = -v; x <= v; x++) p(13 + x, 2 + y, Math.floor((x + 30) / 3) % 2 ? '#ffc4d8' : '#fff'); } r(2, 9, 23, 2, '#ffd97a'); r(13, 11, 1, 13, '#ffe9a8'); r(3, 11, 1, 13, '#ffe9a8'); r(23, 11, 1, 13, '#ffe9a8'); for (const [x, y, c] of [[5, 16, '#fff'], [15, 14, '#e4d4fa']]) { r(x + 1, y, 5, 3, c); r(x, y - 2, 2, 3, c); p(x, y - 3, '#ffd97a'); r(x + 2, y - 1, 1, 2, '#ff9cb4'); r(x + 1, y + 3, 1, 2, c); r(x + 5, y + 3, 1, 2, c); p(x + 6, y, '#ff9cb4'); } r(2, 24, 23, 3, '#ffc4d8'); for (let x = 3; x < 24; x += 4) r(x, 25, 2, 1, '#ffd97a'); }],
  '판타지/wisp': ['푸른 모닥불', '#7a9cc8', (r, e, p) => { e(13, 16, 5, 7, '#9fd0fa'); r(12, 5, 2, 5, '#9fd0fa'); r(8, 9, 2, 5, '#9fd0fa'); r(17, 10, 1, 4, '#9fd0fa'); e(13, 18, 3.2, 5, '#d8f0ff'); e(13, 20, 1.8, 3, '#fff'); for (let i = 0; i < 9; i++) { r(5 + i * 2, 21 + (i >> 1), 2, 2, '#c49a7c'); r(20 - i * 2, 21 + (i >> 1), 2, 2, '#b0805e'); } r(5, 21, 2, 2, '#f3d6b4'); r(20, 21, 2, 2, '#f3d6b4'); p(6, 6, '#c8e6ff'); p(20, 5, '#c8e6ff'); }],
  '판타지/gumiho': ['여우 구슬', '#b87a80', (r, e, p) => { e(13, 11, 7, 7, '#ffc2cc'); e(14, 13, 5, 4.6, '#f79aae'); e(10, 8, 1.8, 1.8, '#fff'); r(13, 13, 3, 1, '#ffe0a0'); p(14, 12, '#ffe0a0'); p(14, 14, '#ffe0a0'); r(8, 18, 11, 2, '#ffe08a'); r(6, 20, 15, 4, '#e2707c'); r(6, 20, 15, 1, '#f39aa2'); r(5, 24, 17, 3, '#ffe08a'); r(5, 26, 17, 1, '#ecc566'); for (const x of [7, 19]) r(x, 23, 1, 4, '#ef5f6e'); }],
  '창작/cloud': ['무지개', '#a4b4d0', (r, e, p) => { const col = ['#ffaebb', '#ffd29a', '#fff0a4', '#b9e8bd', '#b3d8f7', '#d2c2f5']; for (let y = 5; y < 23; y++) for (let x = 1; x < 26; x++) { const q = Math.hypot(x - 13, (y - 22)), k = Math.floor((11.5 - q) / 1.2); if (q <= 11.5 && k < 6) p(x, y, col[k]); } for (const x of [5, 21]) { e(x, 24, 4, 2.6, '#fff'); e(x, 22, 2.4, 2.4, '#fff'); r(x - 2, 25, 4, 1, '#dbe8f7'); } }],
  '창작/star': ['망원경', '#7f86b0', (r, e, p) => { for (let i = 0; i < 14; i++) r(5 + i, 15 - Math.round(i * .6), 2, 4 + (i > 9 ? 1 : 0), i > 10 ? '#ffd97a' : i < 3 ? '#e4e0f8' : '#aab4e6'); r(20, 4, 2, 7, '#e0f2fb'); r(8, 14, 8, 1, '#ccd4f6'); r(12, 15, 3, 3, '#ffd97a'); for (let i = 0; i < 9; i++) { p(12 - Math.round(i * .6), 18 + i, '#c89a78'); p(13 - Math.round(i * .6), 18 + i, '#c89a78'); p(14 + Math.round(i * .6), 18 + i, '#c89a78'); p(15 + Math.round(i * .6), 18 + i, '#c89a78'); } r(13, 18, 1, 7, '#b0805e'); p(5, 6, '#ffd97a'); r(4, 7, 3, 1, '#ffd97a'); p(5, 8, '#ffd97a'); }],
  '창작/pudding': ['뽑기 기계', '#b8606a', (r, e, p) => { e(13, 9, 7, 7, '#e8f6fc'); for (const [x, y, c] of [[8, 11, '#ff9cb4'], [11, 12, '#ffd152'], [14, 11, '#8fcf9a'], [17, 12, '#8fb8e6'], [10, 8, '#c9a2d8'], [13, 8, '#ff9cb4'], [16, 8, '#ffd152']]) { e(x, y, 1.4, 1.4, c); } r(8, 4, 1, 3, '#fff'); r(10, 1, 7, 2, '#ef7f8c'); r(8, 15, 11, 9, '#ef7f8c'); r(8, 15, 11, 1, '#ffb0b8'); e(13, 18, 1.8, 1.8, '#fff3da'); r(12, 18, 3, 1, '#c98540'); r(11, 21, 5, 3, '#8a4450'); e(13, 23, 1, 1, '#ffd152'); r(6, 24, 15, 3, '#ffb0b8'); }],
  '창작/alien': ['비행접시', '#7a90a8', (r, e, p) => { e(13, 9, 5, 5.5, '#d3f3f8'); r(10, 6, 1, 3, '#fff'); e(13, 10, 2, 2.4, '#c2ea8e'); p(12, 10, '#4d5a45'); p(14, 10, '#4d5a45'); e(13, 15, 10, 3, '#cdd6ea'); r(5, 14, 17, 1, '#eef2fb'); for (const [x, c] of [[6, '#ff9cb4'], [11, '#ffd97a'], [15, '#a5e0b4'], [20, '#ff9cb4']]) r(x, 16, 1, 1, c); for (let y = 19; y < 27; y++) { const v = 2 + Math.round((y - 18) * .7); r(13 - v, y, v * 2 + 1, 1, y % 3 ? '#fdf9d0' : '#f6f0ae'); } }],
  '창작/can': ['오락기', '#6f7fa8', (r, e, p) => { r(6, 3, 15, 24, '#9fb4e2'); r(6, 3, 15, 4, '#ffb0c0'); r(8, 4, 11, 2, '#fff3c0'); r(8, 8, 11, 8, '#4f5678'); r(12, 9, 3, 1, '#a5e0b4'); r(11, 10, 5, 2, '#a5e0b4'); p(11, 12, '#a5e0b4'); p(15, 12, '#a5e0b4'); p(13, 14, '#ffe08a'); r(5, 17, 17, 3, '#cdd9f4'); r(8, 15, 1, 3, '#6f7fa8'); e(8, 15, 1, 1, '#ef6f80'); r(14, 18, 2, 1, '#ffd152'); r(18, 18, 2, 1, '#ef6f80'); r(10, 22, 7, 3, '#7f93c4'); r(12, 23, 1, 1, '#ffd97a'); r(14, 23, 1, 1, '#ffd97a'); }],
};
const giftKey = id => `선물/${id}`;
function giftArt([, line, draw]) {
  const w = 28, h = 30, m = new Map(), p = (x, y, col) => m.set(`${Math.round(x) + 1},${Math.round(y) + 1}`, col);
  const r = (x, y, a, b, col) => { for (let j = 0; j < Math.round(b); j++) for (let i = 0; i < Math.round(a); i++) p(Math.round(x) + i, Math.round(y) + j, col); };
  const e = (x, y, a, b, col) => { for (let j = Math.floor(-b); j <= b; j++) for (let i = Math.floor(-a); i <= a; i++) if ((i / (a + .3)) ** 2 + (j / (b + .3)) ** 2 <= 1) p(x + i, y + j, col); };
  draw(r, e, p);
  const body = [...m.keys()].map(k => k.split(',').map(Number));
  for (const [x, y] of body) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + a},${y + b}`; m.has(k) || m.set(k, line); }
  const at = [...m.keys()].map(k => k.split(',').map(Number)), x0 = Math.min(...at.map(q => q[0])), y0 = Math.min(...at.map(q => q[1])), s = document.createElement('canvas');
  s.width = Math.max(...at.map(q => q[0])) - x0 + 1; s.height = Math.max(...at.map(q => q[1])) - y0 + 1;
  const t = s.getContext('2d'); for (const [k, col] of m) { const [x, y] = k.split(',').map(Number); t.fillStyle = col; t.fillRect(x - x0, y - y0, 1, 1); } return s;
}
for (const id in GIFTS) DECO.prop.items[giftKey(id)] = [GIFTS[id][0], 1];

/* ---------- 펫 그림 ----------
   인형처럼 두 발로 선 파스텔 도트. 채울 칸만 글자로 찍으면 옅은 색 윤곽선은 여기서 두른다.
   좌표는 발밑 가운데가 (0, 0)이고 위쪽이 음수. */
const PW = 36, PH = 34, OX = 18, OY = 31;
class Dot {
  constructor(line) { this.line = line; this.c = new Map(); this.o = []; this.lines = new Map(); }
  key(x, y) { return (y + OY) * PW + x + OX; }
  /** 글자 그림을 얹는다. edge를 주면 뒤쪽 덩어리와 만나는 자리에 윤곽선을 긋고, line을 주면 그 덩어리만 윤곽선 색이 다르다. */
  put(rows, x, y, pal, { edge = 0, line = this.line, from = -1, to = rows.length } = {}) {
    const h = rows.length, at = (i, j) => j >= 0 && j < h && rows[j][i] && rows[j][i] !== '.';
    if (edge) for (let j = from; j <= to; j++) for (let i = -1; i <= rows[0].length; i++) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) { const k = this.key(x + i, y + j); if (this.c.has(k)) { this.c.set(k, line); } }
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (at(i, j) && y + j < 0) { const k = this.key(x + i, y + j); this.c.set(k, pal[row[i]] ?? pal.A); line === this.line ? this.lines.delete(k) : this.lines.set(k, line); } });
    return this;
  }
  /** 이미 칠한 칸 위에만 덧찍는다. */
  over(rows, x, y, pal) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) row[i] !== '.' && this.px(x + i, y + j, pal[row[i]]); }); return this; }
  px(x, y, col, w = 1, h = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = this.key(x + i, y + j); this.c.has(k) && this.c.set(k, col); } return this; }
  free(x, y, col) { this.o.push([x, y, col]); return this; }
  canvas() {
    const s = document.createElement('canvas'); s.width = PW; s.height = PH; const g = s.getContext('2d');
    const dot = (k, col) => { g.fillStyle = col; g.fillRect(k % PW, Math.floor(k / PW), 1, 1); };
    for (const k of this.c.keys()) for (const d of [1, -1, PW, -PW]) if (!this.c.has(k + d)) dot(k + d, this.lines.get(k) ?? this.line);
    for (const [k, v] of this.c) dot(k, v);
    for (const [x, y, col] of this.o) dot(this.key(x, y), col);
    return s;
  }
}
const flip = rows => rows.map(r => [...r].reverse().join(''));
const cut = (rows, cols, drop) => rows.filter((_, j) => !drop.includes(j)).map(r => [...r].filter((_, i) => !cols.includes(i)).join(''));
const WHITE = '#fffdf9', EYE = '#8a6558', BLUSH = '#ffc9cf', BLUSH2 = '#ffe3e2';
/** l, r은 두 눈의 왼쪽 칸, y는 눈 윗줄. 눈은 2×2에서 안쪽 위 한 칸을 비운 모양. */
function face(d, l, r, y, mood, o = {}) {
  const e = o.eye ?? EYE, b = o.blush ?? BLUSH, b2 = o.blush2 ?? BLUSH2, n = (l + r + 1) / 2;
  if (o.draw) return o.draw(d, l, r, y, mood);
  if (b) { d.px(l - 2, y + 1, b2, 3, 3).px(r + 1, y + 1, b2, 3, 3).px(l - 1, y + 2, b, 2, 1).px(r + 1, y + 2, b, 2, 1); }
  if (o.pad) for (const x of [l, r]) d.px(x - 1, y, o.pad, 4, 2).px(x, y - 1, o.pad, 2, 4);
  const eye = x => {
    if (mood === 'shut') d.px(x - 1, y + 1, e, 3, 1);
    else if (mood === 'happy') d.px(x - 1, y + 1, e).px(x, y, e, 1, 1).px(x + 1, y + 1, e);
    else if (mood === 'yuck') x === l ? d.px(x, y - 1, e).px(x + 1, y, e).px(x, y + 1, e) : d.px(x + 1, y - 1, e).px(x, y, e).px(x + 1, y + 1, e);
    else if (mood === 'love') d.px(x - 1, y, '#ff8fa6').px(x + 1, y, '#ff8fa6').px(x - 1, y + 1, '#ff8fa6', 3, 1).px(x, y + 2, '#ff8fa6');
    else { d.px(x, y, e, 2, 2); d.px(x === l ? x : x + 1, y, o.shine ?? '#d9bfb4'); }
  };
  eye(l); eye(r);
  const open = mood === 'eat' || mood === 'happy' || mood === 'love', m = o.mouthc ?? e;
  if (o.beak) { d.px(n - 1, y + 1, o.beak, 3, 1).px(n, y + 2, open ? '#f08d94' : o.beak); return; }
  if (o.snout) { d.px(n - 1, y + 1, o.snout, 3, 2).px(n - 1, y + 1, o.nose).px(n + 1, y + 1, o.nose); open && d.px(n, y + 3, '#f08d94'); return; }
  if (o.nose) d.px(n, y + 1, o.nose);
  const my = y + (o.nose ? 2 : 1);
  if (o.tri && !open) { d.px(n, my, m).px(n - 1, my + 1, m).px(n + 1, my + 1, m); return; }
  if (open) d.px(n, my, '#f08d94', 1, mood === 'eat' ? 1 : 2); else if (mood === 'yuck') d.px(n, my, m).px(n - 1, my + 1, m).px(n + 1, my + 1, m); else if (mood !== 'shut' || o.nose) o.nose ? d.px(n - 1, my, m).px(n + 1, my, m) : d.px(n - 1, my, m).px(n, my + 1, m).px(n + 1, my, m);
}

/* ---------- 악세사리 ----------
   kind: c 머리 한가운데, s 머리 옆, h 눌러쓰는 모자. 나머지는 그리는 함수가 직접 자리를 잡는다.
   a = { top 정수리 줄, high 귀까지 포함한 맨 윗줄, l·r·y 눈 자리, box 큰 눈 자리, neck 목 줄, nw 목 너비 } */
const fill = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const ITEMS = {
  머리: {
    bow: { name: '리본', kind: 's', line: '#e58aa0', g: ['PP...PP', 'PPPpPPP', 'PP...PP'], pal: { P: '#ffb3c4', p: '#ff94ad' } },
    flower: { name: '꽃', kind: 's', dy: -1, line: '#dc7f9d', g: ['PP.PP', 'PPYPP', '.YYY.', 'PPYPP', 'PP.PP'], pal: { P: '#ffbdd1', Y: '#ffe27d' } },
    berry: { name: '딸기', kind: 'c', line: '#e07c86', g: ['.GGG.', 'RRGRR', 'RWRRR', 'RRRWR', '.RRR.'], pal: { R: '#ff9da3', W: '#fff1e6', G: '#b5dfa8' } },
    cherry: { name: '크림 체리', kind: 'c', line: '#c98f9c', g: ['....G..', '...G...', '..RRR..', '..RWR..', '.CRRRC.', 'CCCCCCC', '.ccCcc.'], pal: { R: '#ff8595', W: '#ffd9dc', G: '#8fc983', C: '#fffaf0', c: '#f5e3d3' } },
    sprout: { name: '새싹', kind: 'c', line: '#5f9e58', g: ['GG...GG', '.GG.GG.', '...S...', '...S...', '...S...'], pal: { G: '#c4ecb2', S: '#93d17f' } },
    crown: { name: '왕관', kind: 'h', dy: -1, line: '#d6ae52', g: ['Y..Y..Y', 'YY.Y.YY', 'YYYYYYY', 'YPYBYPY'], pal: { Y: '#ffe48f', P: '#ffa5b8', B: '#a9d8f7' } },
    lace: { name: '레이스 머리띠', kind: 'h', dy: 1, line: '#cf9fb1', g: ['..WW.WWW.WW..', '.WWWWWWWWWWW.', 'WWPPPPPPPPPWW', 'WP.........PW'], pal: { W: '#fffdfa', P: '#ffb3c8' } },
    devil: { name: '악마 뿔', draw: (d, a, v) => { const h = ['R.', 'RR', 'rR'], x = v.hornx ?? 3, y = a.top - 2 + (v.horny ?? 0), p = { R: '#ee6f88', r: '#ffb3c0' }, t = { edge: 1, to: 2, line: '#a8435d' }; d.put(h, a.x + (v.at?.h?.[0] ?? 0) - x - 1, y, p, t).put(flip(h), a.x + (v.at?.h?.[0] ?? 0) + x, y, p, t); } },
    headset: { name: '헤드셋', line: '#9f8fd6', draw: (d, a, v) => {
      // 머리 윤곽을 따라 띠를 두르고 눈 높이 양옆에 귀마개를 단다
      const t = x => { let j = 0; while (j < a.g.length && (a.g[j][x - a.gx] ?? '.') === '.') j++; return a.gy + Math.max(j, v.band ?? 0); }, h = a.side, p = { B: '#d3c6fb' };
      for (let x = -h; x <= h; x++) { const y = Math.min(t(x), a.y); for (let k = y; k <= Math.max(y, Math.min(a.y, t(x - Math.sign(x)))); k++) d.put(['B'], x, k, p, { line: '#9f8fd6' }); const inner = Math.min(a.y, t(x - Math.sign(x))); for (let k = inner; k < y; k++) d.put(['B'], x - Math.sign(x), k, p, { line: '#9f8fd6' }); }
      for (const s of [-1, 1]) { for (let k = t(s * h); k < a.y; k++) d.put(['B'], s * h, k, p, { line: '#9f8fd6' }); d.put(['PPP', 'PWP', 'PPP', 'PPP'], s * (h + 1) - 1, a.y - 1, { P: '#ffb3c8', W: '#ffe6ec' }, { edge: 1, line: '#e0829f' }); }
      d.px(-h + 1, a.y + 3, '#9f8fd6').px(-h + 2, a.y + 4, '#9f8fd6', 2, 1).px(-h + 4, a.y + 4, '#ffb3c8');
    } },
    halo: { name: '천사 고리', draw: (d, a) => ['.YYYYYYY.', 'Y.......Y', '.YYYYYYY.'].forEach((r, j) => [...r].forEach((c, i) => c === 'Y' && d.free(a.x + i - 4, a.high - 5 + j, j ? '#f5cf6b' : '#ffe48f'))) },
    straw: { name: '밀짚모자', kind: 'h', line: '#cfa765', g: ['...YYYYYYY...', '..YYYYYYYYY..', '..RRRRRRRRR..', 'YYYYYYYYYYYYY'], pal: { Y: '#ffeab0', R: '#ffa9b4' } },
    party: { name: '고깔모자', kind: 'h', line: '#9f8fd6', g: ['...Y...', '...V...', '..VPV..', '..VVV..', '.BVVVP.', '.VVPVV.', 'VBVVVVB'], pal: { V: '#d3c6fb', P: '#ffb3c4', B: '#a9d8f7', Y: '#ffe48f' } },
    cap: { name: '수면모자', kind: 'h', line: '#82a8d2', g: ['.....BBB.....', '...BBBSBBB...', '..BSBBBBBBBB.', '.BBBBBSBBBBBB', 'WWWWWWWWWWWBB', 'WWWWWWWWWWWYY', '...........YY'], dy: 1, pal: { B: '#a9cdf0', S: '#fff3bd', W: '#fffdf9', Y: '#ffe9a0' } },
  },
  얼굴: {
    glasses: { name: '동그란 안경', draw: (d, a) => lens(d, a, '#e58a9c') },
    patch: { name: '반창고', draw: (d, a) => { const x = a.box ? a.r + 2 : a.r, y = a.y + (a.box ? 3 : 2); d.over(['BWWB', 'BWWB'], x, y, { B: '#eeb184', W: '#ffe3c8' }); } },
  },
  목: {
    tie: { name: '나비넥타이', draw: (d, a) => d.put(['BB.BB', 'BBYBB', 'BB.BB'], a.x - 2, a.neck - 1, { B: '#a9d8f7', Y: '#fff0b8' }, { edge: 1, line: '#84b6d8' }) },
    scarf: { name: '목도리', draw: (d, a) => { const w = Math.max(11, a.nw), x = a.x - (w >> 1), r = fill(w, i => 'LM'[i % 2]), p = { L: '#c9b8f2', M: '#efe6ff' }; d.put([r, r], x, a.neck - 1, p, { edge: 1, line: '#a795d8' }).put(['LL', 'MM', 'LL'], a.x + 2, a.neck + 1, p, { edge: 1, line: '#a795d8' }); } },
    bell: { name: '방울', draw: (d, a) => { band(d, a, '#ff9fae'); d.put(['.Y.', 'YWY', 'YoY'], a.x - 1, a.neck, { Y: '#ffe08a', W: '#fff6d0', o: '#c99a4a' }, { edge: 1, line: '#d6ae52' }); } },
    sailor: { name: '세일러 카라', draw: (d, a) => d.put(['NWNNNNNWN', 'NNWNRNWNN', '.NN.R.NN.', '...R.R...'], a.x - 4, a.neck, { N: '#a9cbea', W: '#fffdf9', R: '#ff9fae' }, { edge: 1, line: '#84a9d0' }) },
  },
  등: {
    angel: { name: '천사 날개', back: 1, line: '#b9c6e0', g: ['.....WWW', '...WWWWW', '.WWWWWWW', 'WWWWWWW.', '.WwWWWW.', '..WwWW..', '...WW...'], pal: { W: '#ffffff', w: '#dfe8f7' } },
    fairy: { name: '나비 날개', back: 1, line: '#c79fdc', g: ['...PPPP.', '..PPYPPP', '..PPPPPP', '...PPPPP', '..VVVVV.', '..VYVV..', '...VV...'], pal: { P: '#ffcfe2', V: '#d8c8fa', Y: '#fff3b8' } },
    bat: { name: '악마 날개', back: 1, line: '#65517f', g: ['..D.....', '.DDD...D', 'DDDDDDDD', 'DDPDDPDD', 'DPPDPPDD', 'D..D..DD'], pal: { D: '#9a85b8', P: '#cbb8e2' } },
  },
  옷: {
    maid: { name: '메이드복', line: '#695c80' },
  },
};
const SLOTS = Object.keys(ITEMS);
function band(d, a, col) { const h = a.nw >> 1; d.px(a.x - h, a.neck, col, h * 2 + 1, 1); }
/** 눈마다 둥근 테를 두르고 가운데를 잇는다. */
function lens(d, a, col) {
  const [x1, x2, y1, w, h] = a.box ? [a.box[0], a.box[1], a.y - 3, 6, 6] : [a.l - 1, a.r - 1, a.y - 1, 4, 3];
  for (const x of [x1, x2]) d.px(x, y1 - 1, col, w, 1).px(x, y1 + h, col, w, 1).px(x - 1, y1, col, 1, h).px(x + w, y1, col, 1, h);
  d.px(x1 + w + 1, y1 + (a.box ? 2 : 1), col, x2 - x1 - w - 2, 1);
}
/** 옷은 팔까지 그린 뒤 몸통 모양을 따라 입힌다. from은 옷이 시작하는 줄, hem은 치맛단 줄. arms를 주면 소매도 단다. */
function dressBody(d, o, g, x, y, from, hem, arms) {
  if (worn(o)[4] !== 'maid' || o.pose === 'sleep') return;
  const D = '#8d7fa3', W = '#fffdfa', w = '#ead9e6', line = '#695c80';
  const half = j => Math.max(...[...g[j]].map((c, i) => (c === '.' ? 0 : Math.abs(x + i)))), wide = Math.max(half(hem), half(hem - 1)) + 1, ap = Math.max(2, Math.round(wide * .45));
  const row = (j, h, f, t) => d.put([fill(h * 2 + 1, i => f(Math.abs(i - h)))], -h, y + j, { D, W, w }, t);
  if (arms) {
    // 작은 인형 몸은 소매, 앞치마, 치마를 줄마다 정해 둔 무늬로 찍는다
    for (const [q, z] of arms) d.px(q, z, D, 2, 2);
    for (let j = from; j < hem - 1; j++) d.px(-3, y + j, line, 7, 1).px(-2, y + j, D, 5, 1).px(-1, y + j, D, 3, 1);
    row(hem - 1, 4, c => (c <= 1 ? 'W' : 'D'), { line }); row(hem, 5, c => (c % 2 ? 'w' : 'W'), { line });
    d.px(-1, y + 2, '#ff8fa8', 3, 1).px(0, y + 2, '#ffd9e1'); return;
  }
  for (let j = from; j < hem; j++) {
    const last = j === hem - 1, h = last ? wide - 1 : half(j);
    row(j, h, c => (c <= ap - (j === from ? 1 : 0) ? 'W' : 'D'), { line });
  }
  row(hem, wide, c => (c % 2 ? 'w' : 'W'), { line });
  d.px(-2, y + from, '#ff8fa8', 5, 1).px(0, y + from, '#ffd9e1').px(-2, y + from + 1, '#ff8fa8').px(2, y + from + 1, '#ff8fa8');
}
const worn = o => (o.baby || !o.wear ? [] : o.wear.split('.'));
/** 등에 다는 것은 몸보다 먼저 그린다. half는 몸 반 너비, y는 어깨 줄. */
function dressBack(d, o, half, y) {
  const q = ITEMS.등[worn(o)[3]]; if (!q || o.pose === 'sleep') return;
  const w = q.g[0].length; d.put(q.g, -half - w + 1, y - 3, q.pal, { edge: 1, line: q.line }).put(flip(q.g), half, y - 3, q.pal, { edge: 1, line: q.line });
}
function dress(d, o, v, a) {
  const [h, f, n] = worn(o), low = o.pose === 'sleep', at = v.at ?? {};
  a.x = 0; a.box = v.big ? [a.l - 3, a.r - 1] : null;
  a.high = Math.min(...[...d.c.keys()].map(k => Math.floor(k / PW))) - OY;
  if (!low) { ITEMS.목[n]?.draw(d, a); ITEMS.얼굴[f]?.draw(d, a); }
  const q = ITEMS.머리[h]; if (!q) return;
  if (q.draw) { q.draw(d, a, v); if (h === 'headset') v.poke?.(d, a.top); return; }
  const w = q.g[0].length, t = q.g.length, [dx, dy] = at[q.kind] ?? [0, 0]; let x = -(w >> 1) + dx, y = a.top + dy + (q.dy ?? 0);
  if (q.kind === 'c') y += 1 - t; else if (q.kind === 'h') y += 2 - t;
  else { x += 5; y -= 1; if (a.round) { const m = 5 + dx; let s = a.top; while (s < 0 && !d.c.has(d.key(m, s))) s++; y = s - t + 2 + dy; } }
  d.put(q.g, x, y, q.pal, { edge: 1, line: q.line });
  q.more?.(d, x, y);
  if (q.kind === 'h') v.poke?.(d, a.top);
}

/* ---------- 인형 몸을 쓰는 동물 ---------- */
const HEAD = ['....AAAAAAAAA....', '..AAAAAAAAAAAAA..', '.AAAAAAAAAAAAAAA.', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', '.AAAAAAAAAAAAAAA.', '...AAAAAAAAAAA...'];
/** 선 귀가 달린 머리는 이마가 귀까지 평평하게 이어진다. */
const WIDE = ['.AAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAA.', ...HEAD.slice(2)];
/** up: 머리 위로 솟는 귀. 머리와 한 덩어리라 사이에 선이 없다. drop은 아기일 때 빼는 줄.
    side: 머리 옆으로 늘어지는 귀. 위쪽 세 줄은 이마와 그대로 이어지고 그 아래만 선으로 나뉜다. */
const EARS = {
  cat: { wide: 1, drop: [3], up: ['..AA.........AA..', '.AAAA.......AAAA.', '.AEEAA.....AAEEA.', '.AEEEAA...AAEEEA.'] },
  fold: { wide: 1, drop: [], up: ['.AAAA.......AAAA.', '.EEEAA.....AAEEE.', '.EEAAA.....AAAEE.'] },
  point: { wide: 1, drop: [], up: ['..AA.........AA..', '.AAAA.......AAAA.', '.AEEAA.....AAEEA.'] },
  big: { wide: 1, drop: [3], up: ['..AA.........AA..', '.AAAA.......AAAA.', '.AEEA.......AEEA.', '.AEEAA.....AAEEA.', '.AEEAA.....AAEEA.'] },
  small: { x: -1, base: 2, drop: [], up: ['..AAA.........AAA..', '.AEEEA.......AEEEA.', '.AEEEA.......AEEEA.', '..AAA.........AAA..'] },
  round: { x: -1, base: 3, drop: [], up: ['.AAA...........AAA.', 'AEEAA.........AAEEA', 'AEEAAA.......AAAEEA', 'AAAAAAA.....AAAAAAA', '.AAA...........AAA.'] },
  long: { drop: [3, 4], up: ['....AA.....AA....', '...AAAA...AAAA...', '...AEEA...AEEA...', '...AEEA...AEEA...', '...AEEA...AEEA...', '...AEEA...AEEA...', '...AEEAA.AAEEA...'] },
  flop: { x: -2, drop: [4], side: ['..AA', '.AAA', 'AAAA', 'AAA.', 'AAA.', 'AAA.', 'AAA.', '.A..'] },
  curly: { x: -3, drop: [4], side: ['...AA', '.AAAA', 'AAAAA', 'AAAA.', 'AAAA.', 'AAAA.', 'AAAA.', '.AA..'] },
  lop: { x: -3, drop: [4, 5], side: ['...AA', '..AAA', '.AAAA', 'AAAA.', 'AAAA.', 'AAAA.', 'AAAA.', 'AAAA.', 'AAAA.', '.AA..'] },
};
const BODY = ['.AAAAAAA.', '.AAAAAAA.', 'AAAAAAAAA', 'AAAAAAAAA', 'AAAAAAAAA'];
const TAIL = { cat: ['..AA', '...A', '..AA', '.AA.', 'AA..'], curl: ['.AA.', 'AABA', 'AAAA'], flag: ['..AA', '.AAA', 'AAA.'], fox: ['..BB.', '.BBBB', '.AAAB', 'AAAAA', 'AAAA.'], nub: ['AA', 'AA'], puff: ['AAA', 'AAA', 'AA.'] };
function doll(o, v) {
  const { pose, f, mood, baby } = o, i = Math.floor(f * 4) % 4, low = pose === 'sleep', walk = pose === 'walk', d = new Dot(v.line ?? '#c9ab98'), P = { A: v.c, B: v.b ?? v.c, C: v.l ?? WHITE, E: v.e ?? '#ffd0d3', D: v.d ?? '#c9b3ad', ...v.pal };
  const ear = EARS[v.ear]; let head = ear?.wide ? WIDE : HEAD, hm = v.m, body = BODY, bm = v.bm, l = v.eyes?.[0] ?? 4, r = v.eyes?.[1] ?? 11, ey = v.ey ?? 5;
  if (baby) { const c = [2, 14], q = [3, 8, 9]; head = cut(head, c, q); hm = hm && cut(hm, c, q); body = cut(body, [2, 6], [1, 2]); bm = bm && cut(bm, [2, 6], [1, 2]); l -= 1; r -= 1; ey -= 1; }
  const hw = head[0].length, bw = body[0].length, feet = low ? 0 : 1;
  // 걸을 때는 몸을 가만히 두고 발만 하나씩 살짝 든다
  const lift = walk ? [i === 0, i === 2] : [0, 0];
  const by = -feet - body.length, bx = -Math.floor(bw / 2), hx = -Math.floor(hw / 2);
  const hy = low ? -head.length - 1 : by - head.length + 1;
  if (v.tail) { const wag = i % 2 && !low ? 1 : 0; d.put(TAIL[v.tail], bx + bw - 1, (low ? -TAIL[v.tail].length : by + body.length - TAIL[v.tail].length) - (wag && v.tail !== 'puff' ? 1 : 0), { A: v.tc ?? v.c, B: v.tb ?? v.tc ?? v.c }); }
  v.behind?.(d, hx, hy, hw, i, baby);
  dressBack(d, o, 4, by + 1);
  if (low) { d.put(['AA', 'AA'], hx + 2, -2, { A: v.arm ?? v.c }).put(['AA', 'AA'], hx + hw - 4, -2, { A: v.arm ?? v.c }); }
  else {
    // 발 두 개, 몸통, 팔 두 개
    const fw = 3, joy = mood === 'happy' || mood === 'love' ? 2 : 0;
    [[bx + (baby ? 0 : 1), 0], [bx + bw - fw - (baby ? 0 : 1), 1]].forEach(([x, n]) => d.put(['AAA', 'AAA'], x, -2 - (lift[n] ? 1 : 0), { A: v.foot ?? v.c }));
    d.put(body, bx, by, P); bm && d.over(bm, bx, by, P);
    [[bx - 1, 0], [bx + bw - 1, 1]].forEach(([x, n]) => d.put(baby ? ['AA', 'AA'] : ['AA', 'AA', 'AA'], x, by + 1 - joy, { A: v.arm ?? v.c }, { edge: 1 }));
    dressBody(d, o, body, bx, by, 1, body.length - 1, [[bx - 1, by + 1 - joy], [bx + bw - 1, by + 1 - joy]]);
  }
  const ep = { A: v.ec ?? v.c, E: v.e ?? '#ffd0d3' }, ep2 = { ...ep, A: v.ec2 ?? ep.A };
  if (ear?.up) {
    let q = ear.up; if (baby) q = cut(q, ear.x ? [8, 10] : ear.wide ? [7, 9] : [2, 14], ear.drop);
    const w = q[0].length, m = w >> 1, y = hy - q.length + (ear.base ?? 0), x = hx + (ear.x ?? 0);
    d.put(q.map(t => t.slice(0, m) + '.'.repeat(w - m)), x, y, ep).put(q.map(t => '.'.repeat(m) + t.slice(m)), x, y, ep2);
    // 몸통이나 꼬리와 만나는 턱 쪽에만 선을 긋는다
    d.put(head, hx, hy, P, { edge: 1, from: 4 });
  } else d.put(head, hx, hy, P, { edge: 1 });
  hm && d.over(hm, hx, hy, P);
  v.mid?.(d, hx, hy, hw, i, baby); d.baby = baby;
  face(d, hx + l, hx + r, hy + ey, low ? 'shut' : mood, v);
  if (ear?.side) { const q = baby ? cut(ear.side, [], ear.drop) : ear.side, w = q[0].length; d.put(q, hx + ear.x, hy + 1, ep, { edge: 1, from: 3 }); d.put(flip(q), hx + hw - ear.x - w, hy + 1, ep2, { edge: 1, from: 3 }); }
  v.front?.(d, hx, hy, hw, i, baby);
  dress(d, o, v, { top: hy, l: hx + l, r: hx + r, y: hy + ey, neck: by + 1, nw: 9, g: head, gx: hx, gy: hy, side: hw >> 1 });
  return d.canvas();
}
/* ---------- 제 몸을 가진 캐릭터 ---------- */
/** g는 채울 칸. 눈 자리 eyes, 눈 높이 ey. feet, arms는 색. */
function blob(o, v) {
  const { pose, f, mood, baby } = o, i = Math.floor(f * 4) % 4, low = pose === 'sleep', walk = pose === 'walk', d = new Dot(v.line);
  let g = v.g, [l, r] = v.eyes, ey = v.ey; 
  const mid = v.mid ?? [ey + 2, ey + 3];
  if (baby) { const q = v.cutc ?? [2, g[0].length - 3]; g = cut(g, [...q, ...(v.cutx ?? [])], v.cutr ?? [ey - 1, ey + 3]); l -= q.filter(x => x < l).length + (v.cutx ?? []).filter(x => x < l).length; r -= q.filter(x => x < r).length + (v.cutx ?? []).filter(x => x < r).length; ey -= (v.cutr ?? [ey - 1, ey + 3]).filter(x => x < ey).length; }
  if (low) g = cut(g, [], mid.map(x => x - (baby ? 1 : 0)));
  const w = g[0].length, fly = v.fly && !low ? 2 + (f >= .5 ? 1 : 0) : 0, feet = v.feet && !low ? 1 : 0;
  const x = -Math.floor(w / 2), y = -g.length - fly - feet - (v.hop && walk && i % 2 ? 1 : 0), joy = mood === 'happy' || mood === 'love' ? 2 : 0;
  v.behind?.(d, x, y, w, i, baby);
  dressBack(d, o, (w >> 1) - 1, y + v.ey + 3);
  if (feet) [[-3, 0], [1, 1]].forEach(([q, n]) => d.put(['AAA', 'AAA'], q, -2 - (walk && i === n * 2 ? 1 : 0), { A: v.feet }));
  d.put(g, x, y, v.pal);
  if (v.sleeve && !low) {
    const q = baby ? ['KA', 'KA', 'KA'] : ['KAA', 'KAA', 'KAA'];
    const top = y + ey + (joy ? 1 : 3);
    d.put(q, x + w, top, v.sleeve).put(flip(q), x - q[0].length, top, v.sleeve);
  }
  if (v.arms && !low) [[x - 1, 0], [x + w - 1, 1]].forEach(([q, n]) => d.put((v.armr ?? ['AA', 'AA']).slice(0, baby ? 2 : 9), q, y + (baby && v.armyb ? v.armyb : (v.army ?? ey + 3) - (baby ? 1 : 0)) - joy, { A: v.arms }, { edge: 1 }));
  { const b = g.length - (v.hem ?? 2); dressBody(d, o, g, x, y, Math.min(v.dress ?? v.neck ?? 9, b - 2), b); }
  face(d, x + l, x + r, y + ey, low ? 'shut' : mood, v);
  v.front?.(d, x, y, w, i, baby, low);
  const nk = v.neck ?? 9, nr = g[Math.min(nk, g.length - 1)];
  dress(d, o, v, { top: y + (v.top ?? 0), l: x + l, r: x + r, y: y + ey, neck: y + nk, nw: nr.lastIndexOf(nr.match(/[^.](?=\.*$)/)[0]) - nr.search(/[^.]/) + 1, round: 1, g, gx: x, gy: y, side: (g[ey].length - 2 * g[ey].search(/[^.]/)) >> 1 });
  return d.canvas();
}

/* ---------- 품종 ----------
   m은 얼굴 무늬(17칸), bm은 몸 무늬(11칸). 점은 바탕 그대로. */
const _ = '.................';
const BELLY = ['.........', '..CCCCC..', '..CCCCC..', '..CCCCC..', '..CCCCC..'];
const MUZ = [_, _, _, _, _, '......CCCCC......', '.....CCCCCCC.....', '....CCCCCCCCC....', '....CCCCCCCCC....', '.....CCCCCCC.....', '......CCCCC......'];
const STRIPE = ['.....B..B..B.....', '.....B..B..B.....', '........B........', _, _, '.....CCCCCCC.....', '....CCCCCCCCC....', 'BB..CCCCCCCCC..BB', '....CCCCCCCCC....', 'BB..CCCCCCCCC..BB', '...CCCCCCCCCCC...'];
const MASK = ['.................', _, '........C........', '.CCCC..CCC..CCCC.', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC'];
const BLAZE = ['.......CCC.......', '.......CCC.......', '.......CCC.......', '.......CCC.......', '......CCCCC......', '.....CCCCCCC.....', '....CCCCCCCCC....', '...CCCCCCCCCCC...', '...CCCCCCCCCCC...', '..CCCCCCCCCCCCC..', '...CCCCCCCCCCC...'];
const PNOSE = '#f4a3a8', DNOSE = '#9a7468';
const CAT = { ear: 'cat', tail: 'cat', nose: PNOSE }, DOG = { nose: DNOSE }, BUN = { hornx: 6, horny: 2, ear: 'long', tail: 'puff', nose: PNOSE }, HAM = { ear: 'small', tail: 'nub', nose: PNOSE }, BEAR = { ear: 'round', tail: 'nub', nose: DNOSE }, FOX = { ear: 'big', tail: 'fox', nose: DNOSE };
/** 외계인 얼굴: 바깥쪽 위로 치켜 올라간 큰 눈과 별 모양 반짝임 */
function alienFace(d, l, r, y, mood) {
  const E = '#4d5a45', W = '#ffffff', P = '#ff9fb4', a = l - (d.baby ? 2 : 3), b = r - 1, w = d.baby ? 5 : 6, n = (l + r + 1) / 2, m = y + (d.baby ? 2 : 3);
  const both = (q, top) => d.over(q, a, top, { E, W, P }).over(flip(q), b, top, { E, W, P });
  if (mood === 'shut') { both(['E...E', '.EEE.'], y); d.px(n, m, E); return; }
  if (mood === 'yuck') { both(['EE...', '..EE.', '....E', '..EE.', 'EE...'], y - 2); d.px(n - 1, m, E, 3, 1); return; }
  if (mood === 'happy') both(['.EEE.', 'EEEEE', 'E...E'], y - 1);
  else if (d.baby) both(mood === 'love' ? ['.EEE.', 'EPEPE', 'EPPPE', 'EEPEE', '.EEE.'] : ['.EEE.', 'EWWEE', 'EWEEE', 'EEEWE', '.EEE.'], y - 2);
  else both(mood === 'love' ? ['.EEE..', 'EPEPE.', 'EPPPEE', 'EPPPEE', 'EEPEEE', '.EEEE.'] : ['.EEE..', 'EWWEE.', 'EWWEEE', 'EEEEEE', 'EEEWEE', '.EEEE.'], y - 3);
  if (mood === 'open') d.px(n - 1, m, E, 3, 1); else d.px(n - 1, m, '#86cdf0', 3, 1).px(n, m + 1, '#86cdf0');
}
/** 깡통 얼굴: 까만 점 눈과 짧은 선 입 */
function canFace(d, l, r, y, mood) {
  const E = '#4b4e5c', n = (l + r + 1) / 2, B = '#ffd3d6';
  d.px(l - 1, y + 2, B, 2, 1).px(r + 1, y + 2, B, 2, 1);
  if (mood === 'shut') { for (const x of [l, r]) d.px(x - 1, y, E).px(x, y + 1, E, 2, 1).px(x + 2, y, E); d.px(n, y + 3, E); return; }
  if (mood === 'yuck') { d.px(l, y - 1, E).px(l + 1, y, E).px(l, y + 1, E).px(r + 1, y - 1, E).px(r, y, E).px(r + 1, y + 1, E).px(n, y + 2, E).px(n - 1, y + 3, E).px(n + 1, y + 3, E); return; }
  if (mood === 'love') for (const x of [l, r]) d.px(x - 1, y - 1, '#ff8fa6').px(x + 1, y - 1, '#ff8fa6').px(x - 1, y, '#ff8fa6', 3, 1).px(x, y + 1, '#ff8fa6');
  else for (const x of [l, r]) d.px(x, y, E, 2, 2);
  if (mood === 'open') d.px(n - 1, y + 2, E, 3, 1); else d.px(n - 1, y + 2, '#f2949c', 3, 1).px(n, y + 3, '#f2949c');
}
const horn = (d, y) => d.put(['.A.', '.A.', 'ABA', 'AAA'], -1, y - 4, { A: '#ffeaa6', B: '#fff8dc' }, { edge: 1, line: '#e0bd6c' });
const PETS = [
  ['고양이', {
    cheese: ['치즈', { ...CAT, e: '#ff9cab', line: '#d9ac7c', c: '#ffe2b0', b: '#fbc98a', tc: '#ffe2b0', m: STRIPE, bm: BELLY }],
    mackerel: ['고등어', { ...CAT, line: '#aaa2ae', c: '#e2dee6', b: '#beb7c6', m: STRIPE, bm: BELLY }],
    tuxedo: ['턱시도', { ...CAT, line: '#8d8399', c: '#b3a9c0', e: '#f3c8d0', eye: '#6b5a6e', m: BLAZE, bm: BELLY, foot: WHITE, arm: '#b3a9c0' }],
    calico: ['삼색이', { ...CAT, e: '#ff9cab', line: '#c9ab98', c: WHITE, b: '#ffd7a0', d: '#c4b2b4', ec: '#ffd7a0', ec2: '#c4b2b4', tc: '#c4b2b4', m: ['.BBBBBB...DDDDDD.', '.BBBBBB...DDDDDD.', 'BBBBBB.....DDDDDD', 'BBBBB.......DDDDD', 'BBB...........DDD', 'B...............D', _, _, _, _, _] }],
    siamese: ['샴', { ...CAT, line: '#b99c8c', c: '#fff4e4', d: '#d3b8a9', ec: '#c9aa9b', e: '#e8cfc6', tc: '#c9aa9b', foot: '#c9aa9b', arm: '#d3b8a9', eye: '#6f9fcf', shine: '#d6ecff', mouthc: '#9a7468', nose: '#9a7468', m: [_, _, _, _, '.......DDD.......', '......DDDDD......', '......DDDDD......', '......DDDDD......', '......DDDDD......', _, _] }],
    blue: ['러시안블루', { ...CAT, line: '#93a4bd', c: '#cbd8ea', e: '#e9d3e2', eye: '#5f9a7c', shine: '#d8f2e0', mouthc: '#7d8ea8', nose: '#93a4bd' }],
  }],
  ['강아지', {
    shiba: ['시바', { ...DOG, ear: 'point', tail: 'curl', e: '#ff9cab', line: '#d3a27c', c: '#ffd3a1', tb: '#fff3df', l: '#fff6e8', m: [_, _, '....CC.....CC....', _, '.CC...........CC.', 'CCCC..CCCCC..CCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC', 'CCCCCCCCCCCCCCCCC'], bm: BELLY }],
    maltese: ['말티즈', { ...DOG, ear: 'flop', tail: 'curl', line: '#d6bfb2', c: WHITE, ec: '#f8e9dc', mid: (d, x, y, w) => d.put(['A.A', 'AAA'], Math.floor(x + w / 2) - 1, y - 2, { A: WHITE }) }],
    poodle: ['푸들', { at: { c: [0, -2], h: [0, -1], s: [0, -1] }, ...DOG, ear: 'curly', tail: 'nub', line: '#c79c86', c: '#efcdb6', l: '#fbe6d6', ec: '#e5bba1', m: MUZ, bm: BELLY, mid: (d, x, y, w) => d.put(['..AAAAA..', '.AAAAAAA.', 'AAAAAAAAA'], x + Math.floor(w / 2) - 4, y - 3, { A: '#efcdb6' }) }],
    corgi: ['웰시코기', { ...DOG, ear: 'big', tail: 'nub', e: '#ff9cab', line: '#d6a684', c: '#ffd0a6', m: BLAZE, bm: BELLY, foot: WHITE, arm: WHITE }],
    golden: ['리트리버', { ...DOG, ear: 'flop', tail: 'flag', line: '#d8b27c', c: '#ffeabf', ec: '#f7d397', l: '#fff8e6', m: MUZ, bm: BELLY }],
    husky: ['허스키', { ...DOG, ear: 'point', tail: 'curl', line: '#98a5ba', c: '#c4cfe0', tb: WHITE, eye: '#6f9fcf', shine: '#d6ecff', mouthc: '#7f8da6', nose: '#7f8da6', m: MASK, bm: BELLY, foot: WHITE }],
  }],
  ['토끼', {
    white: ['흰토끼', { at: { s: [0, 1] }, ...BUN, line: '#e6b6bd', c: WHITE }],
    dutch: ['더치', { at: { s: [0, 1] }, ...BUN, line: '#bfa195', c: WHITE, b: '#dcc2b4', ec: '#dcc2b4', m: ['...BBBB...BBBB...', '.BBBBBB...BBBBBB.', 'BBBBBB.....BBBBBB', 'BBBBB.......BBBBB', 'BBBBB.......BBBBB', 'BBBB.........BBBB', 'BBB...........BBB', 'BB.............BB', _, _, _] }],
    lop: ['롭이어', { ...BUN, ear: 'lop', hornx: 3, horny: 0, e: '#ff9cab', line: '#d8b392', c: '#fff0dc', ec: '#f8d9b8' }],
    hare: ['산토끼', { at: { s: [0, 1] }, ...BUN, e: '#ff9cab', line: '#c3a084', c: '#eed3b6', l: '#fff2e2', tc: WHITE, m: MUZ, bm: BELLY }],
  }],
  ['햄스터', {
    golden: ['골든', { ...HAM, e: '#ff9cab', line: '#d9ad7d', c: '#ffd9a3', m: MASK, bm: BELLY }],
    winter: ['정글리안', { ...HAM, line: '#aaa2ae', c: '#d6d0da', b: '#b3aab8', m: MASK.map((r, j) => (j < 3 ? r.slice(0, 7) + 'BBB' + r.slice(10) : r)), bm: BELLY }],
    pearl: ['펄', { ...HAM, line: '#d8c2c0', c: WHITE, b: '#ebe1e4', m: ['.......BBB.......', '.......BBB.......', '........B........', _, _, _, _, _, _, _, _] }],
  }],
  ['곰, 여우, 돼지', {
    brown: ['불곰', { ...BEAR, line: '#bf9880', c: '#e6c6ae', l: '#fff0e0', e: '#ff9cab', m: MUZ }],
    polar: ['북극곰', { ...BEAR, line: '#b9c4d6', c: '#fdfeff', e: '#dfeaf8' }],
    panda: ['판다', { ...BEAR, line: '#8b7f98', c: WHITE, ec: '#9d91aa', e: '#c3b8cd', arm: '#9d91aa', foot: '#9d91aa', pad: '#9d91aa', eye: '#4a3f55', shine: WHITE }],
    fox: ['붉은여우', { ...FOX, line: '#d99a7c', c: '#ffc7a2', tb: WHITE, e: '#ff9cab', m: MASK, bm: BELLY, foot: '#cfa596', arm: '#cfa596' }],
    arctic: ['북극여우', { ...FOX, line: '#a9bcd6', c: '#f7fbff', tb: '#dbe8f7', e: '#dbe8f7' }],
    pig: ['꼬마 돼지', { ear: 'fold', tail: 'nub', line: '#eeacbb', c: '#ffe6e4', ec: '#ffd3d8', snout: '#ffc0cd', nose: '#e995a8' }],
  }],
  ['새', {
    chick: ['병아리', o => blob(o, { neck: 10, g: ['....AAAAAAA....', '..AAAAAAAAAAA..', '.AAAAAAAAAAAAA.', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAACCCCCCCAAAA', '.AACCCCCCCCCAA.', '..ACCCCCCCCCA..', '....CCCCCCC....'], pal: { A: '#fff0a8', C: '#fff9dc' }, line: '#e0c06c', eyes: [3, 10], ey: 5, beak: '#ffbf80', feet: '#ffc98f', arms: '#ffe88c', behind: (d, x, y, w) => d.put(['A.A.', '.AAA'], x + Math.floor(w / 2) - 1, y - 2, { A: '#fff0a8' }) })],
    tit: ['뱁새', o => blob(o, { neck: 10, g: ['....DDDDDDD....', '..DDDDDDDDDDD..', '.DDDDDDDDDDDDD.', 'DDDDDDDDDDDDDDD', 'DDDDDDDDDDDDDDD', 'DDDDDDDDDDDDDDD', 'DDDDDAAAAADDDDD', 'DDDAAAAAAAAADDD', 'DDAAAAAAAAAAADD', 'DDAAAAAAAAAAADD', '.DAAAAAAAAAAAD.', '..AAAAAAAAAAA..', '....AAAAAAA....'], pal: { A: '#fff4e6', D: '#ecc9ae' }, line: '#c79f86', eyes: [3, 10], ey: 5, beak: '#b98f7c', feet: '#d9b29a', arms: '#dfb498', behind: (d, x, y, w, i) => d.put(['..AA', '.AAA', 'AAA.'], x + w - 2, y + 7 - (i % 2), { A: '#dfb498' }) })],
    cockatiel: ['왕관앵무', o => blob(o, { neck: 10, g: ['....AAAAAAA....', '..AAAAAAAAAAA..', '.AAAAAAAAAAAAA.', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'GAAAAAAAAAAAAAG', 'GGGGAAAAAAAGGGG', '.GGGGGGGGGGGGG.', '..GGGGGGGGGGG..', '....GGGGGGG....'], pal: { A: '#fff3b8', G: '#dcdce6' }, line: '#c4b88e', eyes: [3, 10], ey: 5, beak: '#e6d0bc', blush: '#ffb787', blush2: '#ffd9b0', feet: '#e6cfc0', arms: '#c9c9d6', behind: (d, x, y, w) => d.put(['..AA.', '.AA.A', '.AAAA', 'AAAA.'], x + Math.floor(w / 2) - 1, y - 4, { A: '#fff3b8' }) })],
    penguin: ['펭귄', o => blob(o, { g: ['....DDDDDDD....', '..DDDDDDDDDDD..', '.DDDDDDDDDDDDD.', '.DDDDDDDDDDDDD.', 'DDDAAAADAAAADDD', 'DDAAAAAAAAAAADD', 'DDAAAAAAAAAAADD', 'DDAAAAAAAAAAADD', 'DDAAAAAAAAAAADD', '.DDAAAAAAAAADD.', '.DDAAAAAAAAADD.', 'DDAAAAAAAAAAADD', 'DDAAAAAAAAAAADD', 'DDAAAAAAAAAAADD', 'DDAAAAAAAAAAADD', '.DDAAAAAAAAADD.', '..DDAAAAAAADD..'], pal: { A: WHITE, D: '#b4c2dc' }, line: '#8c9cbc', eyes: [3, 10], ey: 5, beak: '#ffcf87', feet: '#ffd39a', arms: '#b4c2dc', army: 10, armyb: 7, armr: ['AA', 'AA', 'AA', 'AA'], mid: [9, 10, 11, 12], cutr: [3, 9, 12, 13], neck: 10 })],
  }],
  ['판타지', {
    ghost: ['꼬마 유령', o => blob(o, { neck: 10, fly: 1, g: ['....HHAAAAA....', '..HHAAAAAAAAA..', '.HHAAAAAAAAAAA.', '.HAAAAAAAAAAAA.', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'SSSSSSSSSSSSSSS', '.SSS.SSSSS.SSS.'], pal: { A: '#f3f0ff', H: '#ffffff', S: '#e3ddfa' }, line: '#b3a6dc', eyes: [3, 10], ey: 5, sleeve: { A: '#f3f0ff', S: '#e3ddfa', K: '#b3a6dc' }, blush2: '#fbdde8', mid: [8, 9], cutr: [4, 9], front: (d, x, y, w, i, b, low) => { if (low) return; const q = x + w + 1, z = y; d.free(q, z - 1, '#ffe08a').free(q, z + 1, '#ffe08a').free(q - 1, z, '#ffe08a').free(q + 1, z, '#ffe08a'); if (i % 2) d.free(q, z - 2, '#ffedb5').free(q, z + 2, '#ffedb5').free(q - 2, z, '#ffedb5').free(q + 2, z, '#ffedb5'); } })],
    dragon: ['꼬마 용', { at: { s: [-5, 0] }, line: '#93c2a2', c: '#cdeed3', l: '#fff6d6', tail: 'flag', bm: BELLY, ear: 0, behind: (d, x, y, w, i, b) => { const u = (i % 2) + (b ? 3 : 0); const W = ['AA...', 'AAAA.', 'AAAAA', '.AAAA', '..AA.']; d.put(W, x - 1, y + 10 - u, { A: '#ffd9b3' }, { line: '#e3ab80' }).put(flip(W), x + w - 4, y + 10 - u, { A: '#ffd9b3' }, { line: '#e3ab80' }); d.put(['.A.', 'AA.', 'AAA'], x + 2, y - 3, { A: '#fff3cf' }, { line: '#d9c08c' }).put(['.A.', '.AA', 'AAA'], x + w - 5, y - 3, { A: '#fff3cf' }, { line: '#d9c08c' }); d.put(['.A.', 'AAA'], x + Math.floor(w / 2) - 1, y - 2, { A: '#ffd9b3' }, { line: '#e3ab80' }); }, m: [_, _, _, _, _, _, '......LLLLL......', '.....LLLLLLL.....', '.....LLLLLLL.....', '......LLLLL......', _], pal: { L: '#e3f8e3' } }],
    slime: ['슬라임', o => blob(o, { neck: 11, dress: 9, hem: 1, g: ['.......AAA.......', '.....AAAAAAA.....', '...AAAAAAAAAAA...', '..AHHAAAAAAAAAA..', '.AHHAAAAAAAAAAAA.', '.AHAAAAAAAAAAAAA.', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAASA', 'ASAAAAAAAAAAASSSA', '.SSSSSSSSSSSSSSS.'], pal: { A: '#c9f2e6', H: '#ffffff', S: '#aee3d4' }, line: '#8ccdbb', eyes: [4, 11], ey: 6, eye: '#5f9688', shine: '#dff7ef', mid: [4, 9], cutr: [3, 9], cutc: [2, 14], cutx: [3, 13] })],
    unicorn: ['유니콘', { hornx: 3, at: { c: [5, 1] }, poke: (d, y) => horn(d, y), tri: 1, ear: 'point', line: '#dcb6d6', c: '#fffafd', e: '#ffd3e2', l: '#ffe8ee', foot: '#e6d3f7', tail: 'fox', tc: '#ffcfe0', tb: '#d8c8fa', m: MUZ, front: (d, x, y, w, i, b) => { const c = x + Math.floor(w / 2); d.put(['.AAA', 'AAAA', 'AAAB', 'AAB.', 'ABB.', 'BB..', 'BB..'], x - 1, y, { A: '#d8c8fa', B: '#ffcfe0' }, { edge: 1, line: '#bfa6e0' }); d.put(['AAA', '.AB'], c + 1, y, { A: '#d8c8fa', B: '#ffcfe0' }, { edge: 1, line: '#bfa6e0' }); horn(d, y); } }],
    wisp: ['도깨비불', o => blob(o, { band: 4, neck: 11, fly: 1, g: ['......A........', '.....AA...A....', '....AAA..AA....', '...AAAAAAAAA...', '..AAAAAAAAAAA..', '.AAAAAAAAAAAAA.', 'AAACCCCCCCCCAAA', 'AACCCCCCCCCCCAA', 'AACCCCCCCCCCCAA', 'AACCCCCCCCCCCAA', 'AACCCCCCCCCCCAA', '.AACCCCCCCCCAA.', '..AAAAAAAAAAA..', '....AAAAAAA....'], pal: { A: '#bfe0fb', C: '#eef8ff' }, line: '#8fbce6', eyes: [3, 10], ey: 7, eye: '#6484b4', mid: [5, 10], cutr: [5, 10], top: 3 })],
    gumiho: ['구미호', { ear: 'big', line: '#e0aeb0', c: WHITE, e: '#ffc2c4', nose: '#d98d92', eye: '#a8656c', pal: { R: '#ffb3b5' }, m: ['........R........', '.......RRR.......', '........R........', _, _, _, _, _, _, _, _], behind: (d, x, y, w, i, b) => { const t = ['.BBB.', 'BBBBB', 'AAAAA', 'AAAAA', '.AAAA', '..AAA'], pal = { A: WHITE, B: '#ffc9c9' }, u = i % 2; [[-4, 1], [-5, 7]].forEach(([q, z], n) => { d.put(t, x + q, y + z + (n ? u : -u) - (b ? 2 : 0), pal, { edge: 1 }); d.put(flip(t), x + w - 5 - q, y + z + (n ? -u : u) - (b ? 2 : 0), pal, { edge: 1 }); }); } }],
  }],
  ['창작', {
    cloud: ['뭉게', o => blob(o, { hem: 1, neck: 9, at: { c: [-2, 0], h: [-1, 1] }, g: ['.....AAAA........', '...AAAAAAAAAA....', '..AAAAAAAAAAAAA..', '..AAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAA.', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', 'ASSAAAAAAAAAAASSA', 'SSSSSSSSSSSSSSSSS', '.SSSS.SSSSS.SSSS.'], pal: { A: '#f1f8ff', S: '#d6e8fb' }, line: '#a7c6e8', eyes: [4, 11], ey: 5, eye: '#7490b8', feet: '#c2daf5', mid: [4, 8], cutr: [3, 8], cutc: [2, 14], cutx: [3, 13], front: (d, x, y, w, i, b, low) => { if (!low) for (const [q, k] of [[-2, 0], [w + 1, 2]]) d.free(x + q, y + 7 + (i + k) % 4, '#9fc8f0').free(x + q, y + 8 + (i + k) % 4, '#c5e0fa'); } })],
    star: ['별콩', o => blob(o, { band: 3, g: ['........A........', '.......AAA.......', '.......AAA.......', '......AAAAA......', 'AAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAA', '.AAAAAAAAAAAAAAA.', '..AAAAAAAAAAAAA..', '..AAAAAAAAAAAAA..', '..AAAAAAAAAAAAA..', '..AAAAAAAAAAAAA..', '.AAAAAAASAAAAAAA.', '.AAAAAS...SAAAAA.', '.AAAA.......AAAA.'], pal: { A: '#fff1b0', S: '#ffe08f' }, line: '#e3c069', eyes: [4, 11], ey: 6, blush: '#ffbfa8', blush2: '#ffe0bc', mid: [9, 10], cutr: [5, 9], cutc: [2, 14], cutx: [3, 13], top: 2, neck: 11 })],
    pudding: ['푸링', o => blob(o, { dress: 9, hem: 1, neck: 10, g: ['...DDDDDDDDD...', '..DDhhDDDDDDD..', '..DDDDDDDDDDD..', '.DDDDDDDDDDDDD.', '.DDADDDDADDDAD.', '.AAAADDAAADAAA.', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', '.AAAAAAAAAAAAA.'], pal: { A: '#fff0bf', D: '#e3b697', h: '#f3d6c0' }, line: '#d3a884', eyes: [3, 10], ey: 6, feet: '#f8dca0', mid: [2, 10], cutr: [2, 10] })],
    alien: ['삐롱', { big: 1, at: { s: [-5, -2], h: [0, -1] }, line: '#8dbb62', c: '#d2f0a0', l: '#e9fbc8', bm: BELLY, draw: alienFace, behind: (d, x, y, w, i, b) => { for (const s of [-1, 1]) { const q = b ? 4 : 5, e = s < 0 ? -q - 2 : q + 1; d.put(['A', 'A', 'A'], s * q, y - 2, { A: '#d2f0a0' }).put(['WA', 'AA'], e, y - 4, { A: '#d2f0a0', W: '#ffffff' }); } } }],
    can: ['깡통', o => blob(o, { hop: 1, g: ['...RRRRRRRRR...', '.RRGGGGGGGGGRR.', 'RRGGGGGGGGGGGRR', 'ORRRRRRRRRRRRRO', 'SOOOOOOOOOOOOOS', 'SAHHAAAAAAAAASS', 'SAHHAAAAAAAAASS', 'SAHHAAAAAAAAASS', 'SAHHAAAAAAAAASS', 'SAHHAAAAAAAAASS', 'SAHHAAAAAAAAASS', '.GGGGGGGGGGGGG.', 'SAHHAAAAAAAAASS', '.GGGGGGGGGGGGG.', 'SAHHAAAAAAAAASS', '.GGGGGGGGGGGGG.', 'SAHHAAAAAAAAASS', '..AAAAAAAAAAA..'], pal: { A: '#f1f2f7', H: '#ffffff', S: '#d9dce6', G: '#c6cad6', R: '#fbfbfe', O: '#9a9fb0' }, line: '#9a9fb0', eyes: [3, 10], ey: 6, draw: canFace, mid: [], cutr: [9, 13, 14], neck: 12 })],
  }],
];
const PET = Object.fromEntries(PETS.flatMap(([g, list]) => Object.entries(list).map(([id, [name, v]]) => [`${g}/${id}`, { g, name, v }])));
const SHEET = new Map(), FRAMES = { sit: 12, walk: 4, eat: 4, sleep: 4 };
/** 같은 그림은 한 번만 만들어 두고 다시 쓴다. */
function petFrame(id, o) {
  const n = FRAMES[o.pose], i = Math.floor(o.f * n) % n, key = [id, o.baby ? 1 : 0, o.pose, i, o.mood, o.wear].join(), q = { ...o, f: i / n }, v = PET[id].v;
  if (!SHEET.has(key)) SHEET.set(key, typeof v === 'function' ? v(q) : doll(q, v));
  return SHEET.get(key);
}

/* ---------- 알 ----------
   묶음마다 하나. m은 껍데기 무늬(15칸 × 17줄). */
const EGG = ['.....AAAAA.....', '...AAAAAAAAA...', '..AAAAAAAAAAA..', '..AAAAAAAAAAA..', '.AAAAAAAAAAAAA.', '.AAAAAAAAAAAAA.', '.AAAAAAAAAAAAA.', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAA', '.AAAAAAAAAAAAA.', '.AAAAAAAAAAAAA.', '..AAAAAAAAAAA..', '....AAAAAAA....'];
const GLOSS = ['...............', '....HH.........', '...HH..........', '...H...........', '..H............', '...............', '...............', '...............', '...............', '...............', '..............S', '..............S', '.............SS', '.............S.', '...........SSS.', '.........SSSS..', '....SSSSSSS....'];
const e_ = '...............';
const EGGS = {
  고양이: { name: '발바닥 알', line: '#d9ac7c', c: '#fff0d2', s: '#f5dcb2', pal: { B: '#fbc98a', P: '#ffa9b4' }, m: ['......B.B......', '......B.B......', '.......B.......', e_, e_, e_, '....PP...PP....', '....PP...PP....', '..PP.......PP..', '..PP..PPP..PP..', '.....PPPPP.....', '.....PPPPP.....', '......P.P......', 'BBB.........BBB', e_, '.BBB.......BBB.', e_] },
  강아지: { name: '얼룩 알', line: '#c79c86', c: '#fff6ea', s: '#eedbca', pal: { B: '#eac7a8', R: '#ffb0a8', Y: '#ffe08a' }, m: ['.....BBBB......', '...BBBBBB......', '..BBBBBBB......', '..BBBBBB.......', '...BBB.........', e_, '..........BBB..', '.........BBBBB.', '.........BBBBBB', 'RRRRRRRRRRRRRRR', 'RRRRRRRRRRRRRRR', '......YYY......', '......YYY......', '.......Y.......', '..BBB..........', '..BBBB.........', '....BB.........'] },
  토끼: { name: '딸기 알', line: '#e8a5b4', c: '#ffe3e8', s: '#f8c8d2', pal: { W: '#fffdf4', G: '#b5dfa8' }, m: ['.....GGGGG.....', '...GGGGGGGGG...', '..GGG.GGG.GGG..', '...G...G...G...', e_, '....W.....W....', '.......W.......', '..W.........W..', '.....W...W.....', e_, '.W.....W.....W.', '....W.....W....', e_, '..W...W...W....', '.........W..W..', '....W..........', e_] },
  햄스터: { name: '해바라기 알', line: '#d3b069', c: '#fff6cf', s: '#f0dfa4', pal: { Y: '#ffd573', B: '#c99b78', G: '#bfe0a6' }, m: [e_, e_, e_, '......YYY......', '....YYYYYYY....', '....YYBBBYY....', '...YYBBBBBYY...', '...YYBBBBBYY...', '...YYBBBBBYY...', '....YYBBBYY....', '....YYYYYYY....', '......YYY......', '...GG..G..GG...', '...GGG.G.GGG...', '.....GGGGG.....', e_, e_] },
  '곰, 여우, 돼지': { name: '숲속 알', line: '#93b58a', c: '#e6f3d8', s: '#cbe0b9', pal: { G: '#a9cf98', B: '#c9a58c', R: '#ff9da3' }, m: [e_, e_, '.......G.......', '......GGG......', '.....GGGGG.....', '....GGGGGGG....', '......GGG......', '.....GGGGG.....', '....GGGGGGG....', '...GGGGGGGGG...', '.......B.......', '.......B.......', '..RR.......RR..', '..RR.......RR..', e_, e_, e_] },
  새: { name: '하늘 알', line: '#8fb4d9', c: '#dff0fd', s: '#c0dcf2', pal: { W: '#ffffff', B: '#a9cbea' }, m: [e_, '.......B.......', '.........B.....', '.....B.........', '.......WWW.....', '.....WWWWWWW...', '.....WWWWWWWW..', '..B............', '............B..', '...WWW.........', '.WWWWWWW....B..', '.WWWWWWWW......', '.........B.....', '...B...........', '......B....B...', e_, e_] },
  판타지: { name: '별밤 알', line: '#a893d8', c: '#e6dcfb', s: '#cdbef0', pal: { Y: '#ffe58f', W: '#fffdf4', V: '#d3c3f5' }, m: [e_, '........W......', e_, '.....YYY.......', '....YYY......W.', '...YYY.........', '...YYY.........', '...YYYY...Y....', '....YYYYYY.....', '.....YYYY......', '...........W...', '.W.............', '......W........', 'VVV....VVV...VV', 'VVVVVVVVVVVVVVV', 'VVVVVVVVVVVVVVV', 'VVVVVVVVVVVVVVV'] },
  창작: { name: '젤리 알', line: '#e3a5c2', c: '#ffe3f0', s: '#f3c5da', pal: { M: '#bdebdc', Y: '#fff0b0', V: '#d8c8fa' }, m: ['.....VVVVV.....', '...VVVVVVVVV...', '..VVVVVVVVVVV..', '..VVVVVVVVVVV..', '..V..VVV..VVVV.', '.....VV....VV..', e_, '...MM......YY..', '...MM......YY..', '.......YY......', '.......YY......', e_, 'M..MM...MM...MM', 'MMMMMM.MMMMMMM.', '.MMMMMMMMMMMMM.', '..MMMMMMMMMMM..', '....MMMMMMM....'] },
};
const CRACK = [[], [[7, 2], [6, 3], [7, 4], [8, 5], [7, 6]], [[7, 2], [6, 3], [7, 4], [8, 5], [7, 6], [6, 7], [5, 8], [4, 7], [3, 8], [2, 9], [8, 7], [9, 8], [10, 7], [11, 8], [12, 7], [13, 8]]];
const zig = i => 8 + [0, 1, 2, 1][i % 4];
/** part: ''(온전한 알), 'top'(위 껍데기), 'low'(아래 껍데기) */
function eggFrame(id, crack = 0, part = '') {
  const key = ['egg', id, crack, part].join(); if (SHEET.has(key)) return SHEET.get(key);
  const v = EGGS[id], d = new Dot(v.line), keep = (i, j) => !part || (part === 'top' ? j < zig(i) : j >= zig(i));
  const only = rows => rows.map((r, j) => [...r].map((c, i) => (keep(i, j) ? c : '.')).join(''));
  d.put(only(EGG), -7, -17, { A: v.c }); d.over(only(v.m), -7, -17, v.pal);
  GLOSS.forEach((r, j) => [...r].forEach((c, i) => { if (keep(i, j) && c !== '.' && (c === 'H' || v.m[j][i] === '.')) d.px(i - 7, j - 17, c === 'H' ? '#ffffff' : v.s); }));
  CRACK[crack].forEach(([i, j]) => d.px(i - 7, j - 17, v.line));
  SHEET.set(key, d.canvas()); return SHEET.get(key);
}

/* ---------- 방 안의 펫 ---------- */
const INK = '#8b7a80';
const isRare = (id = S.id) => RARE.includes(id), groupOf = (id = S.id) => PET[id].g, eggOf = (id = S.id) => EGGS[groupOf(id)];
/** 옷은 이 채팅의 펫만 입는다. */
const wearOf = id => (id === P.id ? P.wear : ['', '', '', '', '']).join('.');
const TOPS = {};
/** 그림에서 가장 윗줄 */
const topRow = (id, baby) => (TOPS[id + baby] ??= (() => { const d = petFrame(id, { pose: 'sit', f: 0, mood: 'open', baby, wear: '' }).getContext('2d').getImageData(0, 0, PW, PH).data; let k = 3; while (!d[k]) k += 4; return Math.floor(k / 4 / PW); })());
const petTop = () => (S.stage ? FEET - OY + topRow(S.id, S.stage === 1) : FEET - 18);
let flat = false;
function shadow(x, w) { if (flat) return; c.fillStyle = 'rgba(90, 60, 75, .2)'; const v = Math.round(w); c.fillRect(Math.round(x) - v, FEET, v * 2, 2); c.fillRect(Math.round(x) - v + 2, FEET + 2, v * 2 - 4, 1); }
const pet = { x: 75, dir: 1, y: 0, state: 'idle', t: 0, next: 2, to: 75, mood: '', squash: 0, rest: 0, hop: 4 };
let bits = [], item = null, ball = null, time = 0;
/** 하고 있는 미니게임. 게임 중에는 방이 멈추고 그 자리에 게임을 그린다. */
let game = null;
/** hatch: 깨어나는 중, gift: 선물 상자, mail: 물고 온 편지, naming: 이름 짓는 중 */
let hatch = null, gift = null, mail = null, reading = false, naming = false;
function drawEgg(x) {
  const k = S.crack, shaking = pet.squash > 0 || (hatch && hatch.t > CRACKS[2]), X = Math.round(x) + (shaking ? Math.round(Math.sin(time * 26) * 1.5) : !flat && time % 4 < .5 ? Math.round(Math.sin(time * 25)) : 0);
  shadow(x, 7); c.drawImage(eggFrame(groupOf(), Math.min(2, k)), X - OX, FEET - OY);
  if (k > 2) CRACK[2].forEach(([i, j]) => { px(X + i - 7, FEET - 18 + j, 1, 3, isRare() ? '#ffe27a' : '#fffbe0'); px(X + i - 7, FEET - 17 + j, 1, 1, '#ffffff'); });
}
const PERIOD = { sit: 3, walk: .9, eat: .5, sleep: 3.4 };
function drawPet() {
  const { x, state } = pet; if (!S.stage) return drawEgg(x);
  const baby = S.stage === 1, run = ['chase', 'fetch'].includes(state);
  let pose = pet.state === 'held' ? 'sleep' : ['walk', 'goto', 'hunt', 'chase', 'carry', 'fetch', 'bring'].includes(state) ? 'walk' : ['eat', 'sleep'].includes(state) ? state : 'sit';
  // 뛰어오르는 동안에는 발을 움직이지 않는다
  if (pose === 'walk' && (state === 'hunt' || pet.y > 0)) pose = 'sit';
  const mood = state === 'sneeze' ? (pet.t < .45 ? 'shut' : 'eat') : state === 'eat' ? (time % .5 < .25 ? 'eat' : 'open') : state === 'sleep' || state === 'held' ? 'shut' : ['happy', 'love', 'yuck'].includes(pet.mood) ? pet.mood : time % 4.1 < .14 ? 'shut' : 'open';
  if (!pet.bed) shadow(x, (baby ? 6 : 8) - Math.min(3, pet.y * .3));
  const spin = state === 'do' && pet.act === 'roll' ? Math.floor(pet.t / pet.until * 8) % 4 * (pet.t < pet.until / 2 ? 1 : -1) : 0;
  if (spin) { c.save(); c.translate(Math.round(x), FEET - 9); c.rotate(spin * Math.PI / 2); c.translate(-Math.round(x), 9 - FEET); }
  c.drawImage(petFrame(S.id, { pose, f: (time / (PERIOD[pose] * (run ? .6 : 1))) % 1, mood, baby, wear: baby ? '' : party ? ['party', ...P.wear.slice(1)].join('.') : wearOf(S.id) }), Math.round(x) - OX, FEET - OY - Math.round(pet.y));
  if (spin) c.restore();
}
/** 창에 넣을 작은 그림 한 장. stage 0은 알. */
function portrait(id, stage, w, h, wear = '') {
  const s = document.createElement('canvas'); s.width = w; s.height = h; s.style.width = `${w * 2}px`;
  s.getContext('2d').drawImage(stage ? petFrame(id, { pose: 'sit', f: 0, mood: 'open', baby: stage === 1, wear }) : eggFrame(groupOf(id)), Math.floor(w / 2) - OX, h - 1 - OY); return s;
}
/* 이름은 알에서 처음 나왔을 때 짓고, 도감에서 언제든 바꾼다. 비워 두면 종 이름을 쓴다. */
const nameOf = id => (id === P.id && P.name) || PET[id].name;
function askName() { naming = true; $('#say').classList.remove('on'); $('#call').value = P.name; $('#naming').hidden = false; enter($('#naming'), { opacity: 0, transform: 'translate(-50%, 7px)' }); }
function saveName() {
  if (!naming || $('#naming').hidden) return;
  P.name = $('#call').value.trim(); P.named = true; $('#call').blur(); naming = false; leave($('#naming'), { opacity: 0, transform: 'translate(-50%, -7px)' }, 150, () => { $('#naming').hidden = true; }); sync();
  if (!live()) return void setTimeout(fold, 260);
  go('happy', { mood: 'happy', next: 1.4 }); puff(3);
}
/** 악세사리만 따로 그려 가운데에 놓은 그림 */
function itemIcon(slot, id) {
  const q = ITEMS[slot][id], d = new Dot(q.line ?? '#d6ae52'), a = { x: 0, top: -14, high: -14, l: -4, r: 3, y: -12, neck: -12, nw: 9, side: 8, g: HEAD, gx: -8, gy: -14 };
  if (id === 'maid') { d.put(BODY, -4, -14, { A: '#8d7fa3' }).put(['AA', 'AA'], -5, -14, { A: '#8d7fa3' }).put(['AA', 'AA'], 4, -14, { A: '#8d7fa3' }); dressBody(d, { wear: '....maid' }, BODY, -4, -14, 0, 4, [[-5, -14], [4, -14]]); }
  else if (q.back) d.put(q.g, -9, -14, q.pal).put(flip(q.g), 1, -14, q.pal); else if (q.g) { d.put(q.g, 0, -14, q.pal); q.more?.(d, 0, -14); }
  else { for (let y = -20; y < -4; y++) for (let x = -10; x < 11; x++) d.c.set(d.key(x, y), ''); q.draw(d, a, {}); for (const [k, v] of d.c) (v === '' || (id === 'headset' && v === '#e0829f')) && d.c.delete(k); if (id !== 'headset') { d.line = 'transparent'; d.lines.clear(); } }
  const s = d.canvas(), p = s.getContext('2d').getImageData(0, 0, PW, PH).data; let x0 = 99, x1 = 0, y0 = 99, y1 = 0;
  for (let i = 0; i < PW * PH; i++) if (p[i * 4 + 3]) { const x = i % PW, y = Math.floor(i / PW); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const o = document.createElement('canvas'), w = x1 - x0 + 1, h = y1 - y0 + 1; o.width = 20; o.height = 16; o.getContext('2d').drawImage(s, x0, y0, w, h, Math.floor((20 - w) / 2), Math.floor((16 - h) / 2), w, h); return o;
}

/* ---------- what it does ---------- */
const puff = (n = 3) => { for (let i = 0; i < n; i++) bits.push({ k: 'heart', x: pet.x + (i - (n - 1) / 2) * 9, y: petTop() - 2 - (i % 2) * 4, t: -i * .12, life: 1.1 }); };
const burst = (n, x, y, cols, speed = 46, k = 'star') => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.random() * .4, v = speed * (.55 + Math.random() * .6); bits.push({ k, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 22, g: 70, t: 0, life: .8 + Math.random() * .6, col: cols[i % cols.length] }); } };
const GOLD = ['#ffd84d', '#fff6c8', '#ff9fc0', '#8fd6ff'], WARM = ['#fff3c4', '#ffd97a', '#ffffff'];
const go = (state, extra = {}) => Object.assign(pet, { state, t: 0, mood: '', hop: 4, bed: false }, extra);
const edge = x => Math.max(20, Math.min(W - 24, x));
/** 편지를 들고 있거나 깨어나는 중에는 다른 놀이를 하지 않는다. */
const busy = () => pet.state === 'leave' || pet.state === 'held' || item || ball || hatch || mail || naming || game;
/** 이번 기다림에서 이미 얻은 것. 뒤에는 반응만 나온다. */
const craving = () => (S.stage && !S.secret ? me().crave : '');
/** 아직 도장이 없는 간식을 조른다. 싫어하는 간식은 맨 마지막. */
function askSnack() {
  const e = me(), rest = Object.keys(FOODS).filter(f => !e.stamps.includes(f)), nice = rest.filter(f => f !== e.hate);
  P.crave = pick1(nice.length ? nice : rest) ?? '';
}
/** 조르던 간식을 먹으면 도장 하나. 여섯 개가 모이면 선물상자가 놓인다. */
function stamp(food) {
  const e = me(); if (e.crave !== food) return;
  e.stamps.push(food); P.crave = ''; P.left = term(); if (food === e.hate) e.knowHate = true;
  burst(8, pet.x, petTop() + 4, GOLD);
  if (e.stamps.length < 6) return say(food === e.hate ? '싫어하던 것도 먹었어요' : '도감에 도장을 찍었어요', `도장 ${e.stamps.length}개`, 2800);
  gift = { x: pet.x > W / 2 ? pet.x - 30 : pet.x + 30, t: 0, of: S.id }; say('펫이 선물을 준비했어요', '도장 6개', 3600, true);
}
function openPresent() {
  const id = gift.of, key = giftKey(id); gift.open = true; gift.t = 0;
  BAG.own.add(`prop/${key}`); BAG.use = { ...BAG.use, prop: [...BAG.use.prop.filter(x => x !== key), key].slice(-2) };
  bits.push({ k: 'dot', big: 1, x: gift.x, y: FEET - 16, vx: 26, vy: -70, g: 130, t: 0, life: 1, col: '#ffc4d1' }); burst(16, gift.x, FEET - 14, GOLD, 60);
  go('happy', { mood: 'happy', next: 2 }); puff(3); say(`${nameOf(id)}의 선물`, GIFTS[id][0], 4200, true); sync();
}
/** 먹고 싶은 간식이 떠오른 말풍선 */
function drawCrave() {
  const f = craving() || WISHES[wish]; if (!f || ['sleep', 'held', 'do', 'hunt'].includes(pet.state) || !live() || item || ball || mail || hatch || naming || (gift && !gift.open) || party?.fresh || pet.state === 'leave' || !small) return;
  const s = thing(f), x = Math.round(Math.max(12, Math.min(W - 12, pet.x + 13))), y = Math.round(petTop() - pet.y - 13 + Math.sin(time * 2.2) * .8), L = '#dcc3c9';
  for (let j = -9; j <= 9; j++) { const v = Math.abs(j) > 8 ? 6 : Math.abs(j) > 7 ? 8 : Math.abs(j) > 5 ? 9 : 10; px(x - v, y + j, v * 2 + 1, 1, L); if (Math.abs(j) < 9) px(x - v + 1, y + j, v * 2 - 1, 1, '#fffdfb'); }
  // 펫 쪽으로 갈수록 가늘어지는 꼬리
  px(x - 5, y + 9, 3, 1, '#fffdfb');
  for (const [a, b, w] of [[-6, 10, 4], [-7, 11, 4], [-8, 12, 3], [-9, 13, 2]]) { px(x + a, y + b, w, 1, L); if (w > 2) px(x + a + 1, y + b, w - 2, 1, '#fffdfb'); }
  c.drawImage(s, x - (s.width >> 1), y - (s.height >> 1));
}
function once(what) {
  if (P.play?.at !== P.seen) P.play = { at: P.seen };
  return P.play[what] ? false : (P.play[what] = 1);
}
/** 하트가 가득 차면 펫이 방을 나가 편지를 물어 온다. */
function errand() { S.grown = 0; P.owed = true; sync(); go('leave'); }
/** 공을 물어 오면서 가끔 코인이나 간식도 주워 온다. */
function fetchFind() {
  if (S.stage < 1 || !once('ball')) return;
  const n = Math.random(); if (n > .7) return;
  if (n < .45) { const k = 2 + Math.floor(Math.random() * 3); BAG.coins += k; burst(k, pet.x, FEET - 16, ['coin'], 40, 'pic'); sync(); return say(`코인 ${k}개를 주워 왔어요`); }
  const f = pick1(Object.keys(FOODS)), name = FOODS[f][0]; BAG.food[f]++; burst(1, pet.x, FEET - 18, [f], 30, 'pic'); sync(); say(`${name}${(name.charCodeAt(name.length - 1) - 44032) % 28 ? '을' : '를'} 주워 왔어요`);
}
/** 하트를 채운다. 감기에 걸리면 절반만 찬다. 어른은 가득 차면 편지를 가지러 간다. */
function cheer(n) {
  S.grown = Math.min(PIPS, S.grown + n * (P.flu ? .5 : 1)); sync();
  if (S.stage === 2 && !P.flu && S.grown >= PIPS) later(() => pet.state !== 'leave' && live() && !busy() && errand(), 1300);
}
/** 감기를 한 칸 덜어 낸다. 돌보는 방법마다 답변 하나에 한 번씩 통한다. */
function nurse(how, text) {
  if (!P.flu || !once(how)) return false;
  P.flu--; sync(); puff(2); say(P.flu ? text : '감기가 다 나았어요', '', 2800); return true;
}
function pat() {
  pet.rest = 0;
  if (hatch) { if (!hatch.popped) { hatch.t += .4; pet.squash = .4; } return; }
  if (mail) return openMail();
  if (item || ball || naming || pet.state === 'leave') return;
  if (S.stage === 2 && !party && once('pat')) cheer(SLOW);
  go('happy', { squash: .5, mood: 'happy', next: 1.1 }); puff(S.stage ? 3 : 1);
}
function snack(food) {
  if (busy() || !S.stage || !BAG.food[food]) return;
  pet.rest = 0; BAG.food[food]--;
  item = { food, x: edge(pet.x + (pet.x > W / 2 ? -1 : 1) * (26 + Math.random() * 14)), y: 4, v: 0, left: 3 };
  go('look', { mood: 'wow' });
}
function throwBall() {
  if (busy() || !S.stage) return;
  pet.rest = 0; if (tired()) return;
  const from = pet.x > W / 2 ? 1 : -1;
  ball = { x: from > 0 ? W - 4 : 4, y: 40, vx: -from * 62, vy: -46, spin: 0, held: false };
  go('look', { mood: 'wow' });
}
/* ---------- 방 안 물건 ----------
   누르면 물건마다 다른 일이 생긴다. 펫도 심심하면 혼자서 물건을 쓴다. */
const BED = 21, LIE = 8, CHILL = .3, FLU = 4;
/** 아기와 감기 걸린 펫은 천천히 걷는다 */
const stroll = () => (P.flu ? 12 : S.stage === 1 ? 15 : 20);
/** 감기에 걸리면 뛰어노는 일은 하지 않는다 */
function tired() { if (!P.flu) return false; go('sneeze'); say('감기라 놀 힘이 없어요'); return true; }
/** 한숨 자고 난 뒤. 맨바닥에서 자면 가끔 감기에 걸리고, 제자리에서 자면 조금 낫는다. */
function slept() {
  if (pet.bed) return void nurse('nap', '푹 자고 조금 나아졌어요');
  // 바깥이 추운 날에는 더 잘 걸린다
  const temp = env().w?.temp ?? 20, cold = temp <= 5;
  if (P.flu || !once('chill') || Math.random() > (temp <= 0 ? .6 : cold ? .45 : CHILL)) return;
  P.flu = FLU; wish = ''; pet.rest = 0; go('sneeze'); say(cold ? '추운 날 바닥에서 자다 감기에 걸렸어요' : '바닥에서 자다 감기에 걸렸어요', '', 3200); sync();
}
/** wish: 펫이 지금 하고 싶은 것. 들어주면 하트가 찬다. jig: 흔들리는 물건, guest: 찾아온 손님 */
let wish = '', jig = { id: '', until: 0 }, guest = null;
const shelfX = () => W - 46, hasShelf = () => W >= 130 || !using().hang, hasHang = () => W >= 130 || !!using().hang, hangAt = () => (W >= 130 ? Math.round((12 + W) / 2) : W - 32);
const jiggle = (id, s = .7) => { jig = { id, until: time + s }; };
const wobble = id => (jig.id === id && time < jig.until ? Math.round(Math.sin(time * 30)) : 0);
const WISHES = { ball: 'ball', book: 'book', pot: 'can', window: 'view', bed: 'pillow', rug: 'roll', hang: 'frame', prop: 'toys', milk: 'milk' };
Object.assign(ICONS, {
  book: { rows: ['.............', '.KKKKK.KKKKK.', 'KWWWWWKWWWWWK', 'KWLLLWKWLLLWK', 'KWWWWWKWWWWWK', 'KWLLLWKWLLLWK', 'KWWWWWKWWWWWK', 'KWLLWWKWLLWWK', 'KWWWWWKWWWWWK', 'KRRRRRKRRRRRK', '.KKKKKKKKKKK.'], pal: { K: '#8a5b6a', W: '#fffaf0', L: '#d9c3b4', R: '#f29aa8' } },
  can: { rows: ['....KKKK.....', '...K....K....', 'KK.K....K....', 'KBKKKKKKKK...', '.KBKBBBBBBK..', '..KBBBBBBBKK.', '...KBWBBBBK.K', '...KBWBBBBK.K', '...KBBBBBBKK.', '...KBBBBBBK..', '....KKKKKK...'], pal: { K: '#5b7f9c', B: '#9fcdec', W: '#e4f4fd' } },
  view: { rows: ['KKKKKKKKKKKKK', 'KBBBBBKBBBBBK', 'KBWWBBKBBBBBK', 'KWWWWBKBBYYBK', 'KBBBBBKBBYYBK', 'KKKKKKKKKKKKK', 'KBBBBBKBBBBBK', 'KBBBBBKBWWBBK', 'KGGBBBKWWWWBK', 'KGGGGGKGGGGGK', 'KKKKKKKKKKKKK'], pal: { K: '#b07a52', B: '#a9d8f5', W: '#ffffff', Y: '#ffd97a', G: '#9fd08c' } },
  pillow: { rows: ['.......LLLL..', '.........L...', '...LLL..L....', '....L..LLLL..', '...LLL.......', '.KKKKKKKKKKK.', 'KWWWWWWWWWWWK', 'KWPWWWWWWWPWK', 'KWWWWWWWWWWWK', 'KSWWWWWWWWWSK', '.KKKKKKKKKKK.'], pal: { K: '#c98a9a', W: '#fff6f8', P: '#ffb9c8', S: '#f3d9e0', L: '#8e84c4' } },
  roll: { rows: ['..KKKKKKKKKKK..', 'TKRRRRRRRRRRRKT', '.KRYYYYYYYYYRK.', 'TKRYRRRBRRRYRKT', '.KRYRRBWBRRYRK.', 'TKRYRRRBRRRYRKT', '.KRYYYYYYYYYRK.', 'TKRRRRRRRRRRRKT', '..KKKKKKKKKKK..'], pal: { K: '#a8505f', R: '#ee8f9b', Y: '#ffe3ae', B: '#8fb8dc', W: '#fffaf0', T: '#c9a070' } },
  frame: { rows: ['KKKKKKKKKKKKK', 'KWWWWWWWWWWWK', 'KWWWRRWRRWWWK', 'KWWRRRRRRRWWK', 'KWWRRRRRRRWWK', 'KWWWRRRRRWWWK', 'KWWWWRRRWWWWK', 'KWWWWWRWWWWWK', 'KWWWWWWWWWWWK', 'KKKKKKKKKKKKK'], pal: { K: '#a8764f', W: '#fff7ea', R: '#ec8a8f' } },
});
/** 바라던 일을 들어줬으면 하트를 두 칸의 8분의 1만큼 채운다 */
function grant(kind) {
  if (wish !== kind) return false;
  wish = ''; cheer(SLOW * 2); puff(4); burst(8, pet.x, petTop() + 4, GOLD); later(() => say('바라던 거예요', '하트가 올랐어요', 2600), 900); return true;
}
/** 이번 답변을 기다리는 동안 하고 싶은 것을 하나 고른다 */
function longing() {
  if (!S.stage || craving() || !once('wish')) return;
  if (P.flu) { wish = BAG.food.milk ? pick1(['milk', 'bed']) : 'bed'; return; }
  if (Math.random() > .65) return;
  wish = pick1(['ball', 'window', 'bed', 'rug', ...(hasShelf() ? ['book', 'pot'] : []), ...(hasHang() ? ['hang'] : []), ...(using().prop.length ? ['prop', 'prop'] : [])].filter(k => k !== P.last)); P.last = wish;
}
const BOOKS = ['간식 백과', '별자리 이야기', '용감한 양말', '바다 그림책', '구름 도감', '낮잠의 기술', '달나라 여행기', '꼬마 탐정'];
const VIEW = { spring: '꽃을 보고 있어요', summer: '해바라기를 보고 있어요', autumn: '낙엽을 보고 있어요', winter: '눈을 보고 있어요' };
const OUT = { rain: '빗방울을 구경하고 있어요', snow: '눈이 와서 신났어요', storm: '번개가 치나 지켜보고 있어요', fog: '안개 속을 들여다보고 있어요', cloud: '구름을 구경하고 있어요' };
/** 소품마다 하는 일: [하는 말, 위에 올라가는 높이] */
const TOY = {
  plant: ['잎을 세어 보고 있어요'], gift: ['상자 안이 궁금한가 봐요'], bear: ['곰 인형을 꼭 안았어요'], cactus: ['앗, 따가워요'], books: ['책더미 위에 앉았어요', 10], bowl: ['물고기랑 눈이 마주쳤어요'], toys: ['장난감을 고르고 있어요'], duck: ['오리가 꽥 하고 울었어요'], cake: ['크림만 살짝 맛봤어요'],
  '고양이/cheese': ['캣타워에 올라갔어요', 22], '고양이/mackerel': ['생선 쿠션에 푹 기댔어요', 6], '고양이/tuxedo': ['피아노를 치고 있어요'], '고양이/calico': ['털실을 굴리고 있어요'], '고양이/siamese': ['꽃향기를 맡고 있어요'], '고양이/blue': ['인형 속에 또 인형이 있어요'],
  '강아지/shiba': ['오뚝이가 다시 일어났어요'], '강아지/maltese': ['거울 앞에서 단장해요'], '강아지/poodle': ['에펠탑 앞에서 찰칵'], '강아지/corgi': ['차 한 잔 마시는 중이에요'], '강아지/golden': ['우체통을 살펴보고 있어요'], '강아지/husky': ['눈썰매를 탔어요', 5],
  '토끼/white': ['똑딱똑딱 소리를 들어요'], '토끼/dutch': ['풍차가 돌아가요'], '토끼/lop': ['음악에 맞춰 춤춰요'], '토끼/hare': ['그루터기 집을 구경해요'],
  '햄스터/golden': ['쳇바퀴를 열심히 돌려요'], '햄스터/winter': ['해바라기씨를 찾고 있어요'], '햄스터/pearl': ['조개가 반짝 열렸어요'],
  '곰, 여우, 돼지/brown': ['꿀을 한 입 먹었어요'], '곰, 여우, 돼지/polar': ['이글루에 올라갔어요', 14], '곰, 여우, 돼지/panda': ['대나무가 사각거려요'], '곰, 여우, 돼지/fox': ['단풍잎이 떨어져요'], '곰, 여우, 돼지/arctic': ['스노볼에 눈이 내려요'], '곰, 여우, 돼지/pig': ['짤랑, 소리가 나요'],
  '새/chick': ['알이 꼼지락거려요'], '새/tit': ['새집에 인사했어요'], '새/cockatiel': ['새장에서 노래가 들려요'], '새/penguin': ['빙수를 먹고 머리가 띵해요'],
  '판타지/ghost': ['등불이 깜빡거려요'], '판타지/dragon': ['보물을 세고 있어요'], '판타지/slime': ['물약이 보글보글 끓어요'], '판타지/unicorn': ['회전목마를 탔어요', 10], '판타지/wisp': ['푸른 불을 쬐고 있어요'], '판타지/gumiho': ['구슬을 들여다보고 있어요'],
  '창작/cloud': ['무지개를 건너고 있어요', 12], '창작/star': ['망원경으로 별을 봐요'], '창작/pudding': ['무엇이 뽑힐까요'], '창작/alien': ['비행접시를 조종해요', 8], '창작/can': ['오락 한 판 하는 중이에요'],
};
/** 물건 앞까지 걸어가서 then을 한다 */
const visit = (x, then) => go('goto', { to: Math.max(14, Math.min(W - 14, x)), then });
/** 물건을 쓰는 동안. act에 따라 움직임이 다르다 */
const doing = (act, until, extra = {}) => go('do', { act, until, ...extra });
function watch() { go('gaze'); if (pet.mine || once('view')) { const e = env(), w = e.w; say(OUT[w?.kind] ?? (e.dark > .55 ? '밤하늘을 보고 있어요' : w && e.season === 'winter' ? '겨울 햇살을 쬐고 있어요' : VIEW[e.season]), w ? `${w.city} ${degree(w.temp)}` : ''); } grant('window'); }
const degree = n => `${n < 0 ? '−' : ''}${Math.abs(n)}°`;
const fall = (n, x, y, cols, spread = 14) => { for (let i = 0; i < n; i++) bits.push({ k: 'dot', x: x + (Math.random() - .5) * spread, y: y + Math.random() * 4, vx: (Math.random() - .5) * 12, vy: 6 + Math.random() * 8, g: 9, t: -i * .12, life: 2.6, col: cols[i % cols.length] }); };
/** self: 펫이 혼자 하는 것이면 말풍선 없이 한다 */
const USE = {
  bed: () => pet.bed || (visit(BED, () => { go('sleep', { bed: true }); grant('bed'); })),
  window: self => visit(38, () => { pet.mine = !self; self ? go('gaze') : watch(); }),
  book: self => visit(shelfX() + 6, () => { const b = pick1(BOOKS); doing('read', self ? 5 : 6.5); self || say(`《${b}》 읽는 중`); grant('book'); }),
  pot: self => visit(shelfX() + 14, () => {
    doing('water', 2.2); if (self) return;
    if (!once('water')) return say('오늘은 물을 충분히 마셨어요');
    P.water = (P.water ?? 0) + 1; grant('pot');
    if (P.water < 5) return later(() => say(`열매까지 ${5 - P.water}번 남았어요`), 700);
    P.water = 0; const f = pick1(['berry', 'carrot', 'pepper']); BAG.food[f]++; later(() => { burst(6, shelfX() + 26, 12, GOLD, 26); bits.push({ k: 'pic', col: f, x: shelfX() + 26, y: 14, vx: -10, vy: -20, g: 90, t: 0, life: 1.2 }); say(`${FOODS[f][0]} 하나가 열렸어요`, '열매', 3000, true); }, 1400); sync();
  }),
  rug: (self, p) => { if (tired()) return; visit(p ? p.x : W / 2, () => { doing('roll', 1.7, { from: pet.x }); self || say('뒹굴뒹굴'); grant('rug'); }); },
  hang: self => visit(hangAt(), () => { HANG[using().hang]?.(self); grant('hang'); }),
  prop: (self, p, k = 0) => {
    const id = using().prop[k]; if (!id || tired()) return; const [text = '재미있게 놀고 있어요', up = 0] = TOY[id.replace('선물/', '')] ?? [], [x, w] = propAt(k);
    visit(up ? x + w / 2 : x + w + 9 > W - 12 ? x - 9 : x + w + 9, () => { jiggle(id, up ? .4 : 1.6); if (!up) pet.dir = pet.x > x ? -1 : 1; doing('toy', up ? 4 : 2.6, { up }); self || say(text); burst(5, x + w / 2, FEET - 18, WARM, 24); grant('prop'); });
  },
};
/** 음악 소품. 누르면 음악이 나오고 아래에 곡을 고르는 줄이 열린다. */
USE.music = self => { const [x, w] = playerAt(); visit(x + w / 2 + (pet.x > x + w / 2 ? 20 : -20), () => { pet.dir = pet.x > x ? -1 : 1; doing('dance', self ? 4 : 5, { from: undefined, move: 'hop' }); }); };
function useMusic() {
  jiggle('music', .4); if (!Hook.option('bgm')) Hook.option('bgm', true); hear(); tunes(); pet.rest = 0;
  if (S.stage && !busy() && !P.flu) USE.music();
}
const HANG = {
  '': () => { doing('joy', 2); jiggle('hang'); for (let i = 0; i < 4; i++) bits.push({ k: 'heart', x: hangAt() + (i - 1.5) * 6, y: 14 + (i % 2) * 4, t: -i * .15, life: 1.3 }); },
  clock: self => { const d = new Date(), h = d.getHours(); doing('joy', 2); self || say(`${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시 ${d.getMinutes()}분이에요`); },
  wreath: self => { doing('look', 2.6); fall(8, hangAt(), 24, ['#f08ba6', '#ffd152', '#ffffff', '#a0d28a']); self || say('꽃잎이 떨어져요'); },
  mirror: self => { doing('preen', 3.2); burst(4, hangAt(), 18, ['#ffffff', '#dff2ff'], 16); self || say('오늘도 귀여운지 확인해요'); },
  poster: self => { doing('look', 2.8); burst(8, hangAt(), 19, ['#ffe88a', '#fff6c8'], 26); self || say('달에 소원을 빌었어요'); },
  photos: self => { doing('joy', 1.8); if (!self) { bits.push({ k: 'flash', t: 0, life: .35, x: 0, y: 0 }); say('찰칵'); } },
  dream: self => { doing('look', 2.4); fall(5, hangAt(), 28, ['#d9c8f0', '#ffffff', '#b99be6'], 10); self || say(env().dark > .55 ? '좋은 꿈을 꿀 것 같아요' : '깃털이 살랑거려요'); },
};
const LIT = { fire: '불을 쬐고 있어요', candle: '촛불이 살랑거려요', lava: '방울이 둥실 떠올라요', chandelier: '방이 반짝반짝해요', lantern: '은은하게 밝아졌어요', projector: '별을 세고 있어요' };
function useLamp() {
  const id = using().lamp;
  if (id === 'fire') { if (S.stage && !busy()) { pet.rest = 0; visit(W - 42, () => { pet.dir = 1; doing('warm', 5); say(LIT.fire); nurse('fire', '몸이 따뜻해져서 조금 나아졌어요'); }); } return; }
  lampSet = !(lampSet ?? env().dark > .16); if (!S.stage || busy() || pet.state === 'sleep') return;
  if (!lampSet) { if (id === 'candle') bits.push({ k: 'dot', x: W - 14, y: 32, vx: 2, vy: -9, g: 0, t: 0, life: 1.2, col: '#d5ccd4' }); return; }
  pet.rest = 0; doing('look', 2); if (LIT[id]) say(LIT[id]);
}
const TOP = { lights: ['#ffd84d', '#ff9fc0', '#8fd6ff', '#a5e0b4'], flags: ['#f7a8b8', '#ffe08a', '#a8d8c0', '#a9c8f0'], hearts: ['#f58fa8', '#ffffff'], mobile: ['#ffe27a', '#fff6c8'], ivy: ['#7dba6a', '#a6d989'] };
function useTop(x) { fall(9, x, 10, TOP[using().top], 40); if (S.stage && !busy()) { pet.rest = 0; go('happy', { mood: 'happy', next: 1.4, hop: 7 }); } }
/** 소품 k번이 놓인 자리: [왼쪽 x, 폭, 위 y, 아래 y]. drawRoom과 같은 값을 쓴다. */
function propAt(k) {
  const u = using(), id = u.prop[k], s = thing(id), x = k ? (u.lamp === 'fire' ? W - 50 : W - 39) : u.bed === 'bed' ? 41 : 38, y = k ? 63 : 66;
  return [id.startsWith('선물/') ? x - ((s.width - 13) >> 1) + (k ? -2 : 4) : x, s.width, y - s.height, y];
}
/** 누른 자리에 있는 물건: [이름, 소품 번호] */
function thingAt({ x, y }) {
  const u = using(), [lx0, ly, lw, lh] = LAMPS[u.lamp] ?? CROP.lamp, left = u.lamp === 'chandelier' ? hangX() - 14 : lx0 + W - 200, sx = shelfX();
  const onLamp = x >= left && x <= left + lw && y >= ly && y <= ly + lh;
  if (u.top && y < 9) return ['top'];
  if (onLamp && ['lantern', 'chandelier'].includes(u.lamp)) return ['lamp'];
  for (let k = u.prop.length - 1; k >= 0; k--) { const [a, w, top, low] = propAt(k); if (x >= a - 1 && x <= a + w && y >= top && y <= low + 2) return ['prop', k]; }
  if (hasShelf() && y > 3 && y < 29) { if (x >= sx - 1 && x < sx + 19) return ['book']; if (x >= sx + 19 && x < sx + 34) return ['pot']; }
  if (onLamp) return ['lamp'];
  if (u.music) { const [a, w, top, low] = playerAt(); if (x >= a - 1 && x <= a + w && y >= Math.max(top, hasHang() && W >= 130 ? 36 : 0) && y <= low + 1) return ['music']; }
  if (hasHang() && Math.abs(x - hangAt()) < 12 && y > 7 && y < 35) return ['hang'];
  if (Math.abs(x - BED) < 20 && y > 50) return ['bed'];
  if (x > 8 && x < 56 && y > 2 && y < 45) return ['window'];
  if (y > 62 && Math.abs(x - W / 2) < 26) return ['rug'];
  return [];
}
/* 손님: 가끔 창문으로 들어와 방을 한 바퀴 돌고 간다 */
const GUESTS = {
  나비: { rows: [['BB.BB', 'BBKBB', '.BKB.', 'BB.BB'], ['.B.B.', '.BKB.', '.BKB.', '.B.B.']], pal: { B: '#ffb0c8', K: '#7a5a68' } },
  반딧불이: { rows: [['.Y.', 'YWY', '.Y.'], ['...', '.W.', '...']], pal: { Y: '#f6ff9a', W: '#ffffc8' } },
  낙엽: { rows: [['.RR.', 'RORR', '.RR.', '...K'], ['RR..', 'RORR', '.RRR', 'K...']], pal: { R: '#f0935a', O: '#ffc27a', K: '#a5694a' } },
  물방울: { rows: [['..B..', '.BBB.', 'BWBBB', 'BBBBB', '.BBB.'], ['..B..', '.BBB.', '.WBB.', 'BBBBB', '.BBB.']], pal: { B: '#8fc6ee', W: '#ffffff' } },
  눈송이: { rows: [['W.W.W', '.WBW.', 'WBWBW', '.WBW.', 'W.W.W'], ['..W..', 'W.B.W', '.BWB.', 'W.B.W', '..W..']], pal: { W: '#ffffff', B: '#b9dcf5' } },
};
function invite() {
  const e = env(), k = ['rain', 'storm'].includes(e.w?.kind) ? '물방울' : e.w?.kind === 'snow' || e.season === 'winter' ? '눈송이' : e.season === 'autumn' ? '낙엽' : e.dark > .55 ? (e.season === 'summer' ? '반딧불이' : '') : '나비';
  if (k) guest = { k, x: 32, y: 20, t: 0 };
}
const subject = w => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? '이' : '가');
function tickGuest(dt) {
  guest.t += dt; const t = guest.t, u = Math.min(1, t / 14);
  guest.x = 32 + (W - 60) * Math.sin(u * Math.PI) + Math.sin(t * 2.1) * 9; guest.y = 24 + Math.sin(u * Math.PI) * 24 + Math.sin(t * 3.3) * 6;
  if (t > 14) return void (guest = null);
  if (t > 1.2 && !guest.met && pet.state === 'idle' && !P.flu) { guest.met = true; go('hunt'); }
}
function greet() {
  const k = guest.k; burst(8, guest.x, guest.y, Object.values(GUESTS[k].pal), 34); guest = null;
  if (S.stage && !busy()) { go('happy', { mood: 'happy', next: 1.6, hop: 7 }); puff(3); if (once('guest')) { cheer(SLOW); say(`${k}${subject(k)} 놀러 왔어요`); } }
}
function drawGuest() { if (!guest) return; const { rows, pal } = GUESTS[guest.k], f = rows[Math.floor(time * (guest.k === '나비' ? 9 : 3)) % 2]; grid(f, Math.round(guest.x) - (f[0].length >> 1), Math.round(guest.y) - 2, pal); }
/** 천둥번개가 치는 날. 번쩍한 뒤 조금 있다 소리가 나고 펫이 가끔 놀란다. */
function tickStorm() {
  if (env().w?.kind !== 'storm') return; if (nextBolt - time > 30 || !nextBolt) nextBolt = time + 5;
  if (time < nextBolt) return; bolt = time; nextBolt = time + 10 + Math.random() * 14;
  later(() => { if (!live()) return; thunder(); if (S.stage && ['idle', 'walk', 'gaze'].includes(pet.state) && !busy() && (once('storm') || Math.random() < .3)) { doing('fright', 1.8); bits.push({ k: 'sweat', x: pet.x + 9, y: petTop() + 3, vx: 5, vy: 8, g: 20, t: 0, life: 1 }); say('천둥에 깜짝 놀랐어요'); } }, 500 + Math.random() * 900);
}
/* ---------- 소리 ---------- */
let heard = 0;
/** 지금 바깥에서 들릴 소리 */
function airNow() {
  // 맑고 흐린 날에는 바람과 풍경 소리만 가끔 난다
  // 창밖 풍경을 계절에 맡겨 두었어도 소리는 고른 도시의 날씨를 따른다
  const { season, night } = env(), w = weather(Hook.option('place')), late = night > .55, calm = season === 'spring' ? (late ? 'breeze' : 'birds') : season === 'summer' ? (late ? 'cricket' : 'cicada') : season === 'autumn' && late ? 'cricket' : 'breeze';
  if (!w) return season === 'winter' ? 'snow' : season === 'autumn' && !late ? 'wind' : calm;
  if (w.kind === 'rain') return `rain${w.much}`; if (['storm', 'snow'].includes(w.kind)) return w.kind;
  return w.wind >= 28 ? 'wind' : w.kind === 'fog' ? 'fog' : w.kind === 'cloud' ? 'breeze' : calm;
}
/* 플레이리스트. '전체'는 모든 곡에서 뺀 곡(off)만 거르고, 직접 만든 것은 넣은 곡(ids)만 차례로 튼다. */
const listNow = () => (Hook.option('lists') || []).find(l => l.id === Hook.option('list')) ?? null;
const editList = change => Hook.option('lists', Hook.option('lists').map(l => (l.id === Hook.option('list') ? { ...l, ...change(l) } : l)));
/** 기본 곡과 직접 넣은 곡. 지금 고른 플레이리스트에 넣은 곡이 차례대로 앞에 온다. */
function allSongs(mine = listNow()) {
  const by = ids => { const at = new Map((ids || []).map((id, i) => [id, i])); return (a, b) => (at.get(a.id) ?? 999) - (at.get(b.id) ?? 999); };
  const all = [...Object.entries(SONGS).map(([id, s]) => ({ id, name: s.name })), ...(Hook.option('songs') || [])].sort(by(Hook.option('order'))); return mine ? all.sort(by(mine.ids)) : all;
}
const inList = id => { const mine = listNow(); return mine ? mine.ids.includes(id) : !(Hook.option('off') || []).includes(id); };
/** 곡을 넣거나 뺀다 */
function putSong(id, on) {
  if (listNow()) return editList(l => ({ ids: on ? [...l.ids.filter(x => x !== id), id] : l.ids.filter(x => x !== id) }));
  const off = (Hook.option('off') || []).filter(x => x !== id); Hook.option('off', on ? off : [...off, id]);
}
/** 재생바와 방에서 플레이리스트를 고르면 바로 튼다. 빈 플레이리스트는 곡을 넣는 창을 연다. */
function playList(id) {
  Hook.option('list', id); if (listNow() && !listNow().ids.length) { picking = true; return show('songs'); }
  Hook.option('bgm', true); hear(true); if ($('#tray .tune')) tunes(); if (S.win === 'songs') show();
}
/** 플레이리스트마다 [id, 이름, 곡 수] */
const listRows = () => [['', '전체', allSongs(null).filter(s => !(Hook.option('off') || []).includes(s.id)).length], ...(Hook.option('lists') || []).map(l => [l.id, l.name, l.ids.length])];
const songList = () => { const all = allSongs(), list = all.filter(s => inList(s.id)); return list.length ? list : all; };
/** 지금 소리를 내는 플레이리스트. 아직 곡이 없는 목록을 고르면 듣던 곡을 그대로 이어서 튼다. */
let heardList = null;
const listHeard = () => { const l = listNow(); if (heardList === null || !l || l.ids.length) heardList = l?.id ?? ''; return heardList; };
/** 방이나 창이 닫혀도 계속 듣는 중인지. away는 재생기를 직접 껐거나 아직 방에서 음악을 튼 적이 없을 때 */
let away = true;
/** 직접 고른 소리를 방이 닫힌 뒤에도 틀지. 한 번도 들은 적이 없으면 저절로 나지 않는다. */
let airAway = true;
const airPicked = () => Hook.option('airMode') === 'pick';
/** 설정과 방의 모습에 맞춰 소리를 켜고 끈다. 방이 닫히면 '계속 듣기'일 때만 음악이 이어지고, 화면이 가려지면 멈춘다. */
function hear(restart = false) {
  heard = 0; const o = Hook.option, open = live() || S.test, on = open && !document.hidden, can = o('enabled') && BAG.use.music;
  if (open && o('bgm') && BAG.use.music) away = false; if (!open && !(o('keep') && can)) away = true;
  const free = airPicked(); if (open && o('amb')) airAway = false; if (!o('amb') || (!open && !(free && o('airKeep')))) airAway = true;
  const rest = !open && !away; if (rest && !document.hidden && P.v) partner = P;
  sound({ tune: !!((on || (rest && !document.hidden)) && o('bgm') && BAG.use.music), vol: +o('bgmVol'), list: songList(), playlist: listHeard(), restart: restart === true, last: o('last'), box: BAG.use.music, air: airAway || document.hidden ? '' : free ? o('airs').join('+') : airNow(), free, airVol: +o('ambVol'), fire: BAG.use.lamp === 'fire' });
  mini(rest);
}
document.addEventListener('visibilitychange', () => hear());
Listen.change = s => { if (s) Hook.option('last', s.id); if (s?.path && !SONGS[s.id] && s.bpm === undefined) Hook.learn?.(s.id); const b = $('#tray .tune b'); if (b) b.textContent = s?.name ?? ''; keysAt = ''; if (!s && $('#tray .tune')) tunes(); if (S.win === 'songs') show(); };
Listen.broken = s => { if (live()) say('재생하지 못해 다음 곡으로 넘어가요', s.name, 3000); };
/** 이전, 재생과 멈춤, 다음 버튼. 멈춰 있을 때 곡을 넘기면 켜면서 넘긴다. */
function songKeys(then) {
  const pic = d => `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="${d}"/></svg>`, on = Hook.option('bgm') && !atEnd();
  const key = (d, label, onclick) => { const b = el('button', { className: 'back key', innerHTML: pic(d), title: label, onclick }); b.setAttribute('aria-label', label); return b; };
  const play = v => { Hook.option('bgm', v); hear(v); }, step = dir => { if (!on) play(true); skip(dir); then(); };
  return [key('M18 6v12L9 12zM6 6v12', '이전 곡', () => step(-1)), key(on ? 'M8 6v12M16 6v12' : 'M8 5l11 7-11 7z', on ? '멈추기' : '재생', () => { play(!on); then(); }), key('M6 6v12l9-6zM18 6v12', '다음 곡', () => step(1))];
}
/** 방 아래에 여는 음악 줄: 곡 이름, 이전, 멈춤, 다음. 곡 이름을 누르면 플레이리스트가 열린다. */
function tunes() {
  const back = el('button', { className: 'back', innerHTML: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>' }); back.onclick = () => tray(false); back.setAttribute('aria-label', '돌아가기');
  $('#shelf').classList.add('feeding'); turn('tune');
  $('#tray').replaceChildren(back, el('button', { className: 'tune', title: '플레이리스트', onclick: () => show('songs') }, el('b', { textContent: playing()?.name ?? '멈춤' }), el('span', { textContent: listNow()?.name ?? PLAYERS[BAG.use.music]?.[0] ?? '' })), listButton(), ...songKeys(tunes));
}
/** 방 아래 줄에서 플레이리스트 고르기 */
function listButton() {
  const b = el('button', { className: 'back key', innerHTML: LIST, title: '플레이리스트 고르기', onclick: () => {
    const back = $('#tray .back'); back.onclick = tunes; turn('lists');
    $('#tray').replaceChildren(back, el('div', { className: 'slots tune' }, ...listRows().map(([id, name]) => { const s = el('button', { textContent: name, onclick: () => playList(id) }); s.setAttribute('aria-pressed', String(id === (listNow()?.id ?? ''))); return s; })));
  } }); b.setAttribute('aria-label', '플레이리스트 고르기'); return b;
}

/* ---------- 재생기 ----------
   방이 닫힌 뒤 춤추는 펫과 재생바가 화면에 뜬다. 펫을 끌면 자리를 옮길 수 있다. */
let partner = null, miniOn = false, listOpen = false, keysAt = '', dancing = false, notes = [], beatAt = 0, lastDance = 0, nudge = null, seeking = false;
const NOTE = [['.KK', '.K.', '.K.', 'KK.', 'KK.'], ['.KKKK', '.K..K', '.K..K', 'KK.KK', 'KK.KK']], NOTE_COLORS = ['#ef8fa3', '#8fb8ea', '#f2b95c', '#9ccb8c', '#b79be0'];
function mini(on) {
  const box = $('#mini'); if (on === miniOn) return; miniOn = on;
  if (!on) { listMenu(false); return leave(box, { opacity: 0, transform: 'translateY(8px)' }, 180, () => { box.hidden = true; }); }
  stay(box); theme(); box.hidden = false; box.classList.toggle('folded', !!Hook.option('fold')); cover(); keysAt = ''; notes = []; $('#title').textContent = playing()?.name ?? ''; $('#keys').replaceChildren(...songKeys(() => { keysAt = ''; })); spot(); if (!dancing) { dancing = true; lastDance = performance.now(); requestAnimationFrame(dance); }
}
/** 재생기를 화면 안에 놓는다. 처음에는 입력창 위 오른쪽 */
function spot(at = Hook.option('miniAt')) {
  const box = $('#mini'); if (box.hidden) return; const all = miniHost.getBoundingClientRect(), w = all.width - box.offsetWidth, h = all.height - box.offsetHeight, foot = (document.getElementById('send_form')?.getBoundingClientRect().top || all.bottom) - all.top;
  const [x, y] = at?.length === 2 ? [at[0] * w, at[1] * h] : [w - 10, foot - box.offsetHeight - 10]; box.style.left = `${Math.round(Math.max(4, Math.min(w - 4, x)))}px`; box.style.top = `${Math.round(Math.max(4, Math.min(h - 4, y)))}px`;
}
addEventListener('resize', () => spot());
/** 고른 이미지를 재생바 뒤에 깐다. 글자가 잘 보이게 창 색을 옅게 덮는다. */
function cover() { const at = Hook.option('cover'), deck = $('.deck'); deck.classList.toggle('pic', !!at); deck.style.setProperty('--pic', at ? `url("${encodeURI(at)}")` : 'none'); }
/** 펫을 누르면 접히고 다시 누르면 펼쳐진다. 접으면 펫만 남고, 펫은 있던 자리에 그대로 둔다. */
function foldMini(on) {
  const deck = $('.deck'), small = { opacity: 0, transform: 'translateY(-10px) scale(.92)' }; if (leaving.has(deck)) return; listMenu(false);
  if (on) leave(deck, small, 130, () => settle(true)); else { settle(false); enter(deck, small); }
}
function settle(on) {
  Hook.option('fold', on); const box = $('#mini'); if (box.hidden) return;
  // 떠오르는 동작 중에 눌러도 밀리지 않게, 보이는 위치가 아니라 놓인 자리로 잰다
  const pet = $('#dancer'), all = miniHost.getBoundingClientRect(), x = box.offsetLeft + pet.offsetLeft, y = box.offsetTop + pet.offsetTop; box.classList.toggle('folded', on);
  const at = [(x - pet.offsetLeft) / Math.max(1, all.width - box.offsetWidth), (y - pet.offsetTop) / Math.max(1, all.height - box.offsetHeight)].map(v => Math.max(0, Math.min(1, v)));
  Hook.option('miniAt', at); spot(at); Hook.flush();
}
function dance(now) {
  if ($('#mini').hidden) { dancing = false; return; } requestAnimationFrame(dance);
  const dt = Math.min(.1, (now - lastDance) / 1000); if (dt < 1 / 32) return; lastDance = now;
  const song = playing(), on = !!song, [at, all] = progress(), key = [Hook.option('bgm'), song?.id].join();
  if (key !== keysAt) { keysAt = key; if (on) $('#title').textContent = song.name; $('#keys').replaceChildren(...songKeys(() => { keysAt = ''; })); }
  if (!seeking) { const s = $('#seek'), v = all ? Math.min(1, at / all) : 0; s.value = Math.round(v * 1000); s.style.setProperty('--v', `${v * 100}%`); s.disabled = !all; }
  // 소리가 나는 자리에 박을 맞춘다. 조금 어긋나면 천천히 따라가고, 많이 어긋나면(건너뛰기, 다음 곡) 바로 옮긴다
  const was = beatAt; if (on) { beatAt += dt / tempo(); const real = beatNow(), gap = real === null ? 0 : real - beatAt; beatAt += Math.abs(gap) > .6 ? gap : gap * .25; }
  drawDancer($('#dancer').getContext('2d'), on, dt, Math.floor(beatAt) > Math.floor(was) && beatAt - was < 1);
}
/** 두 박씩 좌우로 옮겨 가며 통통 뛴다. 몸은 통째로 움직인다. */
function drawDancer(q, on, dt, landed) {
  const who = partner ?? P, w = 64, h = 44, k = Math.abs(Math.floor(beatAt)) % 2, hop = on ? Math.round(Math.abs(Math.sin(beatAt * Math.PI)) * 4) : 0, x = 32 + (on ? Math.round(Math.sin(beatAt * Math.PI / 2) * 4) : 0), foot = h - 3;
  q.imageSmoothingEnabled = false; q.clearRect(0, 0, w, h); q.fillStyle = 'rgba(50, 30, 30, .2)'; const r = (who.stage === 2 ? 8 : 6) - (hop >> 1); q.fillRect(x - r, foot, r * 2, 1); q.fillRect(x - r + 1, foot + 1, r * 2 - 2, 1);
  const art = who.stage ? petFrame(who.id, { pose: 'sit', f: 0, mood: on ? 'happy' : 'open', baby: who.stage === 1, wear: who.stage === 1 ? '' : who.wear.join('.') }) : eggFrame(groupOf(who.id), Math.min(2, who.crack || 0)); q.drawImage(art, x - OX, foot - OY - hop);
  if (on && landed) notes.push({ x: x + (k ? 13 : -15), y: foot - 16, side: k ? 1 : -1, t: 0, n: NOTE[Math.floor(Math.random() * 2)], col: NOTE_COLORS[Math.floor(Math.random() * 5)] });
  for (const b of notes) { b.t += dt; const nx = Math.round(b.x + b.side * b.t * 4 + Math.sin(b.t * 4) * 2), ny = Math.round(b.y - b.t * 13); q.globalAlpha = Math.min(1, (1.8 - b.t) * 1.6); q.fillStyle = b.col; b.n.forEach((row, j) => [...row].forEach((c, i) => c === 'K' && q.fillRect(nx + i, ny + j, 1, 1))); q.globalAlpha = 1; }
  notes = notes.filter(b => b.t < 1.75);
}
$('#off').onclick = () => { away = true; hear(); };
$('#title').onclick = () => show('songs');
/** 재생바 위로 플레이리스트를 펼친다. 위가 좁으면 아래로 */
function listMenu(open) {
  const box = $('#lists'); if (!open && !listOpen) return; listOpen = open; $('#pick').setAttribute('aria-expanded', String(open)); if (!open) return leave(box, { opacity: 0 }, 110, () => { box.hidden = true; });
  stay(box); box.hidden = false;
  box.replaceChildren(...listRows().map(([id, name, n]) => { const b = el('button', { onclick: () => { listMenu(false); playList(id); } }, el('span', { textContent: name }), el('small', { textContent: n })); b.setAttribute('aria-pressed', String(id === (listNow()?.id ?? ''))); return b; }));
  const all = miniHost.getBoundingClientRect(), deck = $('.deck').getBoundingClientRect(), up = deck.top - all.top - 10, down = all.bottom - deck.bottom - 10, above = up > 150 || up > down;
  box.style.maxHeight = `${Math.min(216, above ? up : down)}px`; box.style.bottom = above ? `${deck.height + 6}px` : 'auto'; box.style.top = above ? 'auto' : 'calc(100% + 6px)'; box.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }); enter(box, { opacity: 0, transform: `translateY(${above ? 7 : -7}px)` }, 160);
}
$('#pick').onclick = () => listMenu(!listOpen);
addEventListener('pointerdown', e => { if (listOpen && !e.composedPath().some(x => x === $('#lists') || x === $('#pick'))) listMenu(false); }, true);
$('#seek').oninput = e => { seeking = true; e.target.style.setProperty('--v', `${e.target.value / 10}%`); };
$('#seek').onchange = e => { seeking = false; seek(e.target.value / 1000); };
$('#grab').onpointerdown = e => { const q = $('#mini').getBoundingClientRect(); nudge = { x: e.clientX - q.x, y: e.clientY - q.y, from: [e.clientX, e.clientY], moved: false }; try { e.target.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } };
$('#grab').onpointermove = e => {
  if (!nudge || (!nudge.moved && Math.hypot(e.clientX - nudge.from[0], e.clientY - nudge.from[1]) < 7)) return; nudge.moved = true;
  const box = $('#mini'), all = miniHost.getBoundingClientRect(), at = [(e.clientX - nudge.x - all.x) / Math.max(1, all.width - box.offsetWidth), (e.clientY - nudge.y - all.y) / Math.max(1, all.height - box.offsetHeight)].map(v => Math.max(0, Math.min(1, v))); Hook.option('miniAt', at); spot(at);
};
$('#grab').onpointerup = () => { if (!nudge) return; const { moved } = nudge; nudge = null; if (moved) Hook.flush(); else foldMini(!Hook.option('fold')); };
$('#grab').onpointercancel = () => { nudge = null; };
/* 방에서 추는 춤. 노래의 박에 맞춰 뛰고, 출 때마다 콩콩 뛰기, 좌우로 옮겨 뛰기, 빙글 돌기 가운데 하나를 고른다. */
const beats = () => beatNow() ?? time / tempo();
/** 그 자리에서 여덟 박에서 열여섯 박까지 춘다 */
const boogie = () => { doing('dance', tempo() * pick1([8, 12, 16]), { from: undefined, move: pick1(['hop', 'sway', 'twirl']) }); };
function groove() {
  const b = beats(), n = Math.floor(b), fresh = n !== pet.beat; pet.beat = n; pet.from ??= pet.x;
  if (pet.move === 'sway') { pet.from = Math.max(22, Math.min(W - 22, pet.from)); const to = pet.from + Math.sin(b * Math.PI / 2) * 6; pet.x += (to - pet.x) * .35; pet.dir = Math.cos(b * Math.PI / 2) < 0 ? -1 : 1; }
  else if (pet.move === 'twirl') pet.dir = n % 4 === 3 ? (Math.floor(b * 4) % 2 ? 1 : -1) : n & 4 ? 1 : -1;
  else if (fresh && n % 2 === 0) pet.dir *= -1;
  if (fresh && n % 2 === 0) bits.push({ k: 'note', x: pet.x + pet.dir * 11, y: petTop() + 4, vx: pet.dir * 4, vy: -9, g: 0, t: 0, life: 1.4, col: pick1(['#ef8fa3', '#8fb8e6', '#e5b04c', '#9fcf9a']) });
}
/** 물건을 쓰는 동안 매 순간 */
function tickDo(dt) {
  const { act } = pet, every = s => Math.floor(pet.t / s) !== Math.floor((pet.t - dt) / s);
  pet.mood = act === 'fright' ? (pet.t < 1 ? 'yuck' : 'wow') : ['joy', 'warm', 'toy', 'dance'].includes(act) || (act === 'look' && pet.t > .8) ? 'happy' : act === 'look' ? 'wow' : '';
  if (act === 'preen' && every(.8)) pet.dir *= -1;
  if (act === 'dance') { if (!playing()) return go('idle', { next: 1.2 }); groove(); }
  if (act === 'roll') pet.x = pet.from + Math.sin(pet.t / pet.until * Math.PI * 2) * 12;
  if (act === 'warm' && every(.5)) bits.push({ k: 'dot', x: W - 20 + (Math.random() - .5) * 8, y: 46, vx: -4, vy: -12, g: 0, t: 0, life: .9, col: pick1(['#ffb35c', '#ffd97a']) });
  if (act === 'water' && every(.12) && pet.t < 1.7) bits.push({ k: 'dot', x: shelfX() + 21 + Math.random() * 5, y: 8, vx: 0, vy: 12, g: 60, t: 0, life: .35, col: '#9fd4f5' });
  if (pet.t > pet.until) go('idle', { next: 1.2 });
}
function drawDo() {
  if (pet.state !== 'do') return;
  // 아기는 얼굴이 낮아서 책을 바닥에 내려놓고 본다
  if (pet.act === 'read') { const x = Math.round(pet.x), y = FEET + (S.stage === 1 ? 6 : 0), flip = pet.t % 1.6 < .15; px(x - 7, y - 6, 14, 6, '#c98a9a'); px(x - 6, y - 7, 6, 6, '#fffaf0'); px(x + 1, y - 7, 6, 6, '#fffaf0'); if (flip) px(x - 2, y - 9, 3, 7, '#fff'); else for (const a of [-5, 2]) { px(x + a, y - 5, 4, 1, '#d9c3b4'); px(x + a, y - 3, 3, 1, '#d9c3b4'); } }
  if (pet.act === 'water') c.drawImage(thing('can'), shelfX() + 23, 0 + Math.round(Math.sin(time * 8) * .6));
}
function toward(x, speed, dt) {
  const d = x - pet.x;
  if (Math.abs(d) < 1.5) return true;
  pet.dir = Math.sign(d); pet.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt); return false;
}
function startHatch() { hatch = { t: S.crack ? CRACKS[S.crack - 1] : 0, popped: false, shown: false }; go('idle'); }
const CRACKS = [1.1, 2.5, 3.8], POP = 5.2, SHOW = 6.5;
function tickHatch(dt) {
  const h = hatch, rare = isRare(), cx = pet.x, cy = FEET - 11; h.t += dt;
  if (!h.popped) {
    const k = CRACKS.filter(t => h.t >= t).length;
    if (k > S.crack) { S.crack = k; pet.squash = .55; for (let i = 0; i < 5; i++) bits.push({ k: 'dot', x: cx + i * 3 - 6, y: cy, vx: (i - 2) * 12, vy: -24, g: 150, t: 0, life: .6, col: eggOf().c }); }
    if (k > 2 && Math.random() < dt * (rare ? 16 : 6)) bits.push({ k: 'star', x: cx + (Math.random() - .5) * 26, y: cy + (Math.random() - .5) * 14, vx: 0, vy: -20, g: 0, t: 0, life: .7, col: pick1(rare ? GOLD : WARM) });
    if (h.t >= POP) { h.t = POP; h.popped = true; S.stage = 1; S.grown = 0; S.crack = 0; go('idle', { next: 99 }); burst(12, cx, cy, [eggOf().c, eggOf().s, Object.values(eggOf().pal)[0]], 62, 'shell'); }
  } else if (!h.shown && h.t >= SHOW) reveal();
  else if (h.shown && h.t > SHOW + 1) hatch = null;
}
function reveal() {
  const rare = isRare(), e = me(), first = !e.met;
  hatch.shown = true; S.secret = false; e.met++;
  burst(rare ? 30 : 14, pet.x, FEET - 12, rare ? GOLD : WARM, rare ? 78 : 50);
  go('happy', { mood: 'happy', next: rare ? 2.4 : 1.6, hop: 7 }); puff(3);
  say(first || rare ? `${first ? '처음 만난 ' : ''}${rare ? '희귀한 ' : ''}펫` : '또 만났어요', PET[S.id].name, 4200, rare); naming = true; later(askName, 2300); sync();
}
function tick(dt) {
  time += dt; pet.t += dt; pet.rest += dt; pet.squash = Math.max(0, pet.squash - dt);
  if (hatch) tickHatch(dt);
  if (party) { party.t += dt; if (party.t < 6 && Math.random() < dt * 14) bits.push({ k: 'dot', x: Math.random() * W, y: -2, vx: (Math.random() - .5) * 14, vy: 16 + Math.random() * 12, g: 4, t: 0, life: 3.2, col: ['#f7a8b8', '#ffe08a', '#a8d8c0', '#a9c8f0', '#d3bdec'][Math.floor(Math.random() * 5)] }); }
  if (gift?.open) { gift.t += dt; if (gift.t > 1.6) gift = null; }
  if (isRare() && !(hatch && !hatch.shown) && Math.random() < dt * (S.stage ? .9 : .35)) bits.push({ k: 'star', x: pet.x + (Math.random() - .5) * 28, y: petTop() + Math.random() * 18, vx: 0, vy: -5, g: 0, t: 0, life: .7, col: pick1(['#fff6c8', '#ffd84d']) });
  if (item && item.y < FEET - 5) { item.v += 190 * dt; item.y = Math.min(FEET - 5, item.y + item.v * dt); if (item.y >= FEET - 5) { go('fetch'); } }
  if (ball && !ball.held) {
    ball.vy += 210 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.spin += ball.vx * dt * .12;
    if (ball.y > FEET - 4) { ball.y = FEET - 4; ball.vy = Math.abs(ball.vy) > 22 ? -ball.vy * .62 : 0; ball.vx *= .72; }
    if (ball.x < 10 || ball.x > W - 10) { ball.x = Math.max(10, Math.min(W - 10, ball.x)); ball.vx *= -.6; }
    pet.state === 'look' && pet.t > .45 && go('chase');
  }
  const st = pet.state;
  if (st === 'fetch' && item) { const s = pet.x < item.x ? -1 : 1, loved = item.food === me().love; if (toward(item.x + s * (S.stage === 2 ? 15 : 12), loved ? 62 : 36, dt)) { pet.dir = -s; go(item.food === me().hate && item.food !== me().crave ? 'yuck' : 'eat'); } }
  else if (st === 'eat' && item) {
    const loved = item.food === me().love;
    if (pet.t > (loved ? .36 : .55)) {
      pet.t = 0; item.left--; for (let i = 0; i < 4; i++) bits.push({ k: 'crumb', x: item.x + i * 2 - 3, y: item.y, t: 0, life: .5, vx: (i - 1.5) * 12 });
      if (!item.left) {
        const ate = item.food; item = null;
        if (loved) { me().knowLove = true; go('happy', { mood: 'love', next: 2.6, hop: 11 }); puff(5); later(() => puff(4), 700); burst(10, pet.x, petTop() + 6, WARM); say('제일 좋아하는 간식'); if (S.id === '판타지/dragon') for (let i = 0; i < 9; i++) bits.push({ k: 'dot', x: pet.x + pet.dir * 12, y: FEET - 10, vx: pet.dir * (24 + i * 5), vy: -6 + i % 3 * 6, g: -40, t: -i * .05, life: .6, col: ['#ffb03b', '#ff7340', '#ffe27a'][i % 3] }); }
        else { go('happy', { mood: 'happy', next: .8, hop: 2 }); puff(1); }
        stamp(ate); sync();
        if (ate !== 'milk' || !nurse('milk', '우유를 마시고 조금 나아졌어요')) { if (once('snack')) { cheer(loved ? SLOW * 2 : SLOW); loved || puff(2); } }
        if (ate === 'milk') grant('milk');
      }
    }
  }
  else if (st === 'yuck') {
    // 냄새를 맡고, 고개를 젓고, 밀어낸다. 간식은 가방으로 돌아온다
    pet.mood = pet.t < .5 ? 'open' : 'yuck';
    if (item && pet.t > 1.5 && !item.vx) { item.vx = pet.dir * 70; me().knowHate = true; BAG.food[item.food]++; say('이건 싫은가 봐요'); sync(); }
    if (item?.vx) { item.x += item.vx * dt; if (item.x < -8 || item.x > W + 8) item = null; }
    if (pet.t > .5 && pet.t - dt <= .5) bits.push({ k: 'sweat', x: pet.x - pet.dir * 9, y: petTop() + 3, vx: -pet.dir * 5, vy: 8, g: 20, t: 0, life: 1 });
    if (pet.t > 2.5 && !item) { pet.dir *= -1; go('idle', { next: .9 }); }
  }
  else if (st === 'chase' && ball) { if (toward(ball.x, 58, dt) && ball.y > FEET - 26) { ball.held = true; go('carry'); } }
  else if (st === 'carry') { if (toward(W / 2, 42, dt)) { ball = null; go('happy', { mood: 'happy', next: 1.2 }); puff(); fetchFind(); grant('ball'); } }
  else if (st === 'leave') { if (toward(-14, 46, dt) && pet.t > .4) { mail = P.note ?? (P.mail = Hook.letter()); if (mail) { if (!P.note) P.owed = false; go('bring'); } else go('walk', { to: W / 2 }); } }
  else if (st === 'bring') { if (toward(W / 2, 40, dt)) { go('offer'); say(mail?.pet ? '편지를 써 왔어요' : '편지를 물어 왔어요'); } }
  else if (st === 'offer') { pet.y = pet.t % 1.8 < .5 ? Math.round(Math.abs(Math.sin(pet.t % 1.8 * Math.PI * 4)) * 3) : 0; pet.mood = pet.t % 1.8 < .5 ? 'happy' : ''; if (Math.random() < dt * 2.5 && !reading) bits.push({ k: 'star', x: pet.x + (Math.random() - .5) * 26, y: FEET - 10 - Math.random() * 10, vx: 0, vy: -10, g: 0, t: 0, life: .7, col: '#ffd84d' }); }
  else if (st === 'walk') { toward(pet.to, stroll(), dt) && go('idle', { next: 1 + Math.random() * 3 }); }
  else if (st === 'goto') { toward(pet.to, stroll() * 1.35, dt) && pet.then(); }
  else if (st === 'do') tickDo(dt);
  else if (st === 'hunt') { if (!guest) go('idle', { next: 1 }); else { pet.mood = 'wow'; pet.y = Math.round(Math.abs(Math.sin(pet.t * 6)) * 5); if (Math.abs(guest.x - pet.x) > 3) { pet.dir = Math.sign(guest.x - pet.x); pet.x = Math.max(14, Math.min(W - 14, pet.x + pet.dir * 26 * dt)); } if (pet.t > 6) go('idle', { next: 1.4 }); } }
  else if (st === 'gaze') { pet.mood = 'happy'; if (pet.t > 4) go('idle', { next: 1.5 }); }
  else if (st === 'sneeze') { if (pet.t > .45 && pet.t - dt <= .45) for (let i = 0; i < 6; i++) bits.push({ k: 'dot', x: pet.x + pet.dir * 9, y: petTop() + 9, vx: pet.dir * (16 + i * 5), vy: -8 + i * 4, g: 30, t: 0, life: .5, col: '#cfe6f5' }); if (pet.t > 1) go('idle', { next: 1.5 }); }
  else if (st === 'happy') { pet.y = S.stage ? Math.round(Math.abs(Math.sin(pet.t * (pet.hop > 6 ? 7 : 9))) * pet.hop) : 0; if (pet.t > pet.next) { pet.y = 0; go('idle', { next: 1.5 }); } }
  else if (st === 'wave') { pet.mood = 'happy'; pet.y = Math.round(Math.abs(Math.sin(pet.t * 10)) * 4); }
  else if (st === 'idle' && S.stage && !hatch) {
    // 불을 끈 밤에는 바로 자러 간다. 가끔은 방석까지 가지 않고 그 자리에서 잠든다
    const lull = lampSet === false && env().dark > .55;
    if (pet.rest > (lull ? 5 : 34)) lull || P.flu || Math.random() < .65 ? visit(BED, () => go('sleep', { bed: true })) : go('sleep');
    else if (P.flu && pet.t > .8 && Math.random() < dt * .22) go('sneeze');
    else if (pet.t > pet.next && Math.random() < .24) { const k = pick1(['window', 'window', ...(hasShelf() ? ['book'] : []), ...(hasHang() ? ['hang'] : []), ...(['rain', 'snow', 'storm'].includes(env().w?.kind) ? ['window', 'window'] : []), ...(P.flu ? [] : ['rug', ...(playing() && using().music ? ['music', 'music'] : []), ...(using().prop.length ? ['prop'] : [])])]); k === wish ? go('walk', { to: edge(W * .4) }) : k === 'music' && Math.random() < .5 ? boogie() : USE[k](true); }
    else if (pet.t > pet.next) go('walk', { to: edge(W * (.25 + Math.random() * .55)) });
  } else if (st === 'sleep') {
    if (Math.floor(time / 1.3) !== Math.floor((time - dt) / 1.3)) bits.push({ k: 'z', x: pet.x + 9, y: petTop() - pet.y + 3, t: 0, life: 1.8 });
    if (!pet.bed && pet.t > 1.5 && pet.t - dt <= 1.5 && once('carry')) say('꾹 눌러서 옮길 수 있어요', '', 3200);
    if (pet.t > 9 && pet.t - dt <= 9) slept();
    // 한숨 자고 나면 일어나 다시 논다. 불을 끈 밤에는 계속 잔다
    if (pet.state === 'sleep' && pet.t > (env().dark > .55 ? 40 : 22) && lampSet !== false) { pet.rest = 0; go('idle', { next: .8 }); }
  }
  if (guest) tickGuest(dt);
  if (playing() && using().music && Math.random() < dt * .9) { const [x, w, y] = playerAt(); bits.push({ k: 'note', x: x + w / 2 + (Math.random() - .5) * 14, y: y + 4, vx: (Math.random() - .5) * 8, vy: -9, g: 0, t: 0, life: 1.8, col: pick1(['#ef8fa3', '#8fb8e6', '#e5b04c', '#9fcf9a']) }); }
  tickStorm(); if ((heard += dt) > .5) hear();
  if (pet.state === 'do') pet.y = pet.act === 'dance' ? Math.round(Math.abs(Math.sin(beats() * Math.PI)) * 4) : pet.act === 'fright' ? Math.round(Math.max(0, Math.sin(Math.min(1, pet.t * 3) * Math.PI)) * 7) : pet.act === 'toy' ? (pet.up ? Math.min(pet.up, pet.t * 90) : Math.round(Math.abs(Math.sin(pet.t * 8)) * 2)) : 0;
  else if (!['happy', 'wave', 'offer', 'hunt', 'held'].includes(pet.state)) pet.y = pet.state === 'sleep' && pet.bed ? LIE : 0;
  bits.forEach(b => { b.t += dt; if (b.t <= 0) return; b.x += (b.vx ?? 0) * dt; if (b.vy != null) { b.vy += (b.g ?? 0) * dt; b.y += b.vy * dt; } else b.y -= (b.k === 'crumb' ? -14 : 11) * dt; });
  bits = bits.filter(b => b.t < b.life);
}
/** A button's drawing at half its size, for the floor of the room. */
const small = {};
function thing(name) {
  if (small[name]) return small[name];
  if (name.startsWith('선물/')) return (small[name] = giftArt(GIFTS[name.slice(3)]));
  if (name.startsWith('음악/')) return (small[name] = player(name.slice(3)));
  const { rows, pal } = ICONS[name], s = document.createElement('canvas'); s.width = rows[0].length; s.height = rows.length;
  const was = c; c = s.getContext('2d'); grid(rows, 0, 0, pal); c = was; return (small[name] = s);
}
function drawBall() {
  if (!ball) return;
  const x = ball.held ? pet.x + pet.dir * (S.stage === 2 ? 12 : 9) : ball.x, y = ball.held ? FEET - 9 : ball.y - 3;
  c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(Math.round((ball.held ? 0 : ball.spin) * 2 / Math.PI) * Math.PI / 2); c.drawImage(thing('ball'), -5, -5, 10, 10); c.restore();
}
/* ---------- 기념일 ----------
   생일과, 함께한 지 100일이나 1주년 같은 날. 펫이 고깔을 쓰고 케이크를 차린 뒤 직접 쓴 편지를 준다.
   함께한 날 케이크를 누르면 그동안의 기록이 나온다. */
let party = null;
/** 오늘이 설정해 둔 생일인지. 2월 29일은 평년이면 28일에 챙긴다. */
function isBirthday(d = new Date()) {
  const [m, n] = String(B.birthday || '').split('-').map(Number); if (!m || !n) return false;
  return d.getMonth() + 1 === m && d.getDate() === Math.min(n, new Date(d.getFullYear(), m, 0).getDate());
}
/** 펫이 직접 쓴 편지를 한 통 준비한다. 같은 날 편지는 한 번만 쓴다. */
function writeNote() {
  const birth = !party.name, key = birth ? `생일${new Date().getFullYear()}` : `기념${party.no}`; if (!S.stage || P.wrote === key || !NOTES[S.id]) return false;
  P.wrote = key; P.note = { pet: S.id, chat: Hook.chatNow(), who: nameOf(S.id), to: Hook.myName(), text: NOTES[S.id][birth ? 0 : 1], when: birth ? `${new Date().getFullYear()}년 생일` : `함께한 지 ${party.name}` }; return true;
}
/** 준비한 편지를 가지러 잠깐 나갔다 온다. 다른 일을 하는 중이면 끝나기를 기다린다. */
function fetchNote(left = 12) { if (!P.note || mail || !live()) return; if (busy() || reading || lift) return void (left && later(() => fetchNote(left - 1), 1500)); go('leave'); }
function blowCandles() {
  if (party.blown) return void (hatch || mail || naming || pat());
  party.blown = true; party.t = Math.min(party.t, 2); burst(12, party.x, FEET - 24, GOLD, 52); say('소원이 이루어질 거예요', '', 3000); if (writeNote()) later(fetchNote, 2600);
  if (S.stage && !busy()) { go('happy', { mood: 'happy', next: 1.6 }); puff(4); }
}
function drawCake() {
  if (!party) return;
  const x = Math.round(party.x), y = FEET + 1, wob = party.t < .5 ? Math.round((.5 - party.t) * 60) : 0, t = y - wob;
  px(x - 13, y, 26, 2, 'rgba(50, 30, 30, .15)');
  px(x - 13, t - 2, 26, 2, '#fff'); px(x - 13, t - 1, 26, 1, '#d5c6dc'); px(x - 4, t, 8, 1, '#e8dcec');
  px(x - 11, t - 10, 22, 8, '#f7d49a'); px(x + 7, t - 10, 4, 8, '#ecc083'); px(x - 11, t - 7, 22, 2, '#f28da2'); px(x - 11, t - 12, 22, 3, '#fff8f4');
  for (let i = 0; i < 22; i++) px(x - 11 + i, t - 9, 1, [1, 2, 2, 1, 0][i % 5], '#fff8f4');
  px(x - 7, t - 18, 14, 6, '#ffc9d5'); px(x + 4, t - 18, 3, 6, '#f5b2c2'); px(x - 7, t - 20, 14, 3, '#fff8f4'); for (let i = 0; i < 14; i++) px(x - 7 + i, t - 17, 1, [1, 2, 1, 0][i % 4], '#fff8f4');
  for (const a of [-10, -5, 4, 9]) if (Math.abs(a) > 7) px(x + a - 1, t - 13, 2, 2, '#e85d74');
  for (const [a, col] of [[-4, '#8cc4ee'], [0, '#f7a8b8'], [4, '#a5d8b8']]) { px(x + a, t - 24, 1, 5, col); px(x + a, t - 23, 1, 1, '#fff'); party.blown || px(x + a, t - 26 - (Math.sin(time * 7 + a) > 0 ? 1 : 0), 1, 2, '#ffb04e'); }
}
function openRecord() {
  const RECORD = Hook.record();
  reading = true; const p = $('#record'), row = (a, b) => el('li', {}, el('span', { textContent: a }), el('b', { textContent: b }));
  p.className = 'paper'; p.hidden = false; const pet = portrait(S.id, S.stage, 36, 34, S.stage === 1 ? '' : ['party', ...P.wear.slice(1)].join('.'));
  p.replaceChildren(el('h3', {}, pet, `함께한 지 ${party.name}`), el('ul', {}, row('받은 답변', `${RECORD.replies.toLocaleString()}번`), ...(RECORD.best ? [row('가장 많이 나눈 날', RECORD.best)] : []), row('주고받은 글', `${RECORD.letters.toLocaleString()}자`), row('간직한 편지', `${RECORD.kept}통`)), el('div', {}, el('button', { textContent: '닫기', onclick: closeRecord })));
}
function closeRecord() {
  reading = false; $('#record').classList.add('away'); setTimeout(() => { if (!reading) $('#record').hidden = true; }, 320);
  if (!live()) return void setTimeout(fold, 330);
  if (writeNote()) later(fetchNote, 2600);
  if (!(P.feted >= party.no)) { P.feted = party.no; BAG.coins += 100; burst(9, party.x, FEET - 22, ['coin'], 52, 'pic'); say('축하 코인 100개'); }
  go('happy', { mood: 'happy', next: 1.4 }); puff(3); sync();
}

/* 선물 상자 */
function drawGift() {
  if (!gift) return;
  const x = Math.round(gift.x), hop = gift.open ? 0 : time % 2.4 < .4 ? Math.round(Math.abs(Math.sin(time % 2.4 * Math.PI * 5)) * 2) : 0;
  if (gift.open && gift.t > 1.1 && Math.floor(gift.t * 16) % 2) return;
  px(x - 10, FEET, 20, 2, 'rgba(50, 30, 30, .15)');
  if (!gift.open) return void c.drawImage(thing('present'), x - 10, FEET - 17 - hop);
  const s = thing('present'); c.drawImage(s, 0, 10, 21, 8, x - 10, FEET - 7, 21, 8); px(x - 9, FEET - 9, 19, 2, '#d093a0'); px(x - 8, FEET - 8, 17, 2, '#e9a9b7');
}
function openGift() {
  if (!gift || gift.open) return;
  if (gift.of) return openPresent();
  gift.open = true; gift.t = 0; BAG.coins += P.box;  ['berry', 'cookie', 'carrot'].forEach(f => BAG.food[f] += 2);
  burst(9, gift.x, FEET - 14, ['coin'], 52, 'pic'); ['berry', 'cookie', 'carrot'].forEach((f, i) => bits.push({ k: 'pic', col: f, x: gift.x, y: FEET - 14, vx: -34 + i * 22, vy: -74, g: 120, t: 0, life: 1.3 }));
  bits.push({ k: 'dot', big: 1, x: gift.x, y: FEET - 16, vx: 26, vy: -70, g: 130, t: 0, life: 1, col: '#ffc4d1' });
  pet.squash = .5; say(`코인 ${P.box}개, 간식 6개`); P.box = 0; sync();
}
const layer = document.createElement('canvas');
function drawHatchBack() {
  const h = hatch, rare = isRare(), out = h.shown ? Math.max(0, 1 - (h.t - SHOW)) : 1;
  c.fillStyle = `rgba(24, 18, 44, ${Math.min(.62, h.t * .3) * out})`; c.fillRect(0, 0, W, H);
  if (S.crack < 2 && !h.popped) return;
  const n = rare ? 14 : 10, power = (h.popped ? 1 : S.crack === 2 ? .35 : .75) * out, cx = Math.round(pet.x), cy = FEET - 11;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + time * .5, w = Math.PI / n * .55;
    c.fillStyle = rare && S.crack !== 2 ? GOLD[i % 4] : '#fff3cf'; c.globalAlpha = .3 * power;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a - w) * 150, cy + Math.sin(a - w) * 150); c.lineTo(cx + Math.cos(a + w) * 150, cy + Math.sin(a + w) * 150); c.fill();
  }
  for (const [r, a] of [[26, .16], [20, .22], [15, .3]]) { c.globalAlpha = a * power; c.fillStyle = rare && S.crack !== 2 ? '#ffd84d' : '#fff6d8'; for (let y = -r; y <= r; y++) { const v = Math.round(Math.sqrt(r * r - y * y)); c.fillRect(cx - v, cy + y, v * 2, 1); } }
  c.globalAlpha = 1;
}
/** 빛으로만 보이는 펫. */
function drawGlowPet() {
  layer.width = W; layer.height = H; c = layer.getContext('2d'); flat = true; drawPet(); flat = false;
  c.globalCompositeOperation = 'source-in'; c.fillStyle = isRare() ? '#fff4bd' : '#ffffff'; c.fillRect(0, 0, W, H);
  c = g; g.drawImage(layer, 0, 0);
}
function drawMail() {
  if (!mail || reading || !['bring', 'offer'].includes(pet.state)) return;
  const s = thing('letter'), side = pet.state === 'bring' ? pet.dir * (S.stage === 2 ? 13 : 10) : 0;
  c.drawImage(s, Math.round(pet.x + side - s.width / 2), FEET - 9 - pet.y - (side ? 1 : 0));
}
function drawAll() {
  c = g; c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H);
  drawRoom(time); drawLight(); drawFront();
  if (hatch) drawHatchBack();
  drawGift(); drawCake();
  if (item) { const s = thing(item.food), w = Math.ceil(s.width * item.left / 3); c.drawImage(s, 0, 0, w, s.height, Math.round(item.x - s.width / 2), Math.round(item.y - s.height / 2), w, s.height); }
  const shake = pet.state === 'yuck' && pet.t > .5 && pet.t < 1.5 ? Math.round(Math.sin(time * 24) * 1.6) : 0;
  pet.x += shake; hatch?.popped && !hatch.shown ? drawGlowPet() : drawPet(); pet.x -= shake;
  if (env().w?.kind === 'storm' && time - bolt < .1) { c.fillStyle = 'rgba(255, 252, 230, .16)'; c.fillRect(0, 0, W, H); }
  drawDo(); drawGuest(); drawBall(); drawMail(); drawCrave();
  for (const b of bits) {
    if (b.t < 0) continue;
    if (b.k === 'heart') { grid(HEART, b.x - 2, b.y, { R: '#ef6f80' }); px(b.x - 1, b.y + 1, 1, 1, '#ffd0d3'); }
    if (b.k === 'flash') { c.fillStyle = `rgba(255, 255, 255, ${.8 * (1 - b.t / b.life)})`; c.fillRect(0, 0, W, H); }
    if (b.k === 'note') { const x = b.x + Math.sin(b.t * 5) * 2; px(x, b.y, 1, 5, b.col); px(x + 1, b.y, 2, 1, b.col); px(x + 2, b.y + 1, 1, 1, b.col); px(x - 2, b.y + 4, 3, 2, b.col); }
    if (b.k === 'crumb') px(b.x, b.y, 1, 1, '#b98a5c');
    if (b.k === 'z') { const z = env().dark > .5 ? '#e8e6ff' : '#7a6a78'; const n = b.t > .8 ? 5 : 4; px(b.x, b.y, n, 1, z); px(b.x, b.y + n - 1, n, 1, z); for (let i = 1; i < n - 1; i++) px(b.x + n - 1 - i, b.y + i, 1, 1, z); }
    if (b.big) c.drawImage(thing('present'), 0, 0, 21, 10, Math.round(b.x) - 10, Math.round(b.y) - 4, 21, 10);
    else if (b.k === 'dot') px(b.x, b.y, 2, 2, b.col);
    if (b.k === 'shell') { px(b.x - 2, b.y - 1, 5, 4, INK); px(b.x - 1, b.y, 3, 2, b.col); }
    if (b.k === 'star') { const big = b.t > b.life * .2 && b.t < b.life * .65; px(b.x, b.y, 1, 1, b.col); if (big) { px(b.x - 1, b.y, 3, 1, b.col); px(b.x, b.y - 1, 1, 3, b.col); } }
    if (b.k === 'sweat') { px(b.x, b.y, 1, 1, '#8cc8ee'); px(b.x - 1, b.y + 1, 3, 2, '#8cc8ee'); }
    if (b.k === 'pic') { const s = thing(b.col); c.drawImage(s, Math.round(b.x - s.width / 2), Math.round(b.y - s.height / 2)); }
  }
  if (hatch?.popped) { const a = Math.max(0, 1 - (hatch.t - POP) / .5) * .9; if (a) { c.fillStyle = `rgba(255, 252, 238, ${a})`; c.fillRect(0, 0, W, H); } }
}

/* ---------- 편지 ---------- */
function openMail() {
  const m = mail; reading = true;
  const p = $('#paper'); p.hidden = false; p.className = 'paper';
  p.classList.toggle('note', !!m.pet); const text = p.querySelector('p'); text.onscroll = null; text.className = '';
  text.textContent = m.text; p.querySelector('small').textContent = m.pet ? '' : `${m.no}번째 답변에서`;
  // 펫이 쓴 편지는 길면 편지지 안에서 밀어 읽는다. 아래에 더 있으면 끝이 흐려진다
  if (m.pet) {
    text.replaceChildren(el('span', {}, ...(m.to ? [el('em', { textContent: `${m.to}에게` })] : []), m.text, el('b', { textContent: `${m.who}${/[가-힣]$/.test(m.who) ? subject(m.who) : ''}` })));
    text.scrollTop = 0; text.onscroll = () => text.classList.toggle('more', text.scrollHeight - text.scrollTop - text.clientHeight > 4); text.onscroll();
  }
  p.querySelector('canvas')?.remove(); p.prepend(picture('seal'));
}
function closeMail(keep) {
  if (!reading) return;
  const m = mail; reading = false; mail = null; if (m.pet) P.note = null; else P.mail = null;
  if (keep && !B.box.some(b => b.text === m.text && b.when === m.when)) B.box.unshift(m);
  $('#paper').classList.add('away'); setTimeout(() => { if (!reading) $('#paper').hidden = true; }, 320);
  if (!live()) return void setTimeout(fold, 330);
  go('happy', { mood: 'happy', next: 1.4 }); puff(3); keep && say('편지함에 넣었어요');
  sync();
}

/* ---------- 창 ---------- */
for (const [id, by] of Object.entries({ pat: 'R', ball: 'Y', fish: 'B', berry: 'R', cookie: 'C', carrot: 'O', pepper: 'R', milk: 'B', coin: 'Y' })) { const p = ICONS[id].pal; p.K = mixc(p.K, p[by], .38); }
let look = null, trying = null;
const icons = {};
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const picture = (name, scale = 2) => { const s = document.createElement('canvas'), t = thing(name); s.width = t.width; s.height = t.height; s.style.width = `${t.width * scale}px`; s.getContext('2d').drawImage(t, 0, 0); return s; };
const here = id => S.stage > 0 && !S.secret && S.id === id;
const met = id => DEX(id).met > 0 || here(id);
/** 도감의 도장 여섯 칸과 선물. 못 받은 선물은 그림자만 보인다. */
function stampRow(id) {
  const e = DEX(id), got = BAG.own.has(`prop/${giftKey(id)}`), g = picture(giftKey(id), 1), last = el('i', { className: got ? 'got' : 'hid', title: got ? GIFTS[id][0] : '도장 6개를 모으면 받는 선물' }, g);
  g.style.width = 'auto'; g.style.height = '30px'; g.style.maxWidth = '34px'; g.style.objectFit = 'contain';
  return el('div', { className: 'stamps' }, ...Object.keys(FOODS).map(f => el('i', { className: e.stamps.includes(f) ? 'on' : '', title: FOODS[f][0] }, picture(f, 1))), last);
}
/** 음악 소품을 놓으면 음악이 켜지고, 치우면 꺼진다 */
const placed = (slot, id) => { if (slot === 'music') { Hook.option('bgm', !!id); hear(); } };
let dropping = '', adding = false, fetching = false;
/** 플레이리스트 이름을 쓰는 중: 'new'는 새로 만들기, 'name'은 이름 바꾸기 */
let titling = '';
/** 도감에서 펫 이름을 고치는 중 */
let renaming = false;
const PENCIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M14.5 6l3.5 3.5"/></svg>';
function rename(id) {
  if (!renaming) { const b = el('button', { className: 'named', title: '이름 바꾸기', onclick: () => { renaming = true; show(); } }, el('b', { textContent: nameOf(id) })); b.insertAdjacentHTML('beforeend', PENCIL); return b; }
  const box = el('input', { maxLength: 10, autocomplete: 'off', placeholder: PET[id].name, value: P.name, ariaLabel: '펫 이름' }), close = () => { renaming = false; show(); };
  const save = () => { P.name = box.value.trim(); P.named = true; if (naming) { $('#call').value = P.name; saveName(); } sync(); Hook.flush(); close(); };
  box.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Enter') save(); else if (e.key === 'Escape') { e.stopPropagation(); close(); } }; setTimeout(() => { box.focus(); box.select(); }, 0);
  return el('div', { className: 'titling' }, box, el('button', { textContent: '완료', onclick: save }), el('button', { className: 'say2', textContent: '취소', onclick: close }));
}
/** 플레이리스트에 넣을 곡을 고르는 중인지 */
let picking = false;
/** 재생바 배경 고르기 */
function backdrop() {
  const at = Hook.option('cover'), done = () => { fetching = false; cover(); if (S.win === 'set') show(); };
  const pick = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { if (!pick.files[0]) return; fetching = true; const file = pick.files[0]; show(); try { await Hook.setCover(file); } finally { done(); } } });
  const choose = el('button', { className: 'swatch', textContent: at ? '' : fetching ? '올리는 중' : '이미지 고르기', title: '이미지 고르기', disabled: fetching, onclick: () => pick.click() }); choose.setAttribute('aria-label', '재생바 배경 이미지 고르기'); if (at) { choose.classList.add('has'); choose.style.backgroundImage = `url("${encodeURI(at)}")`; }
  const row = el('div', { className: 'day pickbg' }, el('span', { textContent: '재생바 배경' }), el('span', { className: 'side' }, choose), pick);
  if (at) { const x = el('button', { className: 'del', textContent: '×', onclick: () => Hook.setCover(null).then(done) }); x.setAttribute('aria-label', '재생바 배경 없애기'); row.querySelector('.side').append(x); } return row;
}
const VIEWS = {
  set() {
    const row = ([key, label]) => { const b = el('button', { onclick: () => { Hook.option(key, !Hook.option(key)); show(); } }, el('span', { textContent: label }), el('i')); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(Hook.option(key))); return b; };
    const [m = '', d = ''] = (Hook.option('birthday') || '').split('-'), pick = (n, unit, on) => { const s = el('select', { ariaLabel: `생일 ${unit}` }, el('option', { value: '', textContent: unit }), ...Array.from({ length: n }, (_, i) => el('option', { value: i + 1, textContent: `${i + 1}${unit}` }))); s.value = on; return s; };
    const month = pick(12, '월', m), day = pick(m ? new Date(2024, m, 0).getDate() : 31, '일', d);
    month.onchange = day.onchange = () => { const a = month.value, b = Math.min(day.value, a ? new Date(2024, a, 0).getDate() : 31) || ''; Hook.option('birthday', a || b ? `${a}-${b}` : ''); show(); };
    const flip = (key, label, then) => { const b = row([key, label]); b.onclick = () => { Hook.option(key, !Hook.option(key)); then?.(Hook.option(key)); hear(); show(); }; return b; };
    const slide = (key, label) => { const s = el('input', { type: 'range', min: 5, max: 100, value: Math.round(Hook.option(key) * 100), ariaLabel: label, oninput: () => { s.style.setProperty('--v', `${s.value}%`); Hook.option(key, s.value / 100); S.test = true; hear(); } }); s.style.setProperty('--v', `${s.value}%`); return el('label', { className: 'vol' }, el('span', { textContent: '크기' }), s); };
    const colors = el('div', { className: 'day tones' }, el('span', { textContent: '색상' }), el('div', {}, ...Object.entries(TONES).map(([id, [name, rose]]) => { const b = el('button', { title: name, onclick: () => { Hook.option('tone', id); theme(); show(); } }); b.style.setProperty('--c', rose); b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String((Hook.option('tone') || '') === id)); return b; })));
    // 창밖 날씨
    const place = Hook.option('place'), look = city => refresh(city, true).then(ok => { envAt = ''; S.miss = !ok; if (S.win === 'set') show(); }), now = weather(place), city = el('select', { ariaLabel: '도시' }, el('option', { value: '', textContent: '도시 고르기' }), ...Object.entries(CITIES).map(([label, list]) => el('optgroup', { label }, ...Object.keys(list).map(n => el('option', { value: n, textContent: n })))));
    city.value = place || ''; city.onchange = () => { Hook.option('place', city.value); envAt = ''; S.miss = false; show(); if (city.value) look(city.value); };
    const cityRow = () => [el('div', { className: 'day sub' }, el('span', { textContent: now ? `${SKY[now.kind]}, ${degree(now.temp)}` : !place ? '' : S.miss ? '날씨를 받지 못했어요' : '받는 중' }), city), el('small', { textContent: '날씨 제공 Open-Meteo' })];
    const sky = [flip('weather', '창밖에 실제 날씨 보기', on => { envAt = ''; if (on && place) look(place); }), ...(Hook.option('weather') ? cityRow() : [])];
    const music = [flip('bgm', '배경음악', on => { if (on && !BAG.use.music) BAG.use = { ...BAG.use, music: 'radio' }; S.test = on; }), ...(Hook.option('bgm') ? [slide('bgmVol', '배경음악 크기'), el('button', { className: 'more', onclick: () => show('songs') }, el('span', { textContent: '플레이리스트' }), el('em', { textContent: `${listNow() ? `${listNow().name}, ` : ''}${songList().length}곡` })), flip('keep', '방이 닫혀도 계속 듣기'), ...(Hook.option('keep') ? [backdrop()] : [])] : [])];
    // 날씨 소리: 실제 날씨를 따르거나, 듣고 싶은 소리를 골라 겹쳐 듣는다
    const airs = Hook.option('airs'), chip = (label, on, onclick) => { const b = el('button', { textContent: label, onclick: () => { onclick(); S.test = true; hear(); show(); } }); b.setAttribute('aria-pressed', String(on)); return b; };
    const mode = (id, label) => chip(label, Hook.option('airMode') === id, () => { Hook.option('airMode', id); if (id === 'real' && place) look(place); });
    const air = [flip('amb', '날씨 소리', on => { S.test = on; if (on && !airPicked() && place) look(place); }), ...(Hook.option('amb') ? [el('div', { className: 'slots modes' }, mode('real', '실제 날씨'), mode('pick', '직접 고르기')),
      ...(airPicked() ? [el('div', { className: 'slots picks' }, ...Object.entries(PICKS).map(([id, [name]]) => chip(name, airs.includes(id), () => Hook.option('airs', airs.includes(id) ? airs.filter(x => x !== id) : [...airs, id])))), slide('ambVol', '날씨 소리 크기'), flip('airKeep', '방이 닫혀도 계속 듣기')]
        : [...(Hook.option('weather') ? [] : cityRow()), slide('ambVol', '날씨 소리 크기')])] : [])];
    return [el('div', { className: 'set' }, ...[['enabled', '답변을 기다리는 동안 펫 보기'], ['ask', '답변이 와도 내가 누를 때 열기']].map(row), colors, ...sky, ...music, ...air, el('div', { className: 'day' }, el('span', { textContent: '내 생일' }), el('span', {}, month, day)))];
  },
  /** 위에서부터 차례로 나오고, 마지막 곡에서 멈춘다. 이름을 누르면 바로 틀고, 동그라미로 넣고 뺀다. */
  songs() {
    // 플레이리스트에는 넣은 곡만 보인다. 곡을 고를 때는 모든 곡이 늘 같은 순서로 보인다
    const mine = listNow(), choose = mine && picking, songs = mine && !choose ? allSongs().filter(s => inList(s.id)) : allSongs(null), now = playing()?.id, clock = s => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '');
    const start = id => { if (!BAG.use.music) BAG.use = { ...BAG.use, music: 'radio' }; if (!inList(id)) putSong(id, true); if (!live() && $('#mini').hidden) S.test = true; Hook.option('bgm', true); hear(); if (playing()?.id !== id) jump(id); if ($('#tray .tune')) tunes(); show(); };
    const line = s => {
      const song = SONGS[s.id], on = inList(s.id), li = el('div', { className: `line${on ? '' : ' out'}${s.id === now ? ' now' : ''}` }); li.dataset.id = s.id;
      if (dropping === s.id) { li.append(el('b', { textContent: '지울까요?' }), el('button', { className: 'say2', textContent: '지우기', onclick: () => { dropping = ''; Hook.option('off', (Hook.option('off') || []).filter(x => x !== s.id)); Hook.option('lists', (Hook.option('lists') || []).map(l => ({ ...l, ids: l.ids.filter(x => x !== s.id) }))); Hook.dropSong(s.id).then(() => { hear(); if (S.win === 'songs') show(); }); } }), el('button', { className: 'say2', textContent: '취소', onclick: () => { dropping = ''; show(); } })); return li; }
      const check = el('button', { className: 'check', onclick: () => { if (!mine && on && songs.filter(q => inList(q.id)).length < 2) return; putSong(s.id, !on); hear(); show(); } }); check.setAttribute('role', 'checkbox'); check.setAttribute('aria-checked', String(on)); check.setAttribute('aria-label', `${s.name} 넣기`);
      const name = el('button', { className: 'name', onclick: () => (choose ? check.click() : start(s.id)) }, el('span', { textContent: s.name }), el('small', { textContent: song ? clock(song.time) : '' }));
      const grip = el('span', { className: 'grip', title: '끌어서 순서 바꾸기', innerHTML: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9h12M6 15h12"/></svg>' });
      grip.onpointerdown = e => { e.preventDefault(); try { grip.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } li.classList.add('held'); };
      grip.onpointermove = e => {
        if (!li.classList.contains('held')) return; const box = li.parentElement, body = $('#body').getBoundingClientRect();
        const next = [...box.querySelectorAll('.line')].filter(x => x !== li).find(x => { const q = x.getBoundingClientRect(); return e.clientY < q.y + q.height / 2; }); if (next !== li.nextElementSibling) box.insertBefore(li, next ?? null);
        if (e.clientY > body.bottom - 24) $('#body').scrollTop += 6; else if (e.clientY < body.top + 24) $('#body').scrollTop -= 6;
      };
      grip.onpointerup = grip.onpointercancel = () => { if (!li.classList.contains('held')) return; li.classList.remove('held'); const ids = [...li.parentElement.querySelectorAll('.line')].map(x => x.dataset.id); if (mine) editList(() => ({ ids })); else Hook.option('order', ids); hear(); show(); };
      const drop = (label, onclick) => { const x = el('button', { className: 'del', textContent: '×', onclick }); x.setAttribute('aria-label', label); return x; };
      if (choose) li.append(check, name); else if (mine) li.append(name, drop(`${s.name} 빼기`, () => { putSong(s.id, false); hear(); show(); }), grip);
      else li.append(check, name, ...(s.path ? [drop(`${s.name} 지우기`, () => { dropping = s.id; show(); })] : []), grip); return li;
    };
    const pickFile = el('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.ogg,.wav,.flac,.aac,.opus', multiple: true, hidden: true, onchange: async () => { if (!pickFile.files.length) return; adding = true; const files = [...pickFile.files]; show(); const had = new Set(allSongs().map(s => s.id)); try { await Hook.addSongs(files); } finally { adding = false; if (listNow()) for (const s of allSongs()) if (!had.has(s.id)) putSong(s.id, true); hear(); if (S.win === 'songs') show(); } } });
    // 위쪽 줄에서 플레이리스트를 고르면 바로 그 목록으로 이어서 튼다
    const use = id => { titling = dropping = ''; Hook.option('list', id); picking = !!listNow() && !listNow().ids.length; hear(); if ($('#tray .tune')) tunes(); show(); }, chip = (id, name) => { const b = el('button', { textContent: name, onclick: () => use(id) }); b.setAttribute('aria-pressed', String((mine?.id ?? '') === id)); return b; };
    const chips = el('div', { className: 'stay' }, el('div', { className: 'slots' }, chip('', '전체'), ...(Hook.option('lists') || []).map(l => chip(l.id, l.name)), el('button', { className: 'new', textContent: '+ 새로 만들기', onclick: () => { titling = 'new'; dropping = ''; picking = false; show(); } })));
    if (titling) {
      const box = el('input', { maxLength: 12, placeholder: '플레이리스트 이름', autocomplete: 'off', value: titling === 'name' ? mine?.name ?? '' : '' }), close = () => { titling = ''; show(); };
      const save = () => { const name = box.value.trim(); if (!name) return close(); if (titling === 'name') { editList(() => ({ name })); return close(); } const id = `l${Date.now().toString(36)}`; Hook.option('lists', [...(Hook.option('lists') || []), { id, name, ids: [] }]); use(id); };
      box.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Enter') save(); else if (e.key === 'Escape') { e.stopPropagation(); close(); } }; setTimeout(() => box.focus(), 0);
      chips.append(el('div', { className: 'titling' }, box, el('button', { textContent: '완료', onclick: save }), el('button', { className: 'say2', textContent: '취소', onclick: close })));
    }
    const add = el('button', { textContent: adding ? '올리는 중' : '+ 내 음악', disabled: adding, onclick: () => pickFile.click() }), foot = el('div', { className: 'foot' });
    if (mine && dropping === mine.id) foot.append(el('span', { textContent: '플레이리스트를 지울까요?' }), el('button', { textContent: '지우기', onclick: () => { Hook.option('lists', Hook.option('lists').filter(l => l.id !== mine.id)); use(''); } }), el('button', { textContent: '취소', onclick: () => { dropping = ''; show(); } }));
    else if (choose) foot.append(add, el('button', { className: 'done', textContent: '완료', onclick: () => { picking = false; show(); } }));
    else { foot.append(mine ? el('button', { textContent: '+ 곡 넣기', onclick: () => { picking = true; titling = ''; show(); } }) : add); if (mine) foot.append(el('button', { textContent: '이름 바꾸기', onclick: () => { titling = 'name'; show(); } }), el('button', { textContent: '지우기', onclick: () => { dropping = mine.id; titling = ''; show(); } })); }
    return [chips, el('div', { className: `list${mine && !choose ? ' mine' : ''}` }, ...(songs.length ? songs.map(line) : [el('div', { className: 'empty', textContent: '아직 넣은 곡이 없어요' })])), pickFile, foot];
  },
  dex() {
    look ??= S.stage && !S.secret ? S.id : Object.keys(PET).find(met) ?? '고양이/cheese';
    const e = here(look) ? me() : DEX(look), ok = met(look), known = g => Object.keys(PET).some(k => PET[k].g === g && met(k)), g = groupOf(look);
    const like = (label, food, know) => el('i', {}, label, know ? picture(food) : el('em', { textContent: '?' }));
    const about = el('div', { className: 'about' + (ok ? '' : ' unmet') }, portrait(look, ok ? 2 : known(g) ? 1 : 0, 36, 32, ok ? wearOf(look) : ''),
      ok ? el('div', {}, here(look) ? rename(look) : el('b', { textContent: nameOf(look) }), ' ', here(look) && renaming ? '' : el('span', { textContent: [(isRare(look) ? '희귀한 ' : '') + (nameOf(look) !== PET[look].name ? PET[look].name : ''), here(look) ? '이 채팅에 있어요' : ''].filter(s => s.trim()).join(', ') }), el('div', { className: 'likes' }, like('좋아함', e.love, e.knowLove), like('싫어함', e.hate, e.knowHate)), stampRow(look))
        : el('span', { textContent: '아직 못 만났어요' }));
    const all = el('div', { className: 'six dex' });
    for (const id in PET) {
      const m = met(id), s = known(PET[id].g);
      const b = el('button', { className: m ? '' : s ? 'unmet' : 'unmet q', onclick: () => { look = id; renaming = false; show(); } }, portrait(id, s ? 2 : 0, 32, 31));
      b.setAttribute('aria-label', m ? nameOf(id) : '아직 못 만난 펫'); b.setAttribute('aria-pressed', String(look === id)); all.append(b);
    }
    return [about, all];
  },
  closet() {
    if (!Hook.chatOpen()) return [el('div', { className: 'empty', textContent: '채팅을 열면 옷을 입힐 수 있어요' })];
    if (!P.made) return [el('div', { className: 'empty', textContent: '답변을 기다리는 동안 알이 찾아와요' })];
    if (S.stage < 2) return [el('div', { className: 'about' }, S.stage ? portrait(S.id, 1, 36, 32) : portrait(S.id, 0, 36, 32), el('span', { textContent: '다 자라면 입을 수 있어요' }))];
    const n = SLOTS.indexOf(S.slot), slots = el('div', { className: 'slots' }, ...SLOTS.map(s => { const b = el('button', { textContent: s, onclick: () => { S.slot = s; show(); } }); b.setAttribute('aria-pressed', String(s === S.slot)); return b; }));
    return [el('div', { className: 'about' }, portrait(S.id, 2, 36, 34, wearOf(S.id)), slots), el('div', { className: 'six items' }, ...Object.keys(ITEMS[S.slot]).map(id => {
      const b = el('button', { onclick: () => { P.wear[n] = P.wear[n] === id ? '' : id; show(); } }, itemIcon(S.slot, id), ITEMS[S.slot][id].name); b.setAttribute('aria-pressed', String(P.wear[n] === id)); return b; }))];
  },
  shop() {
    const price = n => el('span', {}, picture('coin', 1), String(n)), slot = S.shelf;
    const tabs = el('div', { className: 'slots' }, ...[['food', '간식'], ...Object.entries(DECO).map(([k, v]) => [k, v.name])].map(([k, name]) => { const b = el('button', { textContent: name, onclick: () => { S.shelf = k; trying = null; show(); $('#body').scrollTop = 0; } }); b.setAttribute('aria-pressed', String(k === slot)); return b; }));
    if (slot === 'food') return [tabs, el('div', { className: 'six shop goods' }, ...Object.entries(FOODS).map(([id, [name, n]]) => { const b = el('button', { className: BAG.coins < n ? 'poor' : '', onclick: () => { if (BAG.coins < n) return; BAG.coins -= n; BAG.food[id]++; show(); sync(); } }, picture(id), name, price(n)); if (BAG.food[id]) b.append(el('small', { textContent: BAG.food[id] })); return b; }))];
    const items = DECO[slot].items, own = id => !items[id][1] || BAG.own.has(`${slot}/${id}`), has = id => (slot === 'prop' ? BAG.use.prop.includes(id) : BAG.use[slot] === id);
    const put = (use, id) => (slot === 'prop' ? { ...use, prop: use.prop.includes(id) ? use.prop.filter(x => x !== id) : [...use.prop, id].slice(-2) } : { ...use, [slot]: id });
    const view = el('div', { className: slot === 'lamp' ? 'view left' : 'view' }), use = trying == null ? BAG.use : put(BAG.use, trying), shot = roomShot(Math.round(Math.min(330, innerWidth - 40) / 1.5), use);
    view.append(shot);
    if (trying != null) { const n = items[trying][1], id = trying, b = el('button', { className: BAG.coins < n ? 'poor' : '', onclick: () => { if (BAG.coins < n) return; BAG.coins -= n; BAG.own.add(`${slot}/${id}`); BAG.use = put(BAG.use, id); placed(slot, id); trying = null; show(); } }, picture('coin'), `${n} 사기`); view.append(b); }
    return [el('div', { className: 'stay' }, view, tabs), el('div', { className: 'six shop goods' }, ...Object.entries(items).filter(([id]) => !id.startsWith('선물/') || own(id)).map(([id, [name, n]]) => {
      const b = el('button', { onclick: () => { if (own(id)) { BAG.use = put(BAG.use, id); placed(slot, id); trying = null; } else trying = trying === id ? null : id; show(); } }, icons[slot + id + S.id] ??= decoIcon(slot, id), name); b.append(own(id) ? el('span', { className: 'have', textContent: id.startsWith('선물/') ? '선물' : items[id][1] ? '보유' : '기본' }) : price(n));
      b.setAttribute('aria-pressed', String(trying != null ? trying === id : has(id))); return b; }))];
  },
  box() {
    if (!B.box.length) return [el('div', { className: 'empty', textContent: '아직 간직한 편지가 없어요' })];
    return [el('div', { className: 'box' }, ...B.box.map(m => m.pet ? el('button', { className: 'note', ariaExpanded: 'false', onclick: e => { const b = e.currentTarget; b.ariaExpanded = String(b.ariaExpanded !== 'true'); const box = $('#body'), over = b.getBoundingClientRect().bottom + 12 - box.getBoundingClientRect().bottom; if (over > 0) box.scrollTop += over; } }, portrait(m.pet, 2, 30, 30), el('div', {}, el('span', { textContent: m.text }), el('small', { textContent: `${m.who}, ${m.when}` }))) : el('button', { title: '그 장면 보기', onclick: () => { show(''); Hook.visit(m); } }, picture('letter'), el('div', {}, m.text, el('small', { textContent: `${m.who ? `${m.who}, ` : ''}${m.no}번째 답변` })))))];
  },
};
export function show(tab = S.win) {
  if (S.win && !tab) Hook.flush();
  // 플레이리스트에서는 방이 없어도 고른 곡을 들어 볼 수 있다
  if (!['set', 'songs'].includes(tab) && S.test) { S.test = false; setTimeout(hear, 0); }
  if (tab !== 'songs') { titling = dropping = ''; picking = false; }
  if (tab !== 'dex') renaming = false;
  const box = $('#win'), veil = $('#veil'), body = $('#body'), was = S.win, tall = was ? box.offsetHeight : 0; S.win = tab;
  if (tab) {
    theme(); stay(box); stay(veil); box.hidden = veil.hidden = false; if (!was) enter(veil, { opacity: 0 });
    $('#coins').hidden = !P.made; $('#coins').replaceChildren(picture('coin'), String(BAG.coins));
    $('#head').querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    const at = was === tab ? body.scrollTop : 0; body.replaceChildren(...VIEWS[tab]()); body.scrollTop = at;
    const row = body.querySelector('.stay .slots'), on = row?.querySelector('[aria-pressed="true"]'); if (on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
    // 다른 탭으로 옮기면 내용이 떠오르고 창 높이가 이어서 바뀐다
    if (was && was !== tab) { enter(body, { opacity: 0, transform: 'translateY(6px)' }, 180); if (Math.abs(box.offsetHeight - tall) > 1) enter(box, { height: `${tall}px` }); }
  } else {
    look = trying = null;
    if (was) { leave(box, { opacity: 0, transform: 'translate(-50%, calc(-50% + 10px))' }, 150, () => { box.hidden = true; }); leave(veil, { opacity: 0 }, 150, () => { veil.hidden = true; }); }
  }
}
$('#head').onclick = e => { const b = e.target.closest('[data-tab]'); b && show(b.dataset.tab); };
$('#veil').onclick = () => show('');
addEventListener('keydown', e => { if (e.key === 'Escape' && S.win) show(''); });

/* ---------- around it ---------- */
function icon(button, name) {
  const { rows, pal } = ICONS[name], s = document.createElement('canvas'); s.width = rows[0].length; s.height = rows.length; s.style.width = `${s.width * 2}px`;
  const was = c; c = s.getContext('2d'); grid(rows, 0, 0, pal); c = was; button.replaceChildren(s);
}
let sayTimer;
function say(text, big = '', ms = 2400, rare = false) {
  const s = $('#say'); s.replaceChildren(...(big ? [el('b', { textContent: big })] : []), text); s.className = `say on${rare ? ' rare' : ''}`;
  clearTimeout(sayTimer); sayTimer = setTimeout(() => s.classList.remove('on'), ms);
}
/** 방 아래 줄의 내용이 다른 것으로 바뀌면 옆에서 밀려 들어온다. ''은 이름과 버튼이 있는 처음 모습 */
let turned = '';
function turn(kind) {
  if (kind === turned) return; turned = kind;
  for (const q of kind ? ['#tray'] : ['#who', '.acts']) enter($(q), { opacity: 0, transform: `translateX(${kind ? 12 : -12}px)` }, 190);
}
function tray(open) {
  $('#shelf').classList.toggle('feeding', open); turn(open ? 'food' : '');
  if (!open) return;
  const back = el('button', { className: 'back', onclick: () => tray(false) }); back.setAttribute('aria-label', '돌아가기');
  back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  const e = me();
  $('#tray').replaceChildren(back, ...Object.keys(FOODS).filter(f => BAG.food[f] || f === craving()).map(f => {
    const b = el('button', { title: FOODS[f][0], className: f === craving() ? 'want' : '', onclick: () => { tray(false); if (BAG.food[f]) snack(f); else { S.shelf = 'food'; show('shop'); } } }, picture(f), el('small', { textContent: BAG.food[f] })); b.setAttribute('aria-label', FOODS[f][0]);
    if (e.knowLove && e.love === f) { const h = document.createElement('canvas'), was = c; h.width = h.height = 5; h.className = 'mark'; h.style.width = '10px'; c = h.getContext('2d'); grid(HEART, 0, 0, { R: '#ef5f74' }); c = was; b.append(h); }
    if (e.knowHate && e.hate === f && f !== craving()) b.style.opacity = .35;
    return b;
  }));
}
/* ---------- 답변을 기다리는 흐름 ----------
   off: 방이 없음, wait: 기다리는 중, ready: 답변이 왔고 아직 안 열었음, text: 열어서 접히는 중 */
let mode = 'off', timers = [], earned = false, well = false;
const later = (f, ms) => timers.push(setTimeout(f, ms));
const live = () => mode === 'wait' || mode === 'ready';
export const state = () => mode;

/** 새 알. 아직 못 만난 펫이 조금 더 자주 온다. 무슨 펫인지는 이때 정해 두어 새로고침해도 바뀌지 않는다. */
export function newPet(bag, seen) {
  const all = Object.keys(PET).filter(id => isRare(id) === (Math.random() < .08)), fresh = all.filter(id => !bag.dex[id]?.met);
  const id = pick1(fresh.length && Math.random() < .75 ? fresh : all.length ? all : Object.keys(PET)), foods = Object.keys(FOODS), love = pick1(foods), old = seen >= 20;
  return {
    ...NOBODY(), ...purse(), v: 1, made: Date.now(), id, seen, love, hate: pick1(foods.filter(f => f !== love)), knowLove: false, knowHate: false, left: term(), named: false, owed: false, mail: null,
    // 이미 오래 나눈 채팅: 다음 답변에 깨어나고, 선물상자와 초반 문장 편지를 받고, 아기 때 두 배로 자란다
    old, grown: old ? PIPS - PIPS / NEED[0] : 0, box: old ? Math.min(150, Math.max(20, Math.round(seen / 5))) : 0, early: old,
  };
}
/** 새 답변 하나를 셌을 때 */
export function answered() {
  BAG.coins++; earned = true; const slow = P.flu ? .5 : 1; if (P.flu && !--P.flu) well = true;
  S.grown = Math.min(PIPS, S.grown + slow * (S.stage === 2 ? SLOW : PIPS / NEED[S.stage] * (S.stage && P.old ? 2 : 1)));
  if (S.stage && !P.crave && me().stamps.length < 6) P.left--;
  sync();
}
/** 방을 연다. no는 지금 기다리는 답변이 몇 번째인지. */
export function begin(no) {
  timers.forEach(clearTimeout); timers = [];
  endGame(); reading = naming = earned = false; item = ball = hatch = gift = party = null; bits = [];
  for (const id of ['#paper', '#record', '#naming']) $(id).hidden = true;
  $('#say').classList.remove('on'); tray(false); theme(); mode = 'wait'; seen = true;
  // 접힌 모습을 먼저 재어 두어야 펼쳐지는 움직임이 나온다
  $('#den').style.transitionDuration = ''; void $('#den').offsetHeight; $('#den').classList.remove('gone'); size();
  pet.x = W / 2; pet.y = 0; go('idle', { next: 1.5, rest: 0 });
  if (full() && !S.stage) startHatch();
  else if (full()) { S.grown = 0; if (S.stage < 2) { S.stage++; later(() => { puff(5); say(`${nameOf(S.id)}, 다 자랐어요`); }, 600); } else P.owed = true; }
  if (S.stage && P.left <= 0 && !P.crave && me().stamps.length < 6) askSnack();
  if (P.box) gift = { x: W / 2 + 27, t: 0 };
  else if (S.stage && me().stamps.length === 6 && !BAG.own.has(`prop/${giftKey(S.id)}`)) gift = { x: W / 2 + 27, t: 0, of: S.id };
  // 생일에는 하루 내내 케이크가 놓이고, 채팅마다 처음 한 번 크게 축하한다
  let wish = false;
  if (!hatch && isBirthday()) {
    const now = new Date(), off = gift ? -32 : 28; wish = P.wished !== now.getFullYear(); party = { x: W / 2 + off, off, t: wish ? 0 : 9 };
    if (wish) { P.wished = now.getFullYear(); if (S.stage) { pet.x = W / 2 - 8; go('happy', { mood: 'happy', next: 2, hop: 7 }); puff(5); } later(() => say('생일 축하해요', `${now.getMonth() + 1}월 ${now.getDate()}일`, 4600, true), 400); }
  } else if (S.stage && !hatch) {
    // 함께한 지 100일마다, 그리고 해마다. 며칠 늦게 들어와도 챙기고, 케이크를 열어 볼 때까지 남아 있다
    const day = Hook.together(); if (day && !(P.feted >= day.no)) {
      const off = gift ? -32 : 28, fresh = P.told !== day.no; party = { x: W / 2 + off, off, t: fresh ? 0 : 9, fresh, ...day }; P.told = day.no;
      if (fresh) { pet.x = W / 2 - 8; go('happy', { mood: 'happy', next: 1.6 }); puff(3); later(() => say('특별한 날이에요', `함께한 지 ${day.name}`, 4200, true), 400); }
    }
  }
  if (!party && well) later(() => say('감기가 다 나았어요'), 600);
  const hold = wish || !!party?.fresh; if (party && !hold) writeNote(); well = false; lampSet = null; wish = ''; guest = null; lift = null;
  mail = P.note ?? P.mail ?? null;
  if (!mail && !hold && S.stage && P.named && !P.flu && (P.owed || P.early)) { mail = P.mail = Hook.letter(P.early); if (mail) P.owed = P.early = false; }
  if (hold || P.flu) mail = null;
  if (mail) { pet.x = -12; go('bring'); }
  else if (S.stage && !P.named && !hatch && !hold) { naming = true; later(askName, 900); }
  if (!hold && !gift && !naming && !mail && !hatch) longing();
  if (P.flu && !hold && !mail) later(() => say('감기에 걸려서 기운이 없어요'), 900);
  if (S.stage && !hatch && !naming && Math.random() < .4) later(() => { if (live() && !busy()) invite(); }, 7000 + Math.random() * 9000);
  if (Hook.option('weather') || (Hook.option('amb') && !airPicked())) refresh(Hook.option('place')).then(ok => { if (ok) envAt = ''; });
  onward(); sync(); run(); hear();
}
/** 답변이 도착했을 때. '직접 열기'면 방을 그대로 두고 알리기만 한다. */
export function arrive() {
  if (mode !== 'wait') return;
  if (!Hook.ask() && !game) return openAnswer();
  mode = 'ready'; if (!game && !reading && !hatch && S.stage && !['offer', 'bring', 'leave', 'held', 'goto', 'do', 'sleep'].includes(pet.state) && !item && !ball) { go('wave'); puff(1); later(() => { if (pet.state === 'wave') go('idle', { next: 1.5 }); }, 2600); } sync();
}
export function openAnswer() {
  if (!live()) return;
  endGame(); const asked = mode === 'ready';
  if (hatch?.popped && !hatch.shown) reveal();
  mode = 'text'; hear(); if (item && !item.vx) BAG.food[item.food]++; item = ball = null; tray(false);
  if (!reading && !naming) { go('wave'); S.stage && puff(1); } sync();
  if (earned) bits.push({ k: 'pic', col: 'coin', x: pet.x + 17, y: FEET - 16, vx: 0, vy: -16, g: 0, t: 0, life: 1 });
  later(() => { Hook.release(asked); if (!reading && !naming) fold(); }, 260);
}
/** 방을 접는다. 다 접히면 채팅에서 떼어 낸다. */
function fold(ms = 160) {
  const den = $('#den'); Hook.release(); Hook.part(ms); den.style.transitionDuration = `${ms}ms`; den.classList.add('gone');
  setTimeout(() => { if (den.classList.contains('gone')) close(); }, calm.matches ? 0 : ms + 10);
}
/** 중지나 오류로 끝났을 때. 하던 것을 접고 바로 사라진다. 답변을 열어 접히기를 기다리던 중이어도 마찬가지 */
export function cancel() {
  if (mode === 'off' || $('#den').classList.contains('gone')) return;
  endGame(); mode = 'text'; hear(); if (item && !item.vx) BAG.food[item.food]++; item = null; fold(90); sync();
}
/** 바로 치운다. 채팅을 바꿀 때 */
export function close() {
  if (mode === 'off') return;
  endGame();
  // 깨어나는 도중이거나 간식이 떨어지는 도중이면 결과만 남긴다
  if (hatch?.popped && !hatch.shown) { S.secret = false; me().met++; }
  if (item && !item.vx) BAG.food[item.food]++;
  timers.forEach(clearTimeout); timers = []; mode = 'off'; hear(); hatch = item = ball = null; reading = naming = false;
  $('#den').classList.add('gone'); $('#call').blur(); Hook.release(); Hook.gone(); Hook.flush();
}
function sync() {
  $('#name').textContent = S.stage && !S.secret ? nameOf(S.id) : eggOf().name;
  // 알일 때는 부화 게이지, 깨어난 뒤에는 하트
  const cells = S.stage ? PIPS : NEED[0], fill = S.stage ? S.grown : S.grown / PIPS * cells;
  $('#pips').className = S.stage ? 'pips' : 'warm'; $('#pips').innerHTML = Array.from({ length: cells }, (_, i) => `<span style="--f:${Math.round(Math.max(0, Math.min(1, fill - i)) * 100)}%"></span>`).join('');
  $('#flu').hidden = !P.flu; $('#flu').innerHTML = `감기${Array.from({ length: FLU }, (_, i) => `<i class="${i < P.flu ? 'on' : ''}"></i>`).join('')}`;
  denHost.shadowRoot.querySelectorAll('.acts button').forEach(b => { b.disabled = !S.stage && b.dataset.act !== 'pat'; });
  const peek = $('#peek'), was = peek.hidden; peek.hidden = mode !== 'ready'; if (was && !peek.hidden) enter(peek, { opacity: 0, transform: 'translateY(9px)' }, 240);
}
/** 고를 수 있는 색: [이름, 바탕색, 글자 강조, 버튼 글자]. 나머지 옅고 짙은 색은 room.css가 섞어서 만든다. */
const TONES = { '': ['분홍', '#ef8fa3', '#cf6480', '#7a3f50'], peach: ['살구', '#f3a27c', '#c4673a', '#7a4a35'], lemon: ['레몬', '#e8bf52', '#9c7612', '#6b5426'], mint: ['민트', '#76c4a5', '#338a67', '#2f5f4d'], sky: ['하늘', '#80b6e6', '#3f7fb8', '#35556f'], lavender: ['라벤더', '#ae9be2', '#7a62bd', '#4f4374'], mocha: ['모카', '#bb9680', '#8a6046', '#5a4335'], gray: ['회색', '#a0a1ac', '#62636e', '#45464e'] };
let toneNow = null;
function tone() {
  const id = TONES[Hook.option('tone')] ? Hook.option('tone') : ''; if (toneNow === id) return; toneNow = id; const [, rose, deep, ink] = TONES[id];
  for (const host of [denHost, winHost, miniHost]) for (const [k, v] of Object.entries({ rose, deep, ink })) host.style.setProperty(`--${k}`, v);
  Object.assign(ICONS.reply.pal, { K: deep, R: rose }); delete small.reply; $('#mark').replaceChildren(picture('reply'));
}
/** 실리태번 테마의 글자색과 말풍선 색을 따른다. */
export function theme() {
  tone();
  const { text, chat, quote, dark } = Hook.colors();
  for (const host of [denHost, winHost, miniHost]) { host.dataset.theme = dark ? 'dark' : 'light'; for (const [k, v] of Object.entries({ text, chat, quote })) v && host.style.setProperty(`--${k}`, v); }
}

/* ---------- 미니게임 ----------
   공 버튼에서 고르고 방 그림이 있던 자리에서 그대로 한다. 코인이나 간식은 나오지 않고 기록만 남는다. */
const POST = { rows: ['..K....K....K..', '.KWK..KWK..KWK.', 'KWWLKKWWLKKWWLK', 'KWWLWWWWLWWWWLK', 'KWWLLLWWLLLWWLK', 'KWWLKKWWLKKWWLK', 'KWWLWWWWLWWWWLK', 'KWWLLLWWLLLWWLK', 'KKKKKKKKKKKKKKK'], pal: { K: '#b98a68', W: '#fff0da', L: '#f0cfa8' } };
const STUMP = { rows: ['..KKKKKKKK..', '.KCCCCCCCCK.', 'KCCDDDDDDCCK', 'KCCDCCCCDCCK', 'KKCCCCCCCCKK', 'KBBKKKKKKBBK', 'KBBBDBBBDBBK', 'KKKKKKKKKKKK'], pal: { K: '#9a6f55', C: '#f6dbb4', D: '#ddb488', B: '#c99973' } };
const SNOWMAN = { rows: ['...KKKK...', '..KWWWWK..', '.KWEWWEWK.', '.KWWOOWWK.', '..KRRRRK..', '.KWWWWRWK.', 'KWWWWWWWWK', 'KWWWWWWWSK', '.KSSSSSSK.', '..KKKKKK..'], pal: { K: '#a9bdd6', W: '#ffffff', S: '#dbe8f5', E: '#6b5a66', O: '#f5a35c', R: '#ee8ba0' } };
const BIRD = [['..KKK.....', '.KBBBK.KK.', 'OKBEBBKBBK', '.KBBBBBBK.', '..KWWWBK..', '...KKKK...'], ['..KKK.....', '.KBBBK....', 'OKBEBBKKK.', '.KBBBBBBBK', '..KWWWBBK.', '...KKKKK..']], BIRDPAL = { K: '#6d8fb5', B: '#a9d0f0', W: '#f4fbff', E: '#4a4658', O: '#f5a35c' };
const SOCK = { rows: ['.KKKKKK..', '.KRRRRK..', '.KWWWWK..', '.KGGGGK..', '.KGGGGK..', '.KGGGGGKK', '.KGGGGGGK', '..KWWWGGK', '...KKKKK.'], pal: { K: '#6f6a86', R: '#e98f9f', W: '#ffffff', G: '#a9a5c4' } };
const STARS = { rows: ['...K...', '..KYK..', 'KKYYYKK', 'KYYWYYK', '.KYYYK.', '.KYKYK.', '.KK.KK.'], pal: { K: '#e0a53c', Y: '#ffdf6e', W: '#fffbe0' } };
const CARD = { rows: ['..KKKKKKK....', '.KPPPPPPPK...', '.KPWPPPWPK...', '.KPPPPPPPKKK.', '.KPPPWPPPKBBK', '.KPPWWWPPKBBK', '.KPPPWPPPKBBK', '.KPPPPPPPKBBK', '.KPWPPPWPKBBK', '.KPPPPPPPKBBK', '..KKKKKKKBBBK', '....KBBBBBBK.', '.....KKKKKK..'], pal: { K: '#8c5a6c', P: '#ffb9c8', W: '#fff4f6', B: '#a9cdea' } };
const BASKET = { rows: ['....KKKKK....', '..KK.....KK..', '.K.........K.', '.K.........K.', 'KKKKKKKKKKKKK', 'KCDCDCDCDCDCK', 'KDCDCDCDCDCDK', '.KCDCDCDCDCK.', '.KDCDCDCDCDK.', '.KCDCDCDCDCK.', '..KKKKKKKKK..'], pal: { K: '#8a5b3a', C: '#ecc088', D: '#cf9a62' } };
const TIER = { rows: ['......R......', '.....KKK.....', '....KWWWK....', '....KPPPK....', '..KKKKKKKKK..', '..KWWWWWWWK..', '..KYYYYYYYK..', 'KKKKKKKKKKKKK', 'KWWWWWWWWWWWK', 'KPPPPPPPPPPPK', 'KPPPPPPPPPPPK', 'KKKKKKKKKKKKK'], pal: { K: '#a8707e', R: '#e85d74', W: '#fff8f4', P: '#ffc0cf', Y: '#ffe3a3' } };
Object.assign(ICONS, { jump: POST, match: CARD, catch: BASKET, stack: TIER, sock: SOCK, star: STARS });

/* 효과음. 파일 없이 그 자리에서 만든 짧은 소리 */
let ac = null, quiet = 0;
/** 최고 기록과 효과음 끄기. 모든 채팅이 같이 쓴다. */
const book = () => { const b = Hook.option('games'); return b && typeof b === 'object' ? b : {}; };
function note(f, at = 0, len = .09, type = 'square', vol = .05, to = f) {
  if (book().mute) return; clearTimeout(quiet); quiet = setTimeout(() => ac?.suspend().catch(() => {}), 4000);
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { return; }
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568], up = n => SCALE[Math.min(SCALE.length - 1, n)];
const SFX = {
  jump: () => note(330, 0, .14, 'square', .035, 660), air: () => note(494, 0, .14, 'square', .035, 988), get: n => { note(up(n), 0, .07, 'triangle', .11); note(up(n) * 1.5, .05, .1, 'triangle', .08); },
  pass: () => note(880, 0, .05, 'triangle', .06), hurt: () => { note(220, 0, .22, 'sawtooth', .05, 90); }, flip: () => note(720, 0, .04, 'triangle', .08, 900), no: () => { note(262, 0, .1, 'square', .035); note(208, .1, .16, 'square', .035); },
  land: () => note(180, 0, .09, 'triangle', .16, 110), stage: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .09, .14, 'square', .035)), over: () => [494, 440, 370, 294].forEach((f, i) => note(f, i * .14, .2, 'triangle', .1)),
  best: () => [659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, i * .1, .16, 'square', .035)), heart: () => [784, 1175].forEach((f, i) => note(f, i * .08, .14, 'triangle', .1)), tick: () => note(1000, 0, .03, 'square', .02),
};
/* 작은 숫자 */
const FONT = { 0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '.##', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '###'], '+': ['...', '.#.', '###', '.#.', '...'], x: ['...', '#.#', '.#.', '#.#', '...'] };
function digits(text, x, y, col, edgeCol = '#ffffff') {
  const s = String(text); let X = Math.round(x - s.length * 2); const Y = Math.round(y);
  const put = (dx, dy, cc) => [...s].forEach((ch, k) => FONT[ch]?.forEach((row, j) => [...row].forEach((q, i) => q === '#' && px(X + k * 4 + i + dx, Y + j + dy, 1, 1, cc))));
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(a, b, edgeCol); put(0, 0, col);
}
const LEVELS = ['쉬움', '보통', '어려움'];
const gain = (n, x, y, big) => { game.score += n; bits.push({ k: 'num', x, y, vx: 0, vy: -16, g: 0, t: 0, life: .8, text: `+${n}`, col: big ? '#e8637c' : '#7a5a68' }); };
function hurt(x, y) { game.life--; game.combo = 0; game.shake = .3; SFX.hurt(); navigator.vibrate?.(30); burst(6, x, y, ['#ff9fa8', '#ffffff'], 34); if (game.life <= 0) finish(); return game.life <= 0; }
function heal(x, y) { if (game.life < game.full) game.life++; else gain(20, x, y); SFX.heart(); bits.push({ k: 'heart', x, y, t: 0, life: 1 }); }
function nextStage(name) { game.stage++; SFX.stage(); say(name, `${game.stage}단계`, 1300); if (game.stage > 1) { burst(12, W / 2, 34, GOLD, 60); } }
/** 땅에서 나란히 달리는 풍경 네 가지 */
const LANDS = [
  { name: '풀밭', sky: ['#bcdcf5', '#d8ebfa', '#fdf3e4'], far: '#cfe9c4', mid: '#b8dcae', near: ['#c4e5ad', '#a9d394', '#97c383'], tint: 0 },
  { name: '노을 언덕', sky: ['#c3a9dd', '#f5b8c0', '#ffdcae'], far: '#eebf9f', mid: '#e0a789', near: ['#f0cf9c', '#dfb17c', '#cf9f69'], tint: 0 },
  { name: '별밤 숲', sky: ['#4a4a86', '#6d6bab', '#a190c6'], far: '#6a6da6', mid: '#565c94', near: ['#7f95a8', '#68809a', '#5b718b'], night: true },
  { name: '눈밭', sky: ['#c6d8f2', '#dfe9f8', '#fdeef2'], far: '#e6eefb', mid: '#d6e2f4', near: ['#f7faff', '#dfe8f5', '#cdd9ec'], snow: true },
];
function landscape(L, run) {
  mural('땅' + L.name, () => skyOf(L.sky, 0, FLOOR))(); px(0, FLOOR, W, 10, L.sky[2]);
  if (L.night) { for (let i = 0; i < 26; i++) (Math.floor(time * 1.5 + i) % 6) && px((i * 37) % W, (i * 23) % 38, 1, 1, '#fff6c8'); disc(W - 30, 14, 6, '#fff0c0'); disc(W - 27, 12, 5, '#6460a2'); }
  else for (const [cx, cy] of [[30, 12], [96, 20], [160, 9], [226, 17]]) { const x = ((cx - run * .08) % 250 + 250) % 250 - 22; px(x, cy, 20, 3, 'rgba(255, 255, 255, .85)'); px(x + 4, cy - 2, 11, 2, 'rgba(255, 255, 255, .85)'); }
  for (let x = 0; x < W; x++) { const a = x + run * .2, b = x + run * .42; px(x, 50 - Math.round(Math.sin(a * .045) * 5 + Math.sin(a * .019) * 4), 1, 34, L.far); px(x, 57 - Math.round(Math.sin(b * .06 + 2) * 3), 1, 27, L.mid); }
  for (let i = 0; i < 7; i++) { const x = ((i * 53 - run * .42) % 371 + 371) % 371 - 20, y = 60, n = 11 + (i * 5) % 6; px(x, y - 4, 2, 5, '#a98468'); for (let j = 0; j < n; j++) { const v = 1 + Math.round(j * .42); px(x + 1 - v, y - 3 - n + j, v * 2, 1, L.snow && j % 4 < 2 ? '#ffffff' : L.night ? '#46527f' : L.name === '노을 언덕' ? '#d98d62' : '#8cc48a'); } }
  px(0, 61, W, 23, L.near[0]); px(0, FEET + 2, W, 9, L.near[1]);
  for (let i = 0; i < 18; i++) { const x = ((i * 23 - run) % 414 + 414) % 414 - 6; px(x, 64 + (i * 7) % 18, i % 3 ? 3 : 5, 1, L.near[2]); }
  if (L.snow) for (const [x, y, i] of falling(22, time, 16, W + 10, 70, -run * .6)) px(x + Math.sin(time + i) * 2, y, 1, 1, '#ffffff');
}

const GAMES = {
  /* 누르면 뛰고, 공중에서 한 번 더 뛴다 */
  jump: {
    name: '달리기', hint: '두 번까지 뛸 수 있어요', life: [4, 3, 2],
    start: lv => ({ x: Math.round(W * .24), y: 0, v: 0, jumps: 0, run: 0, list: [], next: 1.6, safe: 0, left: 1, base: [54, 68, 84][lv] }),
    begin() { nextStage(LANDS[0].name); },
    tap(s) { if (s.jumps > 1) return; s.jumps++; s.v = s.jumps > 1 ? 88 : 104; s.y = Math.max(s.y, .1); s.jumps > 1 ? SFX.air() : SFX.jump(); fall(3, s.x, FEET - s.y, ['#ffffff'], 8); },
    tick(s, dt) {
      const n = game.stage, speed = s.base + (n - 1) * 7; s.run += speed * dt; s.safe = Math.max(0, s.safe - dt);
      if ((s.left -= dt / 24) <= 0) { s.left = 1; gain(50, s.x, FEET - 34, true); nextStage(LANDS[n % 4].name); s.next += 1; }
      if (s.v || s.y > 0) { s.y += s.v * dt; s.v -= 285 * dt; if (s.y <= 0) { s.y = s.v = s.jumps = 0; } }
      if ((s.next -= dt * speed / 60) <= 0) this.spawn(s, n);
      for (const o of s.list) {
        o.x -= speed * dt * (o.k === 'bird' ? 1.35 : 1); const near = Math.abs(o.x - s.x);
        if (o.k === 'star' || o.k === 'heart') { if (near < 11 && Math.abs(FEET - s.y - 11 - o.y) < 12) { o.gone = true; if (o.k === 'heart') heal(o.x, o.y); else { SFX.get(game.combo % 9); game.combo++; gain(5 + Math.min(10, Math.floor(game.combo / 5) * 5), o.x, o.y - 6); burst(4, o.x, o.y, WARM, 22); } } else if (o.x < -6) { if (o.k === 'star') game.combo = 0; } continue; }
        const hit = o.k === 'pit' ? near < o.w / 2 - 2 && s.y < 1 : o.k === 'bird' ? near < 9 && s.y > 11 && s.y < 40 : near < o.w / 2 + 2 && s.y < o.h - 3;
        if (hit && !s.safe && !o.done) { o.done = true; s.safe = 1.3; if (hurt(s.x, FEET - 12)) return; }
        if (!o.done && o.x < s.x - 10) { o.done = true; gain(10, s.x, FEET - 30 - s.y); SFX.pass(); }
      }
      s.list = s.list.filter(o => o.x > -16 && !o.gone);
    },
    spawn(s, n) {
      const kinds = ['post', 'stump', ...(n > 1 ? ['bird', 'pair'] : []), ...(n > 2 ? ['pit', 'pit'] : []), ...(n > 3 ? ['snow', 'bird'] : [])], k = pick1(kinds), X = W + 10, add = (art, x) => s.list.push({ k: 'box', art, x, w: art.rows[0].length, h: art.rows.length });
      const arc = (x, h) => { if (Math.random() < .7) for (let i = -2; i <= 2; i++) s.list.push({ k: 'star', x: x + i * 11, y: FEET - 12 - h + i * i * 3.4 }); };
      if (k === 'post') { add(POST, X); arc(X, 22); } else if (k === 'stump') { add(STUMP, X); arc(X, 21); } else if (k === 'snow') { add(SNOWMAN, X); arc(X, 24); }
      else if (k === 'pair') { add(STUMP, X); add(POST, X + 15); arc(X + 7, 31); s.next = .4; }
      else if (k === 'bird') { s.list.push({ k: 'bird', x: X + 20, w: 10, h: 0 }); for (let i = 0; i < 4; i++) s.list.push({ k: 'star', x: X + i * 10, y: FEET - 8 }); }
      else { s.list.push({ k: 'pit', x: X + 4, w: 24 }); arc(X + 4, 22); }
      if (Math.random() < .07) s.list.push({ k: 'heart', x: X + 42, y: FEET - 34 });
      s.next = Math.max(0, s.next) + Math.max(.95, 1.55 - n * .08) + Math.random() * .9;
    },
    draw(s) {
      const L = LANDS[(Math.max(1, game.stage) - 1) % 4]; landscape(L, s.run);
      for (const o of s.list) {
        if (o.k === 'pit') { const col = L.snow ? ['#a9c8e8', '#c9def2'] : ['#8fbfe0', '#b9dcf2']; px(o.x - o.w / 2, FEET - 1, o.w, 6, col[0]); px(o.x - o.w / 2 + 2, FEET, o.w - 6, 1, col[1]); px(o.x - o.w / 2 + 6, FEET + 3, o.w - 10, 1, col[1]); }
        else if (o.k === 'bird') grid(BIRD[Math.floor(time * 7) % 2], Math.round(o.x - 5), FEET - 36 + Math.round(Math.sin(time * 5) * 1.5), BIRDPAL);
        else if (o.k === 'star') c.drawImage(thing('star'), Math.round(o.x) - 3, Math.round(o.y + Math.sin(time * 5 + o.x * .05)) - 3);
        else if (o.k === 'heart') grid(HEART, Math.round(o.x) - 2, Math.round(o.y) - 2, { R: '#ef5f74' });
        else { px(o.x - o.w / 2, FEET, o.w, 2, 'rgba(90, 60, 75, .16)'); grid(o.art.rows, Math.round(o.x - o.w / 2), FEET - o.h + 1, o.art.pal); }
      }
      if (!s.safe || game.over || Math.floor(time * 14) % 2) actor(s.x, s.y, s.y > 0 || game.over || !game.on ? 'sit' : 'walk', game.over || s.safe > .7 ? 'yuck' : s.y > 0 ? 'happy' : 'open');
      gauge(1 - s.left);
    },
  },
  /* 카드를 외웠다가 시간 안에 짝을 찾는다 */
  match: {
    name: '짝 맞추기', hint: '먼저 카드를 외워 두세요', life: [0, 0, 0],
    start: lv => ({ cards: [], cols: 4, rows: 2, pick: [], wait: 0, glad: 0, show: 0, left: 1, sec: 30, lv }),
    begin(s) { this.deal(s); },
    deal(s) {
      nextStage(['첫 장', '더 많이', '가득', '세 줄', '섞이는 카드'][Math.min(4, game.stage)]); const n = game.stage; [s.cols, s.rows] = [[4, 2], [5, 2], [6, 2], [6, 3], [6, 3]][Math.min(4, n - 1)]; const pairs = s.cols * s.rows / 2;
      const deck = [...Object.keys(FOODS), 'ball', 'pat', 'star', 'duck', 'cactus', 'bear', 'letter', 'plant'].sort(() => Math.random() - .5).slice(0, pairs);
      s.cards = [...deck, ...deck].map(f => ({ f, k: Math.random(), open: 0 })).sort((a, b) => a.k - b.k); s.pick = []; s.wait = 0; s.clear = 0;
      s.show = [2.6, 1.8, 1][s.lv] + pairs * [.22, .15, .08][s.lv]; s.sec = pairs * [6.5, 4.6, 3.4][s.lv] * .94 ** Math.max(0, n - 4) + 4; s.left = 1; s.swap = 0;
    },
    spot(i, s) { const w = Math.floor((W - 42) / s.cols), h = Math.floor(76 / s.rows); return [4 + (i % s.cols) * w, 6 + Math.floor(i / s.cols) * h, w - 2, h - 3]; },
    tap(s, p) {
      if (s.wait || s.show > 0 || s.clear) return;
      const i = s.cards.findIndex((q, k) => { const [x, y, w, h] = this.spot(k, s); return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; }), q = s.cards[i]; if (!q || q.up) return;
      q.up = true; q.i = i; s.pick.push(q); SFX.flip(); if (s.pick.length < 2) return;
      const [a, b] = s.pick, [x, y, w] = this.spot(i, s);
      if (a.f === b.f) { a.done = b.done = true; s.pick = []; s.glad = .8; game.combo++; SFX.get(game.combo); gain(10 * Math.min(5, game.combo), x + w / 2, y + 6, game.combo > 1); burst(7, x + w / 2, y + 14, GOLD, 34); if (s.cards.every(q => q.done)) s.clear = .01; }
      else { s.wait = [.8, .7, .55][s.lv]; game.combo = 0; SFX.no(); s.miss = (s.miss ?? 0) + 1; if (game.stage > 4 && s.miss % 3 === 0) s.swap = 1; }
    },
    tick(s, dt) {
      if (s.show > 0) { s.show -= dt; if (s.show <= 0) SFX.flip(); }
      for (const q of s.cards) q.open = Math.max(0, Math.min(1, q.open + (q.up || s.show > 0 ? dt : -dt) * 7)); s.glad = Math.max(0, s.glad - dt);
      if (s.clear) { if ((s.clear += dt) > .9) { gain(20 + Math.round(s.left * s.sec) * 2, W / 2, 40, true); this.deal(s); } return; }
      if (s.wait && (s.wait -= dt) <= 0) { s.pick.forEach(q => { q.up = false; }); s.pick = []; s.wait = 0; if (s.swap) { s.swap = 0; const free = s.cards.map((q, i) => (q.done ? -1 : i)).filter(i => i >= 0).sort(() => Math.random() - .5); if (free.length > 3) { const [a, b] = free; [s.cards[a], s.cards[b]] = [s.cards[b], s.cards[a]]; s.cards[a].move = s.cards[b].move = 1; SFX.air(); say('두 장이 자리를 바꿨어요', '', 1100); } } }
      for (const q of s.cards) if (q.move) q.move = Math.max(0, q.move - dt * 1.4);
      if (s.show > 0) return;
      const was = Math.ceil(s.left * s.sec); s.left -= dt / s.sec; const now = Math.ceil(s.left * s.sec); if (now !== was && now < 6) SFX.tick(); if (s.left <= 0) { s.left = 0; finish(); }
    },
    draw(s) {
      inRoom(); px(0, 0, W, H, 'rgba(255, 246, 240, .3)');
      s.cards.forEach((q, i) => {
        const [x, y0, w, h] = this.spot(i, s), y = y0 - (q.move ? Math.round(Math.sin(q.move * Math.PI) * 5) : 0), front = q.open > .5 || game.over, n = game.over ? w : Math.max(2, Math.round(w * Math.abs(q.open * 2 - 1))), X = x + ((w - n) >> 1), [L, F, T] = front ? [q.done ? '#f0a3b4' : '#cdb3ba', '#fffdfb', '#fffdfb'] : ['#d98ca0', '#ffc4d1', '#ffdbe3'];
        px(X + 1, y + h, n - 2, 1, 'rgba(90, 60, 75, .25)'); px(X + 1, y, Math.max(1, n - 2), h, L); px(X, y + 1, n, h - 2, L); if (n < 5) return;
        px(X + 1, y + 1, n - 2, h - 2, F); if (n < w - 5) return;
        if (front) { const t = thing(q.f), k = Math.min(1, (h - 3) / t.height, (n - 2) / t.width); if (q.done) c.globalAlpha = .55; k < 1 ? c.drawImage(t, Math.round(X + (n - t.width * k) / 2), Math.round(y + (h - t.height * k) / 2), Math.round(t.width * k), Math.round(t.height * k)) : c.drawImage(t, X + ((n - t.width) >> 1), y + ((h - t.height) >> 1)); c.globalAlpha = 1; }
        else { px(X + 3, y + 3, n - 6, 1, T); px(X + 3, y + h - 4, n - 6, 1, T); px(X + 3, y + 3, 1, h - 6, T); px(X + n - 4, y + 3, 1, h - 6, T); grid(HEART, X + ((n - 5) >> 1), y + ((h - 5) >> 1), { R: '#fff4f6' }); }
      });
      actor(W - 18, s.glad ? Math.abs(Math.sin(s.glad * 9)) * 4 : 0, 'sit', game.over ? 'yuck' : s.glad || s.clear ? 'happy' : 'open'); gauge(s.left, s.left < .25 ? '#ef6f80' : '#f0b04e');
    },
  },
  /* 손가락을 따라 움직이며 떨어지는 간식을 받는다. 양말은 피한다 */
  catch: {
    name: '간식 받기', hint: '간식은 받고 양말은 피해요', life: [5, 4, 3],
    start: lv => ({ x: W / 2, to: W / 2, list: [], next: 1.2, left: 1, yum: 0, stun: 0, lv }),
    begin() { nextStage('간식 비'); },
    tap(s, p) { s.to = p.x; }, move(s, p) { s.to = p.x; },
    tick(s, dt) {
      const n = game.stage, mult = 1 + Math.min(4, Math.floor(game.combo / 6)); s.yum = Math.max(0, s.yum - dt); s.stun = Math.max(0, s.stun - dt); s.to = Math.max(12, Math.min(W - 12, s.to));
      s.wind = n % 4 === 2 || n % 4 === 0 ? Math.sin(time * .7) * 15 : 0; s.fever = n % 4 === 3;
      const d = s.to - s.x; s.moving = Math.abs(d) > 1.5 && !s.stun; if (!s.stun) s.x += Math.sign(d) * Math.min(Math.abs(d), 165 * dt);
      if ((s.left -= dt / 22) <= 0) { s.left = 1; gain(50, s.x, FEET - 34, true); nextStage(['간식 비', '바람 부는 날', '황금 시간', '바람과 양말'][n % 4]); s.next = 1.4; }
      if ((s.next -= dt) <= 0) {
        const bad = Math.random() < [.12, .2, .28][s.lv] + (n - 1) * .025, from = s.last ?? W / 2, reach = 95 + s.lv * 25; let x = Math.max(12, Math.min(W - 12, from + (Math.random() - .5) * 2 * reach)); if (!bad) s.last = x;
        const gold = !bad && Math.random() < (s.fever ? .45 : .08), life = !bad && !gold && Math.random() < .035;
        s.list.push({ x, y: -8, k: bad ? 'sock' : life ? 'heart' : gold ? 'star' : 'food', f: pick1(Object.keys(FOODS)), v: .9 + Math.random() * .3 }); s.next = Math.max(.42, [1.25, 1, .8][s.lv] - n * .07) * (s.fever ? .75 : 1);
      }
      const speed = Math.min(100, [32, 42, 54][s.lv] + n * 5);
      for (const o of s.list) {
        o.y += speed * o.v * dt; o.x = Math.max(8, Math.min(W - 8, o.x + (s.wind ?? 0) * dt)); const got = o.y > FEET - 25 && o.y < FEET - 3 && Math.abs(o.x - s.x) < 14;
        if (got) {
          o.gone = true; if (o.k === 'sock') { s.stun = .7; if (hurt(o.x, o.y)) return; continue; } if (o.k === 'heart') { heal(o.x, o.y); continue; }
          game.combo++; s.yum = .4; SFX.get(game.combo % 9); gain((o.k === 'star' ? 30 : 10) * mult, o.x, o.y - 8, mult > 1 || o.k === 'star'); burst(o.k === 'star' ? 9 : 5, o.x, o.y, o.k === 'star' ? GOLD : WARM, 30);
          if (game.combo % 6 === 0 && mult < 5) { bits.push({ k: 'num', x: s.x, y: FEET - 42, vx: 0, vy: -8, g: 0, t: 0, life: 1.1, text: `x${mult + 1}`, col: '#e8637c' }); }
        } else if (o.y > FEET - 2) { o.gone = true; fall(3, o.x, FEET - 3, ['#e9d3c0'], 8); if (o.k === 'food' && hurt(o.x, FEET - 4)) return; }
      }
      s.list = s.list.filter(o => !o.gone);
    },
    draw(s) {
      inRoom(); if (s.fever) { px(0, 0, W, H, 'rgba(255, 222, 120, .16)'); } if (Math.abs(s.wind ?? 0) > 4) for (let i = 0; i < 7; i++) { const x = ((i * 47 + time * 60 * Math.sign(s.wind)) % (W + 30) + W + 30) % (W + 30) - 15; px(x, 8 + i * 8, 10, 1, 'rgba(255, 255, 255, .7)'); }
      actor(s.x + (s.stun ? Math.round(Math.sin(time * 40)) : 0), 0, s.yum ? 'eat' : s.moving && !game.over ? 'walk' : 'sit', s.stun || game.over ? 'yuck' : s.yum ? 'eat' : 'open');
      for (const o of s.list) { px(o.x - 4, FEET + 1, 8, 1, 'rgba(90, 60, 75, .16)'); if (o.k === 'heart') { grid(HEART, Math.round(o.x) - 2, Math.round(o.y) - 2, { R: '#ef5f74' }); continue; } const t = thing(o.k === 'food' ? o.f : o.k); if (o.k === 'star') { c.drawImage(t, Math.round(o.x) - 6, Math.round(o.y) - 6, 13, 13); continue; } c.drawImage(t, Math.round(o.x) - (t.width >> 1), Math.round(o.y) - (t.height >> 1)); }
      gauge(1 - s.left);
    },
  },
  /* 움직이는 케이크를 때맞춰 떨어뜨려 쌓는다 */
  stack: {
    name: '케이크 쌓기', hint: '딱 맞을 때 눌러 주세요', life: [0, 0, 0],
    start: lv => ({ list: [{ x: W / 2 + 12, w: 46, col: 0 }], now: null, cam: 0, chips: [], lv, glad: 0 }),
    begin(s) { nextStage('내 방'); this.fresh(s); },
    fresh(s) { const top = s.list.at(-1), side = s.list.length % 2 ? 1 : -1; s.now = { x: s.mid + side * 58, w: top.w, col: s.list.length % 5, dir: -side, drop: 0 }; },
    get speed() { return [42, 58, 76][game.s.lv] + game.stage * 6 + (game.s.list.length % 8) * 1.2; },
    tap(s) { if (!s.now || s.now.drop) return; s.now.drop = .01; },
    tick(s, dt) {
      s.mid = W / 2 + 12; s.glad = Math.max(0, s.glad - dt); const q = s.now, want = Math.max(0, s.list.length - 4) * 7; s.cam += (want - s.cam) * Math.min(1, dt * 6);
      for (const p of s.chips) { p.v += 230 * dt; p.y += p.v * dt; p.x += p.dir * 22 * dt; } s.chips = s.chips.filter(p => p.y < H + 60);
      if (!q) return;
      if (!q.drop) { q.x += q.dir * this.speed * dt; if (Math.abs(q.x - s.mid) > 58) { q.x = s.mid + Math.sign(q.x - s.mid) * 58; q.dir *= -1; } return; }
      if ((q.drop += dt) < .1) return;
      const top = s.list.at(-1), off = q.x - top.x, over = Math.abs(off), y = this.y(s, s.list.length);
      if (over >= top.w - 1) { s.chips.push({ ...q, y, v: 0, dir: Math.sign(off) }); s.now = null; SFX.hurt(); game.shake = .3; return finish(); }
      if (over < [2.6, 2, 1.5][s.lv]) { q.x = top.x; game.combo++; s.glad = .7; if (game.combo % 3 === 0) q.w = Math.min(46, q.w + 4); SFX.get(game.combo); gain(20 + Math.min(8, game.combo) * 5, q.x, y - 8, true); burst(8, q.x, y, GOLD, 40); }
      else { const w = top.w - over, cx = top.x + off / 2; s.chips.push({ x: q.x + Math.sign(off) * (q.w - over) / 2 * 1, w: over, col: q.col, y, v: 0, dir: Math.sign(off) }); s.chips.at(-1).x = cx + Math.sign(off) * (w / 2 + over / 2); q.x = cx; q.w = w; game.combo = 0; SFX.land(); gain(10, q.x, y - 8); }
      s.list.push({ x: q.x, w: q.w, col: q.col }); if ((s.list.length - 1) % 8 === 0) { gain(50, s.mid, 30, true); nextStage(['내 방', '지붕 위', '구름 위', '별 사이'][Math.min(3, game.stage)]); } this.fresh(s);
    },
    y: (s, i) => FEET - 8 - i * 7 + Math.round(s.cam),
    draw(s) {
      const up = s.cam, n = Math.max(1, game.stage); if (up < 60) { c.save(); c.translate(0, Math.round(up)); inRoom(); c.restore(); }
      const sky = n > 3 ? LANDS[2] : LANDS[n > 2 ? 3 : 0]; if (up > 2) { c.save(); c.beginPath(); c.rect(0, 0, W, Math.min(H, Math.round(up))); c.clip(); mural('높이' + n, () => skyOf(sky.sky, 0, FLOOR))(); px(0, FLOOR, W, H, sky.sky[2]); if (n > 3) for (let i = 0; i < 30; i++) (Math.floor(time * 1.5 + i) % 6) && px((i * 37) % W, (i * 29 + up * .3) % H, 1, 1, '#fff6c8'); else for (let i = 0; i < 6; i++) { const y = (i * 31 + up * .5) % 110 - 10, x = (i * 67) % W; px(x, y, 22, 4, '#ffffff'); px(x + 5, y - 2, 11, 2, '#ffffff'); } c.restore(); }
      const COL = [['#ffc0cf', '#f2a3b5'], ['#ffe3a3', '#f0c97c'], ['#c9e8c4', '#a6d1a0'], ['#d9c8f5', '#bda8e2'], ['#e8c49c', '#cda177']], tier = (x, y, w, col) => { const X = Math.round(x - w / 2), V = Math.max(1, Math.round(w)); px(X, y, V, 7, COL[col][0]); px(X, y + 6, V, 1, COL[col][1]); px(X, y, V, 2, '#fffaf5'); for (let i = 0; i < V; i++) (i + col) % 5 < 2 && px(X + i, y + 2, 1, 1, '#fffaf5'); px(X, y, 1, 7, 'rgba(120, 70, 90, .28)'); px(X + V - 1, y, 1, 7, 'rgba(120, 70, 90, .28)'); };
      const base = this.y(s, 0) + 7; px((s.mid ?? W / 2 + 12) - 28, base, 56, 2, '#ffffff'); px((s.mid ?? W / 2 + 12) - 28, base + 2, 56, 1, '#d5c6dc'); px((s.mid ?? W / 2 + 12) - 5, base + 3, 10, 3, '#e8dcec');
      s.list.forEach((q, i) => { const y = this.y(s, i); y < H && tier(q.x, y, q.w, q.col); }); for (const p of s.chips) tier(p.x, Math.round(p.y), p.w, p.col);
      const y = this.y(s, s.list.length); if (s.now) { const k = s.now.drop ? Math.min(1, s.now.drop / .1) : 0; tier(s.now.x, Math.round(y - 11 + 11 * k), s.now.w, s.now.col); if (!s.now.drop && s.list.length < 4) { const t = s.list.at(-1); for (const a of [-1, 1]) px(t.x + a * t.w / 2 - (a > 0 ? 1 : 0), y - 13, 1, 11, 'rgba(120, 70, 90, .22)'); } }
      if (up < 40) { c.save(); c.translate(0, Math.round(up)); actor(22, s.glad ? Math.abs(Math.sin(s.glad * 9)) * 4 : 0, 'sit', game.over ? 'yuck' : s.glad ? 'happy' : 'open'); c.restore(); }
      else { px(8, FEET + 1, 30, 4, '#ffffff'); px(12, FEET - 1, 21, 3, '#ffffff'); actor(22, 1 + (s.glad ? Math.abs(Math.sin(s.glad * 9)) * 4 : 0), 'sit', game.over ? 'yuck' : s.glad ? 'happy' : 'open'); }
    },
  },
};
function gauge(k, col = '#f0a0b4') { const w = Math.min(58, W - 90); px(5, 3, w, 3, 'rgba(70, 45, 60, .22)'); px(5, 3, Math.round(w * Math.max(0, Math.min(1, k))), 3, col); }
function inRoom() { drawRoom(time); drawLight(); drawFront(); }
function actor(x, y, pose, mood) {
  const baby = S.stage === 1; shadow(x, (baby ? 6 : 8) - Math.min(3, y * .3));
  c.drawImage(petFrame(S.id, { pose, f: (time / (pose === 'walk' ? .55 : PERIOD[pose])) % 1, mood: mood === 'open' && time % 4.1 < .14 ? 'shut' : mood, baby, wear: baby ? '' : wearOf(S.id) }), Math.round(x) - OX, FEET - OY - Math.round(y));
}
const record = (id, lv) => book()[id]?.[lv] ?? 0;
/** 지금 점수가 최고 기록이면 적어 둔다 */
function keepScore() {
  const { id, lv, score } = game; if (score <= record(id, lv)) return false;
  const row = [0, 1, 2].map(i => record(id, i)); row[lv] = score; Hook.option('games', { ...book(), [id]: row }); return true;
}
/** 게임을 고르면 난이도부터 고른다. 뒤에는 게임 화면이 멈춰 있다. */
function ready(id) {
  const G = GAMES[id]; game = { id, G, lv: 1, score: 0, stage: 0, combo: 0, life: 0, full: 0, over: 0, on: false, shake: 0, s: G.start(1) }; bits = []; if (id === 'match') { game.s.cols = 5; game.s.cards = [...Object.keys(FOODS).slice(0, 5), ...Object.keys(FOODS).slice(0, 5)].map((f, i) => ({ f, open: i % 3 ? 0 : 1 })); } game.s.mid = W / 2 + 12;
  go('idle', { next: 1.5 }); pet.y = 0; pet.rest = 0; blend(); $('#den').classList.add('playing'); say(G.hint, G.name, 60000);
  $('#shelf').className = 'shelf feeding'; barWas = ''; turn('level');
  $('#tray').replaceChildren(iconButton('M15 5l-7 7 7 7', '돌아가기', () => { endGame(); choose(); }), ...LEVELS.map((name, lv) => { const best = record(id, lv); return el('button', { className: 'level', onclick: () => play(id, lv) }, el('b', { textContent: name }), el('small', { textContent: best ? `최고 ${best}` : '기록 없음' })); }));
}
/** 방과 게임 화면이 툭 끊기지 않고 바뀌게 한다. */
const blend = () => enter(cv, { opacity: .15 }, 260);
function play(id, lv) {
  const G = GAMES[id]; blend(); bits = []; game = { id, G, lv, score: 0, stage: 0, combo: 0, life: G.life[lv], full: G.life[lv], over: 0, on: true, shake: 0 }; game.s = G.start(lv); game.s.mid = W / 2 + 12; $('#say').classList.remove('on'); G.begin(game.s); bar();
}
function finish() {
  const { id, lv, score } = game, best = record(id, lv), top = keepScore(); game.over = .01; later(() => game && (top ? SFX.best : SFX.over)(), 250); if (top) burst(16, W / 2, 40, GOLD, 70);
  say(top ? '최고 기록이에요' : `최고 ${best}점`, `${score}점`, 60000, top); bar();
}
/** 게임을 치운다. 도중이었으면 그때까지의 점수도 기록에 넣는다. */
function endGame() { if (!game) return; if (game.on && !game.over) keepScore(); game = null; bits = []; pet.x = W / 2; blend(); $('#say').classList.remove('on'); $('#den').classList.remove('playing'); tray(false); }
function quit() {
  endGame(); if (!live()) return; pet.rest = 0; go('happy', { mood: 'happy', next: 1.4 });
  // 답변을 바로 여는 설정이면 게임이 끝나기를 기다렸다가 연다
  if (mode === 'ready' && !Hook.ask()) openAnswer();
}
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
function iconButton(d, label, onclick) { const b = el('button', { className: 'back', innerHTML: svg(d), title: label, onclick }); b.setAttribute('aria-label', label); return b; }
const SOUND = () => (book().mute ? 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5' : 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11');
let barWas = '';
/** 방 아래 줄: 그만하기, 점수와 목숨, 소리, 다시 하기 */
function bar() {
  const { id, lv, score, over, stage, life, full, combo } = game, key = [id, score, !!over, stage, life, combo].join(); if (key === barWas) return; barWas = key;
  $('#shelf').className = 'shelf feeding';
  if (!$('#tray .mark2')) {
    turn('bar');
    const sound = iconButton(SOUND(), '효과음', () => { Hook.option('games', { ...book(), mute: !book().mute }); sound.innerHTML = svg(SOUND()); SFX.get(2); });
    $('#tray').replaceChildren(iconButton('M15 5l-7 7 7 7', '그만하기', quit), el('div', { className: 'mark2' }, el('b'), el('div')), sound, iconButton('M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5', '다시 하기', () => play(game.id, game.lv)));
  }
  const m = $('#tray .mark2'); m.firstChild.textContent = `${score}점`; const line = m.lastChild; line.replaceChildren(el('span', { textContent: `${LEVELS[lv]} ${stage}단계` }), ...(full ? [el('span', { className: 'lives', innerHTML: Array.from({ length: full }, (_, i) => `<i class="${i < life ? 'on' : ''}"></i>`).join('') })] : []), ...(combo > 1 && !over ? [el('span', { className: 'combo', textContent: `${combo}번 연속` })] : []));
}
function choose() {
  $('#shelf').className = 'shelf feeding'; barWas = ''; turn('choose');
  $('#tray').replaceChildren(iconButton('M15 5l-7 7 7 7', '돌아가기', () => tray(false)), ...[['ball', '공놀이', () => { tray(false); throwBall(); }], ...Object.entries(GAMES).map(([id, G]) => [id, G.name, () => ready(id)])].map(([art, name, f]) => el('button', { className: 'pick', onclick: f }, picture(art), el('small', { textContent: name }))));
}
function gameTick(dt) {
  time += dt; if ((heard += dt) > .5) hear();
  game.shake = Math.max(0, game.shake - dt); if (game.over) game.over += dt; else if (game.on) { game.G.tick(game.s, dt); if (game) bar(); }
  for (const b of bits) { b.t += dt; if (b.t > 0 && b.vx !== undefined) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.g ?? 0) * dt; } else if (b.k === 'heart' && b.t > 0) b.y -= 12 * dt; } bits = bits.filter(b => b.t < b.life);
}
function gameDraw() {
  c = g; c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H); c.save(); if (game.shake) c.translate(Math.round(Math.sin(time * 70) * 2), 0); game.G.draw(game.s); c.restore();
  for (const b of bits) if (b.t > 0) { const x = Math.round(b.x), y = Math.round(b.y); if (b.k === 'heart') grid(HEART, x - 2, y, { R: '#ef5f74' }); else if (b.k === 'num') digits(b.text, x, Math.max(1, y), b.col); else if (b.k === 'star') { px(x, y - 1, 1, 3, b.col); px(x - 1, y, 3, 1, b.col); } else px(x, y, 1, 1, b.col); }
}

/* ---------- 누르기 ---------- */
icon($('[data-act=pat]'), 'pat'); icon($('[data-act=snack]'), 'cookie'); icon($('[data-act=ball]'), 'ball');
$('#peek').onclick = openAnswer;
$('#who').onclick = () => show('dex');
$('.acts').onclick = (e) => {
  const act = e.target.closest('button')?.dataset.act; if (!act || !live()) return;
  if (act === 'pat') return pat();
  if (busy()) return;
  if (act === 'ball') return choose();
  Object.values(BAG.food).some(Boolean) || craving() ? tray(true) : (S.shelf = 'food', show('shop'));
};
$('#ok').onclick = saveName; $('#call').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) saveName(); };
$('#paper').onclick = e => { const b = e.target.closest('button'); b && closeMail(b.dataset.do === 'keep'); };
const at = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
let rubbed = 0;
const onPet = p => Math.abs(p.x - pet.x) < 16 && p.y > petTop() - 4;
cv.onpointerdown = (e) => {
  if (!live()) return;
  if (game) { if (game.over) game.over > .9 && play(game.id, game.lv); else if (game.on) game.G.tap(game.s, at(e)); return; }
  const p = at(e); rubbed = 0; tray(false);
  if (party && Math.abs(p.x - party.x) < 15 && p.y > FEET - 30) return party.no ? openRecord() : blowCandles();
  if (gift && !gift.open && Math.abs(p.x - gift.x) < 13 && p.y > FEET - 26) return openGift();
  if (guest && Math.hypot(p.x - guest.x, p.y - guest.y) < 11) return greet();
  // 바닥에서 자는 펫은 꾹 누르면 들리고, 짧게 누르면 깬다
  if (onPet(p) && pet.state === 'sleep' && !pet.bed) { lift = { id: e.pointerId, p, timer: setTimeout(pickUp, 350) }; return; }
  if (onPet(p) || (mail && Math.abs(p.x - pet.x) < 22)) return pat();
  const [hit, k] = thingAt(p);
  if (hit === 'lamp') return useLamp();
  if (hit === 'top') return useTop(p.x);
  if (hit === 'music') return useMusic();
  if (!S.stage || busy()) return;
  if (hit !== 'bed') pet.rest = 0;
  hit ? USE[hit](false, p, k) : go('walk', { to: edge(p.x) });
};
/* ---------- 들어 옮기기 ---------- */
let lift = null;
function pickUp() {
  if (!lift || pet.state !== 'sleep') return;
  lift.up = true; go('held'); carry(lift.p); navigator.vibrate?.(12); try { cv.setPointerCapture(lift.id); } catch { /* 이미 뗐다 */ }
}
function carry(p) { pet.x = Math.max(14, Math.min(W - 14, p.x)); pet.y = Math.max(5, Math.min(48, FEET - p.y - 2)); }
function drop(e) {
  if (!lift) return; const { up, timer } = lift; clearTimeout(timer); lift = null;
  if (!up) return void (e.type === 'pointerup' && live() && pat());
  if (pet.state !== 'held') return;
  const bed = Math.abs(pet.x - BED) < 20; if (bed) pet.x = BED; go('sleep', { bed });
  if (bed) { puff(2); say('편하게 잘 자요'); grant('bed'); }
}
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
// 들고 있는 동안에는 화면이 따라 밀리거나 길게 누르기 메뉴가 뜨지 않게 한다
cv.addEventListener('touchmove', e => { if (lift?.up) e.preventDefault(); }, { passive: false });
cv.addEventListener('contextmenu', e => { if (lift) e.preventDefault(); });
cv.onpointermove = (e) => { if (game) { if (live() && game.on && !game.over && (e.buttons || e.pointerType === 'mouse')) game.G.move?.(game.s, at(e)); return; } if (lift?.up) return void (live() && carry(at(e))); if (lift) { const p = at(e); if (Math.hypot(p.x - lift.p.x, p.y - lift.p.y) > 6) { clearTimeout(lift.timer); lift = null; } return; } if (live() && e.buttons && onPet(at(e)) && ++rubbed > 14) { rubbed = 0; pat(); } };

// 글을 쓰는 중이 아닐 때만 스페이스바로도 뛴다
addEventListener('keydown', e => {
  const a = document.activeElement; if (e.code !== 'Space' || !live() || !game?.on || game.over || !['jump', 'stack'].includes(game.id) || a?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a?.tagName)) return;
  e.preventDefault(); e.repeat || game.G.tap(game.s);
}, true);

/* ---------- 그리기 ---------- */
function size() {
  const w = Math.round($('#den').clientWidth / 2);
  if (w && w !== W) { W = w; if (pet.state !== 'bring') pet.x = edge(pet.x); if (gift) gift.x = W / 2 + 27; if (party) party.x = W / 2 + (party.off ?? 28); if (game) game.s.mid = W / 2 + 12; }
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
}
new ResizeObserver(size).observe($('#den'));
/** 방이 화면 밖에 있으면 시간만 흐르고 그리지 않는다. */
let seen = true; new IntersectionObserver(all => { seen = all.at(-1).isIntersecting; }, { rootMargin: '80px' }).observe($('#den'));
/** 방이 있을 때만 돈다. */
let turning = false, last = 0, due = 0, failed = false;
function run() { if (!turning) { turning = true; last = performance.now(); requestAnimationFrame(frame); } }
function frame(now) {
  if (mode === 'off') { turning = false; return; }
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  if (!denHost.isConnected) return close();
  // 한 장면을 그리다 문제가 생겨도 방이 멈춰 버리지 않게 한다
  try { game ? gameTick(dt) : tick(dt); due += dt; if (due > 1 / 30) { due = 0; if (seen) game ? gameDraw() : drawAll(); } }
  catch (e) { if (!failed) console.error('[포슬]', e); failed = true; }
}
