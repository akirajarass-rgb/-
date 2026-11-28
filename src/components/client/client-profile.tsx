"use client";

import { Camera, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { Avatar, PageHeader } from "@/components/ui/misc";
import { t } from "@/i18n";
import { formatDateShort } from "@/lib/date";
import { updateClientProfile } from "@/lib/domain/rules";
import { act, useApp } from "@/lib/store/app-context";
import { ResetDemoCard } from "@/components/shared/reset-demo";

export function ClientProfile() {
  const { me, logout } = useApp();
  const client = me!;

  return (
    <>
      <PageHeader title="Профиль" subtitle={`В AKIRA FITNESS с ${formatDateShort(client.registeredAt)}`} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col items-center text-center">
          <Avatar firstName={client.firstName} lastName={client.lastName} size="lg" />
          <div className="mt-3 text-lg font-medium">
            {client.firstName} {client.lastName}
          </div>
          <div className="text-sm text-muted">{client.email}</div>
          <Button variant="outline" size="sm" className="mt-4" disabled title="Фото будут храниться на сервере — после подключения базы">
            <Camera size={16} strokeWidth={1.5} aria-hidden />
            Изменить фото
          </Button>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle>Личные данные</CardTitle>
          {/* key — чтобы форма обновилась, если данные поменялись в другой вкладке */}
          <form
            key={`${client.firstName}${client.lastName}${client.phone}${client.email}`}
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              act(
                (s) =>
                  updateClientProfile(s, {
                    clientId: client.id,
                    firstName: String(f.get("firstName")),
                    lastName: String(f.get("lastName")),
                    phone: String(f.get("phone")),
                    email: String(f.get("email")),
                  }),
                "Данные сохранены",
              );
            }}
          >
            <Field label={t.auth.firstName}>
              <Input name="firstName" defaultValue={client.firstName} autoComplete="given-name" required maxLength={40} />
            </Field>
            <Field label={t.auth.lastName}>
              <Input name="lastName" defaultValue={client.lastName} autoComplete="family-name" required maxLength={40} />
            </Field>
            <Field label={t.auth.phone}>
              <Input name="phone" type="tel" defaultValue={client.phone} autoComplete="tel" required />
            </Field>
            <Field label={t.auth.email}>
              <Input name="email" type="email" defaultValue={client.email} autoComplete="email" required />
            </Field>
            <Field label="Язык интерфейса" hint="Казахский и английский появятся позже">
              <Select defaultValue="ru">
                <option value="ru">Русский</option>
                <option value="kk" disabled>Қазақша — скоро</option>
                <option value="en" disabled>English — soon</option>
              </Select>
            </Field>
            <div className="flex items-end">
              <Button type="submit" className="w-full sm:w-auto">{t.actions.save}</Button>
            </div>
          </form>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-medium">Выход</div>
            <div className="text-sm text-muted">Данные останутся в этом браузере</div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
          >
            <LogOut size={16} strokeWidth={1.5} aria-hidden />
            {t.nav.logout}
          </Button>
        </Card>
        <ResetDemoCard />
      </div>
    </>
  );
}
