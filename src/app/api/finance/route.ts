import { financeOwner, withUserTransaction } from "@/lib/server/database";
import { readFinance } from "@/lib/server/finance-state";
import { executeFinance } from "@/lib/server/finance-commands";
import { decodeFinance, encodeFinance } from "@/lib/finance-wire";
import { financeBody,financeFailure,privateHeaders } from "@/lib/server/finance-http";
import { FinanceError } from "@/lib/server/finance-error";

export async function GET(request: Request) {
  try {
    const owner = await financeOwner(request);
    return Response.json(encodeFinance(await withUserTransaction(owner, client => readFinance(client,owner))), { headers: privateHeaders });
  } catch (error) { return financeFailure(error); }
}
export async function POST(request: Request) {
  try {
    const owner = await financeOwner(request);
    const body = await financeBody(request);
    let command: unknown;
    try { command = decodeFinance(body); } catch { throw new FinanceError(422,"INVALID_AMOUNT","Revisa los importes de la operación."); }
    return Response.json(encodeFinance(await withUserTransaction(owner, client => executeFinance(client,owner,command))), { headers: privateHeaders });
  } catch (error) { return financeFailure(error); }
}
