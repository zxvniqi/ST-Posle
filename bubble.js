/* 아직 오지 않은 답변의 칸. 프사, 이름, 말풍선 모양을 지난 답변에서 그대로 베끼고 본문 자리는 비워 둔다.
   실리태번과 다른 확장이 진짜 메시지로 세지 않도록 클래스와 번호는 옮기지 않고 보이는 모양만 옮긴다. */
const SKIP = /^(animation|transition|-webkit-(user|locale)|content-visibility|contain|will-change|perspective-origin|transform-origin|cursor|pointer-events|interactivity)/;
const TALL = /^((min-|max-)?(height|block-size)|grid-template-rows|grid-template|inset|top|bottom)/;
/** 이름, 시간, 번호는 글자가 바뀐다. 글자 폭에 맞춰진 칸이면 폭을 옮기지 않아야 줄이 안 바뀐다 */
const NEWS = '.name_text, .timestamp, .mesIDDisplay', WIDE = /^(min-)?(width|inline-size)$/;
function hugs(src) {
  if (!src.matches(NEWS) && !src.querySelector(NEWS)) return false;
  const p = src.parentElement, css = getComputedStyle(p);
  return src.getBoundingClientRect().width < p.clientWidth - (parseFloat(css.paddingLeft) || 0) - (parseFloat(css.paddingRight) || 0) - 2;
}
/** 본문을 품은 칸은 높이가 글 길이를 따라간 값이라 옮기지 않는다 */
function lookOf(css, holds, hug) {
  let out = '';
  for (const name of css) if (!SKIP.test(name) && !(holds && TALL.test(name)) && !(hug && WIDE.test(name))) out += `${name}:${css.getPropertyValue(name)};`;
  return out;
}
/** from: 본뜰 답변 칸, 돌려주는 text는 본문 자리 */
export function bubbleFrom(from, { name, avatar, no, time }) {
  const body = from.querySelector('.mes_text'), rules = []; let text = null, n = 0;
  const same = from.getAttribute('ch_name') === name;
  const copy = (src) => {
    const css = getComputedStyle(src); if (css.display === 'none') return null;
    const holds = src.contains(body), to = document.createElement(src.localName === 'img' ? 'img' : src.localName === 'svg' ? 'span' : 'div');
    to.style.cssText = lookOf(css, holds, !holds && hugs(src));
    if (src.matches('.mes_timer, .tokenCounterDisplay')) to.style.visibility = 'hidden';
    for (const part of ['::before', '::after']) {
      const p = getComputedStyle(src, part); if (p.content === 'none' || p.content === 'normal' || p.display === 'none') continue;
      to.classList.add(`waitingpet_b${++n}`); rules.push(`.waitingpet_b${n}${part}{${lookOf(p, holds && p.position !== 'absolute')}}`);
    }
    if (src === body) { text = to; return to; }
    if (src.localName === 'img') { to.src = same || !avatar ? src.currentSrc || src.src : avatar; to.alt = ''; return to; }
    if (src.matches('.name_text')) { to.textContent = name; return to; }
    if (src.matches('.mesIDDisplay')) { to.textContent = `#${no}`; return to; }
    if (src.matches('.timestamp')) { to.textContent = time; if (src.offsetHeight < parseFloat(css.fontSize) * 2.4) to.style.whiteSpace = 'nowrap'; return to; }
    for (const kid of src.childNodes) {
      if (kid.nodeType === 3) to.append(kid.data);
      else if (kid.nodeType === 1 && !kid.matches('.mes_reasoning_details, .waitingpet_den, script, style, iframe')) { const k = copy(kid); if (k) to.append(k); }
      // 본문 아래에 붙는 것(넘기기, 그림, 버튼 줄)은 답변이 온 뒤에 생긴다
      if (kid.nodeType === 1 && kid.contains(body)) break;
    }
    return to;
  };
  const root = copy(from); if (!root || !text) return null;
  const style = document.createElement('style'); style.textContent = rules.join('\n');
  root.prepend(style); root.setAttribute('aria-hidden', 'false'); root.style.maxWidth = '100%';
  return { root, text };
}
