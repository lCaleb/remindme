import { redirect } from "next/navigation";
import { financeOwner, withUserTransaction } from "@/lib/server/database";

export default async function OpenReminder({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let target = "/";
  if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(token)) {
    try {
      const owner = await financeOwner();
      const id = await withUserTransaction(owner, async client => (await client.query(
        `SELECT c.id FROM remindme.push_events e JOIN remindme.commitments c
           ON c.owner_id=e.owner_id AND c.id=e.commitment_id
         WHERE e.owner_id=$1 AND e.token=$2 AND e.expires_at>now()`, [owner,token])).rows[0]?.id);
      if (id) target = "/compromisos/" + id;
    } catch { /* Inicio revalida la sesión y permite recuperar la conexión. */ }
  }
  redirect(target);
}
