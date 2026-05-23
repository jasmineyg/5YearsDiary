"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, UserPlus } from "lucide-react";
import { ensureProfile } from "@/lib/data";
import { getSupabaseClient } from "@/lib/supabase";
import { SetupRequired } from "@/components/setup-required";

function safeNext(value: string | null) {
  return value?.startsWith("/") ? value : "/today";
}

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const supabase = getSupabaseClient();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [emoji, setEmoji] = useState("🙂");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace(next);
      }
    });
  }, [next, router, supabase]);

  if (!supabase) {
    return <SetupRequired />;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const authClient = supabase;
    if (!authClient) {
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (mode === "signin") {
        const { data, error: signInError } = await authClient.auth.signInWithPassword({
          email,
          password
        });
        if (signInError) {
          throw signInError;
        }
        if (data.user) {
          await ensureProfile(data.user);
        }
        router.push(next);
        return;
      }

      const { data, error: signUpError } = await authClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            nickname: nickname.trim() || email.split("@")[0],
            emoji_icon: emoji.trim() || "🙂"
          }
        }
      });
      if (signUpError) {
        throw signUpError;
      }

      if (data.session && data.user) {
        await ensureProfile(
          data.user,
          nickname.trim() || email.split("@")[0],
          emoji.trim() || "🙂"
        );
        router.push(next);
      } else {
        setMessage("注册成功。请先完成邮箱确认，然后回到这里登录。");
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "认证失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center bg-paper px-5 py-10">
      <div className="mb-7">
        <p className="text-sm font-medium text-leaf">五年日记</p>
        <h1 className="mt-1 text-3xl font-semibold">记录今天，也重逢往年今天</h1>
      </div>

      <div className="rounded-lg border border-mist bg-white p-4 shadow-soft">
        <div className="mb-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`h-10 rounded-lg text-sm ${
              mode === "signin" ? "bg-ink text-white" : "bg-paper text-ink/65"
            }`}
          >
            登录
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`h-10 rounded-lg text-sm ${
              mode === "signup" ? "bg-ink text-white" : "bg-paper text-ink/65"
            }`}
          >
            注册
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs text-ink/55">邮箱</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="h-11 w-full rounded-lg border border-mist bg-paper px-3 text-sm outline-none focus:border-leaf"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-ink/55">密码</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={6}
              className="h-11 w-full rounded-lg border border-mist bg-paper px-3 text-sm outline-none focus:border-leaf"
            />
          </label>

          {mode === "signup" ? (
            <div className="grid grid-cols-[4.5rem_1fr] gap-3">
              <label>
                <span className="mb-1 block text-xs text-ink/55">Emoji</span>
                <input
                  value={emoji}
                  onChange={(event) => setEmoji(event.target.value.slice(0, 8))}
                  className="h-11 w-full rounded-lg border border-mist bg-paper px-3 text-center text-2xl outline-none focus:border-leaf"
                />
              </label>
              <label>
                <span className="mb-1 block text-xs text-ink/55">昵称</span>
                <input
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value.slice(0, 40))}
                  placeholder="你的名字"
                  className="h-11 w-full rounded-lg border border-mist bg-paper px-3 text-sm outline-none focus:border-leaf"
                />
              </label>
            </div>
          ) : null}

          {message ? <p className="rounded-lg bg-leaf/10 p-3 text-sm text-leaf">{message}</p> : null}
          {error ? <p className="rounded-lg bg-coral/10 p-3 text-sm text-coral">{error}</p> : null}

          <button
            type="submit"
            disabled={busy}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink text-sm font-semibold text-white disabled:opacity-55"
          >
            {mode === "signin" ? (
              <LogIn size={17} aria-hidden="true" />
            ) : (
              <UserPlus size={17} aria-hidden="true" />
            )}
            {busy ? "处理中..." : mode === "signin" ? "登录" : "注册"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-paper" />}>
      <AuthContent />
    </Suspense>
  );
}
