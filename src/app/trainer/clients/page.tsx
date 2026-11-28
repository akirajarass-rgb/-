import type { Metadata } from "next";
import { ClientList } from "@/components/clients/client-list";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.trainer.clients };

export default function ClientsPage() {
  return <ClientList />;
}
