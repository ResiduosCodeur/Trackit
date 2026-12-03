import AppHeader from "./AppHeader";

/** Page chrome shared by every signed-in screen: header + centred content column. */
export default function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen">
      <div className="mx-auto w-full max-w-5xl px-5 pb-16 sm:px-8">
        <AppHeader />
        <div className="flex flex-col gap-8 pt-2 sm:pt-4">{children}</div>
      </div>
    </main>
  );
}
