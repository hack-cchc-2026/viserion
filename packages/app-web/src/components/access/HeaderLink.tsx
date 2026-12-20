import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type HeaderLinkProps = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export function HeaderLink({ href, label, icon: Icon }: HeaderLinkProps) {
  return (
    <Button asChild variant="outline" size="icon" className="size-11 rounded-full">
      <Link href={href} aria-label={label} title={label}>
        <Icon aria-hidden />
      </Link>
    </Button>
  );
}
