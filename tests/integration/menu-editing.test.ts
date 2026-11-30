import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { makeRestaurant, service, userClient, type Client } from "./helpers";

// Run the real server actions against the real database, as a chosen signed-in user.
let current: Client;
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn(), unstable_cache: (fn: unknown) => fn }));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }), headers: async () => new Headers() }));
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("@/server/db/clients", () => ({ createUserClient: async () => current, createAnonClient: () => current }));

const { revalidateTag, revalidatePath } = await import("next/cache");
const menu = await import("@/server/actions/menu");
const settings = await import("@/server/actions/restaurant");

let owner: Client, editor: Client, stranger: Client;
let r: Awaited<ReturnType<typeof makeRestaurant>>;
const tag = () => `menu:${r.slug}`;

beforeAll(async () => {
  const o = await userClient("ed-owner");
  const e = await userClient("ed-editor");
  const s = await userClient("ed-stranger");
  [owner, editor, stranger] = [o.client, e.client, s.client];
  r = await makeRestaurant(owner, "Editeur");
  await service().from("memberships").insert({ restaurant_id: r.restaurant.id, user_id: e.id, role: "editor" }).throwOnError();
});
beforeEach(() => vi.mocked(revalidateTag).mockClear());

describe("menu editing actions", () => {
  it("creates a dish with variants and invalidates the menu cache", async () => {
    current = editor;
    const res = await menu.saveDish(r.restaurant.id, null, {
      category_id: r.category.id, name_fr: "Poulet braisé", price_fcfa: null,
      tags: ["spicy"], variants: [{ name_fr: "Demi", price_fcfa: 4000 }, { name_fr: "Entier", price_fcfa: 7000 }],
    });
    expect(res.ok).toBe(true);
    expect(revalidateTag).toHaveBeenCalledWith(tag());
    expect(revalidatePath).toHaveBeenCalledWith(`/${r.slug}`);
    const { data } = await service().from("dish_variants").select("name_fr, price_fcfa").eq("dish_id", res.ok ? res.data.id : "").order("position");
    expect(data).toEqual([{ name_fr: "Demi", price_fcfa: 4000 }, { name_fr: "Entier", price_fcfa: 7000 }]);
  });

  it("validates input in French", async () => {
    current = editor;
    const res = await menu.saveDish(r.restaurant.id, null, { category_id: r.category.id, name_fr: "", price_fcfa: 100 });
    expect(res).toEqual({ ok: false, error: "Le nom du plat est requis" });
    const res2 = await menu.saveDish(r.restaurant.id, null, { category_id: r.category.id, name_fr: "X", price_fcfa: null });
    expect(res2).toEqual({ ok: false, error: "Indiquez un prix (ou des variantes avec prix)." });
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("quick actions: change price and mark sold out", async () => {
    current = editor;
    expect((await menu.setPrice(r.restaurant.id, { dishId: r.dish.id }, 1500)).ok).toBe(true);
    expect((await menu.setAvailability(r.restaurant.id, r.dish.id, false)).ok).toBe(true);
    const { data } = await service().from("dishes").select("price_fcfa, available").eq("id", r.dish.id).single();
    expect(data).toEqual({ price_fcfa: 1500, available: false });
    expect(revalidateTag).toHaveBeenCalledTimes(2);
  });

  it("duplicates and reorders dishes", async () => {
    current = owner;
    const dup = await menu.duplicateDish(r.restaurant.id, r.dish.id);
    expect(dup.ok).toBe(true);
    const id = dup.ok ? dup.data.id : "";
    expect((await menu.reorderDishes(r.restaurant.id, r.category.id, [id, r.dish.id])).ok).toBe(true);
    const { data } = await service().from("dishes").select("id").eq("category_id", r.category.id).order("position").limit(2);
    expect(data!.map((d) => d.id)).toEqual([id, r.dish.id]);
    expect((await menu.deleteDish(r.restaurant.id, id)).ok).toBe(true);
  });

  it("menu of the day", async () => {
    current = editor;
    const res = await menu.addSpecial(r.restaurant.id, { valid_on: "2030-01-01", title_fr: "Formule midi", price_fcfa: 3000 });
    expect(res.ok).toBe(true);
    const copy = await menu.copySpecials(r.restaurant.id, "2030-01-01", "2030-01-02");
    expect(copy).toEqual({ ok: true, data: { count: 1 } });
  });

  it("a stranger cannot edit, and nothing is invalidated", async () => {
    current = stranger;
    expect(await menu.setPrice(r.restaurant.id, { dishId: r.dish.id }, 1)).toEqual({ ok: false, error: "Restaurant introuvable ou accès refusé." });
    expect(await menu.deleteDish(r.restaurant.id, r.dish.id)).toEqual({ ok: false, error: "Restaurant introuvable ou accès refusé." });
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("rejects image paths outside the restaurant folder", async () => {
    current = editor;
    expect(await menu.setDishImage(r.restaurant.id, r.dish.id, "other-restaurant/dish/x/800.webp")).toEqual({ ok: false, error: "Chemin d'image invalide." });
  });

  it("enforces plan dish limit with a friendly message", async () => {
    current = owner;
    await service().from("plans").upsert({ id: "tiny", name: "Tiny", price_fcfa_monthly: 1000, limits: { max_dishes: 1 } }).throwOnError();
    await service().from("restaurants").update({ plan_id: "tiny" }).eq("id", r.restaurant.id).throwOnError();
    const res = await menu.saveDish(r.restaurant.id, null, { category_id: r.category.id, name_fr: "Trop", price_fcfa: 100 });
    expect(res).toEqual({ ok: false, error: "Votre formule permet 1 plats maximum. Contactez-nous sur WhatsApp si vous avez besoin de plus." });
    await service().from("restaurants").update({ plan_id: "tablimo" }).eq("id", r.restaurant.id).throwOnError();
    await service().from("plans").delete().eq("id", "tiny").throwOnError(); // don't leave test plans behind
  });
});

describe("settings actions", () => {
  it("editor cannot change settings; owner can, and the cache is invalidated", async () => {
    current = editor;
    const denied = await settings.updateRestaurant(r.restaurant.id, { tagline_fr: "Nope" });
    expect(denied.ok).toBe(false);
    expect(revalidateTag).not.toHaveBeenCalled();
    current = owner;
    expect((await settings.updateRestaurant(r.restaurant.id, { whatsapp: "07 07 07 07 07", accent_color: "#123456" })).ok).toBe(true);
    expect(revalidateTag).toHaveBeenCalledWith(tag());
    const { data } = await service().from("restaurants").select("whatsapp").eq("id", r.restaurant.id).single();
    expect(data!.whatsapp).toBe("+2250707070707");
  });

  it("rejects invalid phone numbers", async () => {
    current = owner;
    expect(await settings.updateRestaurant(r.restaurant.id, { whatsapp: "123" })).toEqual({ ok: false, error: "Numéro invalide : 10 chiffres, ex. 07 07 12 34 56." });
  });

  it("sets opening hours (including past midnight)", async () => {
    current = owner;
    const res = await settings.setOpeningHours(r.restaurant.id, [{ weekday: 4, opens_at: "11:00", closes_at: "01:00" }]);
    expect(res.ok).toBe(true);
    const { data } = await service().from("opening_hours").select("weekday, opens_at, closes_at").eq("restaurant_id", r.restaurant.id);
    expect(data).toEqual([{ weekday: 4, opens_at: "11:00:00", closes_at: "01:00:00" }]);
  });

  it("changing the slug invalidates old and new menu URLs", async () => {
    current = owner;
    const old = r.slug;
    const res = await settings.changeSlug(r.restaurant.id, `${old}-v2`);
    expect(res.ok).toBe(true);
    expect(revalidateTag).toHaveBeenCalledWith(`menu:${old}`);
    expect(revalidateTag).toHaveBeenCalledWith(`menu:${old}-v2`);
    r.slug = `${old}-v2`;
  });
});

describe("readable addresses", () => {
  it("dishes and categories get a name-based slug, unique per restaurant", async () => {
    const { data: r } = await service().from("restaurants").insert({ name: "Slugs", slug: `slugs-${Date.now().toString(36)}` }).select("id").single().throwOnError();
    const { data: c } = await service().from("categories").insert({ restaurant_id: r!.id, name_fr: "Grillades & Braisés" }).select("id, slug").single().throwOnError();
    expect(c!.slug).toBe("grillades-braises");
    const add = (name_fr: string) => service().from("dishes").insert({ restaurant_id: r!.id, category_id: c!.id, name_fr, price_fcfa: 1000 }).select("id, slug").single().throwOnError();
    const a = (await add("Poulet braisé")).data!, b = (await add("Poulet braisé")).data!;
    expect([a.slug, b.slug]).toEqual(["poulet-braise", "poulet-braise-2"]);
    expect((await add("Nouveau")).data!.slug).toBe("nouveau-plat"); // never clashes with the "new dish" page
    await service().from("dishes").update({ name_fr: "Poulet DG" }).eq("id", a.id).throwOnError();
    const { data: renamed } = await service().from("dishes").select("slug").eq("id", a.id).single();
    expect(renamed!.slug).toBe("poulet-dg");
    await service().from("restaurants").delete().eq("id", r!.id);
  });
});
