// Vercel Function: POST /api/quote
// Emails each quote request to the shop (see api/_lib/common.js for the email settings).
// Until email is set up the endpoint answers 503 and the site falls back to opening the visitor's email app.
const { EMAIL_RE, clean, oneLine, parseBody, attributionLines, mailConfigured, sendToShop,
  resendConfig, graphConfig, _resetGraphToken } = require("./_lib/common");

const LIMITS = { source: 60, name: 120, company: 160, email: 200, phone: 60, product: 120, qty: 60, size: 200, details: 5000 };

function buildMessage(input) {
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
  lines.push(...attributionLines(input && input.attribution));
  lines.push("", "Reply to this email to respond to the customer directly.");

  const subject = `Quote request${f.product ? " — " + f.product : ""} — ${f.name}`.slice(0, 200);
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

  const { errors, subject, text, replyTo } = buildMessage(body);
  if (errors.length) return res.status(400).json({ ok: false, error: "invalid", fields: errors });
  if (!mailConfigured()) return res.status(503).json({ ok: false, error: "not_configured" });

  try {
    await sendToShop({ subject, text, replyTo, replyName: oneLine(clean(body.name, 120)) });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("quote: send failed:", err && err.message);
    return res.status(502).json({ ok: false, error: "send_failed" });
  }
}

module.exports = handler;
module.exports.buildMessage = buildMessage;
module.exports._test = { config: graphConfig, resendConfig, resetToken: _resetGraphToken };
