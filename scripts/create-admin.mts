/**
 * Create (or change the password of) YOUR admin account. Run it yourself: `pnpm admin:create`.
 * The password is typed hidden and only sent to your database.
 * Uses NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local (or the environment).
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { adminLoginEmail } from "../src/lib/auth-identity";

config({ path: ".env.local", quiet: true });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing");
const db = createClient(url, key, { auth: { persistSession: false } });

let hidden = false;
const output = new Writable({ write(chunk, _enc, done) { if (!hidden) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: true });
const ask = (q: string, secret = false) => new Promise<string>((resolve) => {
  rl.question(q, (a) => { if (secret) { hidden = false; process.stdout.write("\n"); } resolve(a); });
  hidden = secret;
});
const stop = (msg: string): never => { console.error(msg); process.exit(1); };

console.log(`Database: ${url}\n`);
const username = (await ask("Admin username: ")).trim();
if (!/^[a-z0-9._-]{3,30}$/i.test(username) && !/^\S+@\S+\.\S+$/.test(username)) stop("Use 3-30 letters, digits, . _ -  (or an e-mail).");
const password = await ask("Password (hidden, at least 10 characters): ", true);
if (password.length < 10) stop("Password too short.");
if ((await ask("Type it again: ", true)) !== password) stop("The two passwords are different.");

const email = adminLoginEmail(username);
const { data: existing } = await db.from("profiles").select("id").eq("email", email).maybeSingle();
let id = existing?.id as string | undefined;
if (id) {
  const { error } = await db.auth.admin.updateUserById(id, { password });
  if (error) stop(error.message);
} else {
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) stop(error?.message ?? "Could not create the account.");
  id = data.user!.id;
}
const { error } = await db.from("platform_admins").upsert({ user_id: id! });
if (error) stop(error.message);

// Keep the admin area to yourself.
const { data: others } = await db.from("platform_admins").select("user_id").neq("user_id", id!);
if (others?.length) {
  const answer = await ask(`Remove admin rights from the ${others.length} other admin account(s), including the demo one? (y/N) `);
  if (answer.trim().toLowerCase() === "y") {
    const { error: e } = await db.from("platform_admins").delete().neq("user_id", id!);
    if (e) stop(e.message);
    console.log("Done: you are now the only admin.");
  }
}
console.log(`\nAdmin ready. Sign in at /admin/connexion with the username "${username}".`);
rl.close();
