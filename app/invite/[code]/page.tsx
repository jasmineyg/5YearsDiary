"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ensureProfile, joinGroupByInvite } from "@/lib/data";
import { getSupabaseClient } from "@/lib/supabase";
import { LoadingScreen } from "@/components/loading-screen";
import { SetupRequired } from "@/components/setup-required";

export default function InvitePage({ params }: { params: { code: string } }) {
  const router = useRouter();
  const supabase = getSupabaseClient();
  const [error, setError] = useState("");

  useEffect(() => {
    const authClient = supabase;
    if (!authClient) {
      return;
    }

    async function join() {
      const {
        data: { session }
      } = await authClient!.auth.getSession();

      if (!session) {
        router.replace(`/auth?next=${encodeURIComponent(`/invite/${params.code}`)}`);
        return;
      }

      try {
        await ensureProfile(session.user);
        const groupId = await joinGroupByInvite(params.code);
        localStorage.setItem("five-years-diary:active-group", groupId);
        router.replace("/today");
      } catch (joinError) {
        setError(joinError instanceof Error ? joinError.message : "加入失败");
      }
    }

    void join();
  }, [params.code, router, supabase]);

  if (!supabase) {
    return <SetupRequired />;
  }

  if (error) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center bg-paper px-5">
        <div className="rounded-lg border border-mist bg-white p-5 shadow-soft">
          <h1 className="text-xl font-semibold">无法加入小组</h1>
          <p className="mt-2 text-sm text-coral">{error}</p>
        </div>
      </main>
    );
  }

  return <LoadingScreen label="正在处理邀请..." />;
}
