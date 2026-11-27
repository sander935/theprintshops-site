// Vercel Function: POST /api/upload
// Issues short-lived upload tokens so the browser can send customer files straight to the
// shop's private Vercel Blob store (files never pass through this function).
// Every token is limited to one pathname under uploads/<date>/<submission id>/, an allowed
// file type, a maximum size, and automatic deletion after UPLOAD_TTL_DAYS.
// Env: BLOB_READ_WRITE_TOKEN (added by Vercel when the store is connected),
//      UPLOAD_MAX_MB (optional, default 500), UPLOAD_TTL_DAYS (optional, default 60).
const { handleUpload } = require("@vercel/blob/client");
const { EMAIL_RE, clean, parseBody } = require("./_lib/common");

const ALLOWED_EXT = new Set([
  "pdf", "ai", "eps", "ps", "psd", "indd", "idml", "inx", "zip", "rar", "7z", "sit", "sitx",
  "jpg", "jpeg", "png", "tif", "tiff", "gif", "bmp", "heic", "webp", "svg",
  "doc", "docx", "xls", "xlsx", "csv", "ppt", "pptx", "pub", "txt", "rtf", "odt",
  "cdr", "qxp", "pages", "key", "numbers", "afdesign", "afpub", "afphoto", "dwg", "dxf",
]);
const MAX_MB = () => Math.max(1, Number(process.env.UPLOAD_MAX_MB) || 500);
const TTL_DAYS = () => Math.min(730, Math.max(1, Number(process.env.UPLOAD_TTL_DAYS) || 60));
const SID_RE = /^[a-z0-9]{16,40}$/;
const PATH_RE = /^uploads\/(\d{4}-\d{2}-\d{2})\/([a-z0-9]{16,40})\/([^/]{1,180})$/;

function checkRequest(pathname, clientPayload) {
  let p = {};
  try { p = JSON.parse(clientPayload || "{}"); } catch { throw new Error("invalid_payload"); }
  const sid = clean(p.sid, 60), name = clean(p.name, 120), email = clean(p.email, 200);
  if (!SID_RE.test(sid) || !name || !EMAIL_RE.test(email)) throw new Error("missing_details");

  const m = PATH_RE.exec(String(pathname || ""));
  if (!m || m[2] !== sid) throw new Error("invalid_path");
  const dayMs = 36 * 3600 * 1000; // allow for time zones around midnight
  if (Math.abs(Date.parse(m[1] + "T12:00:00Z") - Date.now()) > dayMs) throw new Error("invalid_path");
  const ext = (m[3].split(".").pop() || "").toLowerCase();
  if (!m[3].includes(".") || !ALLOWED_EXT.has(ext)) throw new Error("file_type_not_allowed");
  return { sid, name, email };
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: "not_configured" });
  try {
    const json = await handleUpload({
      body: parseBody(req),
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const who = checkRequest(pathname, clientPayload);
        return {
          maximumSizeInBytes: MAX_MB() * 1024 * 1024,
          addRandomSuffix: true,
          allowOverwrite: false,
          ttlDays: TTL_DAYS(),
          validUntil: Date.now() + 60 * 60 * 1000,
          tokenPayload: JSON.stringify({ sid: who.sid }),
        };
      },
    });
    return res.status(200).json(json);
  } catch (err) {
    const msg = (err && err.message) || "error";
    const known = ["invalid_payload", "missing_details", "invalid_path", "file_type_not_allowed"];
    if (!known.includes(msg)) console.error("upload: token failed:", msg);
    return res.status(400).json({ error: known.includes(msg) ? msg : "upload_refused" });
  }
}

module.exports = handler;
module.exports._test = { checkRequest, ALLOWED_EXT, PATH_RE };
