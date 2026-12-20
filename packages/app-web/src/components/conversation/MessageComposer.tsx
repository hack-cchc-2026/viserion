"use client";

import { ArrowUp } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";

type MessageComposerProps = {
  placeholder: string;
  disabled?: boolean;
  onSend: (text: string) => Promise<unknown> | void;
};

export function MessageComposer({ placeholder, disabled, onSend }: MessageComposerProps) {
  const [text, setText] = useState("");
  const empty = text.trim().length === 0;

  async function send() {
    const message = text.trim();
    if (!message || disabled) return;
    setText("");
    try {
      await onSend(message);
    } catch {
      setText((current) => current || message);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }

  function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void send();
  }

  return (
    <form
      onSubmit={submit}
      className="relative bg-fondo px-4 pt-1 pb-3 before:pointer-events-none before:absolute before:inset-x-0 before:-top-8 before:h-8 before:bg-linear-to-t before:from-fondo before:to-transparent"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
        <div className="flex items-end gap-2 rounded-3xl border border-border bg-fondo p-2 pl-4 shadow-md transition-colors focus-within:border-ring/60 has-disabled:opacity-60 dark:bg-superficie">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={sendOnEnter}
            placeholder={placeholder}
            aria-label={placeholder}
            disabled={disabled}
            rows={1}
            className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          />
          <Button
            type="submit"
            size="icon"
            className="size-11 shrink-0 rounded-full"
            aria-label="Enviar"
            title="Enviar"
            disabled={disabled || empty}
          >
            <ArrowUp aria-hidden className="size-5" />
          </Button>
        </div>
        <p className="text-center text-xs text-muted-foreground">Leadway propone. Terreno decide qué cambia en el plan.</p>
      </div>
    </form>
  );
}
