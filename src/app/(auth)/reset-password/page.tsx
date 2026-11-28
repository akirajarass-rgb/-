import type { Metadata } from "next";
import { ResetForm } from "@/components/auth/auth-form";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.auth.reset };

export default function Page() {
  return <ResetForm />;
}
