// Vercel Function: POST /api/upload-notify
// Called by the "Send us a file" page once the customer's files have finished uploading.
// Confirms each file is really in the store, then emails the shop (QUOTE_TO, i.e. info@)
// with the customer's details and a signed 60-day download link for every file.
const { head } = require("@vercel/blob");
const { EMAIL_RE, clean, oneLine, parseBody, attributionLines, mailConfigured, sendToShop } = require("./_lib/common");
const { makeLink } = require("./_lib/links");

const LIMITS = { sid: 60, name: 120, company: 160, email: 200, phone: 60, job: 200, notes: 5000 };
const TTL_DAYS = () => Math.min(730, Math.max(1, Number(process.env.UPLOAD_TTL_DAYS) || 60));
const MAX_FILES = 25;

function fmtSize(n) {
  if (!Number.isFinite(n)) return "";
  if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(2) + " GB";
  if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(1) + " MB";
  return Math.max(1, Math.round(n / 1024)) + " KB";
}

function readForm(body) {
  const f = {};
  for (const k of Object.keys(LIMITS)) f[k] = clean(body[k], LIMITS[k]);
  for (const k of ["sid", "name", "company", "email", "phone", "job"]) f[k] = oneLine(f[k]);
  const errors = [];
  if (!/^[a-z0-9]{16,40}$/.test(f.sid)) errors.push("sid");
  if (!f.name) errors.push("name");
  if (!EMAIL_RE.test(f.email)) errors.push("email");
  if (!f.phone) errors.push("phone");
  const files = Array.isArray(body.files) ? body.files.slice(0, MAX_FILES) : [];
  const list = files.map((x) => ({
    pathname: clean(x && x.pathname, 300),
    name: oneLine(clean(x && x.name, 200)),
  })).filter((x) => x.pathname.startsWith("uploads/") && x.pathname.split("/")[2] === f.sid && !x.pathname.includes(".."));
  if (!list.length) errors.push("files");
  return { f, list, errors };
}

function buildEmail(f, files, attribution, ttl) {
  const n = files.length;
  const lines = [`New files sent through the website (${n} file${n === 1 ? "" : "s"})`, "", `Name: ${f.name}`];
  if (f.company) lines.push(`Company: ${f.company}`);
  lines.push(`Email: ${f.email}`, `Phone: ${f.phone}`);
  if (f.job) lines.push(`Job or order: ${f.job}`);
  if (f.notes) lines.push("", "Notes:", f.notes);
  lines.push("", "Files:");
  files.forEach((x, i) => {
    lines.push(`${i + 1}. ${x.name}${x.size ? ` (${fmtSize(x.size)})` : ""}`, `   Download: ${x.link}`);
  });
  lines.push("", `Download links work for ${ttl} days. Files are deleted automatically after that, so save anything you need to keep.`);
  lines.push(...attributionLines(attribution));
  lines.push("", "Reply to this email to respond to the customer directly.");
  const subject = `Files received — ${f.name}${f.job ? " — " + f.job : ""} (${n} file${n === 1 ? "" : "s"})`.slice(0, 200);
  return { subject, text: lines.join("\n") };
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  const body = parseBody(req);
  if (clean(body.website, 200)) return res.status(200).json({ ok: true }); // spam trap

  const { f, list, errors } = readForm(body);
  if (errors.length) return res.status(400).json({ ok: false, error: "invalid", fields: errors });
  if (!mailConfigured() || !process.env.FILE_LINK_SECRET) return res.status(503).json({ ok: false, error: "not_configured" });

  // Only list files that are actually in the store.
  const ttl = TTL_DAYS();
  const found = [];
  for (const x of list) {
    try {
      const meta = await head(x.pathname);
      found.push({ name: x.name || x.pathname.split("/").pop(), size: meta.size, link: makeLink(meta.pathname || x.pathname, ttl) });
    } catch { /* missing or failed upload: leave it out */ }
  }
  if (!found.length) return res.status(400).json({ ok: false, error: "no_files" });

  const { subject, text } = buildEmail(f, found, body.attribution, ttl);
  try {
    await sendToShop({ subject, text, replyTo: f.email, replyName: f.name });
    return res.status(200).json({ ok: true, files: found.length });
  } catch (err) {
    console.error("upload-notify: send failed:", err && err.message);
    return res.status(502).json({ ok: false, error: "send_failed" });
  }
}

module.exports = handler;
module.exports._test = { readForm, buildEmail, fmtSize };
