// Signed download links for customer files, e.g.
//   https://www.theprintshops.ca/api/file/?p=<pathname>&e=<expiry, seconds>&s=<signature>
// The signature is an HMAC of the pathname and expiry with FILE_LINK_SECRET, so a link
// can't be altered to reach another file or made to last longer.
const crypto = require("crypto");

const SITE = () => (process.env.SITE_URL || "https://www.theprintshops.ca").replace(/\/+$/, "");

function sign(pathname, exp) {
  const secret = process.env.FILE_LINK_SECRET;
  if (!secret) throw new Error("not_configured");
  return crypto.createHmac("sha256", secret).update(`${pathname}|${exp}`).digest("base64url");
}

function makeLink(pathname, ttlDays) {
  const exp = Math.floor(Date.now() / 1000) + ttlDays * 86400;
  const q = new URLSearchParams({ p: pathname, e: String(exp), s: sign(pathname, exp) });
  return `${SITE()}/api/file/?${q.toString()}`;
}

// Returns the pathname when the link is genuine and unexpired, otherwise an error code.
function verifyLink(p, e, s) {
  if (!p || !e || !s || !/^uploads\//.test(p) || p.includes("..")) return { error: "invalid" };
  const exp = Number(e);
  if (!Number.isFinite(exp)) return { error: "invalid" };
  let expected;
  try { expected = sign(p, exp); } catch { return { error: "not_configured" }; }
  const a = Buffer.from(expected), b = Buffer.from(String(s));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { error: "invalid" };
  if (exp * 1000 < Date.now()) return { error: "expired" };
  return { pathname: p };
}

module.exports = { makeLink, verifyLink };
