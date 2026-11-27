// Vercel Function: GET /api/file?p=…&e=…&s=…
// Opens a customer file from the private Blob store. Checks the signed link from the
// notification email, then redirects to a Vercel presigned URL that works for 15 minutes,
// so large files download straight from storage rather than through this function.
const { issueSignedToken, presignUrl, head } = require("@vercel/blob");
const { verifyLink } = require("./_lib/links");

const page = (title, body) => `<!doctype html><html lang="en-CA"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${title} — The Print Shop</title>
<style>body{margin:0;font:18px/1.6 system-ui,sans-serif;background:#faf8f3;color:#1a1a1a}
main{max-width:560px;margin:12vh auto;padding:0 20px}h1{font-size:28px;margin:0 0 12px}a{color:#e23a2e}</style></head>
<body><main><h1>${title}</h1><p>${body}</p></main></body></html>`;

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  const q = req.query || {};
  const v = verifyLink(String(q.p || ""), String(q.e || ""), String(q.s || ""));
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (v.error === "expired") {
    return res.status(410).send(page("This link has expired",
      "Uploaded files are kept for 60 days and then deleted automatically. Ask the customer to send the file again."));
  }
  if (v.error) return res.status(404).send(page("File not found", "This download link isn't valid. Check you copied the whole link from the email."));

  try {
    await head(v.pathname); // confirms the file still exists
  } catch {
    return res.status(410).send(page("File no longer available",
      "This file has been deleted. Uploaded files are kept for 60 days. Ask the customer to send it again."));
  }
  try {
    const validUntil = Date.now() + 15 * 60 * 1000;
    const token = await issueSignedToken({ pathname: v.pathname, operations: ["get"], validUntil });
    const { presignedUrl } = await presignUrl(token, { operation: "get", pathname: v.pathname, access: "private", validUntil });
    res.setHeader("Location", presignedUrl);
    return res.status(302).end();
  } catch (err) {
    console.error("file: presign failed:", err && err.message);
    return res.status(502).send(page("Download unavailable", "Something went wrong opening this file. Please try again in a minute."));
  }
}

module.exports = handler;
