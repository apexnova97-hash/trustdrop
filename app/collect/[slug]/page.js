'use client'
import { useState, useEffect, use } from 'react'
import { supabase } from '../../../lib/supabase'
import SealedLetter from '../../../components/ui/SealedLetter'
import ReviewForm from '../../../components/ui/ReviewForm'

export default function CollectPage({ params }) {
  const { slug } = use(params)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [rating, setRating] = useState(0)
  const [review, setReview] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [businessName, setBusinessName] = useState('')
  const [product, setProduct] = useState(null)
  const [productSlug, setProductSlug] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('product') || ''
    let cancelled = false
    ;(async () => {
      const { data: biz } = await supabase
        .from('businesses')
        .select('id, business_name')
        .eq('slug', slug)
        .single()
      if (cancelled || !biz) return
      setBusinessName(biz.business_name || '')
      if (!requested) return
      setProductSlug(requested)
      const { data: prod } = await supabase
        .from('products')
        .select('id, name')
        .eq('business_id', biz.id)
        .eq('slug', requested)
        .maybeSingle()
      if (!cancelled && prod) setProduct(prod)
    })()
    return () => { cancelled = true }
  }, [slug])

  async function handleSubmit() {
    setError('')
    setLoading(true)
    const controller = new AbortController()
    // A stalled connection used to leave the button stuck on "Sending…".
    const timer = setTimeout(() => controller.abort(), 15000)
    try {
      /* Submissions go through our own endpoint so they can be rate limited and
         forced to "pending". The page never writes to Postgres directly. */
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          slug,
          name: name.trim(),
          email: email.trim(),
          rating,
          text: review.trim(),
          productSlug,
          website: '', // honeypot, always empty for humans
        }),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(payload.error || 'Something went wrong — please try again.')
        return
      }
      setSubmitted(true)
    } catch (err) {
      setError(
        err?.name === 'AbortError'
          ? 'That took too long. Check your connection and try again.'
          : 'Could not reach the server. Check your connection and try again.'
      )
    } finally {
      clearTimeout(timer)
      setLoading(false)
    }
  }

  const form = (
    <ReviewForm
      name={name} setName={setName}
      email={email} setEmail={setEmail}
      rating={rating} setRating={setRating}
      review={review} setReview={setReview}
      onSubmit={handleSubmit}
      loading={loading}
      submitted={submitted}
      businessName={businessName}
      active
    />
  )

  return (
    <main style={{ minHeight: '100svh', background: '#F4F1FF' }}>
      <SealedLetter
        name={businessName || 'TrustDrop'}
        issue={product ? product.name : 'Review request'}
        eyebrow="A note for you"
        headline={product ? 'How was your ' + product.name.toLowerCase() + '?' : 'How did we do?'}
        body={
          product
            ? 'Your honest take helps the next person decide. It only takes a moment.'
            : 'A couple of honest lines is all it takes. Your note goes to the team before it appears anywhere public.'
        }
        done={submitted}
        doneContent={form}
        doneHeadline={
          'Thank you' + (name ? ', ' + name.split(' ')[0] : '') + ' — your note is on its way.'
        }
        height="100svh"
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: 6 }}>
          {error && (
            <p role="alert" style={{ margin: '6px 0 0', color: '#BE123C', fontSize: 11, fontWeight: 600 }}>
              {error}
            </p>
          )}
          {form}
        </div>
      </SealedLetter>
    </main>
  )
}
