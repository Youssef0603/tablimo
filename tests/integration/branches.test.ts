import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { makeRestaurant, service, userClient, type Client } from "./helpers";

let current: Client;
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn(), unstable_cache: (fn: unknown) => fn }));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }), headers: async () => new Headers() }));
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("@/server/db/clients", () => ({ createUserClient: async () => current, createAnonClient: () => current }));

const branches = await import("@/server/actions/branches");
const menu = await import("@/server/actions/menu");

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

describe("several locations", () => {
  let other: Client;
  let o: Awaited<ReturnType<typeof makeRestaurant>>;
  let multi: Awaited<ReturnType<typeof makeRestaurant>>;
  let cocody: { id: string; slug: string };

  beforeAll(async () => {
    multi = await makeRestaurant(owner, "Multi");
    other = (await userClient("branch-other")).client;
    o = await makeRestaurant(other, "Other");
    await service().from("branches").insert({ restaurant_id: multi.restaurant.id, name: "Principal", slug: "principal", is_main: true }).throwOnError();
    current = owner;
    const res = await branches.saveBranch(multi.restaurant.id, null, { name: "Cocody", address: "Rue 1", whatsapp: "07 07 12 34 56" });
    expect(res.ok).toBe(true);
    const { data } = await service().from("branches").select("id, slug").eq("restaurant_id", multi.restaurant.id).eq("is_main", false).single();
    cocody = data!;
  });

  it("gives each location a readable, unique link", async () => {
    expect(cocody.slug).toBe("cocody");
    const again = await branches.saveBranch(multi.restaurant.id, null, { name: "Cocody" });
    expect(again).toEqual({ ok: true, data: { slug: "cocody-2" } });
  });

  it("publishes a location's WhatsApp, hours and dish changes in the menu", async () => {
    current = owner;
    expect((await branches.setBranchDish(multi.restaurant.id, cocody.id, multi.dish.id, { hidden: false, available: false, price_fcfa: 1500 })).ok).toBe(true);
    await owner.rpc("set_opening_hours", { p_restaurant: multi.restaurant.id, p_slots: [{ weekday: 0, opens_at: "08:00", closes_at: "12:00" }], p_branch: cocody.id }).throwOnError();
    const { data } = await service().rpc("get_public_menu", { p_slug: multi.slug });
    const b = (data as { branches: { slug: string; whatsapp: string; hours: unknown[]; overrides: { dish_id: string; price_fcfa: number; available: boolean }[] }[] }).branches.find((x) => x.slug === "cocody")!;
    expect(b.whatsapp).toBe("+2250707123456");
    expect(b.hours).toEqual([{ weekday: 0, opens_at: "08:00", closes_at: "12:00" }]);
    expect(b.overrides).toEqual([expect.objectContaining({ dish_id: multi.dish.id, price_fcfa: 1500, available: false })]);
    // Main hours untouched.
    const { data: main } = await service().from("opening_hours").select("*").eq("restaurant_id", multi.restaurant.id).is("branch_id", null);
    expect(main).toEqual([]);
  });

  it("removes the change when everything is back to normal", async () => {
    current = owner;
    await branches.setBranchDish(multi.restaurant.id, cocody.id, multi.dish.id, { hidden: false, available: null, price_fcfa: null });
    const { data } = await service().from("branch_dish_overrides").select("*").eq("branch_id", cocody.id);
    expect(data).toEqual([]);
  });

  it("another owner cannot change this restaurant's locations", async () => {
    current = other;
    expect((await branches.setBranchDish(multi.restaurant.id, cocody.id, multi.dish.id, { hidden: true, available: null, price_fcfa: null })).ok).toBe(false);
    // Not even by pointing at their own restaurant id.
    expect((await branches.setBranchDish(o.restaurant.id, cocody.id, multi.dish.id, { hidden: true, available: null, price_fcfa: null })).ok).toBe(false);
    await other.from("branch_dish_overrides").insert({ branch_id: cocody.id, dish_id: multi.dish.id, restaurant_id: multi.restaurant.id, hidden: true });
    await other.from("branches").update({ whatsapp: "+2250101010101" }).eq("id", cocody.id);
    const { data: ov } = await service().from("branch_dish_overrides").select("*").eq("branch_id", cocody.id);
    const { data: br } = await service().from("branches").select("whatsapp").eq("id", cocody.id).single();
    expect(ov).toEqual([]);
    expect(br!.whatsapp).toBe("+2250707123456");
  });

  it("counts visits per location and ignores unknown or foreign locations", async () => {
    const c = service();
    await c.rpc("track_event", { p_restaurant: multi.restaurant.id, p_metric: "menu_view", p_table: "5", p_branch: "cocody" }).throwOnError();
    await c.rpc("track_event", { p_restaurant: multi.restaurant.id, p_metric: "menu_view", p_branch: "nope" }).throwOnError();
    await c.rpc("track_event", { p_restaurant: o.restaurant.id, p_metric: "menu_view", p_branch: "cocody" }).throwOnError();
    const { data } = await c.from("daily_counters").select("branch_slug, table_label, count").eq("restaurant_id", multi.restaurant.id).eq("metric", "menu_view");
    expect(data).toEqual(expect.arrayContaining([{ branch_slug: "cocody", table_label: "5", count: 1 }, { branch_slug: "", table_label: "", count: 1 }]));
    const { data: od } = await c.from("daily_counters").select("branch_slug").eq("restaurant_id", o.restaurant.id).eq("metric", "menu_view");
    expect(od).toEqual([{ branch_slug: "" }]);
  });

  it("puts a dish of the day at one location or at all of them", async () => {
    current = owner;
    const day = new Date().toISOString().slice(0, 10);
    expect((await menu.addSpecial(multi.restaurant.id, { valid_on: day, title_fr: "Formule Cocody", price_fcfa: 2500, branch_id: cocody.id })).ok).toBe(true);
    expect((await menu.addSpecial(multi.restaurant.id, { valid_on: day, title_fr: "Formule partout", price_fcfa: 3000, branch_id: null })).ok).toBe(true);
    const { data } = await service().from("daily_specials").select("title_fr, branch_id").eq("restaurant_id", multi.restaurant.id).eq("valid_on", day);
    expect(data).toEqual(expect.arrayContaining([{ title_fr: "Formule Cocody", branch_id: cocody.id }, { title_fr: "Formule partout", branch_id: null }]));
    // Another restaurant cannot attach its dish of the day to this location.
    current = other;
    expect((await menu.addSpecial(o.restaurant.id, { valid_on: day, title_fr: "Intrus", price_fcfa: 100, branch_id: cocody.id })).ok).toBe(false);
  });

  it("keeps a new dish to one location by hiding it at the others", async () => {
    current = owner;
    const { data: rest } = await service().from("branches").select("id").eq("restaurant_id", multi.restaurant.id).neq("id", cocody.id);
    expect((await branches.limitDishToBranch(multi.restaurant.id, multi.dish.id, cocody.id)).ok).toBe(true);
    const { data } = await service().from("branch_dish_overrides").select("branch_id, hidden").eq("dish_id", multi.dish.id);
    expect(data!.length).toBe(rest!.length);
    expect(data!.every((x) => x.hidden && x.branch_id !== cocody.id)).toBe(true);
    current = other;
    expect((await branches.limitDishToBranch(multi.restaurant.id, multi.dish.id, cocody.id)).ok).toBe(false);
    await service().from("branch_dish_overrides").delete().eq("dish_id", multi.dish.id);
  });
});
