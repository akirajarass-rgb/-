"use client";

import { ChevronRight, Search, UserX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { Pill } from "@/components/ui/status-badge";

export interface ClientListItem {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  planName: string | null;
  left: number | null;
}

/** Список клиентов с мгновенным поиском по имени и телефону */
export function ClientList({ items }: { items: ClientListItem[] }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const digits = query.replace(/\D/g, "");
  const filtered = items.filter(
    (c) =>
      !query ||
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(query) ||
      (digits.length > 0 && c.phone.replace(/\D/g, "").includes(digits)),
  );

  return (
    <>
      <div className="relative mb-4">
        <Search size={18} strokeWidth={1.5} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" aria-hidden />
        <Input
          type="search"
          placeholder="Поиск по имени или телефону"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="pl-10"
          aria-label="Поиск клиентов"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={UserX} title="Никого не нашли" text="Попробуйте изменить запрос." />
      ) : (
        <Card className="p-0 sm:p-0">
          {filtered.map((c) => (
            <Link
              key={c.id}
              href={`/trainer/clients/${c.id}`}
              className="flex items-center gap-3 border-b border-line/60 px-4 py-3.5 transition-colors last:border-0 hover:bg-card-hover sm:px-5"
            >
              <Avatar firstName={c.firstName} lastName={c.lastName} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">
                  {c.firstName} {c.lastName}
                </div>
                <div className="truncate text-sm text-muted">{c.phone}</div>
              </div>
              {c.planName ? (
                <Pill className="hidden sm:inline-flex">
                  {c.planName} · осталось {c.left}
                </Pill>
              ) : (
                <Pill>нет абонемента</Pill>
              )}
              <ChevronRight size={18} strokeWidth={1.5} className="text-muted" aria-hidden />
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}
