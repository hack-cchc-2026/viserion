import type { CanonicalRole } from "../contracts/v1.1";
import type { Prisma, PrismaClient } from "../generated/prisma/client";
import { prisma } from "../index";
import { CASO_CERO_WORK_ID } from "./caso-cero-csv";

export interface DemoAccountSeed {
  email: string;
  password: string;
  role: CanonicalRole;
  actorId: string;
  workId: string;
  roleLabel: string;
  personaName: string;
  organization: string;
  loginEnabled: boolean;
}

export interface SafeDemoAccount {
  id: string;
  email: string;
  role: CanonicalRole;
  actorId: string;
  workId: string;
  roleLabel: string;
  personaName: string;
  organization: string;
  loginEnabled: boolean;
}

/**
 * Cuentas sintéticas para los actores que usan el chat de la demo.
 * Un rol puede tener varios actores (por ejemplo, Luis y Diego). El proveedor
 * sigue representado por el equipo y no tiene inicio de sesión web.
 */
export const DEMO_ACCOUNTS_SEED: readonly DemoAccountSeed[] = [
  {
    email: "ana@leadway.test",
    password: "demo-ana-2026",
    role: "admin",
    actorId: "ACT-ADMIN",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Administrador de obra",
    personaName: "Ana",
    organization: "Constructora Viserion",
    loginEnabled: true,
  },
  {
    email: "carla@leadway.test",
    password: "demo-carla-2026",
    role: "site_manager",
    actorId: "ACT-TERRENO",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Jefe de terreno",
    personaName: "Carla",
    organization: "Constructora Viserion",
    loginEnabled: true,
  },
  {
    email: "marta@leadway.test",
    password: "demo-marta-2026",
    role: "warehouse",
    actorId: "ACT-BODEGA",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Jefe de bodega",
    personaName: "Marta",
    organization: "Constructora Viserion",
    loginEnabled: true,
  },
  {
    email: "paula@leadway.test",
    password: "demo-paula-2026",
    role: "procurement",
    actorId: "ACT-COMPRAS",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Jefe de abastecimiento",
    personaName: "Paula",
    organization: "Constructora Viserion",
    loginEnabled: true,
  },
  {
    email: "rosa@leadway.test",
    password: "demo-rosa-2026",
    role: "supplier",
    actorId: "ACT-PROV",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Proveedor de planchas",
    personaName: "Rosa",
    organization: "Distribuidora Planchas Sur",
    loginEnabled: false,
  },
  {
    email: "luis@leadway.test",
    password: "demo-luis-2026",
    role: "subcontractor",
    actorId: "ACT-SUB-TB",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Subcontratista de tabiques",
    personaName: "Luis",
    organization: "Tabiques Luis Ltda.",
    loginEnabled: true,
  },
  {
    email: "diego@leadway.test",
    password: "demo-diego-2026",
    role: "subcontractor",
    actorId: "ACT-SUB-PIN",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Subcontratista de pintura",
    personaName: "Diego",
    organization: "Pinturas Diego Ltda.",
    loginEnabled: true,
  },
] as const;

type DbExecutor = PrismaClient | Prisma.TransactionClient;

/**
 * Carga idempotente de las cuentas sintéticas del caso cero.
 * Repetir la carga no genera duplicados ni sobrescribe credenciales cambiadas.
 */
export async function seedDemoAccounts(
  db: DbExecutor = prisma,
): Promise<SafeDemoAccount[]> {
  const results: SafeDemoAccount[] = [];
  for (const seed of DEMO_ACCOUNTS_SEED) {
    // Los identificadores iniciales de S0 eran la parte local del correo.
    const legacyUsername = seed.email.split("@")[0];
    await db.demoAccount.updateMany({
      where: { actorId: seed.actorId, role: seed.role, workId: seed.workId, email: legacyUsername },
      data: { email: seed.email },
    });

    const account = await db.demoAccount.upsert({
      where: { actorId: seed.actorId },
      create: {
        email: seed.email,
        password: seed.password,
        role: seed.role,
        actorId: seed.actorId,
        workId: seed.workId,
        roleLabel: seed.roleLabel,
        personaName: seed.personaName,
        organization: seed.organization,
        loginEnabled: seed.loginEnabled,
      },
      // Nunca sobrescribir credenciales ya modificadas en cargas repetidas.
      update: { loginEnabled: seed.loginEnabled },
      select: {
        id: true,
        email: true,
        role: true,
        actorId: true,
        workId: true,
        roleLabel: true,
        personaName: true,
        organization: true,
        loginEnabled: true,
      },
    });
    results.push({
      ...account,
      role: account.role as CanonicalRole,
    });
  }
  return results;
}

/**
 * Lista las cuentas sintéticas sin exponer contraseñas ni tokens de sesión.
 */
export async function listDemoAccounts(
  db: DbExecutor = prisma,
): Promise<SafeDemoAccount[]> {
  const rows = await db.demoAccount.findMany({
    orderBy: { email: "asc" },
    select: {
      id: true,
      email: true,
      role: true,
      actorId: true,
      workId: true,
      roleLabel: true,
      personaName: true,
      organization: true,
      loginEnabled: true,
    },
  });
  return rows.map((row) => ({
    ...row,
    role: row.role as CanonicalRole,
  }));
}
