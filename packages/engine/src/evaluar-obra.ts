import { CONTRACT_VERSION, type ReadinessEvaluation, type ReadinessStatus, type WorkItemRestriction } from "../../db/src/contracts/v1.1.ts";
import { calcularCobertura } from "./cobertura.ts";
import type { EntradaEvaluacionObra } from "./entrada-evaluacion-obra";

const fechaMasDias = (fecha: string, dias: number): string => {
  const dia = new Date(`${fecha}T00:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() + dias);
  return dia.toISOString().slice(0, 10);
};

/** Evaluación pura sobre la revisión confirmada por S0 y el resumen de avance recibido de S7. */
export const evaluarObra = ({ obra, entregasPorRequerimiento, avisosRecepcionConfirmados = [], progresoPorPartida = {} }: EntradaEvaluacionObra): ReadinessEvaluation[] => {
  const hoy = obra.simulatedNow.slice(0, 10);
  const hasta = fechaMasDias(hoy, obra.control.anticipationDays);
  const plan = obra.plan.filter((asignacion) => asignacion.date >= hoy && asignacion.date <= hasta);
  const stockCompartido = new Map<string, number | null>();
  const claveStock = (materialId: string, unit: string) => `${materialId}\u0000${unit}`;
  const inicioPartida = (workItemId: string) => plan
    .filter((asignacion) => asignacion.workItemId === workItemId)
    .map((asignacion) => `${asignacion.date}T${asignacion.startTime}`)
    .sort()[0] ?? "9999-12-31T23:59";
  const partidas = [...obra.workItems].sort((a, b) => inicioPartida(a.workItemId).localeCompare(inicioPartida(b.workItemId)) || a.workItemId.localeCompare(b.workItemId));

  const resultados = partidas.flatMap((partida): ReadinessEvaluation[] => {
    const asignaciones = plan.filter((asignacion) => asignacion.workItemId === partida.workItemId);
    if (!asignaciones.length) return [];
    const requerimientos = obra.requirements.filter((requerimiento) =>
      requerimiento.workItemId === partida.workItemId &&
      asignaciones.some((asignacion) => asignacion.requirementId === requerimiento.requirementId),
    );
    const saldos: Array<{ requerimiento: (typeof requerimientos)[number]; inventario: (typeof obra.inventory)[number] | undefined; libre: number | null }> = [];
    const coberturas = requerimientos
      .map((requerimiento) => {
      const inventario = obra.inventory.find((item) =>
        item.workId === obra.workId && item.materialId === requerimiento.materialId && item.unit === requerimiento.unit);
      const key = claveStock(requerimiento.materialId, requerimiento.unit);
      if (!stockCompartido.has(key)) {
        stockCompartido.set(key, inventario?.onHand == null ? null :
          inventario.onHand - inventario.reserved.reduce((total, reserva) => total + reserva.quantity, 0));
      }
      const libre = stockCompartido.get(key) ?? null;
      saldos.push({ requerimiento, inventario, libre });
      if (libre === null || libre < 0 || !Number.isFinite(libre)) return null;
      const cobertura = calcularCobertura({
        requerimiento,
        asignaciones: asignaciones.filter((asignacion) => asignacion.requirementId === requerimiento.requirementId),
        stockLibre: libre,
        entregas: entregasPorRequerimiento[requerimiento.requirementId] ?? [],
      });
      const comprometido = cobertura.bloques.reduce((total, bloque) => total + bloque.coveredByStock, 0);
      const pendienteReservado = cobertura.demandasSimultaneas.reduce((total, demanda) => total + Math.min(libre, demanda.availableQuantity), 0);
      stockCompartido.set(key, Math.max(0, libre - Math.max(comprometido, pendienteReservado)));
      return cobertura;
    }).filter((cobertura): cobertura is NonNullable<typeof cobertura> => cobertura !== null);
    const evidenciaIncierta = obra.evidence.verificationStatus !== "verificado" ||
      saldos.some((saldo) => saldo.libre === null || saldo.libre < 0 || !Number.isFinite(saldo.libre));
    const evaluaciones = evidenciaIncierta ? [] : coberturas;
    const materiales = saldos.map(({ requerimiento, libre }) => {
      const materialIncierto = obra.evidence.verificationStatus !== "verificado" || libre === null || libre < 0 || !Number.isFinite(libre);
      const evaluacion = !materialIncierto && libre !== null
        ? calcularCobertura({
          requerimiento,
          asignaciones: asignaciones.filter((asignacion) => asignacion.requirementId === requerimiento.requirementId),
          stockLibre: libre,
          entregas: entregasPorRequerimiento[requerimiento.requirementId] ?? [],
        })
        : null;
      const materialShortages = evaluacion?.bloques ?? [];
      const materialConcurrentDemands = evaluacion?.demandasSimultaneas ?? [];
      const materialShortage = evaluacion?.faltanteTotal ?? 0;
      const materialReadiness: ReadinessStatus = materialIncierto || !evaluacion ? "por_verificar" : materialShortage > 0 ? "rojo" :
        materialShortages.some((bloque) => bloque.coveredByProjection > 0) ? "amarillo" : "verde";
      const materialRestrictions: WorkItemRestriction[] = [];
      const firstMaterialShortage = materialShortages.find((block) => block.shortageQuantity > 0);
      if (firstMaterialShortage) {
        materialRestrictions.push({
          restrictionId: `FALTANTE-${obra.workId}-${partida.workItemId}-${requerimiento.requirementId}-${requerimiento.materialId}-R${obra.revision}`,
          type: "faltante_por_bloque", ownerRole: "site_manager",
          ownerId: obra.actors.find((actor) => actor.role === "site_manager")?.actorId ?? null,
          status: "abierta",
          reason: `Faltan ${materialShortage} ${requerimiento.unit} de ${requerimiento.materialName} desde ${firstMaterialShortage.date} a las ${firstMaterialShortage.startTime}.`,
        });
      }
      if (materialIncierto) {
        materialRestrictions.push({
          restrictionId: `DATO-INCIERTO-${obra.workId}-${partida.workItemId}-${requerimiento.requirementId}-${requerimiento.materialId}-R${obra.revision}`,
          type: obra.evidence.verificationStatus === "conflicto" ? "conflicto_evidencia" : "dato_desconocido",
          ownerRole: "site_manager", ownerId: obra.actors.find((actor) => actor.role === "site_manager")?.actorId ?? null,
          status: "en_aclaracion", reason: `El saldo de ${requerimiento.materialName} o la evidencia requieren verificación antes de certificar cobertura.`,
        });
      }
      return {
        requirementId: requerimiento.requirementId,
        materialId: requerimiento.materialId,
        materialName: requerimiento.materialName,
        technicalDescription: requerimiento.technicalDescription,
        unit: requerimiento.unit,
        suppliedBy: requerimiento.suppliedBy,
        readiness: materialReadiness,
        totalShortageQuantity: materialShortage,
        shortages: materialShortages,
        concurrentDemands: materialConcurrentDemands,
        restrictions: materialRestrictions,
      };
    });
    const bloques = evaluaciones.flatMap((evaluacion) => evaluacion.bloques);
    const concurrentDemands = evaluaciones.flatMap((evaluacion) => evaluacion.demandasSimultaneas);
    const faltante = evaluaciones.reduce((total, evaluacion) => total + evaluacion.faltanteTotal, 0);
    const restrictionsBase = saldos.flatMap<WorkItemRestriction>(({ requerimiento }) => {
      const propias = obra.purchaseOrderLines.filter((linea) =>
        linea.workId === obra.workId && linea.orderStatus !== "sin_oc" &&
        linea.orderId !== null && linea.lineId !== null &&
        linea.allocations.some((asignacion) =>
          asignacion.requirementId === requerimiento.requirementId));
      if (requerimiento.suppliedBy === "constructora" && propias.length === 0) {
        return [{
          restrictionId: `SIN-OC-${obra.workId}-${partida.workItemId}-${requerimiento.materialId}-R${obra.revision}`,
          type: "sin_oc", ownerRole: "procurement",
          ownerId: obra.actors.find((actor) => actor.role === "procurement")?.actorId ?? null,
          status: "abierta", reason: `La partida ${partida.workItemId} no tiene OC para ${requerimiento.materialName}.`,
        }];
      }
      if (requerimiento.suppliedBy === "constructora" && propias.some((linea) =>
        linea.orderStatus === "aprobada" && linea.received < linea.ordered &&
        !(entregasPorRequerimiento[requerimiento.requirementId]?.length))) {
        return [{
          restrictionId: `SIN-DESPACHO-${obra.workId}-${partida.workItemId}-${requerimiento.materialId}-R${obra.revision}`,
          type: "sin_despacho_confirmado", ownerRole: "site_manager",
          ownerId: obra.actors.find((actor) => actor.role === "site_manager")?.actorId ?? null,
          status: "abierta", reason: `El despacho de ${requerimiento.materialName} no está confirmado.`,
        }];
      }
      const primerBloque = [...asignaciones].sort((a, b) =>
        `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`))[0];
      if (requerimiento.suppliedBy === "subcontratista" &&
        fechaMasDias(hoy, obra.control.receiptNoticeDays) >= primerBloque.date) {
        const avisoConfirmado = avisosRecepcionConfirmados.some((aviso) =>
          aviso.workItemId === partida.workItemId && aviso.materialId === requerimiento.materialId && aviso.revision === obra.revision);
        if (avisoConfirmado) {
          return [{
            restrictionId: `SIN-AVISO-${obra.workId}-${partida.workItemId}-${requerimiento.materialId}-R${obra.revision}`,
            type: "sin_aviso_recepcion", ownerRole: "subcontractor",
            ownerId: obra.crews.find((item) => item.crewId === primerBloque.crewId)?.ownerActorId ?? null,
            status: "cerrada", reason: `El aviso de llegada de ${requerimiento.materialName} se comunicó a bodega.`,
          }];
        }
        const cuadrilla = obra.crews.find((item) => item.crewId === primerBloque.crewId);
        return [{
          restrictionId: `SIN-AVISO-${obra.workId}-${partida.workItemId}-${requerimiento.materialId}-R${obra.revision}`,
          type: "sin_aviso_recepcion", ownerRole: "subcontractor",
          ownerId: cuadrilla?.ownerActorId ?? null, status: "abierta",
          reason: `Falta el aviso de recepción de ${requerimiento.materialName} para bodega.`,
        }];
      }
      return [];
    });
    for (const material of materiales) {
      material.restrictions.push(...restrictionsBase.filter((restriction) =>
        restriction.restrictionId.includes(`-${material.materialId}-R`)));
    }
    const datoIncierto: WorkItemRestriction = {
      restrictionId: `DATO-INCIERTO-${obra.workId}-${partida.workItemId}-R${obra.revision}`,
      type: obra.evidence.verificationStatus === "conflicto" ? "conflicto_evidencia" : "dato_desconocido",
      ownerRole: "site_manager", ownerId: obra.actors.find((actor) => actor.role === "site_manager")?.actorId ?? null,
      status: "en_aclaracion", reason: "El saldo o la evidencia requieren verificación antes de certificar cobertura.",
    };
    const primeraFalta = bloques.find((bloque) => bloque.shortageQuantity > 0);
    const faltaPorBloque: WorkItemRestriction[] = primeraFalta ? [{
      restrictionId: `FALTANTE-${obra.workId}-${partida.workItemId}-R${obra.revision}`,
      type: "faltante_por_bloque", ownerRole: "site_manager",
      ownerId: obra.actors.find((actor) => actor.role === "site_manager")?.actorId ?? null,
      status: "abierta", reason: `Faltan ${faltante} desde ${primeraFalta.date} a las ${primeraFalta.startTime}.`,
    }] : [];
    const restrictions = evidenciaIncierta ? [...restrictionsBase, datoIncierto] :
      [...restrictionsBase, ...faltaPorBloque];
    const readiness = evidenciaIncierta ? "por_verificar" : faltante > 0 ? "rojo" :
      bloques.some((bloque) => bloque.coveredByProjection > 0) ? "amarillo" : "verde";
    const progreso = progresoPorPartida[partida.workItemId];
    return [{
      contractVersion: CONTRACT_VERSION, workId: obra.workId, workItemId: partida.workItemId,
      revision: obra.revision, evaluatedAt: obra.simulatedNow, readiness,
      progress: progreso?.progress ?? null, deviation: progreso?.deviation ?? null,
      physicalStockOnHand: saldos.length === 1 ? saldos[0].inventario?.onHand ?? null : null,
      totalShortageQuantity: faltante, shortages: bloques, concurrentDemands, materials: materiales, restrictions,
      evidence: { ...obra.evidence, source: "motor_reglas_s1", sourceRecordId: `EVAL-${partida.workItemId}-R${obra.revision}` },
    }];
  });
  const ordenOriginal = new Map(obra.workItems.map((partida, index) => [partida.workItemId, index]));
  return resultados.sort((a, b) => (ordenOriginal.get(a.workItemId) ?? 0) - (ordenOriginal.get(b.workItemId) ?? 0));
};
