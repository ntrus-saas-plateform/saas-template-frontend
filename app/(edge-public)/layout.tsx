import type { ReactNode } from "react";
import { EdgeSessionProvider } from "@/providers/edge-session-provider";

export default function EdgePublicLayout({ children }: { children: ReactNode }) {
  return <EdgeSessionProvider>{children}</EdgeSessionProvider>;
}
