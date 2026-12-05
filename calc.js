/* 워크계산 계산 로직 (브라우저와 build.js 공용). 요율은 매년 공식 고시 값으로 확인하세요. */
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
const man = n => (Math.round(n / 1e4)).toLocaleString('ko-KR') + '만원';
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

/* 연봉 → 월 실수령 (비과세 식대 20만 원, 본인만 공제 기준) — 연봉별 페이지에서 사용 */
function salaryBreakdown(annual) {
  const monthly = annual / 12;
  return { monthly, ...netPay({ monthly, meal: RATES.mealFree, dependents: 1 }) };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { RATES, won, man, floor10, netPay, severance, annualLeave, weeklyHoliday, cardDeduction, pensionCredit, yearEnd, salaryBreakdown, estimatePaidTax, baseTaxable, marginalRate, incomeTaxBase };
}
