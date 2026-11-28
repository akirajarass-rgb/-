import type { Metadata } from "next";
import { ClientCard } from "@/components/clients/client-card";

export const metadata: Metadata = { title: "Карточка клиента" };

export default function ClientCardPage() {
  return <ClientCard />;
}
