import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Room } from "@/components/interview/room";
import { requireUser } from "@/server/auth/session";
import { AppError } from "@/server/services/errors";
import { interviewStatus } from "@/server/services/interview";

export const metadata: Metadata = { title: "Interview room", robots: { index: false } };

export default async function RoomPage({ params }: PageProps<"/dashboard/interview/[id]/room">) {
  const user = await requireUser();
  const { id } = await params;
  const s = await interviewStatus(user.id, id).catch((err) => {
    if (err instanceof AppError) notFound();
    throw err;
  });
  if (s.status !== "active") redirect(`/dashboard/interview/${id}`);
  return <Room id={s.id} role={s.role} company={s.company} secure={s.secure} total={s.questionCount} minutes={s.minutes} />;
}
