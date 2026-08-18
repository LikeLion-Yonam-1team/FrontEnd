# FE2

이 폴더는 회의 리스크 타임라인/사유 + 메시지 진단/리라이트 + 테마설정 화면 담당 코드입니다.

- `app/(main)/meeting/*`, `app/(main)/message/*`, `app/(main)/settings.tsx`
- integrated/frontend와 병합 시 `app/` 아래 파일들을 합치세요. (인증/프로젝트/선호 화면은 FE1에서 가져와야 합니다.)

## 반응형 / 공용 컨벤션
- `lib/responsive.ts`의 `useBreakpoint()` (mobile <768, tablet 768-1023, desktop >=1024)로 태블릿/데스크톱에서 `CONTENT_MAX_WIDTH`/`GRID_MAX_WIDTH`로 폭 제한 + 중앙 정렬, 주요 액션 버튼은 모바일에서만 sticky footer(그 외엔 인라인)로 배치합니다. `app/(main)/meeting/[projectId]/result.tsx`가 태블릿/데스크톱 2컬럼(리스트+상세) 레이아웃의 기준 예시입니다.
- 인라인 필드 에러는 `components/StateViews.tsx`의 `<FieldError />`, 서버 필드 에러는 `ApiRequestError.fields`를 사용합니다.
- 토큰 저장은 `lib/secureStorage.ts` (네이티브 SecureStore / 웹 AsyncStorage 폴백), 401 발생 시 `setOnUnauthorized`로 자동 로그아웃됩니다.
- 자세한 내용은 `../FE2.md`의 "반응형 규칙" 섹션 참고.

## 새 기능 / 공용 컴포넌트
- 신규 화면 `app/(main)/history/[projectId].tsx`(분석 히스토리, 탭+리스트+활동 탭), `app/(main)/culture/index.tsx`·`culture/[code].tsx`(문화 알아보기), `result.tsx`의 회의 추천 배지 + 복사/ics 다운로드, `new.tsx`(회의)의 자동 후보 추천, `new.tsx`(메시지)의 결과 복사, `settings.tsx`의 표시 이름/비밀번호 변경 섹션(성공 시 `useToast()`). 자세한 내용은 `../FE2.md` 참고.
- 새 공용 컴포넌트: `components/Avatar.tsx`, `components/Toast.tsx`(`useToast`), `lib/countries.ts`의 국기 이모지, `lib/theme.ts`의 `typography` 스케일, `lib/confirm.ts`(`confirmAction`), `lib/clipboard.ts`(`copyToClipboard`, 웹 전용), `lib/format.ts`의 `relativeTime`.
- 디자인 리프레시: `components/Icon.tsx`(신규, `@expo/vector-icons` Feather 래퍼)로 라인 아이콘 통일. 화면별 포인트 컬러 배분(회의=민트/메시지=코랄), 카드에 `borderColor: colors.border` 테두리, `typography.h3`/`meta` 스케일, 히스토리 활동 탭에 `Avatar` 적용. 자세한 내용은 `../FE2.md`의 "디자인 리프레시" 절 참고.
- i18n(한국어/영어): `lib/i18n.ts` + `context/LocaleContext.tsx`(`useLocale()`), 서버 텍스트는 번역 안 함. 자세한 내용은 `../FE2.md`의 "i18n" 절 참고.
