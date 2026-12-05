/* 워크계산 계산 로직. 요율은 매년 공식 고시 값으로 확인하세요. */
const RATES = {
  year: 2026,
  minWage: 10320,       // 시간당 최저임금
  pension: 0.0475,      // 국민연금 근로자 부담
  pensionMax: 6370000,  // 기준소득월액 상한(대략값)
  pensionMin: 400000,   // 기준소득월액 하한(대략값)
  health: 0.03595,      // 건강보험 근로자 부담
  longTerm: 0.1314,     // 장기요양: 건강보험료 대비
  employment: 0.009,    // 고용보험 근로자 부담
  mealFree: 200000      // 비과세 식대 한도
};

const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
const $ = id => document.getElementById(id);
const num = id => Number(($(id).value || '0').toString().replace(/,/g, '')) || 0;
const floor10 = n => Math.floor(n / 10) * 10;

/* ---------- 실수령액 ---------- */
function earnedIncomeDeduction(g) {
  if (g <= 5e6) return g * 0.7;
  if (g <= 15e6) return 3.5e6 + (g - 5e6) * 0.4;
  if (g <= 45e6) return 7.5e6 + (g - 15e6) * 0.15;
  if (g <= 100e6) return 12e6 + (g - 45e6) * 0.05;
  return Math.min(14.75e6 + (g - 100e6) * 0.02, 20e6);
}
function incomeTaxBase(t) {
  const br = [[14e6, .06, 0], [50e6, .15, 1.26e6], [88e6, .24, 5.76e6], [150e6, .35, 15.44e6],
    [300e6, .38, 19.94e6], [500e6, .40, 25.94e6], [1e9, .42, 35.94e6], [Infinity, .45, 65.94e6]];
  for (const [lim, r, d] of br) if (t <= lim) return t * r - d;
}
function taxCreditLimit(g) {
  if (g <= 33e6) return 740000;
  if (g <= 70e6) return Math.max(660000, 740000 - (g - 33e6) * 0.008);
  return Math.max(500000, 660000 - (g - 70e6) * 0.5);
}
function netPay({ monthly, meal, dependents }) {
  const taxableM = Math.max(monthly - meal, 0);
  const pBase = Math.min(Math.max(taxableM, RATES.pensionMin), RATES.pensionMax);
  const pension = floor10(taxableM > 0 ? pBase * RATES.pension : 0);
  const health = floor10(taxableM * RATES.health);
  const care = floor10(health * RATES.longTerm);
  const emp = floor10(taxableM * RATES.employment);
  const g = taxableM * 12;
  const taxBase = Math.max(g - earnedIncomeDeduction(g) - 1.5e6 * dependents - pension * 12, 0);
  let tax = incomeTaxBase(taxBase) || 0;
  const credit = Math.min(tax <= 1.3e6 ? tax * 0.55 : 715000 + (tax - 1.3e6) * 0.3, taxCreditLimit(g));
  tax = Math.max(tax - credit - 130000, 0);
  const incomeTax = floor10(tax / 12);
  const localTax = floor10(incomeTax * 0.1);
  const total = pension + health + care + emp + incomeTax + localTax;
  return { pension, health, care, emp, incomeTax, localTax, total, net: monthly - total };
}

/* ---------- 퇴직금 ---------- */
function severance({ start, end, last3, bonus, leave }) {
  const s = new Date(start), e = new Date(end);
  const days = Math.round((e - s) / 864e5) + 1;
  const from = new Date(e); from.setMonth(from.getMonth() - 3); from.setDate(from.getDate() + 1);
  const d3 = Math.round((e - from) / 864e5) + 1;
  const wage3 = last3 + bonus * 3 / 12 + leave * 3 / 12;
  const avgDaily = wage3 / d3;
  return { days, d3, avgDaily, pay: days >= 365 ? avgDaily * 30 * days / 365 : 0 };
}

/* ---------- 연차 ---------- */
function annualLeave(start, base) {
  const s = new Date(start), b = new Date(base);
  let months = (b.getFullYear() - s.getFullYear()) * 12 + b.getMonth() - s.getMonth();
  if (b.getDate() < s.getDate()) months--;
  if (months < 0) return null;
  const years = Math.floor(months / 12);
  if (years < 1) return { months, years, days: Math.min(months, 11), note: '1년 미만: 개근한 달마다 1일(최대 11일)' };
  return { months, years, days: Math.min(15 + Math.floor((years - 1) / 2), 25), note: '1년 이상: 15일 + 근속 3년부터 2년마다 1일 추가(최대 25일)' };
}

/* ---------- 주휴수당 ---------- */
function weeklyHoliday(wage, hours) {
  if (hours < 15) return { eligible: false };
  const holH = Math.min(hours, 40) / 40 * 8;
  const monthH = (hours + holH) * 365 / 7 / 12;
  return { eligible: true, holH, weekly: wage * holH, monthH, monthly: wage * monthH };
}

/* ---------- 연말정산 (2026년 귀속 추정) ---------- */
const BRACKETS = [[14e6, .06], [50e6, .15], [88e6, .24], [150e6, .35], [300e6, .38], [500e6, .40], [1e9, .42], [Infinity, .45]];
function marginalRate(t) { for (const [lim, r] of BRACKETS) if (t <= lim) return r; }
function insuranceDeduction(salary) {
  const m = netPay({ monthly: salary / 12, meal: 0, dependents: 1 });
  return (m.pension + m.health + m.care + m.emp) * 12;
}
function baseTaxable(salary, persons) {
  return Math.max(salary - earnedIncomeDeduction(salary) - 1.5e6 * persons - insuranceDeduction(salary), 0);
}
function estimatePaidTax(salary, persons) {
  return netPay({ monthly: salary / 12, meal: 0, dependents: persons }).incomeTax * 12;
}

// 카드 소득공제: 총급여 25% 초과분, 신용 15% / 체크·현금 30% / 전통시장·대중교통 40%
function cardDeduction({ salary, credit, debit, market, transit }) {
  const threshold = salary * 0.25;
  let rem = threshold;
  const take = x => { const t = Math.min(x, rem); rem -= t; return x - t; };   // 문턱은 신용→체크→시장→교통 순으로 소진
  const c = take(credit), d = take(debit), m = take(market), t = take(transit);
  const total = credit + debit + market + transit;
  const baseLimit = salary <= 70e6 ? 3e6 : salary <= 120e6 ? 2.5e6 : 2e6;
  const mDed = m * 0.4, tDed = t * 0.4;
  const all = c * 0.15 + d * 0.30 + mDed + tDed;
  const extraCap = Math.min(mDed, 1e6) + Math.min(tDed, 1e6);
  const ded = Math.min(all, baseLimit) + Math.min(Math.max(all - baseLimit, 0), extraCap);
  return { threshold, total, reached: total > threshold, shortfall: Math.max(threshold - total, 0), ded, baseLimit, limitHit: all > baseLimit };
}

// 연금저축·IRP 세액공제: 연금저축 600만, 합산 900만, 5,500만 이하 16.5% / 초과 13.2% (지방세 포함)
function pensionCredit({ salary, ps, irp }) {
  const p = Math.min(ps, 6e6);
  const eligible = Math.min(p + irp, 9e6);
  const rate = salary <= 55e6 ? 0.165 : 0.132;
  const room = 9e6 - eligible;
  return { eligible, rate, credit: eligible * rate, room, roomCredit: room * rate };
}

function yearEnd(o) {
  const g = o.salary, persons = 1 + o.deps;
  const card = cardDeduction(o);
  const base = Math.max(g - earnedIncomeDeduction(g) - 1.5e6 * persons - insuranceDeduction(g) - card.ded, 0);
  const calc = incomeTaxBase(base) || 0;
  const earned = Math.min(calc <= 1.3e6 ? calc * 0.55 : 715000 + (calc - 1.3e6) * 0.3, taxCreditLimit(g));
  const child = o.kids <= 0 ? 0 : o.kids === 1 ? 250000 : o.kids === 2 ? 550000 : 950000 + 400000 * (o.kids - 3);
  const pen = pensionCredit({ salary: g, ps: o.ps, irp: o.irp });
  const penCredit = pen.eligible * (g <= 55e6 ? 0.15 : 0.12);          // 소득세분(지방세 제외)
  const insCredit = Math.min(o.ins, 1e6) * 0.12;
  // 의료비: 총급여 3% 초과분 15%, 그 외 부양가족분은 700만 원 한도(문턱은 한도 대상에서 먼저 차감)
  let rest = g * 0.03, lim = o.medOther, unl = o.medSelf;
  const used = Math.min(lim, rest); lim -= used; rest -= used; unl = Math.max(unl - rest, 0);
  const medCredit = (Math.min(lim, 7e6) + unl) * 0.15;
  const eduCredit = o.edu * 0.15;
  const special = insCredit + medCredit + eduCredit;
  const specialUsed = Math.max(special, 130000);                        // 특별세액공제 vs 표준세액공제 13만 원
  const rent = g <= 80e6 ? Math.min(o.rent, 1e7) * (g <= 55e6 ? 0.17 : 0.15) : 0;
  const credits = earned + child + penCredit + specialUsed + rent;
  const decided = Math.max(calc - credits, 0);
  return { card, base, calc, earned, child, penCredit, pen, special, specialUsed, usedStandard: special < 130000, rent, credits, decided, diff: o.paid - decided };
}

/* ---------- 화면 연결 ---------- */
function row(label, value, cls) { return `<tr class="${cls || ''}"><th>${label}</th><td>${value}</td></tr>`; }
function out(html) { $('result').innerHTML = html; $('result').hidden = false; }

function bindCommas(ids) {
  ids.forEach(id => $(id).addEventListener('input', e => {
    const v = e.target.value.replace(/[^\d]/g, '');
    e.target.value = v ? Number(v).toLocaleString('ko-KR') : '';
  }));
}

function init(page) {
  const form = $('calc');
  if (page === 'salary') {
    bindCommas(['monthly']);
    form.addEventListener('submit', e => {
      e.preventDefault();
      let monthly = num('monthly');
      if ($('unit').value === 'year') monthly = monthly / 12;
      const r = netPay({ monthly, meal: Math.min(num('meal'), RATES.mealFree), dependents: Math.max(1, num('dep')) });
      out(`<div class="big">월 실수령액 <b>${won(r.net)}</b></div><table>
        ${row('월 급여(세전)', won(monthly))}${row('국민연금', '-' + won(r.pension))}${row('건강보험', '-' + won(r.health))}
        ${row('장기요양', '-' + won(r.care))}${row('고용보험', '-' + won(r.emp))}${row('소득세', '-' + won(r.incomeTax))}
        ${row('지방소득세', '-' + won(r.localTax))}${row('공제 합계', '-' + won(r.total), 'sum')}${row('연 실수령액(×12)', won(r.net * 12))}</table>`);
    });
  }
  if (page === 'severance') {
    bindCommas(['last3', 'bonus', 'leave']);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!$('start').value || !$('end').value) return;
      const r = severance({ start: $('start').value, end: $('end').value, last3: num('last3'), bonus: num('bonus'), leave: num('leave') });
      if (r.days <= 0) return out('<p class="warn">퇴사일이 입사일보다 빠릅니다.</p>');
      out(`<div class="big">예상 퇴직금 <b>${r.pay ? won(r.pay) : '해당 없음'}</b></div><table>
        ${row('재직일수', r.days.toLocaleString() + '일')}${row('최근 3개월 일수', r.d3 + '일')}${row('1일 평균임금', won(r.avgDaily))}</table>
        ${r.pay ? '' : '<p class="warn">재직기간이 1년(365일) 미만이면 법정 퇴직금 대상이 아닙니다.</p>'}`);
    });
  }
  if (page === 'leave') {
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!$('start').value || !$('base').value) return;
      const r = annualLeave($('start').value, $('base').value);
      if (!r) return out('<p class="warn">기준일이 입사일보다 빠릅니다.</p>');
      out(`<div class="big">발생 연차 <b>${r.days}일</b></div><table>
        ${row('근속', `${r.years}년 ${r.months % 12}개월`)}${row('산정 기준', r.note)}</table>
        <p class="hint">출근율 80% 이상(1년 미만은 개근)을 가정한 입사일 기준 계산입니다. 회사가 회계연도 기준이면 달라질 수 있어요.</p>`);
    });
  }
  if (page === 'weekly') {
    bindCommas(['wage']);
    $('wage').value = RATES.minWage.toLocaleString('ko-KR');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const wage = num('wage'), hours = num('hours');
      const r = weeklyHoliday(wage, hours);
      if (!r.eligible) return out('<p class="warn">주 15시간 미만 근로자는 주휴수당 대상이 아닙니다.</p>');
      out(`<div class="big">주휴수당 <b>${won(r.weekly)}</b> / 주</div><table>
        ${row('주휴시간', r.holH.toFixed(1) + '시간')}${row('월 환산 근로시간', r.monthH.toFixed(1) + '시간')}
        ${row('월급 환산(주휴 포함)', won(r.monthly), 'sum')}
        ${row(RATES.year + '년 최저시급 대비', wage >= RATES.minWage ? '이상' : '<span class="warn">미달</span>')}</table>
        <p class="hint">소정근로일을 개근한 경우 기준입니다.</p>`);
    });
  }
}
function initSeason(page) {
  const form = $('calc');
  const MONEY = ['salary', 'paid', 'credit', 'debit', 'market', 'transit', 'medSelf', 'medOther', 'edu', 'ins', 'ps', 'irp', 'rent'];
  const have = MONEY.filter(id => $(id));
  if (have.length) bindCommas(have);
  const val = id => ($(id) ? num(id) : 0);
  const inputs = () => ({
    salary: val('salary'), paid: val('paid'), deps: val('deps'), kids: val('kids'),
    credit: val('credit'), debit: val('debit'), market: val('market'), transit: val('transit'),
    medSelf: val('medSelf'), medOther: val('medOther'), edu: val('edu'), ins: val('ins'),
    ps: val('ps'), irp: val('irp'), rent: val('rent')
  });
  const rate = s => marginalRate(baseTaxable(s, 1)) * 1.1;      // 한계세율 + 지방소득세 10%

  if (page === 'yearend') {
    $('estPaid').addEventListener('click', () => {
      const s = num('salary');
      if (!s) return alert('총급여를 먼저 입력하세요.');
      $('paid').value = Math.round(estimatePaidTax(s, 1 + num('deps'))).toLocaleString('ko-KR');
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const o = inputs();
      if (!o.salary) return out('<p class="warn">연 총급여를 입력하세요.</p>');
      const r = yearEnd(o);
      const refund = r.diff >= 0;
      const withLocal = Math.abs(r.diff) * 1.1;
      const tips = [];
      if (r.pen.room > 0) tips.push(`연금저축·IRP를 ${won(r.pen.room)} 더 넣으면 세액공제가 최대 ${won(Math.min(r.pen.roomCredit, r.decided * 1.1))} 늘 수 있어요(낸 세금 한도 안에서).`);
      if (!r.card.reached) tips.push(`카드 사용액이 문턱까지 ${won(r.card.shortfall)} 남았어요. 문턱 전까지는 공제가 없습니다.`);
      else if (!r.card.limitHit) tips.push('카드 문턱을 넘었어요. 이제부터 쓰는 돈은 체크카드·현금영수증이 공제율이 2배라 유리해요.');
      if (!o.rent && o.salary <= 80e6) tips.push('월세로 살고 있다면 월세 세액공제(총급여 8천만 원 이하, 요건 충족 시)를 확인하세요.');
      out(`<div class="big">${refund ? '예상 환급액' : '예상 추가 납부액'} <b class="${refund ? '' : 'warn'}">${won(Math.abs(r.diff))}</b>
        <small class="hint">지방소득세 포함 약 ${won(withLocal)}</small></div><table>
        ${row('과세표준', won(r.base))}${row('산출세액', won(r.calc))}
        ${row('근로소득세액공제', '-' + won(r.earned))}${row('자녀세액공제', '-' + won(r.child))}
        ${row('연금계좌 세액공제', '-' + won(r.penCredit))}
        ${row(r.usedStandard ? '표준세액공제' : '특별세액공제(보험·의료·교육)', '-' + won(r.specialUsed))}
        ${row('월세 세액공제', '-' + won(r.rent))}${row('카드 소득공제(과세표준에 반영)', won(r.card.ded))}
        ${row('결정세액', won(r.decided), 'sum')}${row('이미 낸 소득세', won(o.paid))}
        ${row(refund ? '환급' : '추가 납부', won(Math.abs(r.diff)), 'sum')}</table>
        ${tips.length ? '<h3 class="tip-h">12월에 해볼 만한 것</h3><ul class="tips">' + tips.map(t => `<li>${t}</li>`).join('') + '</ul>' : ''}
        <p class="hint">인적공제는 부양가족이 요건을 충족한다고 가정한 추정치입니다. 정확한 금액은 홈택스 간소화 서비스로 확인하세요.</p>`);
    });
  }

  if (page === 'card') {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const o = inputs();
      if (!o.salary) return out('<p class="warn">연 총급여를 입력하세요.</p>');
      const r = cardDeduction(o), k = rate(o.salary);
      const more = cardDeduction({ ...o, debit: o.debit + 1e6 });
      const msg = !r.reached
        ? `문턱(총급여의 25%)까지 <b>${won(r.shortfall)}</b> 남았어요. 이 구간은 공제가 없습니다.`
        : r.limitHit
          ? '공제 한도에 도달했어요. 카드를 더 써도 공제는 늘지 않아요(전통시장·대중교통 추가 한도 제외).'
          : `문턱을 넘었어요. 체크카드·현금영수증으로 100만 원 더 쓰면 공제가 약 ${won(more.ded - r.ded)}, 세금은 약 <b>${won((more.ded - r.ded) * k)}</b> 줄어요.`;
      out(`<div class="big">카드 소득공제 <b>${won(r.ded)}</b></div><table>
        ${row('총 사용액', won(r.total))}${row('문턱(총급여 25%)', won(r.threshold))}
        ${row('기본 공제 한도', won(r.baseLimit))}${row('예상 절세액(지방세 포함)', won(r.ded * k), 'sum')}</table>
        <p class="hint">${msg}</p>`);
    });
  }

  if (page === 'pension') {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const o = inputs();
      if (!o.salary) return out('<p class="warn">연 총급여를 입력하세요.</p>');
      const r = pensionCredit(o);
      out(`<div class="big">세액공제 <b>${won(r.credit)}</b></div><table>
        ${row('공제 대상 납입액', won(r.eligible))}${row('공제율(지방세 포함)', (r.rate * 100).toFixed(1) + '%')}
        ${row('남은 한도(900만 원 기준)', won(r.room))}${row('남은 한도를 채우면 추가 공제', won(r.roomCredit), 'sum')}</table>
        <p class="hint">${r.room > 0 ? '12월 말까지 입금해야 올해 공제에 들어갑니다. ' : ''}세액공제는 낸 세금 한도 안에서만 돌려받아요.</p>`);
    });
  }

  if (page === 'checklist') {
    const KEY = 'wc-checklist-2026';
    const boxes = Array.from(document.querySelectorAll('input[data-k]'));
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { saved = {}; }
    const refresh = () => {
      const n = boxes.filter(b => b.checked).length;
      $('clCount').textContent = `${n} / ${boxes.length} 완료`;
      $('clBar').style.width = (boxes.length ? n / boxes.length * 100 : 0) + '%';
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
}
document.addEventListener('DOMContentLoaded', () => { const p = document.body.dataset.page; init(p); initSeason(p); });
