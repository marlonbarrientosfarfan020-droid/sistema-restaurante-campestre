/**
 * CLI experimental standalone (reutiliza lib/ml/laboratorio-experimental.ts).
 * Ejecución: node node_modules/tsx/dist/cli.mjs scripts/simular-demanda-rf.ts
 */

import {
  ejecutarLaboratorioExperimental,
  obtenerFechaReferenciaExperimentalDefault,
} from "../lib/ml/laboratorio-experimental";

function main() {
  const resultado = ejecutarLaboratorioExperimental({
    diasSimulados: 90,
    referencia: obtenerFechaReferenciaExperimentalDefault(),
  });
  console.log(JSON.stringify(resultado, null, 2));
}

main();
