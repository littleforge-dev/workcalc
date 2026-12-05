/* 워크계산 화면 로직. 계산식은 calc.js 에 있습니다. */
const $ = id => document.getElementById(id);
const num = id => ($(id) ? Number(($(id).value || '0').toString().replace(/,/g, '')) || 0 : 0);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- 결과 조각 ---------- */
const row = (label, value, cls) => `<tr class="${cls || ''}"><th>${label}</th><td>${value}</td></tr>`;
const table = rows => `<table class="rt">${rows.join('')}</table>`;
const hero = (label, value, sub, tone) => `<div class="hero-num ${tone || ''}"><span>${label}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
const note = t => `<p class="hint">${t}</p>`;
const COLORS = ['#2563eb', '#7c3aed', '#0ea5e9', '#14b8a6', '#f59e0b', '#ef4444'];
function stack(parts) {            // parts: [[라벨, 값]]
  const sum = parts.reduce((a, p) => a + p[1], 0) || 1;
  return `<div class="stack" role="img" aria-label="공제 항목 비율">${parts.map((p, i) =>
    `<i style="width:${(p[1] / sum * 100).toFixed(2)}%;background:${COLORS[i % COLORS.length]}"></i>`).join('')}</div>
    <ul class="legend">${parts.map((p, i) => `<li><span style="background:${COLORS[i % COLORS.length]}"></span>${p[0]} <b>${won(p[1])}</b></li>`).join('')}</ul>`;
}

/* ---------- 입력 편의 ---------- */
function bindMoney() {
  document.querySelectorAll('input[data-money]').forEach(el => el.addEventListener('input', () => {
    const v = el.value.replace(/[^\d]/g, '');
    el.value = v ? Number(v).toLocaleString('ko-KR') : '';
  }));
}
const fields = () => Array.from(document.querySelectorAll('#calc input, #calc select')).filter(e => e.id);
function collect() { const o = {}; fields().forEach(e => { if (e.value !== '') o[e.id] = e.value; }); return o; }
function restore(page) {
  let saved = {};
  const q = new URLSearchParams(location.search);
  if ([...q.keys()].length) q.forEach((v, k) => { saved[k] = v; });
  else { try { saved = JSON.parse(localStorage.getItem('wc:' + page) || '{}'); } catch (e) { saved = {}; } }
  let any = false;
  fields().forEach(e => { if (saved[e.id] !== undefined) { e.value = saved[e.id]; any = true; } });
  return any;
}
function persist(page) {
  const o = collect();
  try { localStorage.setItem('wc:' + page, JSON.stringify(o)); } catch (e) {}
  try { history.replaceState(null, '', '?' + new URLSearchParams(o).toString()); } catch (e) {}
}

/* ---------- 페이지별 렌더 (HTML 문자열 또는 null) ---------- */
const warn = t => `<p class="warn">${t}</p>`;
const R = {
  salary() {
    let monthly = num('monthly');
    if (!monthly) return null;
    const annual = $('unit').value === 'year' ? monthly : monthly * 12;
    if ($('unit').value === 'year') monthly = monthly / 12;
    const r = netPay({ monthly, meal: Math.min(num('meal'), RATES.mealFree), dependents: Math.max(1, num('dep')) });
    const wage = Math.round(monthly / 209);
    const near = Math.round(annual / 1e6) * 100;
    const link = near >= 2000 && near <= 10000 ? `<a class="more" href="salary-${near}.html">연봉 ${near.toLocaleString()}만원 상세 보기 →</a>` : '';
    return hero('월 실수령액', won(r.net), `연 ${won(r.net * 12)} · 공제율 ${(r.total / monthly * 100).toFixed(1)}%`)
      + stack([['국민연금', r.pension], ['건강보험', r.health], ['장기요양', r.care], ['고용보험', r.emp], ['소득세', r.incomeTax], ['지방소득세', r.localTax]])
      + table([row('월 급여(세전)', won(monthly)), row('공제 합계', '-' + won(r.total), 'sum'), row('월 실수령액', won(r.net), 'sum'), row('시급 환산(월 209시간)', won(wage))])
      + link;
  },
  severance() {
    if (!$('start').value || !$('end').value || !num('last3')) return null;
    const r = severance({ start: $('start').value, end: $('end').value, last3: num('last3'), bonus: num('bonus'), leave: num('leave') });
    if (r.days <= 0) return warn('퇴사일이 입사일보다 빠릅니다.');
    const y = Math.floor(r.days / 365), d = r.days - y * 365;
    return hero('예상 퇴직금(세전)', r.pay ? won(r.pay) : '해당 없음', `재직 ${y}년 ${d}일`, r.pay ? '' : 'mute')
      + table([row('재직일수', r.days.toLocaleString() + '일'), row('최근 3개월 일수', r.d3 + '일'), row('1일 평균임금', won(r.avgDaily), 'sum')])
      + (r.pay ? note('퇴직소득세는 별도로 원천징수됩니다. 퇴직연금(IRP)으로 받으면 과세가 이연돼요.') : warn('재직기간이 1년(365일) 미만이면 법정 퇴직금 대상이 아닙니다.'));
  },
  leave() {
    if (!$('start').value || !$('base').value) return null;
    const r = annualLeave($('start').value, $('base').value);
    if (!r) return warn('기준일이 입사일보다 빠릅니다.');
    return hero('발생 연차', r.days + '일', `근속 ${r.years}년 ${r.months % 12}개월`)
      + table([row('산정 기준', r.note)])
      + note('출근율 80% 이상(1년 미만은 개근)을 가정한 입사일 기준 계산입니다. 회사가 회계연도 기준이면 달라질 수 있어요.');
  },
  weekly() {
    const wage = num('wage'), hours = num('hours');
    if (!wage || !hours) return null;
    const r = weeklyHoliday(wage, hours);
    if (!r.eligible) return warn('주 15시간 미만 근로자는 주휴수당 대상이 아닙니다.');
    const ok = wage >= RATES.minWage;
    return hero('주휴수당', won(r.weekly), '매주', '')
      + table([row('주휴시간', r.holH.toFixed(1) + '시간'), row('월 환산 근로시간', r.monthH.toFixed(1) + '시간'),
        row('월급 환산(주휴 포함)', won(r.monthly), 'sum'), row(RATES.year + '년 최저시급(' + won(RATES.minWage) + ')', ok ? '이상' : '<span class="warn">미달</span>')])
      + note('소정근로일을 개근한 경우 기준입니다.');
  },
  yearend() {
    const s = num('salary');
    if (!s) return null;
    const o = {
      salary: s, paid: num('paid'), deps: num('deps'), kids: num('kids'), credit: num('credit'), debit: num('debit'), market: num('market'),
      transit: num('transit'), medSelf: num('medSelf'), medOther: num('medOther'), edu: num('edu'), ins: num('ins'), ps: num('ps'), irp: num('irp'), rent: num('rent')
    };
    const r = yearEnd(o), refund = r.diff >= 0;
    const tips = [];
    if (r.pen.room > 0) tips.push(`연금저축·IRP를 ${won(r.pen.room)} 더 넣으면 세액공제가 최대 ${won(Math.min(r.pen.roomCredit, r.decided * 1.1))} 늘 수 있어요(낸 세금 한도 안에서).`);
    if (!r.card.reached) tips.push(`카드 사용액이 문턱까지 ${won(r.card.shortfall)} 남았어요. 문턱 전까지는 공제가 없습니다.`);
    else if (!r.card.limitHit) tips.push('카드 문턱을 넘었어요. 이제부터 쓰는 돈은 체크카드·현금영수증이 공제율이 2배라 유리해요.');
    if (!o.rent && s <= 80e6) tips.push('월세로 살고 있다면 월세 세액공제(총급여 8천만 원 이하, 요건 충족 시)를 확인하세요.');
    if (!o.paid) tips.unshift('"기납부 세액 추정" 버튼을 누르거나 급여명세서의 소득세×12를 넣으면 환급액이 나와요.');
    return hero(refund ? '예상 환급액' : '예상 추가 납부액', won(Math.abs(r.diff)), `지방소득세 포함 약 ${won(Math.abs(r.diff) * 1.1)}`, refund ? 'good' : 'bad')
      + table([row('과세표준', won(r.base)), row('산출세액', won(r.calc)), row('근로소득세액공제', '-' + won(r.earned)), row('자녀세액공제', '-' + won(r.child)),
        row('연금계좌 세액공제', '-' + won(r.penCredit)), row(r.usedStandard ? '표준세액공제' : '특별세액공제(보험·의료·교육)', '-' + won(r.specialUsed)),
        row('월세 세액공제', '-' + won(r.rent)), row('카드 소득공제(과세표준에 반영)', won(r.card.ded)),
        row('결정세액', won(r.decided), 'sum'), row('이미 낸 소득세', won(o.paid), 'sum')])
      + (tips.length ? `<h3 class="tip-h">12월에 해볼 만한 것</h3><ul class="tips">${tips.map(t => `<li>${t}</li>`).join('')}</ul>` : '')
      + note('인적공제는 부양가족이 요건을 충족한다고 가정한 추정치입니다. 정확한 금액은 홈택스 간소화 서비스로 확인하세요.');
  },
  card() {
    const salary = num('salary');
    if (!salary) return null;
    const o = { salary, credit: num('credit'), debit: num('debit'), market: num('market'), transit: num('transit') };
    const r = cardDeduction(o);
    const k = marginalRate(baseTaxable(salary, 1)) * 1.1;
    const more = cardDeduction({ ...o, debit: o.debit + 1e6 });
    const pct = Math.min(r.total / r.threshold * 100, 100);
    const msg = !r.reached
      ? `문턱(총급여의 25%)까지 <b>${won(r.shortfall)}</b> 남았어요. 이 구간은 공제가 없습니다.`
      : r.limitHit ? '공제 한도에 도달했어요. 카드를 더 써도 공제는 늘지 않아요(전통시장·대중교통 추가 한도 제외).'
        : `문턱을 넘었어요. 체크카드·현금영수증으로 100만 원 더 쓰면 공제가 약 ${won(more.ded - r.ded)}, 세금은 약 <b>${won((more.ded - r.ded) * k)}</b> 줄어요.`;
    return hero('카드 소득공제', won(r.ded), `예상 절세 약 ${won(r.ded * k)} (지방세 포함)`)
      + `<div class="gauge"><div class="gauge-top"><span>문턱 도달률</span><b>${pct.toFixed(0)}%</b></div><div class="bar"><i style="width:${pct}%"></i></div></div>`
      + table([row('총 사용액', won(r.total)), row('문턱(총급여 25%)', won(r.threshold)), row('기본 공제 한도', won(r.baseLimit))])
      + `<p class="callout">${msg}</p>`;
  },
  pension() {
    const salary = num('salary');
    if (!salary) return null;
    const r = pensionCredit({ salary, ps: num('ps'), irp: num('irp') });
    const pct = r.eligible / 9e6 * 100;
    return hero('세액공제', won(r.credit), `공제율 ${(r.rate * 100).toFixed(1)}% (지방세 포함)`)
      + `<div class="gauge"><div class="gauge-top"><span>900만 원 한도 사용</span><b>${pct.toFixed(0)}%</b></div><div class="bar"><i style="width:${pct}%"></i></div></div>`
      + table([row('공제 대상 납입액', won(r.eligible)), row('남은 한도', won(r.room)), row('남은 한도를 채우면 추가 공제', won(r.roomCredit), 'sum')])
      + note((r.room > 0 ? '12월 말까지 입금해야 올해 공제에 들어갑니다. ' : '') + '세액공제는 낸 세금 한도 안에서만 돌려받아요.');
  }
};

/* ---------- 연결 ---------- */
let EMPTY_HTML = '';
function showResult(html, scroll) {
  const box = $('result');
  if (!html) { box.innerHTML = EMPTY_HTML; return; }
  box.innerHTML = html + `<div class="share"><button type="button" id="copyLink">결과 링크 복사</button>${navigator.share ? '<button type="button" id="shareBtn">공유</button>' : ''}</div>`;
  box.hidden = false;
  const copy = $('copyLink');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); copy.textContent = '복사됐어요'; } catch (e) { copy.textContent = '주소창의 링크를 복사하세요'; }
    setTimeout(() => { copy.textContent = '결과 링크 복사'; }, 1800);
  });
  if ($('shareBtn')) $('shareBtn').addEventListener('click', () => navigator.share({ title: document.title, url: location.href }).catch(() => {}));
  if (scroll && window.matchMedia('(max-width: 899px)').matches) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initCalc(page) {
  const form = $('calc');
  if (!form || !R[page]) return;
  EMPTY_HTML = $('result').innerHTML;
  bindMoney();
  if (page === 'weekly' && !$('wage').value) $('wage').value = RATES.minWage.toLocaleString('ko-KR');
  if (restore(page)) document.querySelectorAll('input[data-money]').forEach(el => el.dispatchEvent(new Event('input')));
  const run = scroll => { const html = R[page](); showResult(html, scroll && html); if (html) persist(page); };
  let t;
  form.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => run(false), 250); });
  form.addEventListener('change', () => run(false));
  form.addEventListener('submit', e => { e.preventDefault(); run(true); });
  document.querySelectorAll('.chips button[data-set]').forEach(b => b.addEventListener('click', () => {
    const el = $(b.dataset.target);
    el.value = b.dataset.set; el.dispatchEvent(new Event('input', { bubbles: true }));
  }));
  const est = $('estPaid');
  if (est) est.addEventListener('click', () => {
    const s = num('salary');
    if (!s) return alert('총급여를 먼저 입력하세요.');
    $('paid').value = Math.round(estimatePaidTax(s, 1 + num('deps'))).toLocaleString('ko-KR');
    $('paid').dispatchEvent(new Event('input', { bubbles: true }));
  });
  run(false);
}

function initChecklist() {
  const boxes = Array.from(document.querySelectorAll('input[data-k]'));
  if (!boxes.length) return;
  const KEY = 'wc-checklist-2026';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { saved = {}; }
  const refresh = () => {
    const n = boxes.filter(b => b.checked).length;
    $('clCount').textContent = `${n} / ${boxes.length} 완료`;
    $('clBar').style.width = (n / boxes.length * 100) + '%';
  };
  boxes.forEach(b => {
    b.checked = !!saved[b.dataset.k];
    b.addEventListener('change', () => {
      saved[b.dataset.k] = b.checked;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
      refresh();
    });
  });
  $('clReset').addEventListener('click', () => {
    boxes.forEach(b => { b.checked = false; });
    saved = {};
    try { localStorage.removeItem(KEY); } catch (e) {}
    refresh();
  });
  refresh();
}

document.addEventListener('DOMContentLoaded', () => { const p = document.body.dataset.page; initCalc(p); initChecklist(); });
