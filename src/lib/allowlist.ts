export function isAllowedEmail(email: string, list = process.env.ALLOWED_EMAILS): boolean {
  const target = email.trim().toLowerCase();
  if (!target || !list) return false;
  return list.split(',').some((entry) => entry.trim().toLowerCase() === target);
}
