import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/booking-flow";
import { t } from "@/i18n";

export const metadata: Metadata = { title: t.nav.client.book };

export default function BookPage() {
  return <BookingFlow />;
}
