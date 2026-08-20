# FE1 — 인증 / 프로젝트·팀원 관리 / 개인 근무 선호 화면

## 실행
```bash
cd FE1
npm install
cp .env.example .env   # EXPO_PUBLIC_API_BASE_URL을 BE1 로컬 서버 주소로 맞추기
npx expo start
```

## 담당 파일
- `app/(auth)/login.tsx`, `app/(auth)/signup.tsx`
- `app/(main)/projects/index.tsx` (목록)
- `app/(main)/projects/[id]/index.tsx` (상세 + 팀원 목록)
- `app/(main)/projects/[id]/members/add.tsx` (팀원 추가)
- `app/(main)/preferences/[projectId].tsx` (개인 근무 선호)

## 공용 (FE2와 공유, 함부로 바꾸지 말 것)
`lib/api.ts`, `lib/theme.ts`, `lib/responsive.ts`, `lib/secureStorage.ts`,
`context/AuthContext.tsx`, `context/ThemeContext.tsx`, `components/StateViews.tsx`
