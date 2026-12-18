export function safeReturnTo(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) return "/";
  try {
    const url = new URL(value, "https://remindme.invalid");
    if (url.origin !== "https://remindme.invalid" || url.pathname.startsWith("/auth") || url.pathname.startsWith("/api")) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

export function userDemoKey(userId: string): string {
  return `remindme.demo.v1.user.${encodeURIComponent(userId)}`;
}
