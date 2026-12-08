// Vercel Function: POST /api/quote
// Emails each quote request to the shop (see api/_lib/common.js for the email settings).
// Until email is set up the endpoint answers 503 and the site falls back to opening the visitor's email app.
const { EMAIL_RE, clean, oneLine, parseBody, attributionLines, mailConfigured, sendToShop, sendToCustomer,
  resendConfig, graphConfig, _resetGraphToken } = require("./_lib/common");
const { buildConfirmation, refFor } = require("./_lib/confirm");
const { verifyFiles, fileLines } = require("./_lib/files");

const LIMITS = { source: 60, name: 120, company: 160, email: 200, phone: 60, product: 120, qty: 60, size: 200, details: 5000 };

function buildMessage(input, files) {
  files = files || [];
  const f = {};
  for (const k of Object.keys(LIMITS)) f[k] = clean(input && input[k], LIMITS[k]);
  for (const k of ["source", "name", "company", "email", "phone", "product", "qty", "size"]) f[k] = oneLine(f[k]);

  const errors = [];
  if (!f.name) errors.push("name");
  if (!EMAIL_RE.test(f.email)) errors.push("email");
  if (!f.phone) errors.push("phone");
  if (!f.details) errors.push("details");

  const lines = [`New quote request from the website (${f.source || "website"})`, "", `Name: ${f.name}`];
  if (f.company) lines.push(`Company: ${f.company}`);
  lines.push(`Email: ${f.email}`, `Phone: ${f.phone}`);
  if (f.product) lines.push(`Product: ${f.product}`);
  if (f.qty) lines.push(`Quantity: ${f.qty}`);
  if (f.size) lines.push(`Size/finish: ${f.size}`);
  lines.push("", "Details:", f.details);
  lines.push(...fileLines(files));
  if (files.length && input && input.sid) lines.push(`Reference: ${refFor(input.sid)}`, "The customer was sent an automatic confirmation listing these files.");
  lines.push(...attributionLines(input && input.attribution));
  lines.push("", "Reply to this email to respond to the customer directly.");

  const att = files.length ? ` (+${files.length} file${files.length === 1 ? "" : "s"})` : "";
  const subject = `Quote request${f.product ? " — " + f.product : ""} — ${f.name}${att}`.slice(0, 200);
  return { errors, subject, text: lines.join("\n"), replyTo: f.email };
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  const body = parseBody(req);

  // Spam trap: a hidden field real visitors never see. Bots fill it; accept quietly and drop.
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });

  const pre = buildMessage(body);
  if (pre.errors.length) return res.status(400).json({ ok: false, error: "invalid", fields: pre.errors });
  if (!mailConfigured()) return res.status(503).json({ ok: false, error: "not_configured" });

  // Files attached on the form were uploaded straight to storage; list the ones that exist.
  let files = [];
  if (Array.isArray(body.files) && body.files.length && process.env.FILE_LINK_SECRET) {
    files = await verifyFiles(clean(body.sid, 60), body.files).catch(() => []);
  }
  const { subject, text, replyTo } = files.length ? buildMessage(body, files) : pre;

  try {
    await sendToShop({ subject, text, replyTo, replyName: oneLine(clean(body.name, 120)) });
  } catch (err) {
    console.error("quote: send failed:", err && err.message);
    return res.status(502).json({ ok: false, error: "send_failed" });
  }
  // With artwork attached, the customer gets a confirmation listing the files that arrived.
  let confirmed = false;
  if (files.length) {
    try {
      await sendToCustomer({ to: replyTo, ...buildConfirmation({
        kind: "quote", name: clean(body.name, 120), product: oneLine(clean(body.product, 120)), found: files, sid: clean(body.sid, 60),
      }) });
      confirmed = true;
    } catch (err) {
      console.error("quote: confirmation failed:", err && err.message);
    }
  }
  return res.status(200).json({ ok: true, confirmed });
}

module.exports = handler;
module.exports.buildMessage = buildMessage;
module.exports._test = { config: graphConfig, resendConfig, resetToken: _resetGraphToken };
