"use client";

import { Inbox } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { NotificationDetail } from "./NotificationDetail";
import { NotificationStatusBadge } from "@/components/status/NotificationStatusBadge";
import { EmptyState } from "@/components/status/EmptyState";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { useInbox } from "@/hooks/use-inbox";
import type { InboxNotification } from "@/lib/contracts/inbox.schemas";
import { dayAndTime } from "@/lib/format/dates";
import { cn } from "@/lib/utils";
import { useChatUiStore } from "@/stores/chat-ui-store-provider";
import type { InboxFilter } from "@/stores/chat-ui-store";

const NOTIFICATION_PARAM = "aviso";

const filters: { value: InboxFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "pending", label: "Pendientes" },
];

function useSelectedNotification() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function select(notificationId: string | null) {
    const params = new URLSearchParams(searchParams);
    if (notificationId) params.set(NOTIFICATION_PARAM, notificationId);
    else params.delete(NOTIFICATION_PARAM);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return { selectedId: searchParams.get(NOTIFICATION_PARAM), select };
}

export function InboxPanel() {
  const inbox = useInbox();
  const filter = useChatUiStore((store) => store.inboxFilter);
  const setFilter = useChatUiStore((store) => store.setInboxFilter);
  const showPanel = useChatUiStore((store) => store.showPanel);
  const { selectedId, select } = useSelectedNotification();

  if (inbox.isPending) {
    return (
      <p role="status" className="px-4 py-6 text-center text-sm text-muted-foreground">
        Cargando notificaciones…
      </p>
    );
  }

  if (inbox.isError) {
    return (
      <div className="flex flex-col gap-3 px-4 py-4">
        <Notice tone="error">{inbox.error.message}</Notice>
        <Button variant="outline" className="h-11" onClick={() => inbox.refetch()}>
          Reintentar
        </Button>
      </div>
    );
  }

  const { notifications, agentPaused } = inbox.data;
  const selected = notifications.find((item) => item.notificationId === selectedId);

  if (selected) {
    return (
      <NotificationDetail
        notification={selected}
        onBack={() => select(null)}
        onOpenChat={() => showPanel("chat")}
      />
    );
  }

  const pendingCount = notifications.filter((item) => item.pending).length;
  const visible = filter === "pending" ? notifications.filter((item) => item.pending) : notifications;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex gap-2 px-4 pt-3" role="group" aria-label="Filtrar notificaciones">
        {filters.map(({ value, label }) => (
          <Button
            key={value}
            variant={filter === value ? "default" : "outline"}
            className="h-11 flex-1"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
            {value === "pending" && <span className="lw-tabular">({pendingCount})</span>}
          </Button>
        ))}
      </div>
      {agentPaused && (
        <div className="px-4 pt-3">
          <Notice tone="info">
            <strong>Agente en pausa.</strong> Las propuestas quedan bloqueadas hasta que administración lo reanude.
          </Notice>
        </div>
      )}
      {visible.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-8">
          <EmptyState
            icon={Inbox}
            title="No tienes pendientes"
            description="Lo que espera tu decisión aparece aquí. Las demás notificaciones son de seguimiento."
            action={
              <Button variant="outline" className="h-11" onClick={() => setFilter("all")}>
                Ver todas
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-3">
          {visible.map((notification) => (
            <li key={notification.notificationId}>
              <NotificationRow notification={notification} onOpen={() => select(notification.notificationId)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NotificationRow({ notification, onOpen }: { notification: InboxNotification; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "relative flex w-full flex-col gap-1.5 rounded-xl border border-border px-3 py-3 text-left transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        notification.pending && "bg-acento/10",
      )}
    >
      <span className="flex w-full items-start gap-2">
        {notification.pending && (
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-acento">
            <span className="sr-only">Pendiente:</span>
          </span>
        )}
        <span className={cn("text-sm leading-snug", notification.pending ? "font-bold" : "font-medium")}>
          {notification.title}
        </span>
      </span>
      <span className="line-clamp-2 text-xs text-muted-foreground">{notification.summary}</span>
      <span className="flex w-full flex-wrap items-center justify-between gap-2">
        <NotificationStatusBadge status={notification.status} />
        <span className="lw-tabular text-xs text-muted-foreground">{dayAndTime(notification.occurredAt)}</span>
      </span>
    </button>
  );
}
