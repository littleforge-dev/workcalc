# 배포 가이드 (GitHub Pages, 무료)

## 1. 저장소 만들기
1. GitHub에서 새 저장소 생성 (예: `workcalc`, Public)
2. 이 폴더(`workcalc`)에서:
```powershell
git init -b main
git add .
git commit -m "첫 배포"
git remote add origin https://github.com/<아이디>/workcalc.git
git push -u origin main
```

## 2. Pages 켜기
저장소 Settings → Pages → Source를 **GitHub Actions**로 선택.
이후 `main`에 push할 때마다 `.github/workflows/deploy.yml`이 `node build.js`를 실행해 자동 배포합니다.
주소: `https://<아이디>.github.io/workcalc/`

## 3. 배포 직후 바꿀 값 (`build.js` 상단)
| 값 | 설명 |
|---|---|
| `SITE_URL` | 실제 주소로 교체 (canonical·sitemap에 반영). 하위 경로 주소면 경로까지 포함 |
| `ADSENSE_CLIENT` | 애드센스 승인 후 `ca-pub-...` 입력 |
| `AFFIL_URL` | 쿠팡파트너스 등 제휴 링크. 비어 있으면 박스가 숨겨짐 |

개인정보처리방침의 "문의" 항목에 연락 이메일도 적어 주세요 (`build.js`의 `privacy` 부분).

## 4. 검색 노출
1. 구글 서치콘솔 등록 → `sitemap.xml` 제출
2. 네이버 서치어드바이저에도 등록
3. 애드센스는 도메인(커스텀 도메인 권장)과 글 분량이 어느 정도 쌓인 뒤 신청

## 5. 로컬 확인
```powershell
node build.js
python -m http.server 8000 --directory dist
```
브라우저에서 `http://localhost:8000`

## 6. 매년 점검
`app.js` 상단 `RATES`(최저임금, 4대보험 요율, 식대 비과세 한도)를 공식 고시 값과 대조.
