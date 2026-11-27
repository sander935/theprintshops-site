// Confirms files a visitor says they uploaded are really in the private store under their
// submission id, and returns each with its size and a signed download link for the email.
const { head } = require("@vercel/blob");
const { clean, oneLine } = require("./common");
const { makeLink } = require("./links");

const MAX_FILES = 25;
const TTL_DAYS = () => Math.min(730, Math.max(1, Number(process.env.UPLOAD_TTL_DAYS) || 60));
const SID_RE = /^[a-z0-9]{16,40}$/;

function fmtSize(n) {
  if (!Number.isFinite(n)) return "";
  if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(2) + " GB";
  if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(1) + " MB";
  return Math.max(1, Math.round(n / 1024)) + " KB";
}

// files: [{pathname, name}] from the browser. Returns [{name, size, link}] for files that exist.
async function verifyFiles(sid, files) {
  if (!SID_RE.test(String(sid || "")) || !Array.isArray(files)) return [];
  const list = files.slice(0, MAX_FILES).map((x) => ({
    pathname: clean(x && x.pathname, 300),
    name: oneLine(clean(x && x.name, 200)),
  })).filter((x) => x.pathname.startsWith("uploads/") && x.pathname.split("/")[2] === sid && !x.pathname.includes(".."));
  const ttl = TTL_DAYS();
  const found = [];
  for (const x of list) {
    try {
      const meta = await head(x.pathname);
      found.push({ name: x.name || x.pathname.split("/").pop(), size: meta.size, link: makeLink(meta.pathname || x.pathname, ttl) });
    } catch { /* missing or failed upload: leave it out */ }
  }
  return found;
}

// Email lines listing the files with their download links.
function fileLines(found) {
  if (!found.length) return [];
  const out = ["", "Files:"];
  found.forEach((x, i) => out.push(`${i + 1}. ${x.name}${x.size ? ` (${fmtSize(x.size)})` : ""}`, `   Download: ${x.link}`));
  out.push("", `Download links work for ${TTL_DAYS()} days. Files are deleted automatically after that, so save anything you need to keep.`);
  return out;
}

module.exports = { verifyFiles, fileLines, fmtSize, TTL_DAYS, SID_RE };
