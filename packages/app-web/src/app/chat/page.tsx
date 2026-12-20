import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatScreen } from "./_components/ChatScreen";
import { RoleGate } from "@/components/access/RoleGate";

export const metadata: Metadata = {
  title: "Chat · Leadway",
};

export default function ChatPage() {
  return (
    <Suspense>
      <RoleGate roles={["site_manager"]}>
        <ChatScreen />
      </RoleGate>
    </Suspense>
  );
}
