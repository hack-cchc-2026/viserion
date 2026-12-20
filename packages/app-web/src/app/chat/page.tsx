import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatScreen } from "./_components/ChatScreen";

export const metadata: Metadata = {
  title: "Chat · Leadway",
};

export default function ChatPage() {
  return (
    <Suspense>
      <ChatScreen />
    </Suspense>
  );
}
