import { beforeAll, describe, expect, it } from "vitest";
import { anon, makeRestaurant, service, userClient, type Client } from "./helpers";

/**
 * Two owners, two restaurants. Owner A must never read or modify anything of restaurant B
 * through any table, any operation.
 */
let A: Client, B: Client;
let a: Awaited<ReturnType<typeof makeRestaurant>>;
let b: Awaited<ReturnType<typeof makeRestaurant>>;

beforeAll(async () => {
  ({ client: A } = await userClient("owner-a"));
  ({ client: B } = await userClient("owner-b"));
  a = await makeRestaurant(A, "Resto A");
  b = await makeRestaurant(B, "Resto B");
  await service().from("subscriptions").insert({ restaurant_id: b.restaurant.id, plan_id: "tablimo", status: "active" }).throwOnError();
  await service().from("opening_hours").insert({ restaurant_id: b.restaurant.id, weekday: 1, opens_at: "08:00", closes_at: "20:00" }).throwOnError();
  await service().rpc("track_event", { p_restaurant: b.restaurant.id, p_metric: "menu_view" }).throwOnError();
});

describe("read isolation", () => {
  const tables = [
    "restaurants", "categories", "dishes", "dish_variants", "memberships", "subscriptions",
    "opening_hours", "daily_counters", "daily_specials", "branches", "table_codes", "invitations", "menu_imports",
  ] as const;

  it.each(tables)("owner A sees no rows of restaurant B in %s", async (table) => {
    const col = table === "restaurants" ? "id" : "restaurant_id";
    // Dynamic table name: loosen types for this generic check.
    const { data, error } = await (A.from(table).select("*") as unknown as { eq: (c: string, v: string) => Promise<{ data: unknown[] | null; error: unknown }> }).eq(col, b.restaurant.id);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("owner A only lists their own restaurant", async () => {
    const { data } = await A.from("restaurants").select("id");
    expect(data!.map((r) => r.id)).toEqual([a.restaurant.id]);
  });

  it("owner A cannot read B's owner profile", async () => {
    const { data: m } = await service().from("memberships").select("user_id").eq("restaurant_id", b.restaurant.id).single();
    const { data } = await A.from("profiles").select("*").eq("id", m!.user_id);
    expect(data).toEqual([]);
  });
});

describe("write isolation", () => {
  it("cannot update B's restaurant", async () => {
    const { data } = await A.from("restaurants").update({ name: "Hacked" }).eq("id", b.restaurant.id).select();
    expect(data).toEqual([]);
    const { data: r } = await service().from("restaurants").select("name").eq("id", b.restaurant.id).single();
    expect(r!.name).toBe("Resto B");
  });

  it("cannot update B's dish price", async () => {
    await A.from("dishes").update({ price_fcfa: 1 }).eq("id", b.dish.id);
    const { data } = await service().from("dishes").select("price_fcfa").eq("id", b.dish.id).single();
    expect(data!.price_fcfa).toBe(1000);
  });

  it("cannot delete B's dish or category", async () => {
    await A.from("dishes").delete().eq("id", b.dish.id);
    await A.from("categories").delete().eq("id", b.category.id);
    const { count } = await service().from("dishes").select("*", { count: "exact", head: true }).eq("id", b.dish.id);
    expect(count).toBe(1);
  });

  it("cannot insert a dish into B's restaurant", async () => {
    const { error } = await A.from("dishes").insert({ restaurant_id: b.restaurant.id, category_id: b.category.id, name_fr: "Intrus" });
    expect(error?.code).toBe("42501");
  });

  it("cannot attach own dish to B's category (composite FK)", async () => {
    const { error } = await A.from("dishes").insert({ restaurant_id: a.restaurant.id, category_id: b.category.id, name_fr: "Intrus" });
    expect(error).not.toBeNull();
  });

  it("cannot move own dish into B's restaurant", async () => {
    const { error } = await A.from("dishes").update({ restaurant_id: b.restaurant.id }).eq("id", a.dish.id);
    expect(error).not.toBeNull();
  });

  it("cannot add themselves as a member of B", async () => {
    const { data: me } = await A.auth.getUser();
    const { error } = await A.from("memberships").insert({ restaurant_id: b.restaurant.id, user_id: me.user!.id, role: "owner" });
    expect(error?.code).toBe("42501");
  });

  it("cannot remove B's owner", async () => {
    await A.from("memberships").delete().eq("restaurant_id", b.restaurant.id);
    const { count } = await service().from("memberships").select("*", { count: "exact", head: true }).eq("restaurant_id", b.restaurant.id);
    expect(count).toBe(1);
  });

  it("cannot upload images into B's storage folder", async () => {
    const { error } = await A.storage.from("menu-images").upload(`${b.restaurant.id}/x.webp`, new Blob(["x"], { type: "image/webp" }));
    expect(error).not.toBeNull();
    const { error: ok } = await A.storage.from("menu-images").upload(`${a.restaurant.id}/x.webp`, new Blob(["x"], { type: "image/webp" }), { upsert: true });
    expect(ok).toBeNull();
  });
});

describe("anonymous visitors", () => {
  it("cannot read any table directly", async () => {
    for (const t of ["restaurants", "dishes", "memberships", "subscriptions", "daily_counters", "profiles"] as const) {
      const { data } = await anon().from(t).select("*").limit(1);
      expect(data ?? []).toEqual([]);
    }
  });

  it("can read published menus through get_public_menu only", async () => {
    const { data } = await anon().rpc("get_public_menu", { p_slug: b.slug });
    const menu = data as { restaurant: { name: string }; categories: { dishes: unknown[] }[] };
    expect(menu.restaurant.name).toBe("Resto B");
    expect(menu.categories[0]!.dishes).toHaveLength(1);
  });

  it("public menu does not leak private fields", async () => {
    const { data } = await anon().rpc("get_public_menu", { p_slug: b.slug });
    const text = JSON.stringify(data);
    for (const k of ["plan_id", "created_by", "status", "published", "subscriptions"]) expect(text).not.toContain(`"${k}"`);
  });

  it("gets null for unpublished or suspended restaurants", async () => {
    const draft = await makeRestaurant(A, "Brouillon", false);
    expect((await anon().rpc("get_public_menu", { p_slug: draft.slug })).data).toBeNull();
    await service().from("restaurants").update({ status: "suspended" }).eq("id", a.restaurant.id).throwOnError();
    expect((await anon().rpc("get_public_menu", { p_slug: a.slug })).data).toBeNull();
    await service().from("restaurants").update({ status: "active" }).eq("id", a.restaurant.id).throwOnError();
  });

  it("track_event increments one daily counter, ignores foreign dishes and bad table labels", async () => {
    const c = anon();
    await c.rpc("track_event", { p_restaurant: a.restaurant.id, p_metric: "dish_view", p_dish: a.dish.id, p_table: "T12" }).throwOnError();
    await c.rpc("track_event", { p_restaurant: a.restaurant.id, p_metric: "dish_view", p_dish: a.dish.id, p_table: "T12" }).throwOnError();
    await c.rpc("track_event", { p_restaurant: a.restaurant.id, p_metric: "dish_view", p_dish: b.dish.id, p_table: "<script>" }).throwOnError();
    const { data } = await service().from("daily_counters").select("dish_id, table_label, count").eq("restaurant_id", a.restaurant.id).eq("metric", "dish_view");
    expect(data).toEqual(expect.arrayContaining([
      { dish_id: a.dish.id, table_label: "T12", count: 2 },
      { dish_id: "00000000-0000-0000-0000-000000000000", table_label: "", count: 1 },
    ]));
    expect(data).toHaveLength(2);
  });
});
