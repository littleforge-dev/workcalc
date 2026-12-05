// 사용법: node build.js  →  dist/ 폴더에 배포용 사이트 생성
const fs = require('fs'), path = require('path');
const calc = require('./calc.js');

/* ===== 배포 후 바꿀 값 ===== */
const SITE_URL = 'https://littleforge-dev.github.io/workcalc';   // 도메인 확정 후 수정
const ADSENSE_CLIENT = '';        // 예: 'ca-pub-0000000000000000' (승인 후 입력)
const GA_TAG = 'GTM-NS6XK5RF';    // Google 애널리틱스(Google 태그) ID
const GOATCOUNTER = '';           // goatcounter.com 가입 후 코드 입력(예: 'workcalc') → 방문 통계 활성화
const GOOGLE_VERIFY = '';         // 서치콘솔 'HTML 태그' 방식: content="..." 안의 값만 입력
const SITE = '워크계산';
// 제휴 링크: 쿠팡파트너스 등에서 발급받은 주소를 페이지별로 넣으세요. 비어 있으면 박스가 숨겨집니다.
const AFFIL_URL = { salary: '', severance: '', leave: '', weekly: '', yearend: '', card: '', pension: '', checklist: '' };
/* ========================= */

const pages = [...require('./pages-yearend.js'), ...require('./pages-base.js')];
const TODAY = new Date().toISOString().slice(0, 10);

const ICONS = {
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  piggy: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5Z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/><path d="M16 11h.01"/>',
  check: '<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>',
  table: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  calc: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><path d="M16 14h.01M12 14h.01M8 14h.01M16 18h.01M12 18h.01M8 18h.01M12 10h.01M8 10h.01M16 10h.01"/>'
};
const icon = (n, size = 22) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.calc}</svg>`;
const FAVICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#2563eb"/><rect x="16" y="12" width="32" height="40" rx="5" fill="#fff"/><rect x="21" y="17" width="22" height="8" rx="2" fill="#2563eb"/><g fill="#2563eb"><circle cx="24" cy="33" r="2.5"/><circle cx="32" cy="33" r="2.5"/><circle cx="40" cy="33" r="2.5"/><circle cx="24" cy="42" r="2.5"/><circle cx="32" cy="42" r="2.5"/><circle cx="40" cy="42" r="2.5"/></g></svg>')}`;

const adSlot = () => ADSENSE_CLIENT
  ? `<div class="adwrap"><ins class="adsbygoogle" style="display:block" data-ad-client="${ADSENSE_CLIENT}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`
  : '<div class="ad" aria-hidden="true">광고 영역</div>';
const headExtra = [
  GOOGLE_VERIFY ? `<meta name="google-site-verification" content="${GOOGLE_VERIFY}">` : '',
  ADSENSE_CLIENT ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>` : '',
  GOATCOUNTER ? `<script data-goatcounter="https://${GOATCOUNTER}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : '',
  GA_TAG ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_TAG}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());</script>` : ''
].join('');

const ldTag = o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const faqLd = faq => ({ '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const crumbLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, file], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}/${file}` })) });
const appLd = (name, desc, file) => ({ '@context': 'https://schema.org', '@type': 'WebApplication', name, description: desc,
  url: `${SITE_URL}/${file}`, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', inLanguage: 'ko',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } });

const NAV = [...pages.map(p => ({ file: p.file + '.html', label: p.nav })), { file: 'salary-table.html', label: '연봉표' }];
const header = cur => `<header class="site"><div class="wrap top"><a class="logo" href="index.html">${icon('calc', 20)}<span>${SITE}</span></a><span class="pill">${calc.RATES.year} 기준</span></div>
<nav class="tabs" aria-label="주요 메뉴"><div class="wrap">${NAV.map(n => `<a href="${n.file}"${n.file === cur ? ' aria-current="page" class="on"' : ''}>${n.label}</a>`).join('')}</div></nav></header>`;
const footer = `<footer class="site"><div class="wrap">
<div class="flinks">${pages.map(p => `<a href="${p.file}.html">${p.h1}</a>`).join('')}<a href="salary-table.html">연봉 실수령액 표</a><a href="privacy.html">개인정보처리방침</a></div>
<p>본 사이트의 계산 결과는 참고용 근사치이며 법적 효력이 없습니다. 정확한 금액은 회사 급여 담당자나 고용노동부·국세청에서 확인하세요.</p>
<p>입력한 값은 브라우저 안에서만 계산되며 서버로 전송되지 않습니다. © ${SITE}</p></div></footer>`;

function shell({ title, desc, file, body, pageId = '', ld = '' }) {
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#2563eb"><title>${title}</title><meta name="description" content="${desc}">
<link rel="canonical" href="${SITE_URL}/${file}"><link rel="icon" href="${FAVICON}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${SITE}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${SITE_URL}/${file}">
<link rel="stylesheet" href="style.css">${headExtra}${ld}</head>
<body data-page="${pageId}"><a class="skip" href="#main">본문으로 건너뛰기</a>${header(file)}
<main id="main" class="wrap">${body}</main>${footer}
<script src="calc.js"></script><script src="app.js"></script></body></html>`;
}

const crumb = items => `<nav class="crumb" aria-label="현재 위치">${items.map(([t, h]) => h ? `<a href="${h}">${t}</a>` : `<span>${t}</span>`).join('<i>›</i>')}</nav>`;
const tile = (p, hot) => `<a class="tile${hot ? ' hot' : ''}" href="${p.file}.html"><span class="ti">${icon(p.icon)}</span><span><b>${p.h1}</b><small>${p.desc}</small></span></a>`;
const related = cur => {
  const others = pages.filter(p => p.file !== cur.file).sort((a, b) => (a.season === cur.season ? 0 : 1) - (b.season === cur.season ? 0 : 1));
  return `<section class="rel"><h2>함께 보면 좋은 계산기</h2><div class="grid">${others.slice(0, 4).map(p => tile(p, p.season)).join('')}</div></section>`;
};
const affilBox = p => AFFIL_URL[p.file]
  ? `<div class="card affil"><a href="${AFFIL_URL[p.file]}" rel="sponsored nofollow noopener" target="_blank"><b>${p.affil[0]}</b></a><small>${p.affil[1]} · 이 링크를 통해 구매하면 운영자가 일정 수수료를 받을 수 있습니다.</small></div>` : '';
const faqHtml = faq => `<h2>자주 묻는 질문</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}`;

const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) fs.rmSync(path.join(out, f), { recursive: true, force: true });
for (const f of ['style.css', 'calc.js', 'app.js']) fs.copyFileSync(path.join(__dirname, f), path.join(out, f));
// verify/ 폴더에 둔 파일(예: google1234abcd.html)은 사이트 루트로 그대로 복사됩니다 (서치콘솔 'HTML 파일' 방식).
const verifyDir = path.join(__dirname, 'verify');
if (fs.existsSync(verifyDir)) for (const f of fs.readdirSync(verifyDir)) fs.copyFileSync(path.join(verifyDir, f), path.join(out, f));
const write = (name, html) => fs.writeFileSync(path.join(out, name), html);
const urls = [];

/* ---------- 계산기 페이지 ---------- */
const EMPTY = `<div class="empty">${icon('calc', 34)}<p>값을 입력하면 결과가 여기에 바로 표시돼요.</p></div>`;
for (const p of pages) {
  let form = p.form || '';
  for (const [k, v] of Object.entries(p.defaults || {})) form = form.replace(`id="${k}"`, `id="${k}" value="${v}"`);
  const main = p.custom
    ? `<h1>${p.h1}</h1><p class="lead">${p.desc}</p>${p.custom}`
    : `<h1>${p.h1}</h1><p class="lead">${p.desc}</p>
<div class="calc-grid"><form id="calc" class="card form" novalidate>${form}<button type="submit" class="primary">${p.btn}</button></form>
<aside id="result" class="card result" aria-live="polite" data-empty>${EMPTY}</aside></div>`;
  const body = `${crumb([['홈', 'index.html'], [p.h1]])}${main}${adSlot()}${affilBox(p)}
<article class="card prose">${p.body}${faqHtml(p.faq)}</article>${related(p)}${adSlot()}`;
  write(p.file + '.html', shell({
    title: p.title, desc: p.desc, file: p.file + '.html', body, pageId: p.page,
    ld: ldTag(appLd(p.h1, p.desc, p.file + '.html')) + ldTag(faqLd(p.faq)) + ldTag(crumbLd([['홈', 'index.html'], [p.h1, p.file + '.html']]))
  }));
  urls.push(p.file + '.html');
}

/* ---------- 연봉별 실수령액 페이지 (자동 생성) ---------- */
const AMOUNTS = [];
for (let n = 2000; n <= 10000; n += 100) AMOUNTS.push(n);
const COLORS = ['#2563eb', '#7c3aed', '#0ea5e9', '#14b8a6', '#f59e0b', '#ef4444'];
const stackHtml = parts => {
  const sum = parts.reduce((a, q) => a + q[1], 0) || 1;
  return `<div class="stack" role="img" aria-label="공제 항목 비율">${parts.map((q, i) => `<i style="width:${(q[1] / sum * 100).toFixed(2)}%;background:${COLORS[i]}"></i>`).join('')}</div>
<ul class="legend">${parts.map((q, i) => `<li><span style="background:${COLORS[i]}"></span>${q[0]} <b>${calc.won(q[1])}</b></li>`).join('')}</ul>`;
};
const rows = AMOUNTS.map(n => ({ n, ...calc.salaryBreakdown(n * 1e4) }));
const byN = Object.fromEntries(rows.map(r => [r.n, r]));
const fmt = n => n.toLocaleString('ko-KR');

for (const r of rows) {
  const n = r.n, file = `salary-${n}.html`;
  const title = `연봉 ${fmt(n)}만원 실수령액 (${calc.RATES.year}) - 월 ${calc.man(r.net)} | ${SITE}`;
  const desc = `연봉 ${fmt(n)}만원(월 ${calc.man(r.monthly)})의 월 실수령액은 약 ${calc.won(r.net)}입니다. 국민연금·건강보험·소득세 공제 내역을 확인하세요.`;
  const near = [-500, -300, -200, -100, 0, 100, 200, 300, 500].map(d => byN[n + d]).filter(Boolean);
  const faq = [
    [`연봉 ${fmt(n)}만원이면 월급은 얼마인가요?`, `세전 월급은 약 ${calc.won(r.monthly)}이고, 4대보험과 소득세를 뺀 월 실수령액은 약 ${calc.won(r.net)}입니다.`],
    [`연봉 ${fmt(n)}만원의 월 공제액은 얼마인가요?`, `국민연금 ${calc.won(r.pension)}, 건강보험 ${calc.won(r.health)}, 장기요양 ${calc.won(r.care)}, 고용보험 ${calc.won(r.emp)}, 소득세 ${calc.won(r.incomeTax)}, 지방소득세 ${calc.won(r.localTax)}로 합계 약 ${calc.won(r.total)}입니다.`],
    ['이 금액에 퇴직금이 포함되나요?', '아니요. 연봉을 12로 나눈 월급을 기준으로 하며, 비과세 식대 월 20만 원과 본인 1인 공제를 가정한 추정치입니다.']
  ];
  const body = `${crumb([['홈', 'index.html'], ['연봉 실수령액 표', 'salary-table.html'], [`연봉 ${fmt(n)}만원`]])}
<h1>연봉 ${fmt(n)}만원 실수령액</h1>
<p class="lead">월 세전 ${calc.won(r.monthly)}에서 4대보험과 소득세를 빼면 <b>월 ${calc.won(r.net)}</b>을 받아요. (${calc.RATES.year}년 기준 추정)</p>
<section class="card"><div class="stats3">
<div class="stat"><span>월 실수령액</span><b class="accent">${calc.won(r.net)}</b></div>
<div class="stat"><span>월 세전 급여</span><b>${calc.won(r.monthly)}</b></div>
<div class="stat"><span>월 공제 합계</span><b>${calc.won(r.total)}</b></div></div>
${stackHtml([['국민연금', r.pension], ['건강보험', r.health], ['장기요양', r.care], ['고용보험', r.emp], ['소득세', r.incomeTax], ['지방소득세', r.localTax]])}
<table class="rt"><tr><th>연 실수령액(×12)</th><td>${calc.won(r.net * 12)}</td></tr><tr><th>공제율</th><td>${(r.total / r.monthly * 100).toFixed(1)}%</td></tr>
<tr><th>시급 환산(월 209시간)</th><td>${calc.won(r.monthly / 209)}</td></tr></table>
<a class="primary linkbtn" href="salary.html?monthly=${n * 1e4}&unit=year&meal=200,000&dep=1">내 조건으로 직접 계산하기</a></section>
${adSlot()}
<section class="card"><h2>연봉 ${fmt(n)}만원 전후 비교</h2><div class="tscroll"><table class="rt cmp"><thead><tr><th>연봉</th><th>월 세전</th><th>월 실수령</th></tr></thead><tbody>
${near.map(q => `<tr${q.n === n ? ' class="cur"' : ''}><th><a href="salary-${q.n}.html">${fmt(q.n)}만원</a></th><td>${calc.won(q.monthly)}</td><td>${calc.won(q.net)}</td></tr>`).join('')}</tbody></table></div>
<p class="hint">비과세 식대 월 20만 원, 부양가족 없음(본인만 공제) 기준입니다. 실제 급여명세서와 수천 원 차이가 날 수 있어요.</p></section>
<article class="card prose">${faqHtml(faq)}</article>
<section class="rel"><h2>더 정확하게 계산하기</h2><div class="grid">${tile(pages.find(x => x.file === 'salary'))}${tile(pages.find(x => x.file === 'yearend'), true)}</div></section>${adSlot()}`;
  write(file, shell({ title, desc, file, body, pageId: 'salary-detail',
    ld: ldTag(faqLd(faq)) + ldTag(crumbLd([['홈', 'index.html'], ['연봉 실수령액 표', 'salary-table.html'], [`연봉 ${fmt(n)}만원`, file]])) }));
  urls.push(file);
}

/* ---------- 연봉표 허브 ---------- */
{
  const title = `연봉 실수령액 표 (${calc.RATES.year}) - 연봉 2,000만원~1억원 월 실수령액 한눈에`;
  const desc = '연봉 2,000만원부터 1억원까지 월 실수령액을 한 표로 정리했어요. 연봉을 눌러 공제 내역을 확인하세요.';
  const body = `${crumb([['홈', 'index.html'], ['연봉 실수령액 표']])}
<h1>연봉 실수령액 표</h1><p class="lead">연봉을 입력하지 않아도 한눈에 비교할 수 있어요. 비과세 식대 월 20만 원, 본인만 공제 기준입니다.</p>
<section class="card"><div class="f"><label for="q">연봉 검색 (만원)</label><input id="q" inputmode="numeric" placeholder="예: 4000" autocomplete="off"></div>
<div class="tscroll"><table class="rt cmp" id="tbl"><thead><tr><th>연봉</th><th>월 세전</th><th>월 공제</th><th>월 실수령</th></tr></thead><tbody>
${rows.map(q => `<tr data-n="${q.n}"><th><a href="salary-${q.n}.html">${fmt(q.n)}만원</a></th><td>${calc.won(q.monthly)}</td><td>${calc.won(q.total)}</td><td><b>${calc.won(q.net)}</b></td></tr>`).join('')}</tbody></table></div>
<p class="hint" id="none" hidden>해당 연봉이 표에 없어요. 100만 원 단위로 검색해 보세요.</p></section>
${adSlot()}
<article class="card prose"><h2>연봉표 보는 법</h2><ul>
<li>월 세전은 연봉을 12로 나눈 금액이에요.</li><li>월 공제는 국민연금, 건강보험, 장기요양, 고용보험, 소득세, 지방소득세의 합계예요.</li>
<li>부양가족이 있거나 식대 구조가 다르면 실수령액이 달라져요. 내 조건은 <a href="salary.html">실수령액 계산기</a>로 확인하세요.</li></ul></article>
${related({ file: 'salary-table', season: false })}${adSlot()}
<script>document.getElementById('q').addEventListener('input',function(){var v=this.value.replace(/\\D/g,''),c=0;document.querySelectorAll('#tbl tbody tr').forEach(function(r){var s=!v||r.dataset.n.indexOf(v)===0||r.dataset.n===v;r.hidden=!s;if(s)c++;});document.getElementById('none').hidden=c>0;});</script>`;
  write('salary-table.html', shell({ title, desc, file: 'salary-table.html', body, pageId: 'table',
    ld: ldTag(crumbLd([['홈', 'index.html'], ['연봉 실수령액 표', 'salary-table.html']])) }));
  urls.push('salary-table.html');
}

/* ---------- 홈 ---------- */
{
  const season = pages.filter(p => p.season), rest = pages.filter(p => !p.season);
  const body = `<section class="hero"><p class="eyebrow">직장인 계산기 모음</p>
<h1>퇴근 후 3분,<br>내 월급과 환급금 계산</h1>
<p class="lead">회원가입 없이 입력 몇 개로 바로 계산해요. 모든 계산은 내 브라우저 안에서만 이뤄집니다.</p>
<div class="cta"><a class="primary linkbtn" href="yearend.html">연말정산 환급액 계산하기</a><a class="ghost linkbtn" href="salary.html">연봉 실수령액 보기</a></div></section>
<section><h2 class="sec">지금은 연말정산 시즌</h2><p class="sub">올해 공제는 12월 말까지 쓰고 낸 돈만 들어가요. 지금 미리 점검해 보세요.</p>
<div class="grid">${season.map(p => tile(p, true)).join('')}</div></section>
<section><h2 class="sec">직장인 필수 계산기</h2><div class="grid">${rest.map(p => tile(p)).join('')}
<a class="tile" href="salary-table.html"><span class="ti">${icon('table')}</span><span><b>연봉 실수령액 표</b><small>연봉 2,000만~1억원 월 실수령액 한눈에</small></span></a></div></section>
<section><h2 class="sec">많이 찾는 연봉</h2><div class="chipline">${[2400, 3000, 3600, 4000, 4500, 5000, 6000, 7000, 8000, 10000].map(n => `<a href="salary-${n}.html">${fmt(n)}만원</a>`).join('')}</div></section>
${adSlot()}
<section class="card prose"><h2>이렇게 만들었어요</h2><ul>
<li>${calc.RATES.year}년 4대보험 요율과 소득세 구조를 반영한 추정치예요.</li><li>입력한 값은 서버로 보내지 않고 이 기기에서만 계산해요.</li>
<li>모바일에서도 편하게 쓸 수 있도록 큰 입력칸과 빠른 입력 버튼을 넣었어요.</li><li>결과 링크를 복사해 가족·동료와 그대로 공유할 수 있어요.</li></ul></section>`;
  write('index.html', shell({ title: `${SITE} - 연말정산 환급액·실수령액·퇴직금 계산기`, desc: '연말정산 환급액, 카드공제, 연금저축 세액공제, 연봉 실수령액, 퇴직금, 연차, 주휴수당을 무료로 바로 계산하세요.', file: 'index.html', body, pageId: 'home',
    ld: ldTag({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE, url: SITE_URL + '/', inLanguage: 'ko' }) }));
  urls.unshift('index.html');
}

/* ---------- 개인정보처리방침 ---------- */
write('privacy.html', shell({ title: `개인정보처리방침 - ${SITE}`, desc: `${SITE} 개인정보처리방침`, file: 'privacy.html', pageId: 'privacy',
  body: `${crumb([['홈', 'index.html'], ['개인정보처리방침']])}<h1>개인정보처리방침</h1><article class="card prose">
<p>${SITE}은(는) 회원가입이 없으며, 계산기에 입력한 값은 브라우저 안에서만 처리되고 서버로 전송·저장되지 않습니다. 입력값은 편의를 위해 이용자 기기의 로컬 저장소(localStorage)와 주소창의 링크에 남을 수 있어요.</p>
<h2>방문 통계</h2><p>사이트 이용 현황을 파악하기 위해 Google 애널리틱스를 사용합니다. 방문 페이지, 이용 환경 등 통계 정보가 쿠키를 통해 익명으로 수집되며, 이름·연락처 같은 개인 식별 정보는 수집하지 않습니다. 브라우저 설정에서 쿠키를 거부하거나 <a href="https://tools.google.com/dlpage/gaoptout">Google 애널리틱스 차단 부가기능</a>으로 수집을 막을 수 있습니다.</p>
<h2>광고 및 쿠키</h2><p>본 사이트는 Google 애드센스 등 제3자 광고를 게재할 수 있으며, 이 과정에서 쿠키가 사용될 수 있습니다. 이용자는 브라우저 설정이나 Google 광고 설정에서 맞춤 광고를 해제할 수 있습니다.</p>
<h2>제휴 링크</h2><p>일부 링크는 제휴 마케팅 링크이며, 구매 시 사이트 운영자가 수수료를 받을 수 있습니다. 이용자의 구매 금액에는 영향이 없습니다.</p>
<h2>문의</h2><p>운영자 연락처를 이곳에 기재하세요.</p></article>` }));
urls.push('privacy.html');

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE_URL}/${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log('built', urls.length, 'pages ->', out);
