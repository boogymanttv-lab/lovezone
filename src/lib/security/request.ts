import "server-only";

export function clientIp(req: Request | Headers) {
  const h = req instanceof Headers ? req : req.headers;
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

// Защита от CSRF за POST заявки от браузъра: Origin трябва да е нашият сайт
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // не-браузърни клиенти (webhook-ите имат собствена проверка на подпис)
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
