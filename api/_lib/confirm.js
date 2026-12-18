// The confirmation email a customer gets after sending files (Send a file page, or a quote
// form with artwork attached). It lists only the files the store confirmed arrived.
const { fmtSize } = require("./files");

const SHOP = {
  name: "The Print Shop (Collingwood) Ltd.",
  phone: "705 445 2880",
  tel: "+17054452880",
  address: "26 Ronell Crescent, Collingwood, Ontario L9Y 4J7",
  site: "https://www.theprintshops.ca",
};
// Shown in confirmations until the shop reopens after the holiday closure.
const HOLIDAY = {
  until: Date.parse("2027-01-04T08:00:00-05:00"),
  text: "Holiday hours: we close December 24 at noon and reopen Monday, January 4, 2027 at 8:00 am.",
};

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Visitor-typed text goes to the address they typed, so keep it short and link-free.
const tame = (t, max) => String(t || "").replace(/(https?:\/\/|www\.)/gi, "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const refFor = (sid) => String(sid || "").slice(0, 8).toUpperCase();
function firstName(name) {
  const w = String(name || "").trim().split(/\s+/)[0] || "";
  return /^[\p{L}'’-]{2,30}$/u.test(w) ? w : "";
}

// kind: "files" (Send a file) or "quote" (quote request with attachments)
function buildConfirmation({ kind, name, job, product, found, sid, now = Date.now() }) {
  const files = (found || []).map((f) => ({ name: tame(f.name, 90), size: f.size ? fmtSize(f.size) : "" }));
  const n = files.length;
  const ref = refFor(sid);
  const hi = firstName(name) ? `Hi ${firstName(name)},` : "Hi,";
  const isQuote = kind === "quote";
  const subject = isQuote
    ? "We received your quote request — The Print Shop (Collingwood)"
    : `We received your file${n === 1 ? "" : "s"} — The Print Shop (Collingwood)`;
  const intro = isQuote
    ? `Thanks for your quote request. It reached us, along with ${n === 1 ? "this file" : `these ${n} files`}:`
    : `Thanks for sending your file${n === 1 ? "" : "s"}. ${n === 1 ? "It" : n === 2 ? "Both" : `All ${n}`} arrived safely:`;
  const next = isQuote
    ? "We'll reply with a price, usually the same business day."
    : "We print files as supplied and check every job on press. If anything needs a closer look, we'll be in touch.";
  const label = isQuote ? "Product" : "Job or order";
  const detail = tame(isQuote ? product : job, 120);
  const holiday = now < HOLIDAY.until ? HOLIDAY.text : "";

  const text = [
    hi, "", intro, "",
    ...files.map((f) => `  - ${f.name}${f.size ? ` (${f.size})` : ""}`),
    "",
    ...(detail ? [`${label}: ${detail}`] : []),
    `Reference: ${ref}`,
    "", next,
    ...(holiday ? ["", holiday] : []),
    "", `Questions? Reply to this email or call ${SHOP.phone}.`,
    "", SHOP.name, SHOP.address, `${SHOP.phone} · www.theprintshops.ca`,
  ].join("\n");

  const p = 'style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#1a1a1a"';
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f1eee5;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#faf8f3;border:1px solid #ddd8cc">
<tr><td style="background:#1a1a1a;padding:18px 28px;color:#faf8f3;font-size:15px;font-weight:bold;letter-spacing:.04em">THE PRINT SHOP <span style="color:#e23a2e">(COLLINGWOOD)</span></td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 6px;font-size:13px;font-weight:bold;letter-spacing:.12em;color:#cc2c22">${isQuote ? "QUOTE REQUEST RECEIVED" : (n === 1 ? "FILE RECEIVED" : "FILES RECEIVED")}</p>
<p ${p}>${esc(hi)}</p>
<p ${p}>${esc(intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;border-top:1px solid #ddd8cc">
${files.map((f) => `<tr><td style="padding:10px 0;border-bottom:1px solid #ddd8cc;font-size:15px;color:#1a1a1a;word-break:break-all">&#10003;&nbsp; ${esc(f.name)}</td><td align="right" style="padding:10px 0 10px 12px;border-bottom:1px solid #ddd8cc;font-size:14px;color:#6b675e;white-space:nowrap">${esc(f.size)}</td></tr>`).join("")}
</table>
${detail ? `<p style="margin:0 0 4px;font-size:15px;color:#1a1a1a"><b>${label}:</b> ${esc(detail)}</p>` : ""}
<p style="margin:0 0 18px;font-size:15px;color:#1a1a1a"><b>Reference:</b> ${esc(ref)}</p>
<p ${p}>${esc(next)}</p>
${holiday ? `<p style="margin:0 0 16px;padding:10px 12px;border-left:3px solid #cc2c22;background:#f1eee5;font-size:14px;line-height:1.5;color:#1a1a1a">${esc(holiday)}</p>` : ""}
<p ${p}>Questions? Reply to this email or call <a href="tel:${SHOP.tel}" style="color:#cc2c22;text-decoration:none;font-weight:bold">${SHOP.phone}</a>.</p>
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #ddd8cc;font-size:13px;line-height:1.5;color:#6b675e">${esc(SHOP.name)}<br>${esc(SHOP.address)}<br><a href="${SHOP.site}" style="color:#6b675e">www.theprintshops.ca</a></td></tr>
</table></td></tr></table></body></html>`;

  return { subject, text, html, ref };
}

module.exports = { buildConfirmation, refFor };
