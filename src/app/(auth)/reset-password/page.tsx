import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { Field, Input } from "@/components/ui/field";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.auth.reset };

export default function ResetPasswordPage() {
  return (
    <AuthForm
      title={t.auth.reset}
      submitLabel={t.auth.submitReset}
      footer={<Link href="/login" className="text-text underline underline-offset-4">{t.actions.back}</Link>}
    >
      <p className="text-sm text-muted">Укажите почту — мы отправим ссылку для создания нового пароля.</p>
      <Field label={t.auth.email}>
        <Input type="email" name="email" autoComplete="email" required placeholder="name@example.com" />
      </Field>
    </AuthForm>
  );
}
