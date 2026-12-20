"use client";

import { ChevronLeft, MessageSquare } from "lucide-react";
import { useEffect, useRef } from "react";
import { NotificationStatusBadge } from "@/components/status/NotificationStatusBadge";
import { Button } from "@/components/ui/button";
import type { InboxNotification } from "@/lib/contracts/inbox.schemas";
import { dayAndTime } from "@/lib/format/dates";

type NotificationDetailProps = {
  notification: InboxNotification;
  onBack: () => void;
  onOpenChat: () => void;
};

export function NotificationDetail({ notification, onBack, onOpenChat }: NotificationDetailProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [notification.notificationId]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3">
      <Button variant="ghost" className="h-11 self-start px-2" onClick={onBack}>
        <ChevronLeft aria-hidden />
        Notificaciones
      </Button>
      <article className="mt-2 flex flex-col gap-3 rounded-xl border border-border bg-background px-4 py-4">
        <NotificationStatusBadge status={notification.status} />
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-lg font-bold leading-snug outline-none">
          {notification.title}
        </h3>
        <p className="lw-tabular text-xs text-muted-foreground">
          {notification.actorName} · {dayAndTime(notification.occurredAt)}
        </p>
        <p className="lw-tabular text-sm leading-relaxed">{notification.summary}</p>
        {notification.evidence.length > 0 && (
          <dl className="flex flex-col gap-2 rounded-lg bg-muted px-3 py-3 text-sm">
            {notification.evidence.map(({ label, value }) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="lw-tabular font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {notification.note && <p className="text-xs text-muted-foreground">{notification.note}</p>}
        {notification.action === "open_chat" && (
          <Button className="h-11 lg:hidden" onClick={onOpenChat}>
            <MessageSquare aria-hidden />
            Ver en el chat
          </Button>
        )}
        {notification.action === "register_report" && (
          <div className="flex flex-col gap-1">
            <Button className="h-11" disabled aria-describedby="register-report-help">
              Registrar parte
            </Button>
            <p id="register-report-help" className="text-xs text-muted-foreground">
              El registro del parte diario todavía no está disponible.
            </p>
          </div>
        )}
      </article>
    </div>
  );
}
