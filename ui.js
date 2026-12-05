// 빌드용 폼 조각 (build.js, pages-*.js 에서 사용)
const f = (id, label, control, hint = '') =>
  `<div class="f"><label for="${id}">${label}</label>${control}${hint ? `<small class="fh">${hint}</small>` : ''}</div>`;
const money = (id, label, ph = '0', unit = '원', hint = '') =>
  f(id, label, `<div class="money"><input id="${id}" inputmode="numeric" data-money placeholder="${ph}" autocomplete="off"><span>${unit}</span></div>`, hint);
const numIn = (id, label, val, min, max, step = 1, hint = '') =>
  f(id, label, `<input id="${id}" type="number" inputmode="decimal" value="${val}" min="${min}" ${max !== undefined ? `max="${max}"` : ''} step="${step}">`, hint);
const dateIn = (id, label) => f(id, label, `<input id="${id}" type="date" required>`);
const chips = (target, items) =>
  `<div class="chips" aria-label="빠른 입력">${items.map(([l, v]) => `<button type="button" data-target="${target}" data-set="${v}">${l}</button>`).join('')}</div>`;

module.exports = { f, money, numIn, dateIn, chips };
