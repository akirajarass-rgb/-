import { AppShell } from "@/components/layout/app-shell";

/** Каркас кабинета клиента: меню + проверка, что вошёл именно клиент */
export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="client">{children}</AppShell>;
}
