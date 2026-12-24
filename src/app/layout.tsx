import type { ReactNode } from "react";

// <html> is rendered in [locale]/layout.tsx, where the language is known.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
