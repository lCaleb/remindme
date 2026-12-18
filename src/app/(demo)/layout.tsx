import { DemoProvider } from "@/components/finance/demo-provider";
import { FinanceWorkspace } from "@/components/finance/finance-workspace";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getVerifiedSession, isDemoMode } from "@/lib/auth/server";
import { SessionControls } from "@/components/auth/session-controls";
import { SessionBoundary } from "@/components/auth/session-boundary";

export default async function DemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  if (!isDemoMode()) {
    let session;
    try { session = await getVerifiedSession(); }
    catch { redirect("/auth/sign-in?error=session"); }
    if (!session) redirect("/auth/sign-in");
    return <SessionBoundary userId={session.user.id}><DemoProvider key={session.user.id} remote userId={session.user.id}><FinanceWorkspace sessionControls={<SessionControls userId={session.user.id} name={session.user.name || session.user.email} email={session.user.email} image={session.user.image} />}>{children}</FinanceWorkspace></DemoProvider></SessionBoundary>;
  }
  return (
    <DemoProvider>
      <FinanceWorkspace>{children}</FinanceWorkspace>
    </DemoProvider>
  );
}
