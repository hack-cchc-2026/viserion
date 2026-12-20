"use client";

import { ClipboardList, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { ChatPanel } from "./ChatPanel";
import { InboxPanel } from "./InboxPanel";
import { accountMenuItemClass } from "@/components/access/AccountMenu";
import { HeaderLink } from "@/components/access/HeaderLink";
import { SessionHeader } from "@/components/access/SessionHeader";
import { ADMIN_PATH } from "@/lib/auth/paths";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRequestReview } from "@/hooks/use-chat-mutations";
import { useConversation } from "@/hooks/use-conversation";
import { useInbox } from "@/hooks/use-inbox";
import { SignOutButton } from "@/components/access/SignOutButton";
import { API_MOCKS_ENABLED } from "@/lib/api/http";
import { canReviewWorksite } from "@/lib/auth/can-review-worksite";
import { useSessionViewer } from "@/lib/auth/session-context";
import type { Conversation } from "@/lib/contracts/conversation.schemas";
import { ChatUiStoreProvider, useChatUiStore } from "@/stores/chat-ui-store-provider";
import type { ChatPanel as ChatPanelName } from "@/stores/chat-ui-store";

const REVIEW_FEEDBACK_MS = 5000;
const panelVisibility = "flex data-[state=inactive]:hidden lg:data-[state=inactive]:flex";

export function ChatScreen() {
  const viewer = useSessionViewer();
  const conversation = useConversation();

  if (conversation.isPending) {
    return (
      <ScreenFrame>
        <p role="status" className="m-auto text-sm text-muted-foreground">
          Cargando tu conversación…
        </p>
      </ScreenFrame>
    );
  }

  if (conversation.isError) {
    return (
      <ScreenFrame>
        <div className="m-auto flex w-full max-w-md flex-col gap-3 px-4">
          <Notice tone="error">{conversation.error.message}</Notice>
          <Button variant="outline" className="h-11" onClick={() => conversation.refetch()}>
            Reintentar
          </Button>
        </div>
      </ScreenFrame>
    );
  }

  return (
    <ChatUiStoreProvider key={viewer.actorId}>
      <ChatLayout conversation={conversation.data} />
    </ChatUiStoreProvider>
  );
}

function ScreenFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-fondo text-texto">
      {API_MOCKS_ENABLED && <MockBanner />}
      {children}
    </div>
  );
}

function MockBanner() {
  return (
    <p className="bg-muted px-4 py-1 text-center text-xs text-muted-foreground">
      Datos de prueba: esta pantalla no está conectada al servidor.
    </p>
  );
}

function ChatLayout({ conversation }: { conversation: Conversation }) {
  const viewer = useSessionViewer();
  const activePanel = useChatUiStore((store) => store.activePanel);
  const showPanel = useChatUiStore((store) => store.showPanel);
  const pendingCount = useInbox().data?.notifications.filter((item) => item.pending).length ?? 0;
  const review = useRequestReview();
  const canReview = canReviewWorksite(viewer.role);
  const isAdmin = viewer.role === "admin";

  return (
    <ScreenFrame>
      <div className="lg:border-b lg:border-border">
        <SessionHeader
          personName={viewer.personaName}
          roleLabel={viewer.roleLabel}
          workName={conversation.workName}
          compactBrand={isAdmin}
          mobileMenu={
            canReview || isAdmin ? (
              <>
                {canReview && <ReviewMenuItem review={review} paused={conversation.agentPaused} />}
                {isAdmin && (
                  <DropdownMenuItem asChild className={accountMenuItemClass}>
                    <Link href={ADMIN_PATH}>
                      <ClipboardList aria-hidden />
                      Historial y controles
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
              </>
            ) : null
          }
          actions={
            <>
              {canReview && <ReviewButton review={review} paused={conversation.agentPaused} />}
              {isAdmin && (
                <HeaderLink href={ADMIN_PATH} label="Abrir historial y controles" icon={ClipboardList} />
              )}
              <SignOutButton />
            </>
          }
        />
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
      <ReviewFeedback review={review} />
      <Tabs
        value={activePanel}
        onValueChange={(value) => showPanel(value as ChatPanelName)}
        className="min-h-0 flex-1 gap-0 lg:data-horizontal:flex-row"
      >
        <div className="border-b border-border px-4 pb-3 lg:hidden">
          <TabsList className="h-11 w-full">
            <TabsTrigger value="inbox">
              Bandeja
              {pendingCount > 0 && (
                <span className="lw-tabular rounded-full bg-acento px-1.5 text-xs text-sobre-estado">
                  {pendingCount}
                  <span className="sr-only"> pendientes</span>
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="chat">Chat con Leadway</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent
          value="inbox"
          forceMount
          className={`${panelVisibility} min-h-0 flex-col lg:w-80 lg:flex-none lg:border-r lg:border-border`}
        >
          <h2 className="hidden px-4 pt-4 text-sm font-semibold lg:block">Bandeja</h2>
          <InboxPanel />
        </TabsContent>
        <TabsContent value="chat" forceMount className={`${panelVisibility} min-h-0 min-w-0 flex-col`}>
          <ChatPanel conversation={conversation} reviewing={review.isPending} />
        </TabsContent>
      </Tabs>
      </div>
    </ScreenFrame>
  );
}

type ReviewMutation = ReturnType<typeof useRequestReview>;

function ReviewButton({ review, paused }: { review: ReviewMutation; paused: boolean }) {
  const label = paused ? "Revisar ahora (agente en pausa)" : "Revisar ahora";

  return (
    <Button
      variant="outline"
      className="h-11 min-w-11 px-3"
      aria-label={label}
      title={label}
      disabled={paused || review.isPending}
      onClick={() => review.mutate()}
    >
      <RefreshCw aria-hidden className={review.isPending ? "animate-spin" : undefined} />
      <span className="hidden sm:inline">Revisar ahora</span>
    </Button>
  );
}

function ReviewMenuItem({ review, paused }: { review: ReviewMutation; paused: boolean }) {
  return (
    <DropdownMenuItem
      className={accountMenuItemClass}
      disabled={paused || review.isPending}
      onSelect={() => review.mutate()}
    >
      <RefreshCw aria-hidden className={review.isPending ? "animate-spin" : undefined} />
      {paused ? "Revisar ahora (agente en pausa)" : "Revisar ahora"}
    </DropdownMenuItem>
  );
}

function reviewMessage(newEntries: number) {
  if (newEntries === 0) return "Revisé las partidas: no hay novedades.";
  return `Revisé las partidas: ${newEntries === 1 ? "hay 1 novedad" : `hay ${newEntries} novedades`} en el chat.`;
}

function ReviewFeedback({ review }: { review: ReviewMutation }) {
  const { status, reset, data, error } = review;

  useEffect(() => {
    if (status !== "success" && status !== "error") return;
    const timer = setTimeout(reset, REVIEW_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [status, reset]);

  if (status !== "success" && status !== "error") return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-16 z-20 px-4 lg:top-3">
      <div className="pointer-events-auto mx-auto max-w-md rounded-lg bg-fondo shadow-lg">
        {error ? (
          <Notice tone="error">{error.message}</Notice>
        ) : (
          <Notice tone="info">{reviewMessage(data?.newEntries ?? 0)}</Notice>
        )}
      </div>
    </div>
  );
}
