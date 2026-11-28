import { AppShell } from "@/components/layout/app-shell";

/** Каркас кабинета тренера: меню + проверка, что вошёл именно тренер */
export default function TrainerLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="trainer">{children}</AppShell>;
}
