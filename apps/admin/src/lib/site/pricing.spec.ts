import { describe, expect, it } from "vitest";
import { periodLabel, priceParts, toOffers, type PublicPlan } from "./pricing";

const plan = (name: string, priceCents: number, intervalMonths: number): PublicPlan => ({
  id: name,
  name,
  description: "",
  priceCents,
  intervalMonths,
});

describe("toOffers", () => {
  const [monthly, quarterly, yearly] = toOffers([
    plan("Mensual", 3500, 1),
    plan("Trimestral", 9450, 3),
    plan("Anual", 34500, 12),
  ]);

  it("los planes largos muestran lo que cuestan por mes", () => {
    expect(quarterly).toMatchObject({ period: "cada 3 meses", monthlyCents: 3150 });
    expect(yearly).toMatchObject({ period: "al año", monthlyCents: 2875 });
  });

  it("un plan mensual no repite su precio por mes", () => {
    expect(monthly).toMatchObject({ period: "al mes", monthlyCents: null });
  });

  it("redondea al centavo el precio por mes", () => {
    expect(toOffers([plan("Semestral", 10000, 6)])[0].monthlyCents).toBe(1667);
  });
});

describe("periodLabel", () => {
  it("nombra el periodo en español", () => {
    expect([1, 3, 6, 12].map(periodLabel)).toEqual(["al mes", "cada 3 meses", "cada 6 meses", "al año"]);
  });
});

describe("priceParts", () => {
  it("separa dólares y centavos con punto de miles", () => {
    expect(priceParts(3500)).toEqual({ dollars: "35", cents: "00" });
    expect(priceParts(9450)).toEqual({ dollars: "94", cents: "50" });
    expect(priceParts(123456)).toEqual({ dollars: "1.234", cents: "56" });
  });
});
