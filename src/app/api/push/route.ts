import { financeOwner, withUserTransaction } from "@/lib/server/database";
import { financeBody, financeFailure, privateHeaders } from "@/lib/server/finance-http";
import { managePush } from "@/lib/server/push-devices";
import { FinanceError } from "@/lib/server/finance-error";

export async function POST(request: Request) {
  try {
    const owner = await financeOwner(request);
    const data = await financeBody(request, 4096);
    const publicKey = process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT && process.env.VAPID_PUBLIC_KEY;
    if (!publicKey && (data as {action?: string} | null)?.action === "enable")
      throw new FinanceError(503, "PUSH_DISABLED", "Los avisos todavía no están disponibles.");
    const enabled = await withUserTransaction(owner, client => managePush(client, owner, data));
    return Response.json({ enabled, publicKey: publicKey || null }, { headers: privateHeaders });
  } catch (error) { return financeFailure(error); }
}
