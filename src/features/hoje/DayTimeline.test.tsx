import { describe, expect, it } from "vitest";
import { timelineWindow } from "./DayTimeline";
import { parseClock } from "../../domain/time";

describe("timelineWindow", () => {
  it("mantém 06:00 às 22:00 quando todas as batidas estão dentro", () => {
    expect(timelineWindow([parseClock("09:00"), parseClock("15:00")])).toEqual({ start: 360, end: 1320 });
  });

  it("abre a janela antes das 06:00 para uma batida às 05:00", () => {
    const w = timelineWindow([parseClock("05:00"), parseClock("05:30")]);
    expect(w.start).toBeLessThanOrEqual(parseClock("05:00"));
    expect(w.start).toBe(240); // 04:00: uma hora de folga antes da batida
  });

  it("estende a janela depois das 22:00 para uma batida às 23:00", () => {
    const w = timelineWindow([parseClock("23:00")]);
    expect(w.end).toBe(1440); // limitado a 24:00
  });

  it("nunca sai de 00:00 a 24:00", () => {
    const w = timelineWindow([parseClock("00:10"), parseClock("23:50")]);
    expect(w.start).toBe(0);
    expect(w.end).toBe(1440);
  });
});
