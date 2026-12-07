# 늘봄케어
기억은 또렷하게, 마음은 따뜻하게

시니어와 가족이 함께 사용하는 한국어 디지털 건강 문화센터입니다. React, TypeScript, React Router, Vite와 Lucide를 사용합니다.

## 6단계 회원 서비스 시작하기

회원가입은 선택 사항입니다. 설정 없이 실행하면 홈, 게임, 자가점검, 쉼터와 로컬 기록은 그대로 이용할 수 있습니다. 상단 **로그인**에서 연결 준비 상태를 확인할 수 있습니다. 이메일 인증 후 새로 완료한 활동은 회원 계정에 반영됩니다. 기기의 기존 기록은 마이페이지에서 별도로 동의할 때만 전송됩니다.

### 실제 Firebase 프로젝트 연결

1. Node.js 22.12 이상(서버 함수 실행 환경은 Node.js 22)과 npm을 설치하고 프로젝트를 압축 해제합니다. 터미널에서 `package.json`이 있는 폴더로 이동해 `npm ci`와 `npm ci --prefix functions`를 차례로 실행합니다.
2. [Firebase 콘솔](https://console.firebase.google.com/)에 로그인해 프로젝트를 생성합니다. 프로젝트 설정 → 일반 → 내 앱에서 웹 앱(</>)을 등록합니다. 웹 앱 설정의 apiKey, projectId, authDomain, appId를 확인합니다.
3. Authentication → 로그인 방법에서 **이메일/비밀번호**를 사용 설정합니다. Authentication → 설정 → 승인된 도메인에 사용할 웹사이트 도메인을 등록합니다. 로컬에서 실서비스 프로젝트를 점검하려면 사용하는 localhost 또는 127.0.0.1도 확인합니다. 인증 및 재설정 메일 문안은 Authentication의 템플릿 메뉴에서 확인합니다. [이메일 인증 공급자 안내](https://firebase.google.com/docs/auth/web/password-auth)
4. Realtime Database → 데이터베이스 만들기에서 위치를 고르고 잠금 모드로 시작합니다. 화면에 표시되는 전체 HTTPS 데이터베이스 주소를 복사합니다. [Realtime Database 시작 안내](https://firebase.google.com/docs/database/web/start)
5. 루트의 `.env.example`을 `.env.local`로 복사합니다. 위 웹 앱 설정과 데이터베이스 주소로 다섯 칸을 채우고 VITE_FIREBASE_EMULATORS는 false로 둡니다. `functions/.env.example`도 `functions/.env`로 복사하고 NUELBOM_DATABASE_URL에 **동일한 데이터베이스 주소**를 넣습니다. Windows PowerShell에서는 아래 명령으로 예시 파일을 복사할 수 있습니다.

   ```powershell
   Copy-Item .env.example .env.local
   Copy-Item functions/.env.example functions/.env
   ```

6. 운영 프로젝트에서 Cloud Functions 배포에는 Blaze 요금제가 필요합니다. 프로젝트 운영자가 요금제를 확인한 뒤 아래 명령을 실행합니다. PROJECT_ID를 콘솔에 표시된 실제 ID로 바꾸세요. 로그인 창에서 해당 프로젝트를 관리하는 Google 계정을 고릅니다. 이 프로젝트의 기존 설정 파일을 사용하므로 별도 초기화는 필요 없습니다. [Cloud Functions 배포 조건](https://firebase.google.com/docs/functions/get-started)

   ```sh
   npx firebase-tools login
   npx firebase-tools deploy --only database,functions --project PROJECT_ID
   ```

7. 콘솔에서 데이터베이스 규칙과 openAccount, closeAccount 두 함수의 배포 완료를 확인한 뒤 가입을 엽니다. 새 계정 생성 함수가 서버에서 접근 권한을 만들고 탈퇴 함수가 잔여 데이터를 정리합니다. 서버 함수는 배포 환경의 기본 자격 증명을 사용합니다. 웹용 공개 설정만 VITE_ 변수로 넣고 서비스 계정 JSON·개인 키·서버 인증 정보는 넣지 마세요. [인증 이벤트 함수](https://firebase.google.com/docs/functions/auth-events)
8. `npm run dev`로 서버를 시작하고 터미널에 나온 주소를 엽니다. 설정 변경 후에는 개발 서버를 재시작합니다. 정적 호스팅에 올릴 때는 환경변수를 넣은 후 `npm run build`를 다시 실행하고 생성된 dist 폴더를 배포합니다. 제공한 dist는 운영 연결값을 비워 둔 빌드입니다.
9. **로그인 → 회원가입 → 인증 메일 보내기**를 선택하고 받은 메일의 링크를 엽니다. 사이트에서 **인증 상태 확인**을 누른 뒤 닉네임을 저장합니다. 같은 계정으로 다른 브라우저에서 로그인하면 활동 기록·즐겨찾기·글자 크기를 확인할 수 있습니다. 인증 메일이 안 보이면 스팸함과 메일 템플릿을 확인하세요. 개인 기록에 접근할 수 없으면 먼저 규칙, 함수 배포 상태와 두 파일의 데이터베이스 주소를 확인하세요.

### 데이터 구조와 삭제 범위

Firebase Realtime Database는 JSON 트리를 사용합니다. 실서비스에 배포하는 접근 정책은 `database.rules.json`입니다. accounts/{인증 UID} 아래에 다음 네 영역이 있습니다. 이메일과 비밀번호 인증은 Firebase Authentication이 담당합니다.

| 영역 | 계정 안의 키 | 내용 |
| --- | --- | --- |
| profiles | nickname | 선택한 별명 |
| activity_logs | 완료 이벤트 ID | 날짜, 종류, 소요 시간, 시각, 해당하는 경우 게임 종류 |
| favorites | 콘텐츠 ID | 즐겨찾기 여부 |
| user_preferences | fontSize | 글자 크기 단계 0~2 |

UID 소유권, 이메일 인증, 서버가 만든 access 권한을 검사합니다. 게임 성적·기분값·자가점검 답변·자유문은 동기화 항목에 포함되지 않습니다. `database/setup.sql`은 같은 네 영역을 PostgreSQL에서 구현할 때 쓰는 실행 가능한 별도 스키마입니다. 기본 Firebase 설치에는 SQL 실행 단계가 없습니다. SQL에는 외래 키, 연관 삭제, 네 테이블의 강제 RLS 정책이 있으며 신뢰하는 백엔드가 인증 UID를 트랜잭션 범위에서 설정하는 구성을 전제로 합니다. [Firebase 규칙의 조건](https://firebase.google.com/docs/database/security/rules-conditions)

회원 데이터는 앱의 LocalStorage에 복사하지 않습니다. 로그인 세션은 탭 단위이며 로그아웃하면 세션과 화면의 회원 데이터를 정리합니다. 마이페이지의 가져오기는 서버 기록과 기기 기록을 합치며 기기 원본은 유지합니다. 탈퇴 시 비밀번호를 다시 확인하고 서버 데이터와 접근 권한을 함께 삭제한 뒤 인증 계정을 삭제합니다. 마지막 단계에서 연결이 끊긴 경우 마이페이지에서 탈퇴를 다시 시도할 수 있습니다. 비회원으로 저장했던 원본은 로그아웃 후 나의 건강 기록 → 전체 기록 삭제에서 별도로 관리합니다.

### 실서비스 계정 없이 로컬에서 확인하기

1. Java 21과 Node.js를 준비하고 위의 두 npm ci 명령을 실행합니다. 프로젝트 루트에서 `npx firebase-tools emulators:start --only auth,database,functions --project demo-nuelbom`을 실행하고 세 에뮬레이터가 준비될 때까지 기다립니다.
2. 테스트용 작업 복사본의 `.env.local`에 아래 값을 넣고 새 터미널에서 `npm run dev -- --port 5186`을 실행합니다. http://127.0.0.1:5186/ 로 접속합니다. 테스트 모드는 로컬 개발 서버와 demo- 프로젝트에서만 작동합니다.

   ```dotenv
   VITE_FIREBASE_EMULATORS=true
   VITE_FIREBASE_PROJECT_ID=demo-nuelbom
   VITE_FIREBASE_API_KEY=demo-key
   VITE_FIREBASE_AUTH_DOMAIN=demo-nuelbom.firebaseapp.com
   VITE_FIREBASE_DATABASE_URL=https://demo-nuelbom-default-rtdb.firebaseio.com
   VITE_FIREBASE_APP_ID=demo-app
   ```

3. 가상의 example.invalid 주소를 사용합니다. 에뮬레이터는 실제 메일 대신 터미널에 인증·재설정 링크를 표시합니다. 두 가상 이용자의 권한과 탈퇴 처리는 `node tests/account-rules.mjs`로 확인합니다. 일반 회귀 검사는 `npm test`입니다.
4. 전체 브라우저 검사는 위 테스트 서버와 별도로 연결값을 비운 빌드를 `npm run preview -- --port 5187`로 실행합니다. Playwright Core 모듈과 Chromium 실행 파일을 준비하고 PLAYWRIGHT_CORE와 CHROMIUM_PATH를 지정한 다음 `node tests/account-browser.mjs`를 실행합니다. 관계형 대응 스키마는 PGlite 모듈을 PGLITE_MODULE에 지정하고 `node tests/account-sql.mjs`로 검사합니다.

## 실행
Node.js 22.12 이상과 npm이 필요합니다. 이 문서가 있는 폴더에서 실행하세요.

```sh
npm ci
npm run dev
```

터미널에 표시된 로컬 주소를 여세요. 기본 주소는 http://127.0.0.1:5173/ 입니다. 서버 종료는 Ctrl+C입니다.

## 빌드 및 결과 확인
```sh
npm run build
npm run preview
```

빌드는 TypeScript 검사 후 dist 폴더를 생성합니다. 정적 서버의 루트에서 서비스할 수 있으며 하위 페이지는 해시 주소를 사용합니다.

## 이용
홈에서 여섯 활동 중 하나를 선택하세요. 나의 건강 기록에서 활동 기록 저장을 켤 수 있습니다. 글자 크기와 즐겨찾기는 같은 브라우저에서 유지됩니다. 기본 콘텐츠는 Firebase 연결과 회원가입 없이 사용할 수 있습니다. 지원 범위와 확인 결과는 DEVELOPMENT.md에 기록했습니다.

## 두뇌 건강 놀이터
두뇌 건강 놀이터에서 놀이를 고르고 난이도를 선택하세요. 연습하기는 기록을 남기지 않으며, 본 놀이를 완료하면 참여 횟수와 소요 시간이 나의 건강 기록에 반영됩니다. 저장이 꺼져 있으면 새로고침할 때 활동 기록이 사라집니다. 게임별 자동화 검사는 프로젝트 루트에서 `npm test`로 실행합니다.

## 자산
정원과 활동 삽화는 이 프로젝트를 위해 생성했습니다. Pretendard 가변 글꼴과 라이선스는 public 폴더에 포함했습니다. 아이콘의 라이선스는 lucide-react 패키지에 포함됩니다.


## 4단계 콘텐츠와 영상 등록

마음 쉼터, 건강한 하루, 추억 여행에서 카테고리·제목·영상 길이로 콘텐츠를 찾을 수 있습니다. 즐겨찾기는 브라우저에 보관하고 최근 이용 목록은 이번 이용 중에만 표시합니다. 감사 활동의 입력은 화면을 나가면 지워집니다.

영상 데이터는 `src/library/catalog.ts`의 `catalog`에 있습니다. 제공 중인 숲길 영상은 늘봄케어 자체 제작 무음 WebM이며 한국어 WebVTT 자막을 포함합니다. 의자 체조 영상은 등록 예정입니다.

1. 영상·썸네일·자막을 사용할 권한을 확인합니다. 외부 파일이면 사이트에서 직접 재생하도록 제공자가 허용하는 HTTPS 미디어 파일 주소를 사용하세요. 현재 재생기는 WebM·MP4 등의 직접 재생 주소를 사용합니다. 유튜브 시청 페이지 주소나 영상 ID는 지원하지 않습니다.
2. 자체 파일은 `public/library/`에 넣습니다. 콘텐츠의 `video.src`에 사이트 기준 경로(예: 기존 영상의 `/library/stream.webm`) 또는 검증한 외부 파일 URL을 지정합니다. `poster`는 사용 허가된 썸네일, `source`는 실제 제작 기관 및 출처, `seconds`는 파일의 실제 초 단위 길이, `captions`는 한국어 WebVTT 경로입니다. 외부 영상을 사용할 때는 자막 파일을 같은 사이트에 두고 브라우저에서 실제 재생을 점검하세요.
3. 콘텐츠의 `id`, `area`, `category`, `title`, `paragraphs`를 채웁니다. 미등록 영상은 `src`, `seconds`, `captions`를 생략합니다. 등록 예정 안내가 표시되며 재생 버튼은 생기지 않습니다.
4. 개발 서버에서 모바일 화면 너비, 길이 표시, 자막, 재생과 전체화면, 목록 복귀를 확인하고 `npm run build`를 실행합니다.

## 최종판 수정 및 Netlify 배포

홈·라우팅·헤더는 `src/main.tsx`, 색상·레이아웃은 `src/style.css`, 게임 규칙과 문항은 `src/games`, 자체 점검 질문과 기관 주소는 `src/check/content.ts`에서 수정합니다. 콘텐츠 제목·분류·파일 연결은 `src/library/catalog.ts`에 있습니다. 새 콘텐츠 ID를 회원 즐겨찾기에 사용하려면 데이터베이스 규칙과 대응 SQL의 허용 목록도 함께 수정하세요. 설정 변경 후 `npm test`, `npm run build`를 실행합니다.

1. 이 폴더를 저장소의 루트 또는 Netlify의 Base directory로 지정합니다. 제출물에서 로컬 실행만 할 경우 `npm ci`와 `npm run dev`로 충분합니다.
2. **배포 승인을 받은 후** Netlify에서 기존 Git 저장소를 연결합니다. 루트의 netlify.toml에 Node.js 22, 빌드 명령 `npm run build`, 공개 폴더 `dist`가 설정되어 있습니다. 이미 빌드한 파일을 수동 업로드할 때는 dist 내용과 동일한 SPA fallback을 호스트에 설정하세요.
3. 비회원 서비스는 환경변수를 비워 둡니다. 회원 기능을 운영하려면 이 문서의 Firebase 연결 절차를 먼저 완료하고, Netlify의 빌드 환경에 .env.example의 웹용 VITE_FIREBASE_* 값 다섯 개를 설정합니다. VITE_FIREBASE_EMULATORS는 false로 두세요. 실제 도메인을 Firebase Authentication의 승인 도메인에 추가합니다. 서버 함수 설정은 Firebase에 따로 적용합니다.
4. Netlify 미리보기에서 홈, 해시 주소 `/#/activity/mind/stream`, 일반 주소 `/activity/mind/stream`을 직접 열고 새로고침합니다. netlify.toml의 200 rewrite는 존재하지 않는 파일 경로를 index.html로 보내고 앱이 일반 주소를 해시 경로로 변환합니다. 환경변수를 바꾸면 다시 빌드해야 합니다. 프로젝트와 함수의 외부 배포는 이번 작업에서 수행하지 않았습니다.

[Netlify의 Vite 배포 안내](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

최종 검증 범위, 테스트 재실행 방법, 미확인 사항은 [최종 QA 보고서](FINAL_REPORT.md)에 정리했습니다.
