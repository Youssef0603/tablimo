import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { makeRestaurant, service, userClient, type Client } from "./helpers";

let current: Client;
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn(), unstable_cache: (fn: unknown) => fn }));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }), headers: async () => new Headers() }));
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("@/server/db/clients", () => ({ createUserClient: async () => current, createAnonClient: () => current }));

const branches = await import("@/server/actions/branches");

let owner: Client;
let r: Awaited<ReturnType<typeof makeRestaurant>>;

beforeAll(async () => {
  owner = (await userClient("branch-owner")).client;
  r = await makeRestaurant(owner, "Branches");
});

afterAll(async () => {
  await service().from("restaurants").update({ plan_id: "tablimo" }).eq("plan_id", "solo");
  await service().from("plans").delete().eq("id", "solo");
});

describe("branches", () => {
  it("respects the plan's branch limit", async () => {
    current = owner;
    await service().from("plans").upsert({ id: "solo", name: "Solo", price_fcfa_monthly: 1000, limits: { max_branches: 1 } }).throwOnError();
    await service().from("restaurants").update({ plan_id: "solo" }).eq("id", r.restaurant.id).throwOnError();
    expect((await branches.saveBranch(r.restaurant.id, null, { name: "Principal" })).ok).toBe(true);
    expect(await branches.saveBranch(r.restaurant.id, null, { name: "Riviera" })).toEqual({ ok: false, error: "Votre formule permet 1 établissement. Contactez-nous sur WhatsApp si vous avez besoin de plus." });
  });
});
