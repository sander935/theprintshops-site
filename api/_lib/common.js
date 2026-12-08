// Shared helpers for the site's Vercel Functions: input cleaning, lead-source
// formatting, and sending email to the shop (Resend first, Microsoft Graph as fallback).
// Files in api/_lib are not exposed as routes.
//
// Email env vars (Vercel → Project → Settings → Environment Variables):
// A) Resend (used when RESEND_API_KEY is set)
//   RESEND_API_KEY  Resend API key with sending access (Sensitive)
//   QUOTE_FROM      sender on a domain verified in Resend, e.g. "The Print Shop Website <website@theprintshops.ca>"
//   QUOTE_TO        who receives website emails (comma-separated), e.g. info@theprintshops.ca
// B) Microsoft Graph, from the shop's own Microsoft 365 mailbox
//   MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET, QUOTE_FROM (mailbox address), QUOTE_TO (optional)

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const clean = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
const oneLine = (s) => String(s).replace(/[\r\n]+/g, " ").trim();

function parseBody(req) {
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  return body && typeof body === "object" ? body : {};
}

// ---------------------------------------------------------------- lead source
const ATTR_KEYS = ["source", "medium", "campaign", "term", "content", "landing", "referrer", "gclid", "fbclid", "msclkid",
  "first_source", "first_medium", "first_campaign", "first_landing", "first_days_ago", "submitted_from",
  "visits", "engaged_seconds", "journey"];

// Returns the "Where they came from" lines for an email, or [] when there is nothing to show.
function attributionLines(rawInput) {
  const raw = rawInput && typeof rawInput === "object" ? rawInput : {};
  const a = {};
  for (const k of ATTR_KEYS) a[k] = oneLine(clean(raw[k], k === "journey" ? 900 : 200));
  const src = [a.source, a.medium, a.campaign].filter(Boolean).join(" / ");
  const first = [a.first_source, a.first_medium, a.first_campaign].filter(Boolean).join(" / ");
  const where = [];
  if (src) where.push(`Source: ${src}`);
  if (a.term) where.push(`Keyword: ${a.term}`);
  if (a.content) where.push(`Ad/content: ${a.content}`);
  if (a.landing) where.push(`Landing page: ${a.landing}`);
  if (a.referrer) where.push(`Referred by: ${a.referrer}`);
  if (first && (first !== src || a.first_landing !== a.landing)) {
    where.push(`First visit: ${first}${a.first_landing ? ` (landed on ${a.first_landing})` : ""}${a.first_days_ago ? `, ${a.first_days_ago} days ago` : ""}`);
  }
  if (a.submitted_from) where.push(`Submitted from: ${a.submitted_from}`);
  if (a.visits) where.push(`Visit number: ${a.visits}${a.engaged_seconds ? ` (${a.engaged_seconds}s on the site this visit)` : ""}`);
  if (a.journey) where.push(`Pages this visit: ${a.journey}`);
  const clicks = ["gclid", "fbclid", "msclkid"].filter((k) => a[k]).map((k) => `${k}=${a[k]}`);
  if (clicks.length) where.push(`Ad click ID: ${clicks.join(", ")}`);
  return where.length ? ["", "Where they came from:", ...where] : [];
}

// ---------------------------------------------------------------- email
function resendConfig() {
  const { RESEND_API_KEY, QUOTE_FROM, QUOTE_TO } = process.env;
  if (!RESEND_API_KEY || !QUOTE_FROM || !QUOTE_TO) return null;
  const from = QUOTE_FROM.trim();
  const addr = (from.match(/<([^>]+)>\s*$/) || [null, from])[1].trim();
  const to = String(QUOTE_TO).split(",").map((s) => s.trim()).filter((s) => EMAIL_RE.test(s));
  if (!EMAIL_RE.test(addr) || !to.length) return null;
  return { key: RESEND_API_KEY.trim(), from, to };
}

function graphConfig() {
  const { MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET, QUOTE_FROM, QUOTE_TO } = process.env;
  if (!MS_TENANT_ID || !MS_CLIENT_ID || !MS_CLIENT_SECRET || !QUOTE_FROM) return null;
  const to = String(QUOTE_TO || QUOTE_FROM).split(",").map((s) => s.trim()).filter((s) => EMAIL_RE.test(s));
  if (!EMAIL_RE.test(QUOTE_FROM.trim()) || !to.length) return null;
  return { tenant: MS_TENANT_ID.trim(), clientId: MS_CLIENT_ID.trim(), secret: MS_CLIENT_SECRET, from: QUOTE_FROM.trim(), to };
}

const mailConfigured = () => Boolean(resendConfig() || graphConfig());

async function sendViaResend(cfg, { subject, text, replyTo, replyName }) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: cfg.from,
      to: cfg.to,
      subject,
      text,
      reply_to: replyName ? `${replyName.replace(/[<>"]/g, "")} <${replyTo}>` : replyTo,
    }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(`resend ${r.status}: ${j.name || ""} ${j.message || ""}`);
  }
}

// App-only access token, reused across requests while the function instance stays warm.
let tokenCache = { key: "", token: "", exp: 0 };
async function getGraphToken(cfg) {
  const key = cfg.tenant + "|" + cfg.clientId;
  if (tokenCache.key === key && tokenCache.token && Date.now() < tokenCache.exp - 60000) return tokenCache.token;
  const r = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(cfg.tenant)}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: cfg.clientId,
      client_secret: cfg.secret,
      scope: "https://graph.microsoft.com/.default",
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`token ${r.status}: ${j.error || ""} ${String(j.error_description || "").split("\n")[0]}`);
  tokenCache = { key, token: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return j.access_token;
}

async function sendViaGraph(cfg, { subject, text, replyTo, replyName }) {
  const token = await getGraphToken(cfg);
  const message = {
    subject,
    body: { contentType: "Text", content: text },
    toRecipients: cfg.to.map((address) => ({ emailAddress: { address } })),
    replyTo: [{ emailAddress: { address: replyTo, ...(replyName ? { name: replyName } : {}) } }],
  };
  const r = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(cfg.from)}/sendMail`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message, saveToSentItems: true }),
  });
  if (r.status !== 202) {
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) tokenCache = { key: "", token: "", exp: 0 };
    throw new Error(`sendMail ${r.status}: ${(j.error && (j.error.code + " " + j.error.message)) || ""}`);
  }
}

// ---------------------------------------------------------------- customer confirmations
// Emails one customer from the website address, under the shop's name, with replies going to
// the shop's inbox (QUOTE_REPLY_TO, else the first QUOTE_TO address).
const CUSTOMER_FROM_NAME = "The Print Shop (Collingwood)";
function shopReplyTo(list) {
  const r = String(process.env.QUOTE_REPLY_TO || "").trim();
  return EMAIL_RE.test(r) ? r : list[0];
}
const fromAddress = (from) => (String(from).match(/<([^>]+)>\s*$/) || [null, String(from)])[1].trim();

async function sendToCustomer({ to, subject, text, html }) {
  if (!EMAIL_RE.test(String(to || ""))) throw new Error("bad_recipient");
  const rcfg = resendConfig();
  if (rcfg) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${rcfg.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `${CUSTOMER_FROM_NAME} <${fromAddress(rcfg.from)}>`,
        to: [to], subject, text, ...(html ? { html } : {}),
        reply_to: `${CUSTOMER_FROM_NAME} <${shopReplyTo(rcfg.to)}>`,
      }),
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(`resend ${r.status}: ${j.name || ""} ${j.message || ""}`);
    }
    return;
  }
  const gcfg = graphConfig();
  if (gcfg) {
    const token = await getGraphToken(gcfg);
    const r = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(gcfg.from)}/sendMail`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          subject,
          body: html ? { contentType: "HTML", content: html } : { contentType: "Text", content: text },
          toRecipients: [{ emailAddress: { address: to } }],
          replyTo: [{ emailAddress: { address: shopReplyTo(gcfg.to), name: CUSTOMER_FROM_NAME } }],
        },
        saveToSentItems: true,
      }),
    });
    if (r.status !== 202) throw new Error(`sendMail ${r.status}`);
    return;
  }
  throw new Error("not_configured");
}

// Sends to QUOTE_TO. Throws Error("not_configured") when no email provider is set up.
async function sendToShop(msg) {
  const rcfg = resendConfig();
  if (rcfg) return sendViaResend(rcfg, msg);
  const gcfg = graphConfig();
  if (gcfg) return sendViaGraph(gcfg, msg);
  throw new Error("not_configured");
}

module.exports = {
  EMAIL_RE, clean, oneLine, parseBody, attributionLines,
  mailConfigured, sendToShop, sendToCustomer, resendConfig, graphConfig,
  _resetGraphToken: () => { tokenCache = { key: "", token: "", exp: 0 }; },
};
