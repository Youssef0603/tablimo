import { beforeAll, describe, expect, it } from "vitest";
import { anon, makeRestaurant, service, uniq, userClient, type Client } from "./helpers";

let owner: Client, manager: Client, editor: Client, admin: Client;
let ids: Record<"owner" | "manager" | "editor" | "admin", string>;
let r: Awaited<ReturnType<typeof makeRestaurant>>;

beforeAll(async () => {
  const o = await userClient("owner");
  const m = await userClient("manager");
  const e = await userClient("editor");
  const ad = await userClient("admin");
  [owner, manager, editor, admin] = [o.client, m.client, e.client, ad.client];
  ids = { owner: o.id, manager: m.id, editor: e.id, admin: ad.id };
  r = await makeRestaurant(owner, "Roles");
  await service().from("memberships").insert([
    { restaurant_id: r.restaurant.id, user_id: ids.manager, role: "manager" },
    { restaurant_id: r.restaurant.id, user_id: ids.editor, role: "editor" },
  ]).throwOnError();
  await service().from("platform_admins").insert({ user_id: ids.admin }).throwOnError();
});

describe("creating a restaurant", () => {
  it("makes the creator the owner, on the default plan, active", async () => {
    const { data } = await service().from("memberships").select("user_id, role").eq("restaurant_id", r.restaurant.id).eq("role", "owner");
    expect(data).toEqual([{ user_id: ids.owner, role: "owner" }]);
    expect(r.restaurant.plan_id).toBe("tablimo");
    expect(r.restaurant.status).toBe("active");
  });

  it("cannot insert restaurants directly (e.g. to self-assign a paid plan)", async () => {
    const { error } = await owner.from("restaurants").insert({ name: "Sneaky", slug: uniq("sneaky"), plan_id: "tablimo" });
    expect(error?.code).toBe("42501");
  });

  it("an owner cannot create restaurants (only the platform can)", async () => {
    const { error } = await owner.rpc("create_restaurant", { p_name: "Self service", p_slug: uniq("self") });
    expect(error?.code).toBe("42501");
  });

  it("rejects duplicate, reserved and malformed slugs", async () => {
    for (const slug of [r.slug, "admin", "dashboard", "bad slug", "-x-", "a"]) {
      const { error } = await admin.rpc("create_restaurant", { p_name: "X", p_slug: slug });
      expect(error, slug).not.toBeNull();
    }
  });
});

describe("roles", () => {
  it("editor can edit dishes (price, availability)", async () => {
    const { data } = await editor.from("dishes").update({ price_fcfa: 1500, available: false }).eq("id", r.dish.id).select().single();
    expect(data!.price_fcfa).toBe(1500);
  });

  it("editor cannot change restaurant settings or hours", async () => {
    const { data } = await editor.from("restaurants").update({ name: "Nope" }).eq("id", r.restaurant.id).select();
    expect(data).toEqual([]);
    const { error } = await editor.from("opening_hours").insert({ restaurant_id: r.restaurant.id, weekday: 0, opens_at: "08:00", closes_at: "12:00" });
    expect(error?.code).toBe("42501");
  });

  it("no team feature: not even the owner can add, change or remove access", async () => {
    const added = await owner.from("memberships").insert({ restaurant_id: r.restaurant.id, user_id: ids.admin, role: "editor" });
    expect(added.error?.code).toBe("42501");
    for (const c of [editor, manager, owner]) {
      const upd = await c.from("memberships").update({ role: "owner" }).eq("restaurant_id", r.restaurant.id).eq("user_id", ids.editor).select();
      expect(upd.data).toEqual([]);
      const del = await c.from("memberships").delete().eq("restaurant_id", r.restaurant.id).eq("user_id", ids.editor).select();
      expect(del.data).toEqual([]);
    }
  });

  it("manager can change settings and hours", async () => {
    const { data } = await manager.from("restaurants").update({ tagline_fr: "Bienvenue" }).eq("id", r.restaurant.id).select().single();
    expect(data!.tagline_fr).toBe("Bienvenue");
    await manager.from("opening_hours").insert({ restaurant_id: r.restaurant.id, weekday: 0, opens_at: "08:00", closes_at: "12:00" }).throwOnError();
  });

  it("only owners can delete the restaurant", async () => {
    await manager.from("restaurants").delete().eq("id", r.restaurant.id);
    const { count } = await service().from("restaurants").select("*", { count: "exact", head: true }).eq("id", r.restaurant.id);
    expect(count).toBe(1);
  });

  it("the last owner cannot be removed or demoted, even by the platform", async () => {
    const { error } = await service().from("memberships").update({ role: "manager" }).eq("restaurant_id", r.restaurant.id).eq("user_id", ids.owner);
    expect(error?.message).toMatch(/at least one owner/);
    const { error: e2 } = await service().from("memberships").delete().eq("restaurant_id", r.restaurant.id).eq("user_id", ids.owner);
    expect(e2?.message).toMatch(/at least one owner/);
  });
});

describe("platform-only fields", () => {
  it("owner cannot change plan or status", async () => {
    await service().from("plans").upsert({ id: "autre-test", name: "Autre", price_fcfa_monthly: 1 }).throwOnError();
    const { error } = await owner.from("restaurants").update({ plan_id: "autre-test" }).eq("id", r.restaurant.id);
    await service().from("plans").delete().eq("id", "autre-test").throwOnError();
    expect(error?.code).toBe("42501");
    const { error: e2 } = await owner.from("restaurants").update({ status: "active" as const, name: "Roles" }).eq("id", r.restaurant.id);
    expect(e2).toBeNull(); // unchanged status is fine
  });

  it("owner cannot write subscriptions but can read them", async () => {
    const { error } = await owner.from("subscriptions").insert({ restaurant_id: r.restaurant.id, plan_id: "tablimo", status: "active" });
    expect(error?.code).toBe("42501");
  });

  it("owner cannot make themselves platform admin", async () => {
    const { error } = await owner.from("platform_admins").insert({ user_id: ids.owner });
    expect(error).not.toBeNull();
  });

  it("platform admin can change plan, record a payment and read any restaurant", async () => {
    await admin.from("restaurants").update({ plan_id: "tablimo" }).eq("id", r.restaurant.id).throwOnError();
    await admin.from("subscriptions").insert({
      restaurant_id: r.restaurant.id, plan_id: "tablimo", status: "active", paid_until: "2030-01-01",
      amount_fcfa: 10000, payment_method: "wave", recorded_by: ids.admin,
    }).throwOnError();
    const { data } = await owner.from("subscriptions").select("plan_id, paid_until").eq("restaurant_id", r.restaurant.id);
    expect(data).toEqual(expect.arrayContaining([{ plan_id: "tablimo", paid_until: "2030-01-01" }]));
  });
});

describe("menu change tracking (cache key)", () => {
  it("editing a dish bumps restaurants.menu_updated_at", async () => {
    const before = (await service().from("restaurants").select("menu_updated_at").eq("id", r.restaurant.id).single()).data!.menu_updated_at;
    await new Promise((res) => setTimeout(res, 20));
    await editor.from("dishes").update({ available: true }).eq("id", r.dish.id).throwOnError();
    const after = (await service().from("restaurants").select("menu_updated_at").eq("id", r.restaurant.id).single()).data!.menu_updated_at;
    expect(new Date(after).getTime()).toBeGreaterThan(new Date(before).getTime());
  });
});

describe("admin functions", () => {
  it("only platform admins can list restaurants or write the audit log", async () => {
    const { error } = await owner.rpc("admin_list_restaurants", {});
    expect(error?.code).toBe("42501");
    const { error: e2 } = await owner.rpc("log_admin_action", { p_restaurant: r.restaurant.id, p_action: "x" });
    expect(e2?.code).toBe("42501");
    const { data } = await admin.rpc("admin_list_restaurants", { p_query: "Roles" });
    expect(data!.some((x) => x.id === r.restaurant.id)).toBe(true);
  });

  it("expired subscriptions are marked expired and audited, but the menu stays online (the switch decides)", async () => {
    const svc = service();
    await svc.from("subscriptions").delete().eq("restaurant_id", r.restaurant.id).throwOnError();
    const iso = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
    await svc.from("subscriptions").insert({ restaurant_id: r.restaurant.id, plan_id: "tablimo", status: "active", paid_until: iso(-4) }).throwOnError();
    const { data: n } = await svc.rpc("expire_subscriptions");
    expect(n).toBeGreaterThanOrEqual(1);
    const { data: log } = await svc.from("audit_log").select("action").eq("restaurant_id", r.restaurant.id).eq("action", "subscription.expired");
    expect(log!.length).toBeGreaterThan(0);
    expect((await anon().rpc("get_public_menu", { p_slug: r.slug })).data).not.toBeNull();
    // Paying again records a new active subscription.
    await svc.from("subscriptions").insert({ restaurant_id: r.restaurant.id, plan_id: "tablimo", status: "active", paid_until: iso(30) }).throwOnError();
    expect((await anon().rpc("get_public_menu", { p_slug: r.slug })).data).not.toBeNull();
  });

  it("only the platform's switch puts a menu online, paid or not; a suspended restaurant is never public", async () => {
    const draft = await makeRestaurant(owner, "Impaye", false);
    const blocked = await owner.from("restaurants").update({ published: true }).eq("id", draft.restaurant.id);
    expect(blocked.error?.code).toBe("42501"); // only the platform puts menus online
    expect((await anon().rpc("get_public_menu", { p_slug: draft.slug })).data).toBeNull();
    await service().from("restaurants").update({ published: true }).eq("id", draft.restaurant.id).throwOnError();
    expect((await anon().rpc("get_public_menu", { p_slug: draft.slug })).data).not.toBeNull();
    const { data } = await owner.rpc("subscription_state", { rid: draft.restaurant.id });
    expect((data as { active: boolean }).active).toBe(false);
    await service().from("restaurants").update({ status: "suspended" }).eq("id", draft.restaurant.id).throwOnError();
    expect((await anon().rpc("get_public_menu", { p_slug: draft.slug })).data).toBeNull();
  });

  it("there is no free plan (enforced by the database)", async () => {
    const { data } = await anon().from("plans").select("id, price_fcfa_monthly");
    expect(data!.length).toBeGreaterThan(0);
    expect(data!.every((p) => p.price_fcfa_monthly > 0)).toBe(true);
    const { error } = await admin.from("plans").upsert({ id: "gratuit", name: "Gratuit", price_fcfa_monthly: 0 });
    expect(error?.code).toBe("23514");
  });

  it("owners cannot run the expiry job", async () => {
    const { error } = await owner.rpc("expire_subscriptions");
    expect(error).not.toBeNull();
  });
});
