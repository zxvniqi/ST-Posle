/* 아직 오지 않은 답변의 칸. 프사, 이름, 말풍선 모양을 지난 답변에서 그대로 베끼고 본문 자리는 비워 둔다.
   실리태번과 다른 확장이 진짜 메시지로 세지 않도록 클래스와 번호는 옮기지 않고 보이는 모양만 옮긴다.

   이름, 시간, 번호는 지난 답변과 글자 수가 다르다. getComputedStyle이 알려 주는 폭과 위치는 지난 글자에 맞춰 나온 결과라
   그대로 옮기면 글자가 길어질 때 줄이 바뀐다. 그래서 크기와 위치는 테마가 정한 값(auto, 50% 같은 것)을 읽어 옮긴다.
   그 값을 못 읽는 브라우저에서는 비워 둔 채 지난 글자로 만들어 보고, 원본과 크기가 다른 칸에만 원본 크기를 넣는다.
   어느 쪽이든 원본과 견준 다음에 새 글자로 바꾼다. */
const SKIP = /^(animation|transition|-webkit-(user|locale)|content-visibility|contain|will-change|perspective-origin|transform-origin|cursor|pointer-events|interactivity)/;
/** 글 길이를 따라가는 값 */
const TALL = /^((min-|max-)?(height|block-size)|grid-template-rows|grid-template$|bottom|inset-block-end)/;
/** 테마가 정한 값을 따로 읽는 것들 */
const PLACE = ['width', 'height', 'top', 'right', 'bottom', 'left', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'grid-template-columns', 'grid-template-rows'];
const SIZE = /^(width|height|inline-size|block-size|grid-template.*)$/, LOGICAL = /^(inline-size|block-size|inset-|margin-(block|inline)|grid-template$)/;
const NEWS = '.name_text, .timestamp, .mesIDDisplay';
const SPARE = '.mes_reasoning_details, .waitingpet_den, script, style, iframe';

/** holds: 본문을 품은 칸. 높이가 글 길이를 따라간 값이라 옮기지 않는다. news: 바뀔 글자를 품은 칸. 폭과 높이를 옮기지 않는다. */
function lookOf(css, holds, news, map) {
  let out = '';
  if (map) {
    // 다른 확장이 글 길이만큼 넣어 둔 큰 min-height는 빼고, 테마가 정한 작은 값만 옮긴다
    const tall = name => holds && (/^max-/.test(name) || !(parseFloat(css.minHeight) < 400));
    for (const name of css) if (!SKIP.test(name) && !PLACE.includes(name) && !LOGICAL.test(name) && !(/^(min|max)-(height|block-size)$/.test(name) && tall(name))) out += `${name}:${css.getPropertyValue(name)};`;
    for (const name of PLACE) { const v = map.get(name); if (v && !(holds && name === 'height')) out += `${name}:${v};`; }
    return out;
  }
  for (const name of css) if (!SKIP.test(name) && !(holds && TALL.test(name)) && !(news && SIZE.test(name))) out += `${name}:${css.getPropertyValue(name)};`;
  return out;
}
const box = e => e.getBoundingClientRect(), off = (a, b) => Math.abs(a - b) > .6;

/** from: 본뜰 답변 칸. root를 화면에 붙인 다음 fit을 불러야 글자가 새것으로 바뀐다. text는 본문 자리. */
export function bubbleFrom(from, { name, avatar, no, time }) {
  const body = from.querySelector('.mes_text'), rules = [], pairs = [], swaps = []; let text = null, n = 0;
  const same = from.getAttribute('ch_name') === name;
  const copy = (src) => {
    const css = getComputedStyle(src); if (css.display === 'none') return null;
    const holds = src.contains(body), news = !holds && (src.matches(NEWS) || !!src.querySelector(NEWS));
    const to = document.createElement(src.localName === 'img' ? 'img' : src.localName === 'svg' ? 'span' : 'div');
    to.style.cssText = lookOf(css, holds, news, src.computedStyleMap?.());
    if (news) pairs.push([src, to, { width: css.width, height: css.height, grid: css.display.includes('grid') && css.gridTemplateColumns }]);
    if (src.matches('.mes_timer, .tokenCounterDisplay')) to.style.visibility = 'hidden';
    for (const part of ['::before', '::after']) {
      const p = getComputedStyle(src, part); if (p.content === 'none' || p.content === 'normal' || p.display === 'none') continue;
      to.classList.add(`waitingpet_b${++n}`); rules.push(`.waitingpet_b${n}${part}{${lookOf(p, holds && p.position !== 'absolute')}}`);
    }
    if (src === body) { text = to; return to; }
    if (src.localName === 'img') { to.src = same || !avatar ? src.currentSrc || src.src : avatar; to.alt = ''; return to; }
    for (const [q, now] of [['.name_text', name], ['.mesIDDisplay', `#${no}`], ['.timestamp', time]]) if (src.matches(q)) { to.textContent = src.textContent; swaps.push([to, now]); return to; }
    for (const kid of src.childNodes) {
      if (kid.nodeType === 3) to.append(kid.data);
      else if (kid.nodeType === 1 && !kid.matches(SPARE)) { const k = copy(kid); if (k) to.append(k); }
      // 본문 아래에 붙는 것(넘기기, 그림, 버튼 줄)은 답변이 온 뒤에 생긴다
      if (kid.nodeType === 1 && kid.contains(body)) break;
    }
    return to;
  };
  const root = copy(from); if (!root || !text) return null;
  const style = document.createElement('style'); style.textContent = rules.join('\n');
  root.prepend(style); root.style.maxWidth = '100%';
  const fit = () => {
    // 바깥 칸부터 견준다. 안쪽 칸은 바깥 칸이 맞으면 저절로 맞는 일이 많다
    for (const [src, to, was] of pairs) {
      if (was.grid) to.style.gridTemplateColumns = was.grid;
      if (was.width !== 'auto' && off(box(src).width, box(to).width)) to.style.width = was.width;
    }
    for (const [src, to, was] of pairs) if (was.height !== 'auto' && off(box(src).height, box(to).height)) to.style.height = was.height;
    // 글 길이만큼만 넓어지는 말풍선은 비어 있으면 쪼그라든다
    if (off(box(body).width, box(text).width)) text.style.width = getComputedStyle(body).width;
    for (const [to, now] of swaps) to.textContent = now;
  };
  return { root, text, fit, pairs };
}
