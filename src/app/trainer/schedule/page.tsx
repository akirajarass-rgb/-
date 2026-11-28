import type { Metadata } from "next";
import { TrainerCalendar } from "@/components/schedule/trainer-calendar";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.trainer.schedule };

export default function SchedulePage() {
  return <TrainerCalendar />;
}
