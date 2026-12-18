import { financeOwner, withUserTransaction } from "@/lib/server/database";
import { exportFinance } from "@/lib/server/finance-export";
import { financeFailure, privateHeaders } from "@/lib/server/finance-http";

export async function GET() {
  try {
    const owner = await financeOwner();
    const data = await withUserTransaction(owner, client => exportFinance(client, owner));
    return Response.json(data, { headers: {
      ...privateHeaders, "Content-Disposition": `attachment; filename="remindme-${new Date().toISOString().slice(0, 10)}.json"`,
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) { return financeFailure(error); }
}
