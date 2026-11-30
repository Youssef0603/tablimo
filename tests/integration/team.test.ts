import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { makeRestaurant, phoneUserClient, service, userClient, type Client } from "./helpers";

let current: Client;
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn(), unstable_cache: (fn: unknown) => fn }));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }), headers: async () => new Headers() }));
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("@/server/db/clients", () => ({ createUserClient: async () => current, createAnonClient: () => current }));

const team = await import("@/server/actions/team");
const branches = await import("@/server/actions/branches");

let owner: Client, invitee: { client: Client; id: string; email: string }, other: Client;
let r: Awaited<ReturnType<typeof makeRestaurant>>;

beforeAll(async () => {
  owner = (await userClient("team-owner")).client;
  invitee = await userClient("team-invitee");
  other = (await userClient("team-other")).client;
  r = await makeRestaurant(owner, "Equipe");
});

afterAll(async () => {
  await service().from("restaurants").update({ plan_id: "tablimo" }).eq("plan_id", "solo");
  await service().from("plans").delete().eq("id", "solo");
});

describe("invitations", () => {
  it("a plan limited to 1 member: the team is limited to the owner", async () => {
    await service().from("plans").upsert({ id: "solo", name: "Solo", price_fcfa_monthly: 1000, limits: { max_members: 1, max_branches: 1 } }).throwOnError();
    await service().from("restaurants").update({ plan_id: "solo" }).eq("id", r.restaurant.id).throwOnError();
    current = owner;
    const inv = await team.inviteMember(r.restaurant.id, { contact: invitee.email, role: "editor" });
    expect(inv.ok).toBe(true);
    current = invitee.client;
    const res = await team.acceptInvitation(inv.ok ? inv.data.token : "");
    expect(res).toEqual({ ok: false, error: "Votre formule permet 1 membre d'équipe. Contactez-nous sur WhatsApp si vous avez besoin de plus." });
  });

  it("Tablimo plan: only the invited person can accept, once", async () => {
    await service().from("restaurants").update({ plan_id: "tablimo" }).eq("id", r.restaurant.id).throwOnError();
    current = owner;
    const inv = await team.inviteMember(r.restaurant.id, { contact: invitee.email, role: "editor" });
    const token = inv.ok ? inv.data.token : "";
    current = other;
    expect(await team.acceptInvitation(token)).toEqual({ ok: false, error: "Cette invitation a été envoyée à un autre e-mail ou numéro. Connectez-vous avec celui-ci." });
    current = invitee.client;
    expect(await team.acceptInvitation(token)).toEqual({ ok: true, data: { restaurantId: r.restaurant.id } });
    const { data } = await service().from("memberships").select("role").eq("restaurant_id", r.restaurant.id).eq("user_id", invitee.id).single();
    expect(data!.role).toBe("editor");
    expect(await team.acceptInvitation(token)).toEqual({ ok: false, error: "Cette invitation a déjà été utilisée." });
  });

  it("invitation by phone number: the person signs up with that number (no SMS) and joins", async () => {
    const phone = `+22505${String(Date.now()).slice(-8)}`;
    current = owner;
    const inv = await team.inviteMember(r.restaurant.id, { contact: phone.slice(4), role: "manager" });
    expect(inv.ok).toBe(true);
    const staff = await phoneUserClient(phone);
    const { data: profile } = await service().from("profiles").select("phone, email").eq("id", staff.id).single();
    expect(profile).toEqual({ phone, email: null }); // technical login e-mail is not exposed as a contact
    current = staff.client;
    expect(await team.acceptInvitation(inv.ok ? inv.data.token : "")).toEqual({ ok: true, data: { restaurantId: r.restaurant.id } });
    current = owner;
    expect((await team.removeMember(r.restaurant.id, staff.id)).ok).toBe(true);
  });

  it("editors cannot invite or change roles", async () => {
    current = invitee.client;
    expect((await team.inviteMember(r.restaurant.id, { contact: "x@test.tablimo.dev", role: "manager" })).ok).toBe(false);
    expect((await team.changeMemberRole(r.restaurant.id, invitee.id, "owner")).ok).toBe(false);
  });

  it("owner can promote and remove", async () => {
    current = owner;
    expect((await team.changeMemberRole(r.restaurant.id, invitee.id, "manager")).ok).toBe(true);
    expect((await team.removeMember(r.restaurant.id, invitee.id)).ok).toBe(true);
  });

  it("rejects invalid contacts", async () => {
    current = owner;
    expect(await team.inviteMember(r.restaurant.id, { contact: "123", role: "editor" })).toEqual({ ok: false, error: "Entrez un e-mail ou un numéro ivoirien à 10 chiffres." });
  });
});

describe("branches", () => {
  it("respects the plan's branch limit", async () => {
    current = owner;
    await service().from("restaurants").update({ plan_id: "solo" }).eq("id", r.restaurant.id).throwOnError();
    expect((await branches.saveBranch(r.restaurant.id, null, { name: "Principal" })).ok).toBe(true);
    expect(await branches.saveBranch(r.restaurant.id, null, { name: "Riviera" })).toEqual({ ok: false, error: "Votre formule permet 1 établissement. Contactez-nous sur WhatsApp si vous avez besoin de plus." });
  });
});
