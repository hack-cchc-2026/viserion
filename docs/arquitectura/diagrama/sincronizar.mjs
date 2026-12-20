#!/usr/bin/env node
// Mantiene sincronizada la arquitectura de Leadway.
// Fuente única: docs/arquitectura/diagrama/reagenda.json (formato archify).
// Genera:   docs/arquitectura/diagrama/reagenda.md (Mermaid + tablas, para leer y conversar con la IA)
//           prototypes/arquitecturas/reagenda.html y .svg.js (solo si ARCHIFY apunta al CLI de archify)
// Uso:      node docs/arquitectura/diagrama/sincronizar.mjs         regenera
//           node docs/arquitectura/diagrama/sincronizar.mjs --check falla si algo quedó desfasado
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..', '..');
const id = 'reagenda';
const fuente = path.join(aqui, `${id}.json`);
const md = path.join(aqui, `${id}.md`);
const html = path.join(raiz, 'prototypes', 'arquitecturas', `${id}.html`);
const svgjs = path.join(raiz, 'prototypes', 'arquitecturas', `${id}.svg.js`);
const check = process.argv.includes('--check');

const j = JSON.parse(fs.readFileSync(fuente, 'utf8'));
const rel = p => path.relative(raiz, p);

// ---------- JSON -> Markdown con Mermaid ----------
const esc = s => String(s ?? '').replace(/"/g, '#quot;');
const celda = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const forma = c => {
  const t = `"${esc(c.label)}<br/><small>${esc(c.sublabel)}</small>"`;
  if (c.type === 'database') return `${c.id}[(${t})]`;
  if (c.type === 'external') return `${c.id}([${t}])`;
  if (c.type === 'frontend') return `${c.id}[/${t}/]`;
  return `${c.id}[${t}]`;
};
const flecha = { emphasis: '==>', dashed: '-.->', security: '==>' };

function mermaid() {
  const dentro = new Set(j.boundaries.flatMap(b => b.wraps));
  const L = ['flowchart LR'];
  j.boundaries.forEach((b, i) => {
    L.push(`  subgraph B${i}["${esc(b.label)}"]`);
    for (const c of j.components.filter(c => b.wraps.includes(c.id))) L.push(`    ${forma(c)}`);
    L.push('  end');
  });
  for (const c of j.components.filter(c => !dentro.has(c.id))) L.push(`  ${forma(c)}`);
  for (const e of j.connections) L.push(`  ${e.from} ${flecha[e.variant] ?? '-->'}|"${esc(e.label)}"| ${e.to}`);
  const seg = j.connections.map((e, i) => [e, i]).filter(([e]) => e.variant === 'security').map(([, i]) => i);
  if (seg.length) L.push(`  linkStyle ${seg.join(',')} stroke:#f5a524,stroke-width:3px`);
  L.push('  classDef externo stroke-dasharray:4 3');
  L.push(`  class ${j.components.filter(c => c.type === 'external').map(c => c.id).join(',')} externo`);
  return L.join('\n');
}

function markdown() {
  const comp = j.components.map(c => `| \`${c.id}\` | ${celda(c.label)} | ${celda(c.sublabel)} | ${c.type} | ${celda(c.detail)} |`);
  const con = j.connections.map(e => {
    const m = /^([0-9·]+)\s+(.*)$/.exec(e.label);
    return `| ${m ? m[1] : '—'} | \`${e.from}\` → \`${e.to}\` | ${celda(m ? m[2] : e.label)} | ${e.variant ?? 'normal'} |`;
  });
  const tarjetas = (j.cards ?? []).map(k => `### ${k.title}\n\n${k.items.map(x => `- ${x}`).join('\n')}`);
  return `<!-- Generado por docs/arquitectura/diagrama/sincronizar.mjs desde ${id}.json: no editar a mano. -->
# ${j.meta.title}

Arquitectura propuesta de Leadway. Fuente: [${id}.json](${id}.json). Vista interactiva: [${rel(html)}](../../${rel(html)}).

\`\`\`mermaid
${mermaid()}
\`\`\`

Leyenda: \`==>\` flujo principal, \`-.->\` carga inicial, óvalo = actor o servicio externo, cilindro = base de datos. La flecha naranja es donde decide una persona.

## Componentes

| id | Nombre | Qué hace | Tipo | Detalle |
|---|---|---|---|---|
${comp.join('\n')}

## Flujo por paso

El número es el paso del caso en [prototypes/arquitectura.html](../../prototypes/arquitectura.html). \`1·5\` significa que participa en los pasos 1 y 5.

| Paso | Desde → hacia | Qué pasa | Tipo |
|---|---|---|---|
${con.join('\n')}

## Límites

${j.boundaries.map(b => `- **${b.label}**: ${b.wraps.map(w => `\`${w}\``).join(', ')}. Lo demás es externo.`).join('\n')}

${tarjetas.join('\n\n')}
`;
}

// ---------- Compara la fuente con el HTML publicado ----------
function desfasesHtml() {
  if (!fs.existsSync(html)) return [`Falta ${rel(html)}`];
  const h = fs.readFileSync(html, 'utf8');
  const enHtml = new Set([...h.matchAll(/data-edge-from="([^"]*)" data-edge-to="([^"]*)" data-edge-label="([^"]*)"/g)].map(m => `${m[1]}>${m[2]}:${m[3]}`));
  const nodos = new Set([...h.matchAll(/data-node-id="([a-z0-9_-]+)"/g)].map(m => m[1]));
  const enJson = new Set(j.connections.map(e => `${e.from}>${e.to}:${e.label}`));
  const d = [];
  for (const x of enJson) if (!enHtml.has(x)) d.push(`Flecha en JSON y no en HTML: ${x}`);
  for (const x of enHtml) if (!enJson.has(x)) d.push(`Flecha en HTML y no en JSON: ${x}`);
  for (const c of j.components) if (!nodos.has(c.id)) d.push(`Caja en JSON y no en HTML: ${c.id}`);
  for (const n of nodos) if (!j.components.some(c => c.id === n)) d.push(`Caja en HTML y no en JSON: ${n}`);
  return d;
}

// ---------- JSON -> HTML con archify (opcional) ----------
function regenerarHtml(cli) {
  const sello = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const tmpDir = path.join(raiz, '.archify', 'regenerar', `${id}-${sello}`);
  execFileSync('node', [cli, 'finalize', 'architecture', fuente, html, '--quality', 'showcase', '--out-dir', tmpDir, '--json'], { stdio: 'inherit' });
  // Quita el número de paso del texto visible ("3 70 de 120" -> "70 de 120"); sigue en data-edge-label.
  fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace(/(<tspan[^>]*>)[0-9·]+ /g, '$1'));
  const svg = path.join(tmpDir, `${id}.svg`);
  execFileSync('node', [path.join(path.dirname(cli), 'export-svg.mjs'), html, svg, 'dark'], { stdio: 'ignore' });
  const limpio = fs.readFileSync(svg, 'utf8').replace(/^<\?xml[^>]*>\s*/, '').replace(/<metadata[\s\S]*?<\/metadata>|<desc[\s\S]*?<\/desc>/g, '');
  fs.writeFileSync(svgjs, `// Generado por regenerar.sh: no editar.\n(window.DIAGRAMA=window.DIAGRAMA||{})[${JSON.stringify(id)}]=${JSON.stringify(limpio)};\n`);
}

// ---------- Main ----------
const nuevo = markdown();
if (check) {
  const errores = desfasesHtml();
  if (!fs.existsSync(md) || fs.readFileSync(md, 'utf8') !== nuevo) errores.push(`${rel(md)} desfasado: corre node docs/arquitectura/diagrama/sincronizar.mjs`);
  if (errores.length) { console.error(errores.map(e => `✗ ${e}`).join('\n')); process.exit(1); }
  console.log('✓ JSON, Mermaid y HTML de Leadway están sincronizados');
} else {
  if (process.env.ARCHIFY) { regenerarHtml(path.resolve(process.env.ARCHIFY)); console.log(`listo: ${rel(html)}`); }
  fs.writeFileSync(md, nuevo);
  console.log(`listo: ${rel(md)}`);
  const d = desfasesHtml();
  if (d.length) console.warn(`Aviso: el HTML no refleja el JSON (regenéralo con ARCHIFY=<ruta a archify.mjs>):\n${d.map(e => `  ${e}`).join('\n')}`);
}
