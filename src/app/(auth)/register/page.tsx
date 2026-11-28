import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { Field, Input } from "@/components/ui/field";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.auth.register };

export default function RegisterPage() {
  return (
    <AuthForm
      title={t.auth.register}
      submitLabel={t.auth.submitRegister}
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <Link href="/login" className="text-text underline underline-offset-4">{t.auth.submitLogin}</Link>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.auth.firstName}>
          <Input name="firstName" autoComplete="given-name" required />
        </Field>
        <Field label={t.auth.lastName}>
          <Input name="lastName" autoComplete="family-name" required />
        </Field>
      </div>
      <Field label={t.auth.phone}>
        <Input type="tel" name="phone" autoComplete="tel" required placeholder="+7 700 000 00 00" pattern="^\+?[0-9\s\-()]{10,18}$" />
      </Field>
      <Field label={t.auth.email}>
        <Input type="email" name="email" autoComplete="email" required placeholder="name@example.com" />
      </Field>
      <Field label={t.auth.password} hint="Минимум 8 символов">
        <Input type="password" name="password" autoComplete="new-password" required minLength={8} />
      </Field>
    </AuthForm>
  );
}
