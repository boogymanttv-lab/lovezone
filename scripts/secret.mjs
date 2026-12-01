// Генерира случаен ключ за APP_SECRET / ADMIN_SETUP_TOKEN / CRON_SECRET
import { randomBytes } from "crypto";
console.log(randomBytes(32).toString("base64url"));
