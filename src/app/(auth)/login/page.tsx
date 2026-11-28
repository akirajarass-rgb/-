import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/auth-form";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.auth.login };

export default function Page() {
  return <LoginForm />;
}
