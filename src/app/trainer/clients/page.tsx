import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import { ClientList, type ClientListItem } from "@/components/clients/client-list";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { t } from "@/i18n";
import { clients } from "@/lib/mock/data";
import { activeMembership, getPlan } from "@/lib/mock/queries";

export const metadata: Metadata = { title: t.nav.trainer.clients };

export default function ClientsPage() {
  const items: ClientListItem[] = clients.map((c) => {
    const m = activeMembership(c.id);
    return {
      id: c.id,
      firstName: c.firstName,
      lastName: c.lastName,
      phone: c.phone,
      planName: m ? getPlan(m.planId).name.replace("Абонемент на ", "") : null,
      left: m ? m.sessionsTotal - m.sessionsUsed : null,
    };
  });

  return (
    <>
      <PageHeader
        title={t.nav.trainer.clients}
        subtitle={`Всего: ${clients.length}`}
        action={
          <Button size="sm" variant="secondary" disabled title="Клиенты регистрируются сами; ручное добавление — на этапе 3">
            <UserPlus size={16} strokeWidth={1.5} aria-hidden />
            {t.actions.add}
          </Button>
        }
      />
      <ClientList items={items} />
    </>
  );
}
