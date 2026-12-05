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
document.addEventListener('DOMContentLoaded', () => init(document.body.dataset.page));
