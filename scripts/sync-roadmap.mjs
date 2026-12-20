import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const planPath = "docs/PLAN-MVP-CASO-CERO.md";
const roadmapPath = "docs/ROADMAP.html";
const roadmapUrl = new URL(`../${roadmapPath}`, import.meta.url);
const generatedBlock = /(<!-- roadmap:plan:start -->)\r?\n[\s\S]*?( {6}<!-- roadmap:plan:end -->)/;
const points = { Hecho: 1, Parcial: 0.5, Pendiente: 0 };

function git(args, input) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", input });
}

function escapeText(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function renderSummary(plan, roadmap) {
  const milestones = [...plan.matchAll(/^\| (H[1-4]) · [^|]+\| ([^|]+)\|/gm)];
  const taskIds = milestones.flatMap(([, , ids]) => ids.trim().split(/,\s*/));
  if (new Set(milestones.map(([, id]) => id)).size !== 4 || milestones.length !== 4 ||
      new Set(taskIds).size !== taskIds.length) {
    throw new Error("Revisa que H1–H4 tengan sus tareas asignadas una sola vez en el plan.");
  }

  const statuses = new Map([...plan.matchAll(/^\| (\d+\.\d+[a-z]?) \| (Hecho|Parcial|Pendiente) \|/gm)]
    .map(([, id, status]) => [id, status]));
  let completed = 0;
  for (const id of taskIds) {
    const status = statuses.get(id);
    if (!status) throw new Error(`Falta el estado de la tarea ${id} en el plan.`);
    completed += points[status];
  }

  const percent = Math.round(completed / taskIds.length * 100);
  const estimate = plan.match(/^\*\*Cierre estimado del P0\*\* · ([^\r\n]+)/m)?.[1];
  const assumption = plan.match(/^\*\*Supuesto del cierre\*\* · ([^\r\n]+)/m)?.[1];
  if (!estimate || !assumption || !generatedBlock.test(roadmap)) {
    throw new Error("Falta la estimación de cierre en el plan o el bloque generado en el HTML.");
  }

  const newline = roadmap.includes("\r\n") ? "\r\n" : "\n";
  return roadmap.replace(generatedBlock, (_match, start, end) => [
    start,
    `      <b>${percent} %</b>`,
    '      <small><a href="PLAN-MVP-CASO-CERO.md#avance-por-hito">Avance del P0 del caso cero</a></small>',
    `      <div class="track" aria-hidden="true"><i style="width: ${percent}%"></i></div>`,
    `      <p class="estimate"><strong>Cierre estimado</strong> · ${escapeText(estimate)}</p>`,
    `      <small>${escapeText(assumption)}</small>`,
    end,
  ].join(newline));
}

function syncRoadmap() {
  const [mode, ref, ...extra] = process.argv.slice(2);
  if (extra.length || (mode === "--ref" ? !/^(?:[\da-f]{40}|[\da-f]{64})$/i.test(ref ?? "") :
    ref !== undefined || ![undefined, "--check", "--staged"].includes(mode))) {
    throw new Error("Uso: node scripts/sync-roadmap.mjs [--check | --staged | --ref <commit>]");
  }

  const read = (path) => mode === "--staged" || mode === "--ref"
    ? git(["show", `${ref ?? ""}:${path}`])
    : readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const roadmap = read(roadmapPath);
  const generated = renderSummary(read(planPath), roadmap);
  if (generated === roadmap) return;

  if (mode === "--check" || mode === "--ref") {
    throw new Error("El roadmap está desactualizado. Ejecuta node scripts/sync-roadmap.mjs e incluye docs/ROADMAP.html en el commit.");
  }
  if (mode === "--staged") {
    const worktreeMatches = lstatSync(roadmapUrl, { throwIfNoEntry: false })?.isFile() &&
      readFileSync(roadmapUrl, "utf8") === roadmap;
    const [fileMode] = git(["ls-files", "--stage", "--", roadmapPath]).split(" ");
    const blob = git(["hash-object", "-w", "--stdin"], generated).trim();
    git(["update-index", "--cacheinfo", `${fileMode},${blob},${roadmapPath}`]);
    if (worktreeMatches) writeFileSync(roadmapUrl, generated);
  } else {
    writeFileSync(roadmapUrl, generated);
  }
  console.log("Roadmap sincronizado con el plan del MVP.");
}

try {
  syncRoadmap();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
