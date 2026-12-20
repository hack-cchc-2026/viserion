import type { ReactNode } from "react";

export default function WorksitesLayout({ children }: { children: ReactNode }) {
  return <div className="flex min-h-full flex-1 flex-col bg-fondo text-texto">{children}</div>;
}
