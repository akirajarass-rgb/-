import { Camera, LogOut } from "lucide-react";
import type { Metadata } from "next";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { Avatar, PageHeader } from "@/components/ui/misc";
import { t } from "@/i18n";
import { formatDateShort } from "@/lib/date";
import { DEMO_CLIENT_ID } from "@/lib/mock/data";
import { getClient } from "@/lib/mock/queries";

export const metadata: Metadata = { title: t.nav.client.profile };

export default function ProfilePage() {
  const me = getClient(DEMO_CLIENT_ID)!;

  return (
    <>
      <PageHeader title="Профиль" subtitle={`В AKIRA FITNESS с ${formatDateShort(me.registeredAt)}`} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col items-center text-center">
          <Avatar firstName={me.firstName} lastName={me.lastName} size="lg" />
          <div className="mt-3 text-lg font-medium">
            {me.firstName} {me.lastName}
          </div>
          <div className="text-sm text-muted">{me.email}</div>
          <Button variant="outline" size="sm" className="mt-4" disabled title="Загрузка фото — на этапе 3">
            <Camera size={16} strokeWidth={1.5} aria-hidden />
            Изменить фото
          </Button>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle>Личные данные</CardTitle>
          <form className="grid gap-4 sm:grid-cols-2">
            <Field label={t.auth.firstName}>
              <Input defaultValue={me.firstName} autoComplete="given-name" />
            </Field>
            <Field label={t.auth.lastName}>
              <Input defaultValue={me.lastName} autoComplete="family-name" />
            </Field>
            <Field label={t.auth.phone}>
              <Input type="tel" defaultValue={me.phone} autoComplete="tel" />
            </Field>
            <Field label={t.auth.email}>
              <Input type="email" defaultValue={me.email} autoComplete="email" />
            </Field>
            <Field label="Язык интерфейса" hint="Казахский и английский появятся позже">
              <Select defaultValue="ru">
                <option value="ru">Русский</option>
                <option value="kk" disabled>Қазақша — скоро</option>
                <option value="en" disabled>English — soon</option>
              </Select>
            </Field>
            <div className="flex items-end">
              <Button type="button" className="w-full sm:w-auto">{t.actions.save}</Button>
            </div>
          </form>
        </Card>
      </div>

      <Card className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-medium">Пароль</div>
          <div className="text-sm text-muted">Смена пароля через ссылку на почту</div>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/reset-password" variant="outline" size="sm">Сменить пароль</ButtonLink>
          <ButtonLink href="/" variant="ghost" size="sm">
            <LogOut size={16} strokeWidth={1.5} aria-hidden />
            {t.nav.logout}
          </ButtonLink>
        </div>
      </Card>
    </>
  );
}
