import Link from "next/link";
import { Database, FileCode2 } from "lucide-react";

export function SetupRequired() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="rounded-lg border border-mist bg-white p-5 shadow-soft">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-mist text-leaf">
          <Database size={22} aria-hidden="true" />
        </div>
        <h1 className="text-xl font-semibold">需要配置 Supabase</h1>
        <p className="mt-2 text-sm leading-6 text-ink/70">
          本地应用已可启动。请先创建 Supabase 项目，运行
          <span className="mx-1 rounded bg-paper px-1.5 py-0.5 font-mono text-xs">
            supabase/schema.sql
          </span>
          ，再把项目 URL 和 anon key 写入
          <span className="mx-1 rounded bg-paper px-1.5 py-0.5 font-mono text-xs">
            .env.local
          </span>
          。
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-white"
        >
          <FileCode2 size={17} aria-hidden="true" />
          返回登录页
        </Link>
      </div>
    </main>
  );
}
