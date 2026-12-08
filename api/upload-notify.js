// Vercel Function: POST /api/upload-notify
// Called by the "Send us a file" page once the customer's files have finished uploading.
// Confirms each file is really in the store, then emails the shop (QUOTE_TO, i.e. info@)
// with the customer's details and a signed 60-day download link for every file.
const { EMAIL_RE, clean, oneLine, parseBody, attributionLines, mailConfigured, sendToShop, sendToCustomer } = require("./_lib/common");
const { buildConfirmation, refFor } = require("./_lib/confirm");
const { verifyFiles, fileLines, SID_RE } = require("./_lib/files");

const LIMITS = { sid: 60, name: 120, company: 160, email: 200, phone: 60, job: 200, notes: 5000 };

function readForm(body) {
  const f = {};
  for (const k of Object.keys(LIMITS)) f[k] = clean(body[k], LIMITS[k]);
  for (const k of ["sid", "name", "company", "email", "phone", "job"]) f[k] = oneLine(f[k]);
  const errors = [];
  if (!SID_RE.test(f.sid)) errors.push("sid");
  if (!f.name) errors.push("name");
  if (!EMAIL_RE.test(f.email)) errors.push("email");
  if (!f.phone) errors.push("phone");
  if (!Array.isArray(body.files) || !body.files.length) errors.push("files");
  return { f, errors };
}

function buildEmail(f, found, attribution) {
  const n = found.length;
  const lines = [`New files sent through the website (${n} file${n === 1 ? "" : "s"})`, "", `Name: ${f.name}`];
  if (f.company) lines.push(`Company: ${f.company}`);
  lines.push(`Email: ${f.email}`, `Phone: ${f.phone}`);
  if (f.job) lines.push(`Job or order: ${f.job}`);
  lines.push(`Reference: ${refFor(f.sid)}`);
  if (f.notes) lines.push("", "Notes:", f.notes);
  lines.push(...fileLines(found));
  lines.push(...attributionLines(attribution));
  lines.push("", "The customer was sent an automatic confirmation listing these files.");
  lines.push("Reply to this email to respond to the customer directly.");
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

  const { f, errors } = readForm(body);
  if (errors.length) return res.status(400).json({ ok: false, error: "invalid", fields: errors });
  if (!mailConfigured() || !process.env.FILE_LINK_SECRET) return res.status(503).json({ ok: false, error: "not_configured" });

  const found = await verifyFiles(f.sid, body.files);
  if (!found.length) return res.status(400).json({ ok: false, error: "no_files" });

  const { subject, text } = buildEmail(f, found, body.attribution);
  try {
    await sendToShop({ subject, text, replyTo: f.email, replyName: f.name });
  } catch (err) {
    console.error("upload-notify: send failed:", err && err.message);
    return res.status(502).json({ ok: false, error: "send_failed" });
  }
  // Confirmation to the customer. The shop already has the files, so a failure here is only logged.
  let confirmed = false;
  try {
    await sendToCustomer({ to: f.email, ...buildConfirmation({ kind: "files", name: f.name, job: f.job, found, sid: f.sid }) });
    confirmed = true;
  } catch (err) {
    console.error("upload-notify: confirmation failed:", err && err.message);
  }
  return res.status(200).json({
    ok: true, ref: refFor(f.sid), confirmed,
    files: found.map((x) => ({ name: x.name, size: x.size })),
  });
}

module.exports = handler;
module.exports._test = { readForm, buildEmail };
