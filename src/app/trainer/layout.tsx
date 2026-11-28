import { AppShell } from "@/components/layout/app-shell";
import { trainer } from "@/lib/mock/data";

/** Каркас кабинета тренера */
export default function TrainerLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="trainer" userName={`${trainer.firstName} ${trainer.lastName}`}>
      {children}
    </AppShell>
  );
}
