import { AppShell } from "@/components/layout/app-shell";
import { DEMO_CLIENT_ID } from "@/lib/mock/data";
import { getClient } from "@/lib/mock/queries";

/** Каркас кабинета клиента: меню + область страницы */
export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const me = getClient(DEMO_CLIENT_ID)!;
  return (
    <AppShell role="client" userName={`${me.firstName} ${me.lastName}`}>
      {children}
    </AppShell>
  );
}
