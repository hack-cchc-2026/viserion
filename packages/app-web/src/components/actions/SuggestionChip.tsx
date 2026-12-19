"use client";

import { Button } from "@/components/ui/button";

type SuggestionChipProps = {
  label: string;
  value: string;
  onSelect?: (value: string) => void;
};

export function SuggestionChip({ label, value, onSelect }: SuggestionChipProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="rounded-full border-dashed text-muted-foreground"
      onClick={() => onSelect?.(value)}
    >
      {label}
    </Button>
  );
}
