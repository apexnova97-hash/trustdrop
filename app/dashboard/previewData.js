/* Sample data for ?preview=1 — lets the dashboard design be inspected
   without a Supabase connection. Never used on the normal path. */

const day = 86400000
const now = Date.now()

const iso = (daysAgo) => new Date(now - daysAgo * day).toISOString()

export const previewBusiness = {
  id: 'preview-business',
  business_name: 'Atelier Nord',
  slug: 'acme',
  plan: 'trial',
  subscription_status: 'trialing',
  trial_ends_at: iso(-9),
}

export const previewProducts = [
  { id: 'pp1', name: 'Hardcover novels', slug: 'hardcover-novels', created_at: iso(190) },
  { id: 'pp2', name: 'Gift boxes', slug: 'gift-boxes', created_at: iso(150) },
  { id: 'pp3', name: 'Reading club', slug: 'reading-club', created_at: iso(120) },
]

const rows = [
  ['Maya Chen', 'maya.chen@example.com', 5, 'p1', 'Fast setup, and the reviews actually look like they belong on our site. Took us ten minutes.'],
  ['Idris Bello', 'idris.bello@example.com', 5, 'p2', 'We finally have social proof that does not look like a bolt-on. Customers mention it all the time.'],
  ['Sofia Marchetti', 'sofia.marchetti@example.com', 4, 'p3', 'The review page feels like opening a letter. Two people said they enjoyed writing the review, which never happens.'],
  ['Tom Halvorsen', 'tom.halvorsen@example.com', 5, 'p1', 'Simple, calm, and it just works. Approved reviews show up on the shop page instantly.'],
  ['Priya Raman', 'priya.raman@example.com', 5, 'p2', 'I collected eleven reviews in a week without chasing anyone. The link does all the work.'],
  ['Lucas Meyer', 'lucas.meyer@example.com', 4, 'p3', 'Clean embed, no layout damage, and it loads fast on mobile. That was my main worry.'],
  ['Amara Okafor', 'amara.okafor@example.com', 5, 'p1', 'The approval step keeps the odd spam review out of sight. Small thing, big difference.'],
  ['Elena Petrova', 'elena.petrova@example.com', 5, 'p2', 'Customers actually finish the form. Short, friendly, and no account required.'],
  ['Jonas Berg', 'jonas.berg@example.com', 4, 'p3', 'Set up the product links and now each collection has its own reviews. Exactly what we needed.'],
  ['Nadia Haddad', 'nadia.haddad@example.com', 5, 'p1', 'Looks lovely on our storefront. Matches the typography better than the last widget we used.'],
  ['Felix Braun', 'felix.braun@example.com', 5, 'p2', 'Getting real quotes from real buyers changed how people shop with us.'],
  ['Grace Lindqvist', 'grace.lindqvist@example.com', 3, 'p3', 'Everything is in one place now instead of scattered across screenshots and DMs.'],
  ['Omar Farouk', 'omar.farouk@example.com', 5, 'p1', 'The trial was plenty to see it work. Kept it for the widget alone.'],
  ['Hana Sato', 'hana.sato@example.com', 5, 'p2', 'Support answered in a few hours, and the fix shipped. Rare these days.'],
  ['Ruben Ortiz', 'ruben.ortiz@example.com', 4, 'p3', 'Approved reviews appear on the site without me touching any code.'],
]

const gaps = [2, 6, 11, 15, 19, 24, 28, 33, 37, 42, 47, 52, 58, 63, 69]

export const previewTestimonials = rows.map(([name, email, stars, product, text], i) => ({
  id: 'pt' + i,
  business_id: 'preview-business',
  reviewer_name: name,
  reviewer_email: email,
  review_text: text,
  star_rating: stars,
  approved: i % 7 !== 5,
  product_id: product === 'p1' ? 'pp1' : product === 'p2' ? 'pp2' : 'pp3',
  category: null,
  created_at: iso(gaps[i]),
}))
