export function dashboardReturn(value: string | null) {
  if (!value || /[\\\u0000-\u0020]/.test(value)) return '/dashboard';
  const path = value.split(/[?#]/, 1)[0];
  return /^\/dashboard(?:\/[a-z\d-]+)*\/?$/i.test(path) ? value : '/dashboard';
}
