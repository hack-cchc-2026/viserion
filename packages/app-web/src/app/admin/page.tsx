import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminScreen } from "./_components/AdminScreen";
import { RoleGate } from "@/components/access/RoleGate";
import { canRunDailyAnalysis } from "@/lib/auth/daily-analysis-admin";
import { requireSession } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Administración · Leadway",
};

const AdminWithPermissions = async () => {
  const account = await requireSession();
  return <AdminScreen canRunGlobalAnalysis={canRunDailyAnalysis(account)} />;
};

export default function AdminPage() {
  return (
    <Suspense>
      <RoleGate roles={["admin"]}>
        <AdminWithPermissions />
      </RoleGate>
    </Suspense>
  );
}
