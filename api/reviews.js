// Vercel Function: GET /api/reviews
// Pulls the shop's Google reviews live from the Places API (New) and returns the 5-star ones
// for the scrolling strip at the top of the footer. Nothing is stored: the response is only
// held by Vercel's CDN for an hour, which keeps Google calls to roughly 24 a day.
//
// Settings (Vercel project environment variables):
//   GOOGLE_PLACES_API_KEY  required. A Google Cloud API key restricted to "Places API (New)".
//   GOOGLE_PLACE_ID        optional. Defaults to The Print Shop (Collingwood).
const PLACE_ID_DEFAULT = "ChIJHxYPoP17KogRkQ2E64qxoZU";
const FIELDS = "rating,userRatingCount,googleMapsUri,reviews";

function shape(place) {
  const reviews = (Array.isArray(place && place.reviews) ? place.reviews : [])
    .filter((r) => Number(r && r.rating) === 5)
    .map((r) => {
      const a = r.authorAttribution || {};
      const text = String((r.text && r.text.text) || (r.originalText && r.originalText.text) || "").trim();
      return {
        name: String(a.displayName || "").trim(),
        profile: /^https:\/\//.test(a.uri || "") ? a.uri : "",
        text,
        when: String(r.relativePublishTimeDescription || ""),
        link: /^https:\/\//.test(r.googleMapsUri || "") ? r.googleMapsUri : "",
      };
    })
    .filter((r) => r.name && r.text);
  return {
    ok: true,
    rating: Number(place && place.rating) || null,
    count: Number(place && place.userRatingCount) || null,
    mapsUri: /^https:\/\//.test((place && place.googleMapsUri) || "") ? place.googleMapsUri : "",
    reviews,
  };
}

async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) {
    res.setHeader("Cache-Control", "public, s-maxage=300");
    return res.status(503).json({ ok: false, error: "not_configured" });
  }
  const placeId = (process.env.GOOGLE_PLACE_ID || PLACE_ID_DEFAULT).replace(/[^A-Za-z0-9_-]/g, "");
  try {
    const r = await fetch(`https://places.googleapis.com/v1/places/${placeId}?languageCode=en&regionCode=CA`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      console.error("reviews: Google answered", r.status, (await r.text().catch(() => "")).slice(0, 300));
      res.setHeader("Cache-Control", "public, s-maxage=300");
      return res.status(502).json({ ok: false, error: "upstream" });
    }
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=600");
    return res.status(200).json(shape(await r.json()));
  } catch (err) {
    console.error("reviews: fetch failed:", err && err.message);
    res.setHeader("Cache-Control", "public, s-maxage=120");
    return res.status(502).json({ ok: false, error: "upstream" });
  }
}

module.exports = handler;
module.exports._test = { shape };
