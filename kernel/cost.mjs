// cost.mjs — what checking a claim made this way costs the person who checks it. Pure and total: no clock, no I/O.
// Every input is a sourced figure (data/prices.lock.json, data/facts.json) or a time the records measured; nothing is
// typed in here. The brochure on the page prints what this works out. Our own price appears nowhere: these are the
// buyer's costs.

const num = (x) => typeof x === 'number' && Number.isFinite(x);
const pence = (x) => Math.round(x * 100) / 100;

// rates(lock) → the three figures the brochure uses, or { ok:false, why } naming what is missing
export function rates(lock) {
  const by = Object.fromEntries((lock && Array.isArray(lock.entries) ? lock.entries : []).map((e) => [e && e.id, e]));
  const wage = by['uk-national-living-wage'], median = by['ons-ashe-2025-median-hourly'], read = by['brysbaert-2019-reading-rate'];
  const wrong = [];
  if (!wage || !num(wage.value) || wage.value <= 0) wrong.push('the National Living Wage');
  if (!median || !num(median.value) || median.value <= 0) wrong.push('the ONS median hourly pay');
  if (!read || !num(read.wpm) || read.wpm <= 0) wrong.push('the reading rate');
  return wrong.length ? { ok: false, why: 'the price lock lacks ' + wrong.join(', ') } : { ok: true, wage: wage.value, median: median.value, wpm: read.wpm };
}

// checking(words, r) → reading the claims, priced at the floor (the National Living Wage) and at the median
export function checking(words, r) {
  if (!num(words) || words < 0 || !r || r.ok !== true) return null;
  const minutes = words / r.wpm;
  return { words, minutes: Math.round(minutes * 10) / 10, atFloor: pence((minutes / 60) * r.wage), atMedian: pence((minutes / 60) * r.median) };
}

// gpu(seconds, quotaHours) → each measured job in minutes, their total in hours, and whether they fit a free quota
export function gpu(seconds, quotaHours) {
  if (!seconds || typeof seconds !== 'object' || !num(quotaHours) || quotaHours <= 0) return null;
  const jobs = Object.entries(seconds).filter(([, s]) => num(s) && s >= 0);
  const total = jobs.reduce((t, [, s]) => t + s, 0) / 3600;
  return { minutes: Object.fromEntries(jobs.map(([k, s]) => [k, Math.round(s / 60)])), hours: Math.round(total * 100) / 100, quotaHours, fits: total <= quotaHours };
}
