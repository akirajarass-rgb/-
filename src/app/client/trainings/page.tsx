import type { Metadata } from "next";
import { MyTrainings } from "@/components/booking/my-trainings";

export const metadata: Metadata = { title: "Мои тренировки" };

export default function MyTrainingsPage() {
  return <MyTrainings />;
}
