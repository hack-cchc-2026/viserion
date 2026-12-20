import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminScreen } from "./_components/AdminScreen";
import { RoleGate } from "@/components/access/RoleGate";

export const metadata: Metadata = {
  title: "Administración · Leadway",
};

export default function AdminPage() {
  return (
    <Suspense>
      <RoleGate roles={["admin"]}>
        <AdminScreen />
      </RoleGate>
    </Suspense>
  );
}
