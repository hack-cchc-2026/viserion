"use client";

import { ArrowUp } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";

type MessageComposerProps = {
  placeholder: string;
  disabled?: boolean;
  suggestions?: readonly string[];
  onSend: (text: string) => Promise<unknown> | void;
};

export function MessageComposer({ placeholder, disabled, suggestions = [], onSend }: MessageComposerProps) {
  const [text, setText] = useState("");
  const empty = text.trim().length === 0;

  async function send(value: string = text) {
    const message = value.trim();
    if (!message || disabled) return;
    try {
      await onSend(message);
      setText("");
    } catch {
      return;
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

  function pickSuggestion(suggestion: string) {
    void send(suggestion);
  }

  const showSuggestions = empty && !disabled && suggestions.length > 0;

  return (
    <form
      onSubmit={submit}
      className="relative bg-fondo px-4 pt-1 pb-3 before:pointer-events-none before:absolute before:inset-x-0 before:-top-8 before:h-8 before:bg-linear-to-t before:from-fondo before:to-transparent"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
        {showSuggestions && (
          <ul
            aria-label="Preguntas sugeridas"
            className="-mx-4 flex animate-in gap-2 overflow-x-auto px-4 pb-1 duration-300 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 fade-in slide-in-from-bottom-1 [scrollbar-width:none] motion-reduce:animate-none"
          >
            {suggestions.map((suggestion) => (
              <li key={suggestion} className="shrink-0">
                <button
                  type="button"
                  onClick={() => pickSuggestion(suggestion)}
                  className="min-h-11 rounded-full border border-border bg-fondo px-4 text-sm whitespace-nowrap text-texto/75 transition-colors active:scale-95 hover:bg-muted hover:text-texto focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        )}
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
