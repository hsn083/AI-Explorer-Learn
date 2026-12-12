import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppFloatingButton } from "@/components/layout/WhatsAppFloatingButton";

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 px-4 pb-12 pt-24 sm:pb-16 sm:pt-28">{children}</main>
      <Footer />
      <WhatsAppFloatingButton />
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mx-auto mb-8 max-w-3xl text-center sm:mb-12">
      <h1 className="mb-3 break-words text-3xl font-bold text-text sm:text-4xl">{title}</h1>
      {subtitle && <p className="break-words text-base text-slate-600 sm:text-lg">{subtitle}</p>}
    </div>
  );
}
