/**
 * Estimates foods and nutrients from a meal photo (Gemini vision).
 * The result is explicitly an estimate – the app stores it with is_estimate = true
 * and lets the user correct amounts. The photo is not stored.
 * With `fridge`: foods on fridge photos and dishes made from them (no photos = other dishes for known foods).
 */
import { aiFridge, aiMealPhoto, type FridgeRequest } from '../_shared/core.mjs';
import { describeError } from '../_shared/gemini.ts';
import { aiRun } from '../_shared/guard.ts';
import { resolveGeminiKey } from '../_shared/userKey.ts';
import { consumeAiQuota } from '../_shared/quota.ts';
import { json, preflight } from '../_shared/http.ts';
import { userClient } from '../_shared/userData.ts';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BASE64 = 6_000_000; // ~4.5 MB image

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const sb = userClient(req);
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return json({ error: 'Nicht angemeldet' }, 401);

  const key = await resolveGeminiKey(sb, auth.user.id);
  if (!key) return json({ error: 'Hinterlege deinen kostenlosen Gemini-Schlüssel unter Einstellungen → KI.', code: 'no_key' }, 501);

  let body: { image?: string; mediaType?: string; hint?: string; fridge?: FridgeRequest };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Ungültige Anfrage' }, 400);
  }
  if (body.fridge) {
    const q = body.fridge;
    const images = Array.isArray(q.images) ? q.images.slice(0, 3) : [];
    if (!Array.isArray(q.stock) || !Array.isArray(q.pantry) || !q.profile || !q.target || (!images.length && !q.stock.length)) return json({ error: 'Ungültige Anfrage' }, 400);
    if (images.some((i) => !ALLOWED.includes(i.mediaType)) || images.reduce((n, i) => n + String(i.data).length, 0) > MAX_BASE64) return json({ error: 'Die Fotos sind zu groß oder haben ein falsches Format.' }, 413);
    if (!(await consumeAiQuota(sb).catch(() => false))) return json({ error: 'Tageslimit für KI-Anfragen erreicht. Morgen geht es weiter.' }, 429);
    try {
      const r = await aiFridge(await aiRun(sb, key), { ...q, images, stock: q.stock.slice(0, 80), pantry: q.pantry.slice(0, 40) });
      return r ? json(r) : json({ error: 'Die Analyse wurde abgelehnt. Bitte versuch es mit einem anderen Foto.' }, 422);
    } catch (e) {
      const err = describeError(e);
      return json({ error: err.message }, err.status);
    }
  }
  const image = String(body.image ?? '');
  const mediaType = String(body.mediaType ?? 'image/jpeg');
  if (!image || image.length > MAX_BASE64) return json({ error: 'Bild fehlt oder ist zu groß (max. ca. 4,5 MB).' }, 413);
  if (!ALLOWED.includes(mediaType)) return json({ error: 'Nicht unterstütztes Bildformat.' }, 415);

  if (!(await consumeAiQuota(sb).catch(() => false))) return json({ error: 'Tageslimit für KI-Anfragen erreicht – bitte morgen wieder oder manuell eintragen.' }, 429);

  try {
    const r = await aiMealPhoto(await aiRun(sb, key), { data: image, mediaType }, body.hint ? String(body.hint) : undefined);
    if (!r) return json({ error: 'Die Analyse wurde abgelehnt. Bitte trage die Mahlzeit manuell ein.' }, 422);
    return json(r);
  } catch (e) {
    const err = describeError(e);
    return json({ error: err.message }, err.status);
  }
});
