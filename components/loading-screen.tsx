export function LoadingScreen({ label = "加载中" }: { label?: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-5 text-sm text-ink/60">
      {label}
    </main>
  );
}
