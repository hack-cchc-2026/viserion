"use client";

import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type MessageComposerProps = {
  placeholder: string;
  disabled?: boolean;
  onSend: (text: string) => Promise<unknown> | void;
};

export function MessageComposer({ placeholder, disabled, onSend }: MessageComposerProps) {
  const [text, setText] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message) return;
    try {
      await onSend(message);
      setText("");
    } catch {
      return;
    }
  }

  return (
    <form onSubmit={submit} className="border-t border-border bg-fondo px-4 py-3">
      <div className="mx-auto flex w-full max-w-3xl items-center gap-2">
      <Input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        disabled={disabled}
        className="h-11 flex-1 px-3"
      />
      <Button type="submit" size="icon" className="size-11" aria-label="Enviar" title="Enviar" disabled={disabled}>
        <Send aria-hidden />
      </Button>
      </div>
    </form>
  );
}
