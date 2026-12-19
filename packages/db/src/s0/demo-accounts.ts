import type { CanonicalRole } from "../contracts/v1.1";
import type { Prisma, PrismaClient } from "../generated/prisma/client";
import { prisma } from "../index";
import { CASO_CERO_WORK_ID } from "./caso-cero-csv";

export interface DemoAccountSeed {
  username: string;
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
  username: string;
  role: CanonicalRole;
  actorId: string;
  workId: string;
  roleLabel: string;
  personaName: string;
  organization: string;
  loginEnabled: boolean;
}

/**
 * Seis cuentas sintéticas de demostración (una por cada valor de CANONICAL_ROLES).
 * Solo `admin` (Ana) y `site_manager` (Carla) tienen acceso web habilitado
 * según add-demo-role-login/design.md. Usar solo en demostración.
 */
export const DEMO_ACCOUNTS_SEED: readonly DemoAccountSeed[] = [
  {
    username: "ana",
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
    username: "carla",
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
    username: "marta",
    password: "demo-marta-2026",
    role: "warehouse",
    actorId: "ACT-BODEGA",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Jefe de bodega",
    personaName: "Marta",
    organization: "Constructora Viserion",
    loginEnabled: false,
  },
  {
    username: "paula",
    password: "demo-paula-2026",
    role: "procurement",
    actorId: "ACT-COMPRAS",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Jefe de abastecimiento",
    personaName: "Paula",
    organization: "Constructora Viserion",
    loginEnabled: false,
  },
  {
    username: "rosa",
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
    username: "luis",
    password: "demo-luis-2026",
    role: "subcontractor",
    actorId: "ACT-SUB-TB",
    workId: CASO_CERO_WORK_ID,
    roleLabel: "Subcontratista de tabiques",
    personaName: "Luis",
    organization: "Tabiques Luis Ltda.",
    loginEnabled: false,
  },
] as const;

type DbExecutor = PrismaClient | Prisma.TransactionClient;

/**
 * Carga idempotente de las 6 cuentas sintéticas (add-demo-role-login 1.1).
 * Repetir la carga no genera duplicados ni sobrescribe credenciales cambiadas.
 */
export async function seedDemoAccounts(
  db: DbExecutor = prisma,
): Promise<SafeDemoAccount[]> {
  const results: SafeDemoAccount[] = [];
  for (const seed of DEMO_ACCOUNTS_SEED) {
    const account = await db.demoAccount.upsert({
      where: { role: seed.role },
      create: {
        username: seed.username,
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
      update: {},
      select: {
        id: true,
        username: true,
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
    orderBy: { username: "asc" },
    select: {
      id: true,
      username: true,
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
