// Ausências (base para férias). Modelo e período aquisitivo; saldo de dias e aprovação ficam para a
// fase de férias. Datas em YYYY-MM-DD. Sem React.
import { addMonths } from "./hours-bank";

export type AbsenceKind = "vacation" | "leave" | "sick";

export interface Absence {
  id: string;
  personId: string;
  kind: AbsenceKind;
  start: string;
  end: string;
}

export interface AcquisitionPeriod {
  start: string;
  end: string; // último dia do período
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Período aquisitivo de 12 meses a partir da admissão. Retorna o período que contém a data de referência.
export function acquisitionPeriod(admission: string, asOf: string): AcquisitionPeriod {
  let start = admission;
  while (addMonths(start, 12) <= asOf) start = addMonths(start, 12);
  return { start, end: addDays(addMonths(start, 12), -1) };
}
