import { Lock } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/status/EmptyState";
import { Button } from "@/components/ui/button";

type AccessDeniedProps = {
  homeHref: string;
  homeLabel: string;
};

export function AccessDenied({ homeHref, homeLabel }: AccessDeniedProps) {
  return (
    <EmptyState
      icon={Lock}
      title="No tienes acceso a esta vista"
      description="Tu cargo no permite ver esta información."
      action={
        <Button asChild variant="outline" className="h-11">
          <Link href={homeHref}>{homeLabel}</Link>
        </Button>
      }
    />
  );
}
