import type { Metadata } from "next";
import { SettingsView } from "@/components/trainer/settings-view";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.trainer.settings };

export default function SettingsPage() {
  return <SettingsView />;
}
