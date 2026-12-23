import type { ReactNode } from "react";
import { MessengerShell } from "@/components/messenger/messenger-shell";

export default function MessagesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <MessengerShell />
      {children}
    </>
  );
}
