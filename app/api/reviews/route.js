import { createClient } from '@supabase/supabase-js'

/* Public review submissions.

   The form used to insert straight into Postgres from the browser with the
   public anon key, which meant anyone could loop the REST endpoint and fill a
   wall with spam. Everything now lands here first: a per-IP rate limit, a
   honeypot, field validation, and `approved: false` set explicitly so nothing
   appears in a widget until the owner approves it.

   The insert still runs with the anon key, so the table's RLS policies are the
   second line of defence (see supabase/migrations/20261211_review_hardening.sql). */

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
)

/* In-memory sliding window. Serverless instances each keep their own copy, so
   this blunts naive floods rather than guaranteeing a global cap — pair it with
   a proxy/CDN rule (or Upstash) if spam ever gets organised. */
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 6
const hits = (globalThis.__trustdropReviewHits ||= new Map())

function clientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for') || ''
  const first = forwarded.split(',')[0].trim()
  return (
    first ||
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    'unknown'
  )
}

function take(ip) {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent)
    return Math.ceil((WINDOW_MS - (now - recent[0])) / 1000)
  }
  recent.push(now)
  hits.set(ip, recent)
  /* Keep the map from growing without bound on a long-lived instance. */
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (!times.some((t) => now - t < WINDOW_MS)) hits.delete(key)
    }
  }
  return 0
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })

const clean = (value, max) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Send JSON.' }, 400)
  }
  if (!body || typeof body !== 'object') return json({ error: 'Send JSON.' }, 400)

  /* Honeypot: a hidden field humans never fill. Answer 200 so bots cannot tell
     they were filtered out and adapt. */
  if (clean(body.website, 200)) return json({ ok: true })

  const ip = clientIp(request)
  const retryAfter = take(ip)
  if (retryAfter > 0) {
    return json(
      { error: 'Too many reviews from this connection. Try again in a few minutes.' },
      429
    )
  }

  const slug = clean(body.slug, 80)
  const name = clean(body.name, 80)
  const email = clean(body.email, 160)
  const text = clean(body.text, 1000)
  const productSlug = clean(body.productSlug, 80)
  const rating = Number(body.rating)

  if (!slug) return json({ error: 'Missing business.' }, 400)
  if (!name) return json({ error: 'Add your name.' }, 400)
  if (!email || !EMAIL_RE.test(email)) return json({ error: 'Add a valid email.' }, 400)
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return json({ error: 'Pick a star rating.' }, 400)
  }
  if (text.length < 3) return json({ error: 'Add a few words about your experience.' }, 400)

  const { data: business, error: businessError } = await supabase
    .from('businesses')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()

  if (businessError) return json({ error: 'Something went wrong. Try again.' }, 500)
  if (!business) return json({ error: 'Business not found.' }, 404)

  const row = {
    business_id: business.id,
    reviewer_name: name,
    reviewer_email: email,
    star_rating: Math.round(rating),
    review_text: text,
    /* Never trust the caller: a review is pending until the owner approves it. */
    approved: false,
  }

  if (productSlug) {
    const { data: product } = await supabase
      .from('products')
      .select('id')
      .eq('business_id', business.id)
      .eq('slug', productSlug)
      .maybeSingle()
    if (product?.id) row.product_id = product.id
  }

  const { error } = await supabase.from('testimonials').insert(row)

  /* Older projects may not have the product_id column yet. */
  if (error && row.product_id && /product_id/i.test(error.message || '')) {
    delete row.product_id
    const retry = await supabase.from('testimonials').insert(row)
    if (retry.error) return json({ error: 'Could not save that. Try again.' }, 500)
    return json({ ok: true })
  }

  if (error) return json({ error: 'Could not save that. Try again.' }, 500)
  return json({ ok: true })
}
