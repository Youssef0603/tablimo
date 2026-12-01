import { describe, expect, it } from "vitest";
import { freeMonths, periodPrice } from "@/lib/plans";

describe("yearly price", () => {
  const plan = { price: 10000, yearly: 100000 };
  it("12 months use the yearly price, other durations the monthly one", () => {
    expect(periodPrice(plan, 12)).toBe(100000);
    expect(periodPrice(plan, 1)).toBe(10000);
    expect(periodPrice(plan, 6)).toBe(60000);
  });
  it("without a yearly price, 12 months cost 12 × monthly", () => {
    expect(periodPrice({ price: 10000, yearly: null }, 12)).toBe(120000);
    expect(freeMonths({ price: 10000, yearly: null })).toBe(0);
  });
  it("counts the months offered", () => {
    expect(freeMonths(plan)).toBe(2);
    expect(freeMonths({ price: 10000, yearly: 110000 })).toBe(1);
  });
});
