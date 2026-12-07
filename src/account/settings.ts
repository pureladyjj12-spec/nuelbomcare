const env = import.meta.env;
export const config = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim(),
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  databaseURL: env.VITE_FIREBASE_DATABASE_URL?.trim(),
  appId: env.VITE_FIREBASE_APP_ID?.trim(),
};
export const configured = Object.values(config).every(Boolean);
export function errorText(error: unknown) {
  const code = (error as { code?: string })?.code || "";
  if (/credential|wrong-password|user-not-found|invalid-login/.test(code))
    return "이메일과 비밀번호를 다시 확인해 주세요.";
  if (/email-already-in-use/.test(code))
    return "이 이메일로 가입할 수 없습니다. 로그인이나 비밀번호 재설정을 이용해 주세요.";
  if (/weak-password|password-does-not-meet/.test(code))
    return "더 긴 비밀번호를 입력해 주세요. 영문, 숫자, 기호를 함께 사용할 수 있습니다.";
  if (/too-many-requests/.test(code))
    return "시도가 많습니다. 잠시 뒤 다시 시도해 주세요.";
  if (/invalid-email/.test(code)) return "이메일 형식을 확인해 주세요.";
  if (/requires-recent-login/.test(code))
    return "다시 로그인한 뒤 탈퇴를 진행해 주세요.";
  if (/PERMISSION_DENIED|permission-denied/i.test(code))
    return "계정 데이터 접근 권한을 확인하지 못했습니다. 이메일 인증과 서버 연결을 확인해 주세요.";
  return "요청을 마치지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.";
}
