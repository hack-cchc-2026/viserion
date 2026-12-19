import type { Metadata } from "next";
import { Suspense } from "react";
import { CASE_ZERO_STEPS, CaseZeroThread, siteManager, type CaseZeroStep } from "./case-zero";
import { ChatScreen } from "./ChatScreen";
import { casoCeroMocks } from "@reagenda/db/contracts";

export const metadata: Metadata = {
  title: "Chat · Leadway",
};

function parseStep(value: string | string[] | undefined): CaseZeroStep {
  const index = Number(Array.isArray(value) ? value[0] : value);
  return CASE_ZERO_STEPS[index] ?? "proposal";
}

async function StepThread({ searchParams }: Pick<PageProps<"/chat">, "searchParams">) {
  const { paso } = await searchParams;
  return <CaseZeroThread step={parseStep(paso)} viewerRole={siteManager.role} />;
}

export default function ChatPage({ searchParams }: PageProps<"/chat">) {
  return (
    <ChatScreen
      personName={siteManager.personaName}
      roleLabel={siteManager.roleLabel}
      workName={casoCeroMocks.obraCargada.workName}
      thread={
        <Suspense>
          <StepThread searchParams={searchParams} />
        </Suspense>
      }
    />
  );
}
