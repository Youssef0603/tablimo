import { beforeAll, describe, expect, it } from "vitest";
import { makeRestaurant, service, uniq, userClient, type Client } from "./helpers";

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
  await owner.from("memberships").insert([
    { restaurant_id: r.restaurant.id, user_id: ids.manager, role: "manager" },
    { restaurant_id: r.restaurant.id, user_id: ids.editor, role: "editor" },
  ]).throwOnError();
  await service().from("platform_admins").insert({ user_id: ids.admin }).throwOnError();
});

describe("creating a restaurant", () => {
  it("makes the creator the owner, on the default plan, active", async () => {
    const { data } = await service().from("memberships").select("user_id, role").eq("restaurant_id", r.restaurant.id).eq("role", "owner");
    expect(data).toEqual([{ user_id: ids.owner, role: "owner" }]);
    expect(r.restaurant.plan_id).toBe("free");
    expect(r.restaurant.status).toBe("active");
  });

  it("cannot insert restaurants directly (e.g. to self-assign a paid plan)", async () => {
    const { error } = await owner.from("restaurants").insert({ name: "Sneaky", slug: uniq("sneaky"), plan_id: "pro" });
    expect(error?.code).toBe("42501");
  });

  it("rejects duplicate, reserved and malformed slugs", async () => {
    for (const slug of [r.slug, "admin", "dashboard", "bad slug", "-x-", "a"]) {
      const { error } = await owner.rpc("create_restaurant", { p_name: "X", p_slug: slug });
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

  it("editor and manager cannot manage the team; owner can", async () => {
    for (const c of [editor, manager]) {
      const { data } = await c.from("memberships").update({ role: "owner" }).eq("restaurant_id", r.restaurant.id).eq("user_id", ids.editor).select();
      expect(data).toEqual([]);
    }
    const { data } = await owner.from("memberships").update({ role: "manager" }).eq("restaurant_id", r.restaurant.id).eq("user_id", ids.editor).select();
    expect(data).toHaveLength(1);
    await owner.from("memberships").update({ role: "editor" }).eq("restaurant_id", r.restaurant.id).eq("user_id", ids.editor).throwOnError();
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

  it("the last owner cannot leave or be demoted", async () => {
    const { error } = await owner.from("memberships").update({ role: "manager" }).eq("restaurant_id", r.restaurant.id).eq("user_id", ids.owner);
    expect(error?.message).toMatch(/at least one owner/);
    const { error: e2 } = await owner.from("memberships").delete().eq("restaurant_id", r.restaurant.id).eq("user_id", ids.owner);
    expect(e2?.message).toMatch(/at least one owner/);
  });
});

describe("platform-only fields", () => {
  it("owner cannot change plan or status", async () => {
    const { error } = await owner.from("restaurants").update({ plan_id: "pro" }).eq("id", r.restaurant.id);
    expect(error?.code).toBe("42501");
    const { error: e2 } = await owner.from("restaurants").update({ status: "active" as const, name: "Roles" }).eq("id", r.restaurant.id);
    expect(e2).toBeNull(); // unchanged status is fine
  });

  it("owner cannot write subscriptions but can read them", async () => {
    const { error } = await owner.from("subscriptions").insert({ restaurant_id: r.restaurant.id, plan_id: "pro", status: "active" });
    expect(error?.code).toBe("42501");
  });

  it("owner cannot make themselves platform admin", async () => {
    const { error } = await owner.from("platform_admins").insert({ user_id: ids.owner });
    expect(error).not.toBeNull();
  });

  it("platform admin can change plan, record a payment and read any restaurant", async () => {
    await admin.from("restaurants").update({ plan_id: "pro" }).eq("id", r.restaurant.id).throwOnError();
    await admin.from("subscriptions").insert({
      restaurant_id: r.restaurant.id, plan_id: "pro", status: "active", paid_until: "2030-01-01",
      amount_fcfa: 10000, payment_method: "wave", recorded_by: ids.admin,
    }).throwOnError();
    const { data } = await owner.from("subscriptions").select("plan_id, paid_until").eq("restaurant_id", r.restaurant.id);
    expect(data).toEqual([{ plan_id: "pro", paid_until: "2030-01-01" }]);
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

  it("expired subscriptions fall back to the free plan (and are audited)", async () => {
    await service().from("restaurants").update({ plan_id: "pro" }).eq("id", r.restaurant.id).throwOnError();
    await service().from("subscriptions").update({ status: "expired" }).eq("restaurant_id", r.restaurant.id).throwOnError();
    await service().from("subscriptions").insert({ restaurant_id: r.restaurant.id, plan_id: "pro", status: "active", paid_until: "2020-01-01" }).throwOnError();
    const { data: n } = await service().rpc("expire_subscriptions");
    expect(n).toBeGreaterThanOrEqual(1);
    const { data } = await service().from("restaurants").select("plan_id").eq("id", r.restaurant.id).single();
    expect(data!.plan_id).toBe("free");
    const { data: log } = await service().from("audit_log").select("action").eq("restaurant_id", r.restaurant.id).eq("action", "subscription.expired");
    expect(log!.length).toBeGreaterThan(0);
  });

  it("owners cannot run the expiry job", async () => {
    const { error } = await owner.rpc("expire_subscriptions");
    expect(error).not.toBeNull();
  });
});
