/* 창밖 날씨. 설정에서 켜고 도시를 고른 뒤에만 Open-Meteo에 묻는다. 보내는 것은 고른 도시의 좌표뿐이다. */
export const CITIES = {
  국내: { 서울: [37.57, 126.98], 인천: [37.46, 126.71], 수원: [37.26, 127.03], 의정부: [37.74, 127.03], 춘천: [37.88, 127.73], 강릉: [37.75, 128.88], 원주: [37.34, 127.92], 청주: [36.64, 127.49], 충주: [36.99, 127.93], 천안: [36.82, 127.11], 세종: [36.48, 127.29], 대전: [36.35, 127.38], 전주: [35.82, 127.15], 군산: [35.97, 126.74], 광주: [35.16, 126.85], 목포: [34.81, 126.39], 여수: [34.76, 127.66], 순천: [34.95, 127.49], 대구: [35.87, 128.6], 구미: [36.12, 128.34], 안동: [36.57, 128.73], 포항: [36.02, 129.34], 울산: [35.54, 129.31], 부산: [35.18, 129.08], 창원: [35.23, 128.68], 진주: [35.18, 128.11], 제주: [33.5, 126.53], 서귀포: [33.25, 126.56] },
  해외: { 도쿄: [35.68, 139.69], 오사카: [34.69, 135.5], 후쿠오카: [33.59, 130.4], 삿포로: [43.06, 141.35], 베이징: [39.9, 116.41], 상하이: [31.23, 121.47], 타이베이: [25.03, 121.57], 홍콩: [22.32, 114.17], 방콕: [13.76, 100.5], 하노이: [21.03, 105.85], 싱가포르: [1.35, 103.82], 시드니: [-33.87, 151.21], 런던: [51.51, -.13], 파리: [48.86, 2.35], 베를린: [52.52, 13.41], 토론토: [43.65, -79.38], 뉴욕: [40.71, -74.01], 로스앤젤레스: [34.05, -118.24] },
};
const spotOf = city => CITIES.국내[city] ?? CITIES.해외[city];
export const SKY = { clear: '맑음', cloud: '흐림', fog: '안개', rain: '비', snow: '눈', storm: '천둥번개' };

/** WMO 날씨 번호를 [종류, 세기 1~3]으로 */
export function kindOf(code) {
  if (code >= 95) return ['storm', 3];
  if (code >= 85 || (code >= 71 && code <= 77)) return ['snow', { 71: 1, 77: 1, 85: 1, 73: 2 }[code] ?? 3];
  if (code >= 51) return ['rain', code < 60 || code === 61 || code === 80 ? 1 : [65, 67, 82].includes(code) ? 3 : 2];
  if (code >= 45) return ['fog', 2];
  return code >= 3 ? ['cloud', 2] : ['clear', 1];
}

const FRESH = 20 * 6e4, STALE = 3 * 36e5, WAIT = 5 * 6e4;
let got = null, tried = 0, asking = '', job = null;
/** 지금 쓸 날씨. 없거나 너무 오래됐으면 null이고, 방은 계절 풍경으로 돌아간다. */
export const weather = city => (city && got?.city === city && Date.now() - got.at < STALE ? got : null);
/** 필요할 때만 새로 받는다. 끝나면 받았는지를 알려 준다. */
export function refresh(city, force = false) {
  const spot = spotOf(city), now = Date.now(); if (!spot) return Promise.resolve(false); if (asking === city) return job;
  if (!force && ((got?.city === city && now - got.at < FRESH) || now - tried < WAIT)) return Promise.resolve(false);
  asking = city; tried = now; return (job = ask(city, spot));
}
async function ask(city, spot) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${spot[0]}&longitude=${spot[1]}&current=temperature_2m,weather_code,wind_speed_10m&daily=sunrise,sunset&timezone=auto&forecast_days=1`, { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) return false;
    const j = await r.json(), [kind, much] = kindOf(j.current.weather_code), mins = s => +s.slice(11, 13) * 60 + +s.slice(14, 16);
    if (asking !== city) return false;
    got = { city, at: Date.now(), kind, much, temp: Math.round(j.current.temperature_2m) || 0, wind: j.current.wind_speed_10m, shift: j.utc_offset_seconds, rise: mins(j.daily.sunrise[0]), set: mins(j.daily.sunset[0]), south: spot[0] < 0 };
    tried = 0; return true;
  } catch { return false; } finally { clearTimeout(timer); if (asking === city) asking = ''; }
}
