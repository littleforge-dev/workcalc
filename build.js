// 사용법: node build.js  →  dist/ 폴더에 배포용 사이트 생성
const fs = require('fs'), path = require('path');
const SITE_URL = 'https://littleforge-dev.github.io/workcalc';   // 도메인 확정 후 수정
const ADSENSE_CLIENT = '';                // 예: 'ca-pub-0000000000000000' (승인 후 입력)
const SITE = '워크계산';
// 제휴 링크: 쿠팡파트너스 등에서 발급받은 주소를 페이지별로 넣으세요. 비어 있으면 박스가 숨겨집니다.
const AFFIL_URL = { salary: '', severance: '', leave: '', weekly: '', yearend: '', card: '', pension: '', checklist: '' };

const adSlot = () => ADSENSE_CLIENT
  ? `<ins class="adsbygoogle" style="display:block" data-ad-client="${ADSENSE_CLIENT}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script>`
  : '<div class="ad">광고 영역</div>';
const adHead = ADSENSE_CLIENT
  ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>` : '';

const field = (id, label, extra = '') => `<label for="${id}">${label}</label>${extra}`;

const basePages = [
  {
    file: 'salary', page: 'salary', nav: '실수령액',
    title: '연봉 실수령액 계산기 (2026) - 4대보험·소득세 공제 후 월급',
    h1: '연봉 실수령액 계산기',
    desc: '월급 또는 연봉을 입력하면 4대보험과 소득세를 뺀 월 실수령액을 바로 계산합니다.',
    form: `
      <div class="two"><div>${field('monthly', '금액', '<input id="monthly" inputmode="numeric" placeholder="예: 3,500,000" required>')}</div>
      <div>${field('unit', '기준', '<select id="unit"><option value="month">월급(세전)</option><option value="year">연봉(세전)</option></select>')}</div></div>
      <div class="two"><div>${field('meal', '비과세 식대(월)', '<input id="meal" type="number" value="200000" min="0" max="200000">')}</div>
      <div>${field('dep', '공제대상 가족 수(본인 포함)', '<input id="dep" type="number" value="1" min="1">')}</div></div>`,
    btn: '실수령액 계산',
    affil: ['연말정산·세금 입문서 보기', '실수령액을 늘리는 절세 방법을 배우고 싶다면'],
    body: `<h2>계산 방식</h2><ul>
      <li>국민연금 4.75%, 건강보험 3.595%, 장기요양(건강보험료의 13.14%), 고용보험 0.9%를 공제합니다.</li>
      <li>소득세는 근로소득공제, 본인 인적공제, 연금보험료 공제, 근로소득세액공제, 표준세액공제를 반영한 근사치입니다.</li>
      <li>실제 급여명세서는 간이세액표와 회사 설정에 따라 수천 원 차이가 날 수 있습니다.</li></ul>`,
    faq: [['식대는 왜 빼고 계산하나요?', '월 20만 원 이하 식대는 비과세라 4대보험과 소득세 기준에서 제외됩니다.'],
          ['연봉 입력 시 퇴직금이 포함되나요?', '아닙니다. 입력한 연봉을 12로 나눈 월급 기준으로 계산합니다. 퇴직금 별도 포함 연봉이라면 포함 금액을 빼고 입력하세요.']]
  },
  {
    file: 'severance', page: 'severance', nav: '퇴직금',
    title: '퇴직금 계산기 - 입사일·퇴사일로 예상 퇴직금 계산',
    h1: '퇴직금 계산기',
    desc: '입사일, 퇴사일, 최근 3개월 급여를 입력하면 법정 퇴직금을 계산합니다.',
    form: `
      <div class="two"><div>${field('start', '입사일', '<input id="start" type="date" required>')}</div>
      <div>${field('end', '퇴사일(마지막 근무일)', '<input id="end" type="date" required>')}</div></div>
      ${field('last3', '퇴사 전 3개월 급여 합계(세전)', '<input id="last3" inputmode="numeric" placeholder="예: 10,500,000" required>')}
      <div class="two"><div>${field('bonus', '연간 상여금 총액', '<input id="bonus" inputmode="numeric" placeholder="없으면 0">')}</div>
      <div>${field('leave', '연차수당(전년도 발생분)', '<input id="leave" inputmode="numeric" placeholder="없으면 0">')}</div></div>`,
    btn: '퇴직금 계산',
    affil: ['퇴직연금(IRP) 가이드북 보기', '퇴직금을 어떻게 굴릴지 고민된다면'],
    body: `<h2>계산 방식</h2><ul>
      <li>1일 평균임금 = (최근 3개월 임금 + 상여금×3/12 + 연차수당×3/12) ÷ 최근 3개월 일수</li>
      <li>퇴직금 = 1일 평균임금 × 30일 × 재직일수 ÷ 365</li>
      <li>1년 이상 근무하고 주 15시간 이상 일한 근로자가 대상입니다.</li></ul>`,
    faq: [['퇴직금은 세전인가요?', '세전 금액입니다. 퇴직소득세가 별도로 원천징수되며, 퇴직연금 계좌로 받으면 과세가 이연됩니다.'],
          ['통상임금이 평균임금보다 높으면?', '평균임금이 통상임금보다 낮으면 통상임금을 기준으로 해야 합니다. 이 계산기는 평균임금만 사용합니다.']]
  },
  {
    file: 'leave', page: 'leave', nav: '연차',
    title: '연차 계산기 - 입사일 기준 연차 발생 일수',
    h1: '연차 계산기',
    desc: '입사일과 기준일을 입력하면 발생한 연차 일수를 알려줍니다.',
    form: `<div class="two"><div>${field('start', '입사일', '<input id="start" type="date" required>')}</div>
      <div>${field('base', '기준일', '<input id="base" type="date" required>')}</div></div>`,
    btn: '연차 계산',
    affil: ['여행 숙소·항공권 비교하기', '연차를 어디에 쓸지 정했다면'],
    body: `<h2>연차 발생 규칙</h2><ul>
      <li>입사 1년 미만: 한 달 개근할 때마다 1일 (최대 11일)</li>
      <li>1년 이상(출근율 80% 이상): 15일</li>
      <li>3년 이상: 2년마다 1일 가산, 최대 25일</li></ul>`,
    faq: [['사용하지 않은 연차는 어떻게 되나요?', '사용 기한이 지나면 소멸하지만, 회사가 사용 촉진 절차를 하지 않았다면 연차수당으로 청구할 수 있습니다.']]
  },
  {
    file: 'weekly', page: 'weekly', nav: '주휴수당',
    title: '주휴수당 계산기 (2026 최저시급 10,320원)',
    h1: '주휴수당 계산기',
    desc: '시급과 주 근로시간으로 주휴수당과 월급 환산액을 계산합니다.',
    form: `<div class="two"><div>${field('wage', '시급(원)', '<input id="wage" inputmode="numeric" required>')}</div>
      <div>${field('hours', '주 근로시간', '<input id="hours" type="number" step="0.5" value="40" min="0" max="52" required>')}</div></div>`,
    btn: '주휴수당 계산',
    affil: ['알바·시급 노동법 책 보기', '내 권리를 정확히 알고 싶다면'],
    body: `<h2>계산 방식</h2><ul>
      <li>주 15시간 이상, 소정근로일을 개근하면 유급 주휴일이 생깁니다.</li>
      <li>주휴시간 = 주 근로시간(최대 40) ÷ 40 × 8, 주휴수당 = 시급 × 주휴시간</li>
      <li>월 환산시간 = (주 근로시간 + 주휴시간) × 365 ÷ 7 ÷ 12</li></ul>`,
    faq: [['5인 미만 사업장도 주휴수당을 받나요?', '네. 주휴수당은 사업장 규모와 관계없이 적용됩니다.']]
  }
];
const pages = [...require('./pages-yearend.js'), ...basePages];   // 연말정산 시즌 페이지를 앞에 둡니다

const header = cur => `<header class="site"><div class="wrap"><a class="logo" href="index.html">${SITE}</a><nav>
${pages.map(p => `<a href="${p.file}.html"${p.file === cur ? ' class="on"' : ''}>${p.nav}</a>`).join('')}</nav></div></header>`;
const footer = `<footer><div class="wrap">본 사이트의 계산 결과는 참고용 근사치이며 법적 효력이 없습니다. 정확한 금액은 회사 급여 담당자나 고용노동부·국세청에 확인하세요.<br><a href="privacy.html">개인정보처리방침</a> · ${SITE}</div></footer>`;

const shell = (title, desc, file, cur, body, extraHead = '') => `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}">
<link rel="canonical" href="${SITE_URL}/${file}.html"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
<link rel="stylesheet" href="style.css">${adHead}${extraHead}</head>
${body.replace('%HEADER%', header(cur))}</html>`;

const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) fs.rmSync(path.join(out, f), { recursive: true, force: true });
fs.copyFileSync(path.join(__dirname, 'style.css'), path.join(out, 'style.css'));
fs.copyFileSync(path.join(__dirname, 'app.js'), path.join(out, 'app.js'));

for (const p of pages) {
  const faqLd = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  const body = `<body data-page="${p.page}">%HEADER%<main class="wrap">
<h1>${p.h1}</h1><p class="lead">${p.desc}</p>
${p.custom ? p.custom : `<form id="calc" class="card">${p.form}<button type="submit">${p.btn}</button></form>
<div id="result" class="card" hidden></div>`}
${adSlot()}
${AFFIL_URL[p.file] ? `<div class="card affil"><a href="${AFFIL_URL[p.file]}" rel="sponsored nofollow noopener" target="_blank"><b>${p.affil[0]}</b></a><br><small>${p.affil[1]} · 이 링크를 통해 구매하면 운영자가 일정 수수료를 받을 수 있습니다.</small></div>` : ''}
<article class="card">${p.body}<h2>자주 묻는 질문</h2>${p.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</article>
${adSlot()}
</main>${footer}<script src="app.js"></script></body>`;
  fs.writeFileSync(path.join(out, p.file + '.html'),
    shell(p.title, p.desc, p.file, p.file, body, `<script type="application/ld+json">${faqLd}</script>`));
}

const home = `<body>%HEADER%<main class="wrap"><h1>직장인 계산기 모음</h1>
<p class="lead">입력 몇 개로 바로 계산. 회원가입도, 설치도 필요 없습니다.</p>
<h2 class="sec">지금은 연말정산 시즌</h2>
<p class="lead sm">올해 공제는 12월 말까지 쓰고 낸 돈만 들어가요. 지금 미리 점검해 보세요.</p>
<div class="grid">${pages.filter(p => p.season).map(p => `<a class="tile hot" href="${p.file}.html"><b>${p.h1}</b><span>${p.desc}</span></a>`).join('')}</div>
<h2 class="sec">직장인 필수 계산기</h2>
<div class="grid">${pages.filter(p => !p.season).map(p => `<a class="tile" href="${p.file}.html"><b>${p.h1}</b><span>${p.desc}</span></a>`).join('')}</div>
${adSlot()}</main>${footer}</body>`;
fs.writeFileSync(path.join(out, 'index.html'), shell(`${SITE} - 연말정산 환급액·실수령액·퇴직금 계산기`, '연말정산 환급액, 카드공제, 연금저축 세액공제, 실수령액, 퇴직금, 연차, 주휴수당을 무료로 바로 계산하세요.', 'index', 'index', home));

const privacy = `<body>%HEADER%<main class="wrap"><h1>개인정보처리방침</h1><article class="card">
<p>${SITE}은(는) 회원가입이 없으며, 계산기에 입력한 값은 브라우저 안에서만 처리되고 서버로 전송·저장되지 않습니다.</p>
<h2>광고 및 쿠키</h2><p>본 사이트는 Google 애드센스 등 제3자 광고를 게재할 수 있으며, 이 과정에서 쿠키가 사용될 수 있습니다. 이용자는 브라우저 설정이나 Google 광고 설정에서 맞춤 광고를 해제할 수 있습니다.</p>
<h2>제휴 링크</h2><p>일부 링크는 제휴 마케팅 링크이며, 구매 시 사이트 운영자가 수수료를 받을 수 있습니다. 이용자의 구매 금액에는 영향이 없습니다.</p>
<h2>문의</h2><p>운영자 연락처를 이곳에 기재하세요.</p></article></main>${footer}</body>`;
fs.writeFileSync(path.join(out, 'privacy.html'), shell(`개인정보처리방침 - ${SITE}`, `${SITE} 개인정보처리방침`, 'privacy', 'privacy', privacy));

const urls = ['index', ...pages.map(p => p.file), 'privacy'];
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE_URL}/${u}.html</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log('built', urls.length, 'pages ->', out);
