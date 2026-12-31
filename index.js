/* 포슬: 답변을 기다리는 동안 답변 자리에 펫의 방을 보여 준다.
   이 파일은 실리태번과 이어지는 일을 맡는다. 방의 그림과 움직임은 room.js에 있다. */
import { installPlaylists } from './library.js';
import { bubbleFrom } from './bubble.js';
import { Hook, denHost, winHost, miniHost, bind, newPet, purse, answered, begin, arrive, cancel, close, show, state } from './room.js';

const KEY = 'waiting_pet';
const ctx = () => SillyTavern.getContext();

/* ---------- 저장 ---------- */
const START = { enabled: true, ask: true, birthday: '', own: [], use: { wall: '', floor: '', curtain: '', rug: '', hang: '', top: '', lamp: '', bed: '', music: '', prop: [] }, dex: {}, box: [],
  // 창밖 날씨와 소리. off는 틀지 않을 곡, songs는 직접 넣은 곡
  weather: false, place: '', bgm: false, bgmVol: .5, amb: false, ambVol: .5, off: [], songs: [],
  // 날씨 소리: 실제 날씨(real)를 따르거나 직접 고르기(pick). 고른 소리들, 방이 닫혀도 계속 듣기
  airMode: 'real', airs: ['rain2'], airKeep: true,
  // 플레이리스트 순서, 마지막으로 들은 곡, 방이 닫혀도 계속 듣기, 재생기 자리(화면 폭과 높이의 비율)
  order: [], last: '', keep: false, miniAt: [],
  // 재생기 접기, 재생바 배경 이미지
  fold: false, cover: '',
  // 직접 만든 플레이리스트 [{ id, name, ids }]와 지금 고른 것, 화면 색
  lists: [], list: '', tone: '',
  // 미니게임 최고 기록(쉬움, 보통, 어려움)과 효과음 끄기
  games: {} };
/** 모든 채팅이 같이 쓰는 것: 설정, 가구, 도감, 편지함. 코인과 간식은 채팅마다 따로 있다. */
function bag() {
  const all = ctx().extensionSettings, mine = (all[KEY] ??= structuredClone(START));
  for (const k in START) mine[k] ??= structuredClone(START[k]);
  for (const n in START.use) mine.use[n] ??= structuredClone(START.use[n]);
  // 없어진 곰 스피커는 가방 턴테이블로 바꿔 준다
  if (mine.use.music === 'bear') mine.use.music = 'suitcase';
  if (mine.own.includes('music/bear')) mine.own = [...new Set(mine.own.map(k => (k === 'music/bear' ? 'music/suitcase' : k)))];
  installPlaylists(mine);
  return mine;
}
/** 이 채팅의 펫. chatMetadata는 채팅을 바꾸면 새 객체가 되므로 늘 다시 읽는다. */
function petHere() { return ctx().chatMetadata?.[KEY]; }
/** 분기나 체크포인트를 만들면 펫도 그대로 복사되어 따라온다. 그 뒤로는 채팅마다 따로 자란다. */
function follow() {
  const meta = ctx().chatMetadata, pet = petHere(); if (!pet || !meta.main_chat) return;
  if (pet.home && meta.integrity ? pet.home === meta.integrity : pet.from === meta.main_chat) return;
  // 앞쪽에서 분기하면 답변 수가 줄어든다. 그 자리부터 다시 세어야 바로 이어서 자란다
  Object.assign(pet, { home: meta.integrity ?? '', from: meta.main_chat, seen: Math.min(pet.seen, replies()) });
}
const chatId = () => ctx().chatId;
const generating = () => document.body.dataset.generating === 'true';
/** 사용자가 누른 QR이나 입력창의 슬래시 명령이 돌고 있는지 */
const scripting = () => !!document.querySelector('#form_sheld.isExecutingCommandsFromChatInput');
/** 마지막으로 저장한 모습. 달라진 쪽만 저장한다. */
let bagWas = '', petWas = '';
const petNow = () => JSON.stringify(petHere() ?? null);
/** 방이나 창을 닫을 때 한 번 저장한다. 설정과 채팅 파일은 클 수 있어서 바뀐 것이 없으면 건너뛴다. */
Hook.flush = () => {
  const now = JSON.stringify(bag());
  if (now !== bagWas) { bagWas = now; ctx().saveSettingsDebounced(); }
  // 답변을 받는 중에는 답변과 함께 저장된다
  if (chatId() && !generating() && petNow() !== petWas) { petWas = petNow(); ctx().saveMetadataDebounced(); }
};
document.addEventListener('visibilitychange', () => document.hidden && Hook.flush());

/* ---------- 답변 세기 ---------- */
/** 숨긴 답변은 세고, 실리태번이 띄운 안내는 세지 않는다. */
const isReply = m => m && !m.is_user && !(m.is_system && m.extra?.type);
const replies = () => ctx().chat.reduce((n, m) => n + (isReply(m) ? 1 : 0), 0);
function meet() {
  if (!chatId()) return false;
  if (!petHere()) {
    const meta = ctx().chatMetadata, pet = newPet(bag(), replies());
    if (meta.main_chat) pet.box = 0;
    meta[KEY] = Object.assign(pet, { home: meta.integrity ?? '', from: meta.main_chat ?? '' });
  }
  fill(); bind(petHere(), bag()); return true;
}
/** 예전에는 코인과 간식을 모든 채팅이 같이 썼다. 남아 있던 것은 업데이트한 뒤 처음 여는 펫 채팅으로 옮긴다. */
let moved = false;
function fill() {
  const pet = petHere(), all = bag(); if (!pet || pet.food && Object.keys(pet.food).length) return;
  const base = purse(), old = moved ? null : all.food; Object.assign(pet, { coins: (old ? all.coins ?? 0 : base.coins) + (pet.due ?? 0), food: { ...base.food, ...old } }); delete pet.due; if (old) moved = true;
  // 채팅에 먼저 저장하고 나서 지운다. 거꾸로 하면 중간에 끊겼을 때 사라진다
  Promise.resolve(ctx().saveMetadata()).then(() => { if (old) { delete all.coins; delete all.food; ctx().saveSettingsDebounced(); } }).catch(e => console.error('[포슬]', e));
}
/** 다시 받기, 넘기기, 지우고 다시 받기로는 늘지 않는다. */
function count() {
  const p = petHere(); if (!p) return;
  const n = replies(); if (n <= p.seen) return;
  p.seen = n; answered(); petWas = petNow();
}

/* ---------- 편지 ---------- */
const INLINE = new Set(['P', 'BR', 'B', 'I', 'EM', 'STRONG', 'Q', 'SPAN', 'FONT', 'U', 'S', 'SMALL', 'BIG', 'RUBY', 'BLOCKQUOTE']);
const NEVER = 'style, script, think, thinking, reasoning, details, table, pre, code, svg, button, select, iframe';
/** 상태창, 코드, 생각 같은 것을 걷어 낸 본문 */
function prose(mes) {
  const text = String(mes ?? '').replace(/```[\s\S]*?(```|$)/g, '\n').replace(/~~~[\s\S]*?(~~~|$)/g, '\n').replace(/<!--[\s\S]*?-->/g, '').replace(/<(think|thinking|reasoning)\b[\s\S]*?<\/\1>/gi, '');
  if (!text.includes('<')) return text;
  const read = strict => {
    const doc = new DOMParser().parseFromString(text.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n'), 'text/html');
    doc.querySelectorAll(NEVER).forEach(e => e.remove());
    if (strict) [...doc.body.querySelectorAll('*')].forEach(e => { INLINE.has(e.tagName) || e.remove(); });
    return doc.body.textContent;
  };
  const strict = read(true); return strict.trim().length > 40 ? strict : read(false);
}
/** 답변을 문장으로 나눈다. 너무 짧거나 긴 문장은 빼고, 따옴표가 한쪽만 남으면 떼어 낸다. */
function sentencesOf(mes) {
  const plain = ctx().substituteParams(prose(mes)).replace(/!?\[[^\]]*\]\([^)]*\)/g, ' ').replace(/^\s*(#+|>|[-+]\s)\s*/gm, '').replace(/[*_`#~]/g, '').replace(/[“”]/g, '"');
  return (plain.match(/[^.!?…\n]+[.!?…]*["'」』)]*/g) ?? []).map(s => s.trim())
    .map(s => ((s.match(/"/g) ?? []).length % 2 ? s.replace(/^"|"$/g, '') : s).trim())
    .filter(s => s.length >= 10 && s.length <= 70 && !/[|{}<>=\\]|https?:|^\W*[\w가-힣 ]{1,12}:/.test(s) && (s.match(/[\p{L}\s]/gu) ?? []).length > s.length * .75);
}
let lastMail = '';
/** 지난 답변에서 문장 하나를 고른다. 첫 인사는 누구에게나 같으니 뺀다. early면 초반에서 고른다. */
Hook.letter = (early) => {
  const { chat, characterId, characters, groupId } = ctx(), list = []; let no = 0, talked = false;
  chat.forEach((m, id) => { if (m.is_user) talked = true; if (!isReply(m)) return; no++; if (talked && no > 1 && !m.extra?.type) list.push({ m, id, no }); });
  const last = list.length > 6 ? list.slice(0, -3) : list, from = early ? last.slice(0, 12) : last, kept = new Set(bag().box.map(b => b.text));
  for (let i = 0; i < 24 && from.length; i++) {
    const { m, id, no: n } = from.splice(Math.floor(Math.random() * from.length), 1)[0];
    const fresh = sentencesOf(m.mes).filter(s => !kept.has(s) && s !== lastMail); if (!fresh.length) continue;
    lastMail = fresh[Math.floor(Math.random() * fresh.length)];
    return { no: n, id, text: lastMail, who: m.name, chat: chatId(), ...(groupId ? { group: groupId } : { avatar: characters[characterId]?.avatar }) };
  }
  return null;
};
/** 편지 속 문장이 나온 장면으로 간다. 다른 채팅이면 그 채팅을 연다. */
Hook.visit = async (m) => {
  if (generating()) return void toastr.info('답변을 다 받은 뒤에 볼 수 있어요');
  try {
    if (chatId() !== m.chat) {
      const lost = () => toastr.info('이 편지의 채팅을 찾을 수 없어요');
      if (m.group) {
        if (!ctx().groups.find(g => g.id === m.group)?.chats?.includes(m.chat)) return void lost();
        await ctx().openGroupChat(m.group, m.chat);
      } else {
        const who = ctx().characters.findIndex(c => c.avatar === m.avatar); if (who < 0) return void lost();
        // 없는 채팅 이름으로 열면 빈 채팅이 새로 생기므로 있는지 먼저 본다
        const r = await fetch('/api/characters/chats', { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify({ avatar_url: m.avatar, simple: true }) }), files = r.ok ? await r.json() : [];
        if (!Array.isArray(files) || !files.some(f => f.file_id === m.chat || f.file_name === `${m.chat}.jsonl`)) return void lost();
        if (String(ctx().characterId) !== String(who) || ctx().groupId) await ctx().selectCharacterById(who);
        if (chatId() !== m.chat) await ctx().openCharacterChat(m.chat);
      }
    }
    const has = i => sentencesOf(ctx().chat[i]?.mes).includes(m.text), id = has(m.id) ? m.id : ctx().chat.findIndex((_, i) => has(i));
    if (id < 0) return void toastr.info('그 문장이 있던 답변을 찾을 수 없어요');
    await ctx().executeSlashCommandsWithOptions(`/chat-jump ${id}`);
  } catch (e) { console.error('[포슬]', e); }
};

/* ---------- 기념일 기록 ---------- */
Hook.myName = () => ctx().name1 ?? '';
Hook.chatNow = () => chatId();
/** 함께한 지 100일마다, 그리고 해마다 돌아오는 날. 지난 지 일주일이 안 됐으면 알려 준다. no는 며칠째였는지. */
Hook.together = () => {
  const { chat, timestampToMoment } = ctx(); let first = null;
  for (const m of chat.slice(0, 20)) { const t = m.send_date ? timestampToMoment(m.send_date) : null; if (t?.isValid?.()) { first = t.clone().startOf('day'); break; } }
  if (!first) return null;
  const today = timestampToMoment(Date.now()).clone().startOf('day'), days = today.diff(first, 'days') + 1, years = today.diff(first, 'years'), last = Math.floor(days / 100) * 100;
  return [years > 0 && { no: first.clone().add(years, 'years').diff(first, 'days') + 1, name: `${years}주년` }, last > 0 && { no: last, name: `${last}일` }]
    .filter(d => d && days - d.no < 7).sort((a, b) => b.no - a.no)[0] ?? null;
};
Hook.record = () => {
  const { chat, timestampToMoment } = ctx(), days = new Map(); let letters = 0, first = null;
  for (const m of chat) {
    if (m.is_system && m.extra?.type) continue;
    letters += String(m.mes ?? '').length;
    const t = m.send_date ? timestampToMoment(m.send_date) : null; if (!t?.isValid?.()) continue;
    if (!first || t.isBefore(first)) first = t;
    const k = t.format('YYYY-MM-DD'); days.set(k, (days.get(k) ?? 0) + 1);
  }
  const best = [...days].sort((a, b) => b[1] - a[1])[0]?.[0], midnight = t => t.clone().startOf('day');
  return {
    replies: replies(), days: first ? midnight(timestampToMoment(Date.now())).diff(midnight(first), 'days') + 1 : 1, letters,
    best: best && days.size > 1 ? `${Number(best.slice(5, 7))}월 ${Number(best.slice(8))}일` : '',
    kept: bag().box.filter(b => b.chat === chatId()).length,
  };
};

/* ---------- 색 ---------- */
Hook.chatOpen = () => !!chatId();
Hook.ask = () => bag().ask;
Hook.colors = () => {
  const css = getComputedStyle(document.documentElement), read = (name, fall) => {
    const c = css.getPropertyValue(name).trim() || fall, q = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    q.fillStyle = c; q.fillRect(0, 0, 1, 1); return [...q.getImageData(0, 0, 1, 1).data];
  };
  const text = read('--SmartThemeBodyColor', '#dcdad5'), dark = (text[0] * .3 + text[1] * .59 + text[2] * .11) > 128;
  const over = (top, under) => under.map((u, i) => Math.round(top[i] * top[3] / 255 + u * (1 - top[3] / 255))), rgb = c => `rgb(${c.slice(0, 3).join(', ')})`;
  // 반투명한 테마가 많아서 뒤가 비치지 않는 색으로 바꿔 쓴다
  const chat = over(read('--SmartThemeBlurTintColor', 'transparent'), dark ? [29, 31, 37] : [251, 250, 247]), lum = chat[0] * .3 + chat[1] * .59 + chat[2] * .11;
  const base = dark === lum < 128 ? chat : dark ? [29, 31, 37] : [251, 250, 247];
  return { dark, text: rgb([...text.slice(0, 3)]), chat: rgb(base), quote: rgb(read('--SmartThemeQuoteColor', dark ? '#dda66f' : '#a9683c')) };
};

/* ---------- 방을 놓을 자리 ----------
   답변이 올 자리에 프사와 이름이 있는 칸을 먼저 두고 그 본문 자리에 방을 넣는다. 진짜 답변 칸은 열 때까지 접어 두었다가
   열면 바꿔 끼운다. 그래서 답변이 와도 화면이 움직이지 않는다. 채팅 내용에는 아무것도 쓰지 않는다. */
const chatBox = () => document.getElementById('chat');
const row = Object.assign(document.createElement('div'), { className: 'waitingpet_row' });
let active = null, target = null, held = null, wake = 0, rowWidth = 0;
function hold(mes) { release(); held = mes; mes.classList.add('waitingpet_hold'); }
function release() { held?.classList.remove('waitingpet_hold'); held = null; }
/** 접어 둔 답변을 편다. opened면 사용자가 연 것이라 이름과 글 첫머리가 보이는 자리로 간다. */
Hook.release = (opened) => {
  const mes = held; release(); if (!mes) return;
  const box = chatBox(), text = mes.querySelector('.mes_text');
  if (text && denHost.isConnected) { text.before(denHost); row.remove(); void denHost.offsetHeight; }
  if (opened && text) box.scrollTop += (denHost.isConnected ? denHost : text).getBoundingClientRect().top - box.getBoundingClientRect().top - 96;
};
/** 답변 없이 끝나면 프사와 이름까지 칸째로 접는다. */
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let parting = null;
Hook.part = (ms) => {
  if (calm.matches || !row.isConnected || !row.contains(denHost)) return;
  const height = `${row.offsetHeight}px`; row.style.cssText = 'flex: none; overflow: hidden'; parting = row.animate([{ height, opacity: 1 }, { height: 0, opacity: 0 }], { duration: ms, easing: 'ease', fill: 'forwards' });
};
Hook.gone = () => { parting?.cancel(); parting = null; row.style.cssText = ''; grows.disconnect(); denHost.remove(); row.remove(); if (state() === 'off') target = null; };
const lastMes = () => [...chatBox().querySelectorAll(':scope > .mes')].at(-1);
/** 답변할 캐릭터의 칸 모양을 만든다. 본뜰 답변이 없으면 방만 놓는다. */
function buildRow() {
  row.replaceChildren(denHost); rowWidth = row.clientWidth;
  const { characters, characterId, name2, chat, timestampToMoment, getThumbnailUrl } = ctx(), who = characters[characterId], name = who?.name ?? name2;
  const all = [...chatBox().querySelectorAll(':scope > .mes[is_user="false"]:not([is_system="true"])')].filter(m => m.querySelector('.mes_text')?.offsetWidth > 80);
  const from = target ?? all.findLast(m => m.getAttribute('ch_name') === name) ?? all.at(-1); if (!from) return;
  try {
    const made = bubbleFrom(from, { name: target?.getAttribute('ch_name') ?? name, avatar: who && getThumbnailUrl('avatar', who.avatar), no: target ? chat.length - 1 : chat.length, time: timestampToMoment(Date.now()).format('LL LT') });
    if (made) { row.append(made.root); made.fit(); made.text.append(denHost); }
  } catch (e) { console.error('[포슬]', e); }
}
function place() {
  const box = chatBox();
  if (box.lastElementChild !== row) box.append(row);
  if (target?.isConnected && held !== target) hold(target);
}
/** 맨 아래를 보고 있었다면 방이 펼쳐지거나 답변 칸, 그림이 붙어 길어질 때 같이 내려간다. 위로 올려 보고 있으면 그대로 둔다. */
let stuck = false;
const shown = () => state() === 'wait' || state() === 'ready';
function atBottom() { const box = chatBox(); return box.scrollHeight - box.scrollTop - box.clientHeight < 160; }
const grows = new ResizeObserver(() => {
  // 화면을 돌리거나 창 폭이 바뀌면 칸을 새 폭으로 다시 만든다
  if (row.isConnected && row.contains(denHost) && Math.abs(row.clientWidth - rowWidth) > 1) buildRow();
  if (stuck && shown()) { const box = chatBox(); box.scrollTop = box.scrollHeight; }
});
for (const type of ['touchstart', 'wheel']) document.addEventListener(type, () => { if (shown()) stuck = false; }, { passive: true });
for (const type of ['touchend', 'wheel']) document.addEventListener(type, () => { if (shown()) setTimeout(() => { stuck = atBottom(); }, 500); }, { passive: true });
const watcher = new MutationObserver((list) => {
  if (!active) return;
  const mes = lastMes();
  for (const { addedNodes } of list) for (const n of addedNodes) if (n === mes && n.getAttribute('is_user') === 'false' && n.getAttribute('is_system') !== 'true') target = n;
  // 한 번에 받는 답변은 도착을 알린 뒤에 답변 칸이 붙는다
  if (state() === 'wait' || (target && row.contains(denHost))) place();
});

function start(type) {
  clearTimeout(wake);
  if (!bag().enabled || !meet()) return;
  // 앞 답변을 열지 않은 채 다음 답변을 받으면 앞 답변은 그냥 보여 준다
  if (state() === 'ready' || state() === 'text') close();
  active = { type }; target = type === 'swipe' ? lastMes() : null;
  watcher.disconnect(); watcher.observe(chatBox(), { childList: true });
  if (state() === 'wait') return place();
  // 보낸 글이 화면에 붙고 나면 바로 띄운다. 이어 쓰기처럼 새 글이 없으면 잠깐만 기다린다
  const from = Date.now(), open = () => {
    const past = Date.now() - from, ready = target || type === 'quiet' || lastMes()?.getAttribute('is_user') === 'true' || past > 500;
    if (!active || past > 8000) return;
    if (!ready || !making()) { wake = setTimeout(open, 50); return; }
    stuck = atBottom(); grows.disconnect(); grows.observe(row); place(); buildRow(); if (!calm.matches) row.animate([{ opacity: 0 }, { opacity: 1 }], 140);
    begin(type === 'swipe' ? replies() : replies() + (target ? 0 : 1));
  };
  wake = setTimeout(open, 120);
}
/** 글자가 나오기 시작했거나 답변이 다 왔을 때 */
function came() { clearTimeout(wake); if (state() === 'wait') arrive(); }
function stop() { clearTimeout(wake); active = null; watcher.disconnect(); }
/** 중지를 눌렀을 때. 실리태번이 요청을 정리하기를 기다리지 않고 바로 접는다. 받던 글이 있으면 그대로 보여 준다. */
function halt() {
  if (!active) return; stop(); cancel();
  // 접힐 때는 아직 받는 중으로 보여 채팅 저장을 건너뛰므로 조금 뒤에 다시 본다
  setTimeout(Hook.flush, 1500);
}
// 실리태번이 중지를 알리는 것보다 먼저, 버튼을 누르는 순간 접는다
document.addEventListener('click', e => { if (e.target.closest?.('#mes_stop')) halt(); }, true);
/** 답변 없이 끝났는지 잠깐 뒤에 본다. 아직 만드는 중이면 끝날 때까지 다시 보고, 새 생성(그룹, 도구 부르기)으로 이어지면 그대로 둔다. */
function ended() {
  const was = active; if (!was) return; was.done = true;
  // QR은 만든 답변을 채팅에 넣기까지 시간이 걸릴 수 있어 QR이 끝날 때까지 조금 더 기다린다
  const look = left => setTimeout(() => {
    if (active !== was) return;
    if (making()) return look(left);
    if (was.type === 'quiet' && state() === 'wait' && scripting() && left > 0) return look(left - 1);
    stop(); if (state() === 'wait') cancel();
  }, 500);
  look(8);
}
/** 답변을 만드는 중인지. QR은 답변을 뒤에서 만들어(quiet) 다 되면 채팅에 넣는다. */
const making = () => active?.type === 'quiet' ? !active.done && scripting() : generating();
const OURS = [undefined, '', 'normal', 'regenerate', 'swipe'];
/** 요약이나 번역 같은 뒷작업도 quiet라서 QR이 돌고 있을 때만 답변으로 본다 */
const ours = type => OURS.includes(type) || (type === 'quiet' && scripting());

/* ---------- 메뉴 ---------- */
function openWindow(tab = 'dex') { bind(petHere(), bag()); show(tab); }
function buildMenu() {
  const item = document.createElement('div'); item.id = 'waitingpet_menu'; item.className = 'list-group-item flex-container flexGap5 interactable'; item.tabIndex = 0; item.title = '도감, 가게, 옷장, 편지함, 설정';
  item.innerHTML = '<div class="fa-solid fa-paw extensionsMenuExtensionButton"></div><span>포슬</span>'; item.addEventListener('click', () => openWindow());
  document.getElementById('extensionsMenu')?.append(item);
}
/** 펫 창의 설정. 켜기와 답변 여는 방식 */
Hook.option = (key, value) => {
  if (value === undefined) return bag()[key];
  bag()[key] = value; if (key === 'enabled' && !value) { stop(); close(); }
};

/** 직접 넣은 음악. 실리태번 서버의 내 파일 폴더에 두어 다른 기기에서도 나온다. */
const post = (url, body) => fetch(url, { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify(body) });
const base64 = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = () => no(r.error); r.readAsDataURL(file); });
/** 춤출 빠르기를 한 번만 재서 곡에 적어 둔다. 한 곡씩 차례로 하고, 박을 찾지 못한 곡은 bpm을 0으로 둔다. */
const learning = new Set(); let turn = Promise.resolve();
function learn(song, file) {
  if (learning.has(song.id)) return; learning.add(song.id);
  turn = turn.then(async () => {
    try {
      if (!file) { const r = await fetch(song.path); if (!r.ok) return; file = await r.blob(); }
      const { beatOf } = await import('./beat.js'), found = await beatOf(file).catch(() => null), now = bag().songs.find(s => s.id === song.id); if (!now) return;
      Object.assign(now, found ?? { bpm: 0, at: 0 }); Hook.flush();
    } catch (e) { console.warn('[포슬] 박자 찾기', e); }
  });
}
Hook.learn = id => { const song = bag().songs.find(s => s.id === id); if (song) learn(song); };
Hook.addSongs = async files => {
  for (const file of files) {
    const [, name, ext = ''] = file.name.match(/^(.*?)(?:\.([a-z0-9]+))?$/i) ?? [], kind = ext.toLowerCase();
    if (!['mp3', 'm4a', 'ogg', 'oga', 'opus', 'wav', 'flac', 'aac', 'webm', 'mp4'].includes(kind) || file.size > 40 * 2 ** 20) { toastr.warning(file.size > 40 * 2 ** 20 ? '40MB보다 큰 파일은 넣을 수 없습니다.' : '음악 파일만 넣을 수 있습니다.', file.name); continue; }
    const id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    try { const r = await post('/api/files/upload', { name: `waitingpet_${id}.${kind}`, data: await base64(file) }); if (!r.ok) throw new Error(r.status); const { path } = await r.json(), song = { id, name: name.trim().slice(0, 60) || '내 음악', path }; bag().songs.push(song); Hook.flush(); learn(song, file); }
    catch (e) { console.error('[포슬] 음악 올리기', e); toastr.error('파일을 올리지 못했습니다.', file.name); }
  }
};
/** 재생바 배경. 크기를 줄여 올리고 앞에 쓰던 이미지는 지운다. null이면 없앤다. */
Hook.setCover = async file => {
  let path = '';
  if (file) {
    try {
      const img = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(img.width, img.height)), s = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(img.width * k)), height: Math.max(1, Math.round(img.height * k)) }), q = s.getContext('2d');
      q.fillStyle = '#fff'; q.fillRect(0, 0, s.width, s.height); q.drawImage(img, 0, 0, s.width, s.height); img.close();
      const r = await post('/api/files/upload', { name: `waitingpet_bg_${Date.now().toString(36)}.jpg`, data: s.toDataURL('image/jpeg', .88).split(',')[1] }); if (!r.ok) throw new Error(r.status); ({ path } = await r.json());
    } catch (e) { console.error('[포슬] 배경 이미지', e); toastr.error('이미지를 넣지 못했습니다.', file.name); return; }
  }
  const old = bag().cover; bag().cover = path; Hook.flush();
  if (old) try { await post('/api/files/delete', { path: old }); } catch { /* 이미 없는 파일 */ }
};
Hook.dropSong = async id => {
  const songs = bag().songs, song = songs.find(s => s.id === id); if (!song) return; songs.splice(songs.indexOf(song), 1); Hook.flush();
  try { await post('/api/files/delete', { path: song.path }); } catch { /* 이미 없는 파일 */ }
};

/* ---------- 시작 ---------- */
{
  const { eventSource, event_types: on } = ctx();
  bind(null, bag()); bagWas = JSON.stringify(bag()); document.body.append(miniHost, winHost);
  buildMenu();
  eventSource.on(on.GENERATION_STARTED, (type, _options, dryRun) => { if (!dryRun && ours(type)) start(type); });
  eventSource.on(on.STREAM_TOKEN_RECEIVED, text => { if (active && String(text ?? '').trim()) came(); });
  eventSource.on(on.MESSAGE_RECEIVED, (_id, type) => {
    if (['first_message', 'extension', 'impersonate'].includes(type) || (type === 'command' && active?.type !== 'quiet') || !bag().enabled) return;
    if (petHere()) { bind(petHere(), bag()); count(); } if (active) came();
  });
  eventSource.on(on.GENERATION_ENDED, ended); eventSource.on(on.GENERATION_STOPPED, halt);
  eventSource.on(on.CHAT_CHANGED, () => { stop(); close(); show(''); follow(); fill(); bind(petHere(), bag()); petWas = petNow(); });
}
