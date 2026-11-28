import type { Metadata } from "next";
import { MyTrainings } from "@/components/booking/my-trainings";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { t } from "@/i18n";
import { DEMO_CLIENT_ID } from "@/lib/mock/data";
import { pastClientBookings, upcomingClientBookings } from "@/lib/mock/queries";

export const metadata: Metadata = { title: t.nav.client.trainings };

export default function MyTrainingsPage() {
  return (
    <>
      <PageHeader
        title="Мои тренировки"
        subtitle="Ваши записи и история посещений"
        action={<ButtonLink href="/client/book" size="sm">{t.actions.book}</ButtonLink>}
      />
      <MyTrainings upcoming={upcomingClientBookings(DEMO_CLIENT_ID)} history={pastClientBookings(DEMO_CLIENT_ID)} />
    </>
  );
}
