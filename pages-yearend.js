// 연말정산 시즌 페이지 정의 (build.js 에서 불러 씁니다)
const field = (id, label, extra = '') => `<label for="${id}">${label}</label>${extra}`;
const money = (id, label, ph = '0') => field(id, label, `<input id="${id}" inputmode="numeric" placeholder="${ph}">`);
const note = '※ 2026년 귀속(2027년 1월 정산) 기준의 참고용 추정치입니다. 세법 개정과 개인 사정에 따라 실제 결과는 달라질 수 있어요.';

module.exports = [
  {
    file: 'yearend', page: 'yearend', nav: '연말정산', season: true,
    title: '연말정산 환급액 계산기 (2026년 귀속) - 예상 환급·추가납부 미리보기',
    h1: '연말정산 환급액 계산기',
    desc: '총급여와 올해 쓴 돈을 넣으면 13월의 월급(환급)을 받을지, 더 낼지 미리 계산합니다.',
    form: `
      <div class="two"><div>${money('salary', '연 총급여(비과세 제외)', '예: 50,000,000')}</div>
      <div>${money('paid', '이미 낸 소득세(연간)', '급여명세서 소득세 ×12')}</div></div>
      <button type="button" id="estPaid" class="ghost">기납부 세액 추정해서 채우기</button>
      <div class="two"><div>${field('deps', '부양가족 수(본인 제외)', '<input id="deps" type="number" min="0" value="0">')}</div>
      <div>${field('kids', '8세 이상 20세 이하 자녀 수', '<input id="kids" type="number" min="0" value="0">')}</div></div>
      <details class="grp" open><summary>카드·현금영수증 사용액(연간)</summary>
        <div class="two"><div>${money('credit', '신용카드')}</div><div>${money('debit', '체크카드·현금영수증')}</div></div>
        <div class="two"><div>${money('market', '전통시장')}</div><div>${money('transit', '대중교통')}</div></div></details>
      <details class="grp"><summary>의료비·교육비·보험료</summary>
        <div class="two"><div>${money('medSelf', '의료비: 본인·65세 이상·6세 이하·장애인')}</div><div>${money('medOther', '의료비: 그 외 부양가족')}</div></div>
        <div class="two"><div>${money('edu', '교육비(공제 대상 합계)')}</div><div>${money('ins', '보장성 보험료')}</div></div></details>
      <details class="grp"><summary>연금저축·IRP·월세</summary>
        <div class="two"><div>${money('ps', '연금저축 납입액')}</div><div>${money('irp', 'IRP 납입액')}</div></div>
        ${money('rent', '월세 지급액(연간, 요건 충족 시)')}</details>`,
    btn: '환급액 계산',
    affil: ['연말정산 절세 가이드북 보기', '공제 항목을 더 꼼꼼히 챙기고 싶다면'],
    body: `<h2>어떻게 계산하나요</h2><ul>
      <li>총급여에서 근로소득공제, 인적공제(본인·부양가족 1인당 150만 원), 4대보험료, 카드 공제를 빼서 과세표준을 구합니다.</li>
      <li>산출세액에서 근로소득세액공제, 자녀, 연금계좌, 보험·의료·교육비(또는 표준세액공제 13만 원 중 큰 쪽), 월세 세액공제를 뺍니다.</li>
      <li>이렇게 나온 결정세액이 이미 낸 세금보다 적으면 환급, 많으면 추가 납부입니다.</li></ul>
      <h2>꼭 알아둘 점</h2><ul>
      <li>부양가족은 소득·나이 요건을 모두 채운다고 가정합니다.</li>
      <li>기부금, 주택자금, 종합소득 등 이 계산기에 없는 항목은 반영되지 않습니다.</li>
      <li>정확한 금액은 1월 중순 이후 국세청 홈택스 연말정산 간소화 서비스로 확인하세요.</li></ul><p class="hint">${note}</p>`,
    faq: [['기납부 세액은 어디서 확인하나요?', '급여명세서의 소득세 금액에 12를 곱하면 됩니다. 모르면 "기납부 세액 추정" 버튼으로 간이세액표 기준 값을 넣을 수 있어요.'],
          ['환급이 적게 나오는 이유는?', '월급에서 이미 뗀 세금이 많지 않으면 공제를 많이 받아도 돌려받을 금액이 줄어요. 세액공제는 낸 세금을 넘어서 돌려주지 않습니다.'],
          ['지금 12월에 할 수 있는 건?', '연말까지 쓴 카드, 납입한 연금저축·IRP만 올해 공제에 들어갑니다. 연금저축 남은 한도와 카드 사용 방식을 점검해 보세요.']]
  },
  {
    file: 'card', page: 'card', nav: '카드공제', season: true,
    title: '신용카드 소득공제 계산기 (2026) - 25% 문턱과 공제 한도',
    h1: '신용카드 소득공제 계산기',
    desc: '총급여의 25% 문턱을 넘었는지, 공제액과 절세 효과는 얼마인지 확인하세요.',
    form: `
      ${money('salary', '연 총급여', '예: 50,000,000')}
      <div class="two"><div>${money('credit', '신용카드 사용액')}</div><div>${money('debit', '체크카드·현금영수증 사용액')}</div></div>
      <div class="two"><div>${money('market', '전통시장 사용액')}</div><div>${money('transit', '대중교통 사용액')}</div></div>`,
    btn: '카드 공제 계산',
    affil: ['체크카드·포인트 혜택 비교하기', '공제 받는 카드를 고르고 있다면'],
    body: `<h2>공제 규칙</h2><ul>
      <li>총급여의 25%를 넘게 쓴 금액부터 공제됩니다. 그 전까지는 공제가 없어요.</li>
      <li>공제율: 신용카드 15%, 체크카드·현금영수증 30%, 전통시장·대중교통 40%</li>
      <li>기본 한도: 총급여 7천만 원 이하 300만 원, 7천만~1.2억 원 250만 원, 1.2억 원 초과 200만 원</li>
      <li>전통시장·대중교통은 기본 한도를 넘어도 각각 100만 원까지 추가로 공제됩니다.</li></ul>
      <h2>12월에 쓰는 요령</h2><ul>
      <li>문턱은 신용카드 사용액부터 채워지므로, 문턱을 넘긴 뒤에 쓰는 돈은 체크카드·현금영수증이 공제율이 2배라 유리합니다.</li>
      <li>이미 한도를 채웠다면 카드를 더 써도 공제가 늘지 않으니, 혜택이 좋은 카드를 쓰세요.</li></ul>
      <p class="hint">도서·공연·문화체육 사용분은 이 계산기에서 제외했습니다. ${note}</p>`,
    faq: [['사용액은 어떻게 확인하나요?', '카드사 앱의 연간 이용 내역이나 홈택스 연말정산 미리보기에서 확인할 수 있어요.'],
          ['부부 중 누구 카드로 쓰는 게 유리한가요?', '카드는 본인 또는 생계를 같이하는 가족의 사용액만 공제돼요. 문턱이 총급여에 비례하니 둘 다 넘기 어렵다면 한쪽에 몰아 쓰는 방법을 비교해 보세요.']]
  },
  {
    file: 'pension', page: 'pension', nav: '연금세액공제', season: true,
    title: '연금저축·IRP 세액공제 계산기 - 12월 막판 납입 효과',
    h1: '연금저축·IRP 세액공제 계산기',
    desc: '올해 납입액으로 받을 세액공제와, 12월에 더 넣으면 늘어나는 환급 효과를 계산합니다.',
    form: `
      ${money('salary', '연 총급여', '예: 50,000,000')}
      <div class="two"><div>${money('ps', '연금저축 납입액(올해)')}</div><div>${money('irp', 'IRP 납입액(올해)')}</div></div>`,
    btn: '세액공제 계산',
    affil: ['연금저축·IRP 입문서 보기', '노후 준비와 절세를 같이 하고 싶다면'],
    body: `<h2>공제 규칙</h2><ul>
      <li>연금저축은 연 600만 원까지, IRP를 합치면 연 900만 원까지 세액공제 대상입니다.</li>
      <li>공제율은 총급여 5,500만 원 이하 16.5%, 초과 13.2%입니다(지방소득세 포함).</li>
      <li>총급여 1.2억 원을 넘으면 한도가 달라지니 별도로 확인하세요.</li></ul>
      <h2>알아둘 점</h2><ul>
      <li>세액공제는 올해 낸 세금(결정세액) 한도 안에서만 돌려받습니다. 낸 세금이 적으면 공제액이 줄어요.</li>
      <li>올해 공제를 받으려면 12월 말까지 계좌에 입금이 끝나야 합니다. 연말 영업일을 확인하세요.</li>
      <li>중도 해지하면 기타소득세가 붙을 수 있어서, 여유 자금으로 넣는 게 좋아요.</li></ul><p class="hint">${note}</p>`,
    faq: [['900만 원을 넣으면 무조건 148.5만 원을 받나요?', '아니에요. 최대 공제 가능액이 그렇다는 뜻이고, 실제 환급은 이미 낸 세금과 결정세액에 따라 달라져요.'],
          ['연금저축과 IRP 중 어디에 먼저 넣나요?', '연금저축 600만 원을 먼저 채우고 나머지를 IRP에 넣는 구성이 일반적입니다.']]
  },
  {
    file: 'checklist', page: 'checklist', nav: '12월 체크리스트', season: true,
    title: '연말정산 12월 체크리스트 - 놓치기 쉬운 공제와 준비 서류',
    h1: '연말정산 12월 체크리스트',
    desc: '연말 안에 끝내야 할 일과 준비 서류를 정리했어요. 체크 상태는 이 브라우저에 저장됩니다.',
    custom: `<div class="card"><div class="cl-top"><b id="clCount">0 / 0 완료</b><button type="button" id="clReset" class="ghost small">초기화</button></div>
      <div class="bar"><i id="clBar"></i></div>
      <h2>12월 안에 끝낼 일</h2><ul class="cl">
        <li><label><input type="checkbox" data-k="preview"> 홈택스 연말정산 미리보기로 예상 세액 확인</label></li>
        <li><label><input type="checkbox" data-k="card"> 카드 사용액이 총급여의 25%를 넘었는지 확인하고, 넘었으면 체크카드·현금영수증으로 전환</label></li>
        <li><label><input type="checkbox" data-k="pension"> 연금저축·IRP 남은 한도 채우기 (12월 말까지 입금 완료)</label></li>
        <li><label><input type="checkbox" data-k="medical"> 의료비가 총급여의 3%를 넘는지 확인, 부부면 총급여가 낮은 쪽으로 몰아주기 비교</label></li>
        <li><label><input type="checkbox" data-k="rent"> 월세 세액공제 대상이면 임대차계약서·이체 내역·전입신고 확인</label></li>
        <li><label><input type="checkbox" data-k="dependents"> 부양가족의 연령·소득 요건(연 소득 100만 원 이하 등)을 확인</label></li></ul>
      <h2>간소화 자료에서 빠지기 쉬운 서류</h2><ul class="cl">
        <li><label><input type="checkbox" data-k="glasses"> 안경·콘택트렌즈 구입 영수증 (의료비, 1인 연 50만 원 한도)</label></li>
        <li><label><input type="checkbox" data-k="uniform"> 중·고등학생 교복 구입비 (교육비, 1인 연 50만 원 한도)</label></li>
        <li><label><input type="checkbox" data-k="donation"> 기부금 영수증 (간소화에 없는 단체 확인)</label></li>
        <li><label><input type="checkbox" data-k="academy"> 취학 전 아동 학원비 (교육비 대상 확인)</label></li>
        <li><label><input type="checkbox" data-k="medical-paper"> 간소화에 안 잡히는 병원·약국 영수증</label></li></ul>
      <h2>1월 이후</h2><ul class="cl">
        <li><label><input type="checkbox" data-k="simple"> 1월 중순 홈택스 간소화 서비스에서 자료 내려받기</label></li>
        <li><label><input type="checkbox" data-k="submit"> 회사 일정에 맞춰 공제 자료 제출</label></li></ul></div>`,
    affil: ['연말정산 서류 정리 노트 보기', '서류 챙기기가 번거롭다면'],
    body: `<h2>체크리스트 활용법</h2><ul>
      <li>미리보기 → 12월 조정 → 서류 준비 → 1월 제출 순서로 진행하면 됩니다.</li>
      <li>환급이 얼마나 될지 먼저 알고 싶다면 연말정산 환급액 계산기를 사용해 보세요.</li></ul><p class="hint">${note}</p>`,
    faq: [['체크한 내용은 어디에 저장되나요?', '이 브라우저(localStorage)에만 저장되며 서버로 전송되지 않습니다. 다른 기기나 브라우저에는 보이지 않아요.']]
  }
];
