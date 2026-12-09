import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getServerSession } from "@/lib/session";

async function RootSessionRedirect(): Promise<null> {
  const session = await getServerSession();
  redirect(session ? "/hoje" : "/auth");
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <RootSessionRedirect />
    </Suspense>
  );
}
