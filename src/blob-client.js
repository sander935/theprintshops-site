// Bundled to vendor/blob-client.js with: npm run bundle-upload
// Exposes Vercel Blob's browser upload function for the "Send us a file" page.
import { upload } from "@vercel/blob/client";
window.tpsBlobUpload = upload;
