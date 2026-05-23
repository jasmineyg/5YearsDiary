import { AppProvider } from "@/components/app-provider";
import { AppShell } from "@/components/app-shell";

export default function DiaryLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}
