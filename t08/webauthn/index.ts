// T08 WebAuthn(패스키) 서버 — Supabase Edge Function (Deno)
// 챌린지 발급 · 등록 검증(공개키 저장) · 로그인 검증(서명 검증) · 세션 · 비공개 자료
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "npm:@simplewebauthn/server@13";
import { isoBase64URL } from "npm:@simplewebauthn/server@13/helpers";

const RP_ID = "bgffjzhks4-bot.github.io";
const RP_NAME = "박정빈 소개";
const ORIGIN = "https://bgffjzhks4-bot.github.io";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });

function randToken() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return isoBase64URL.fromBuffer(b);
}

async function getUser(username: string) {
  const { data } = await db.from("pk_users").select("*").eq("username", username).maybeSingle();
  return data;
}
async function ensureUser(username: string) {
  let u = await getUser(username);
  if (!u) {
    const { data, error } = await db.from("pk_users").insert({ username }).select().single();
    if (error) throw new Error("pk_users insert 실패(서비스키/RLS 확인): " + error.message);
    u = data;
  }
  return u;
}
async function sessionUser(token: string | null) {
  if (!token) return null;
  const { data } = await db.from("pk_sessions").select("*").eq("token", token).maybeSingle();
  if (!data) return null;
  if (data.expires_at && new Date(data.expires_at) < new Date()) return null;
  const { data: u } = await db.from("pk_users").select("*").eq("id", data.user_id).maybeSingle();
  return u;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let body: any = {};
  try { body = await req.json(); } catch { /* */ }
  const action = body.action;

  try {
    if (action === "debug") {
      const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      return json({ hasUrl: !!Deno.env.get("SUPABASE_URL"), svcLen: k.length, svcHead: k.slice(0, 3), hasAnon: !!Deno.env.get("SUPABASE_ANON_KEY") });
    }
    // ---------- 등록 옵션(챌린지 발급) ----------
    if (action === "reg_options") {
      const username = String(body.username || "").trim();
      if (!username) return json({ error: "username 필요" }, 400);
      const user = await ensureUser(username);
      const { data: creds } = await db.from("pk_credentials").select("credential_id").eq("user_id", user.id);
      const options = await generateRegistrationOptions({
        rpName: RP_NAME, rpID: RP_ID,
        userName: username, userID: new TextEncoder().encode(user.id),
        attestationType: "none",
        excludeCredentials: (creds || []).map((c) => ({ id: c.credential_id })),
        authenticatorSelection: { residentKey: "preferred", userVerification: "preferred" },
      });
      await db.from("pk_challenges").insert({ username, challenge: options.challenge, kind: "reg" });
      return json(options);
    }

    // ---------- 등록 검증(공개키 저장) ----------
    if (action === "reg_verify") {
      const username = String(body.username || "").trim();
      const name = String(body.name || "패스키").trim();
      const { data: ch } = await db.from("pk_challenges")
        .select("*").eq("username", username).eq("kind", "reg").eq("used", false)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!ch) return json({ error: "챌린지 없음" }, 400);
      const verification = await verifyRegistrationResponse({
        response: body.response,
        expectedChallenge: ch.challenge,
        expectedOrigin: ORIGIN,
        expectedRPID: RP_ID,
        requireUserVerification: false,
      });
      await db.from("pk_challenges").update({ used: true }).eq("id", ch.id);
      if (!verification.verified || !verification.registrationInfo) return json({ verified: false }, 400);
      const cred = verification.registrationInfo.credential;
      const user = await ensureUser(username);
      await db.from("pk_credentials").insert({
        user_id: user.id,
        credential_id: cred.id,
        public_key: isoBase64URL.fromBuffer(cred.publicKey),
        counter: cred.counter ?? 0,
        name,
      });
      return json({ verified: true });
    }

    // ---------- 로그인 옵션(챌린지 발급) ----------
    if (action === "auth_options") {
      const username = String(body.username || "").trim();
      if (!username) return json({ error: "username 필요" }, 400);
      const user = await getUser(username);
      if (!user) return json({ error: "없는 사용자" }, 404);
      const { data: creds } = await db.from("pk_credentials").select("credential_id").eq("user_id", user.id);
      const options = await generateAuthenticationOptions({
        rpID: RP_ID,
        allowCredentials: (creds || []).map((c) => ({ id: c.credential_id })),
        userVerification: "preferred",
      });
      await db.from("pk_challenges").insert({ username, challenge: options.challenge, kind: "auth" });
      return json(options);
    }

    // ---------- 로그인 검증(서명 검증) ----------
    if (action === "auth_verify") {
      const username = String(body.username || "").trim();
      const { data: ch } = await db.from("pk_challenges")
        .select("*").eq("username", username).eq("kind", "auth").eq("used", false)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!ch) return json({ error: "챌린지 없음(또는 이미 사용됨)" }, 400);
      const credId = body.response?.id;
      const { data: cred } = await db.from("pk_credentials").select("*").eq("credential_id", credId).maybeSingle();
      if (!cred) { await db.from("pk_challenges").update({ used: true }).eq("id", ch.id); return json({ error: "자격증명 없음" }, 400); }
      const verification = await verifyAuthenticationResponse({
        response: body.response,
        expectedChallenge: ch.challenge,
        expectedOrigin: ORIGIN,
        expectedRPID: RP_ID,
        requireUserVerification: false,
        credential: {
          id: cred.credential_id,
          publicKey: isoBase64URL.toBuffer(cred.public_key),
          counter: Number(cred.counter) || 0,
        },
      });
      await db.from("pk_challenges").update({ used: true }).eq("id", ch.id); // 챌린지 1회용
      if (!verification.verified) return json({ verified: false }, 401);
      await db.from("pk_credentials").update({ counter: verification.authenticationInfo.newCounter }).eq("id", cred.id);
      const token = randToken();
      const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      await db.from("pk_sessions").insert({ token, user_id: cred.user_id, expires_at: expires });
      return json({ verified: true, token, username, expires_at: expires });
    }

    // ---------- 세션 필요 작업 ----------
    const token = body.token || (req.headers.get("authorization") || "").replace("Bearer ", "") || null;
    const user = await sessionUser(token);

    if (action === "me") {
      if (!user) return json({ error: "인증 필요" }, 401); // 로그인 없이 비공개 자료 → 401
      const { data: items } = await db.from("pk_items").select("*").eq("user_id", user.id).order("created_at");
      return json({ username: user.username, items: items || [] });
    }
    if (action === "add_item") {
      if (!user) return json({ error: "인증 필요" }, 401);
      const { data } = await db.from("pk_items").insert({ user_id: user.id, content: String(body.content || "").slice(0, 500) }).select().single();
      return json({ item: data });
    }
    if (action === "list_creds") {
      if (!user) return json({ error: "인증 필요" }, 401);
      const { data } = await db.from("pk_credentials").select("id, name, created_at, credential_id").eq("user_id", user.id).order("created_at");
      return json({ credentials: (data || []).map((c) => ({ id: c.id, name: c.name, created_at: c.created_at, cred_tail: String(c.credential_id).slice(-8) })) });
    }
    if (action === "del_cred") {
      if (!user) return json({ error: "인증 필요" }, 401);
      await db.from("pk_credentials").delete().eq("id", body.cred_id).eq("user_id", user.id);
      const { count } = await db.from("pk_credentials").select("*", { count: "exact", head: true }).eq("user_id", user.id);
      return json({ ok: true, remaining: count ?? 0 });
    }
    if (action === "logout") {
      if (token) await db.from("pk_sessions").delete().eq("token", token);
      return json({ ok: true });
    }

    return json({ error: "알 수 없는 action" }, 400);
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500);
  }
});
