import { currentAccount, listAddresses } from "@/lib/account";
import { json } from "@/lib/security/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// За предварително попълване на поръчката (само за влязъл клиент)
export async function GET() {
  const a = await currentAccount();
  if (!a) return json({ loggedIn: false });
  return json({ loggedIn: true, email: a.email, firstName: a.firstName, lastName: a.lastName, phone: a.phone, addresses: await listAddresses(a.id) });
}
