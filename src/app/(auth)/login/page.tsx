import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { Field, Input } from "@/components/ui/field";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.auth.login };

export default function LoginPage() {
  return (
    <AuthForm
      title={t.auth.login}
      submitLabel={t.auth.submitLogin}
      footer={
        <>
          {t.auth.noAccount}{" "}
          <Link href="/register" className="text-text underline underline-offset-4">{t.auth.register}</Link>
        </>
      }
    >
      <Field label={t.auth.email}>
        <Input type="email" name="email" autoComplete="email" required placeholder="name@example.com" />
      </Field>
      <Field label={t.auth.password}>
        <Input type="password" name="password" autoComplete="current-password" required minLength={8} />
      </Field>
      <div className="text-right">
        <Link href="/reset-password" className="text-sm text-muted hover:text-text">{t.auth.forgot}</Link>
      </div>
    </AuthForm>
  );
}
