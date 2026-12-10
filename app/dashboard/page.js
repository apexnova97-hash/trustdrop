'use client'
import { useState, useEffect, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'
import ReviewTrend from './ReviewTrend'
import { Sparkline, Gauge, RatingDonut, ActivityHeatmap } from './DashboardVisuals'
import { previewBusiness, previewProducts, previewTestimonials } from './previewData'
import ThemePicker from '../../components/ui/ThemePicker'
import './dashboard.css'

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
      if (mq.addEventListener) mq.addEventListener('change', onChange)
      else mq.addListener(onChange)
      return () => {
        if (mq.removeEventListener) mq.removeEventListener('change', onChange)
        else mq.removeListener(onChange)
      }
    },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false
  )
}

const PAID_STATUSES = ['active']
const PAID_PLANS = ['paid', 'pro', 'active']

const PRODUCT_TINTS = [
  { bg: '#FDF0E4', fg: '#A9560F', grad: 'linear-gradient(135deg,#2C6B70,#174A4E)' },
  { bg: '#E8F1F8', fg: '#2F5E85', grad: 'linear-gradient(135deg,#3C6A94,#24425F)' },
  { bg: '#E3F4F2', fg: '#2C6E68', grad: 'linear-gradient(135deg,#2C6B70,#174A4E)' },
  { bg: '#FBF3E2', fg: '#8A5A12', grad: 'linear-gradient(135deg,#8E5512,#6E3F0A)' },
  { bg: '#FBE9E3', fg: '#95402A', grad: 'linear-gradient(135deg,#7E3B26,#5E2A18)' },
]

const REVIEW_TINTS = PRODUCT_TINTS

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/* Fail fast instead of hanging on an unreachable backend. */
function withTimeout(promise, ms = 12000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ])
}

/* Build review counts over time for the trend chart */
function buildReviewSeries(reviews, range) {
  const now = new Date()
  const buckets = []

  if (range === 'month') {
    for (let i = 11; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1)
      buckets.push({
        start,
        end,
        label: start.toLocaleDateString('en-US', { month: 'short' }),
        full: start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        count: 0,
      })
    }
  } else {
    const step = range === 'week' ? 7 : 1
    const total = range === 'week' ? 12 : 30
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    for (let i = total - 1; i >= 0; i--) {
      const start = new Date(today.getTime() - i * step * 86400000)
      const end = new Date(start.getTime() + step * 86400000)
      buckets.push({
        start,
        end,
        label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        full: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        count: 0,
      })
    }
  }

  reviews.forEach((t) => {
    const d = new Date(t.created_at)
    const b = buckets.find((x) => d >= x.start && d < x.end)
    if (b) b.count++
  })

  return buckets
}

/* 12 weeks of daily activity for the heatmap */
function buildHeatmap(reviews, days = 84) {
  const today = startOfDay(new Date())
  const cells = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    cells.push({ date: d, count: 0 })
  }
  const byDay = new Map(cells.map((c) => [c.date.getTime(), c]))
  reviews.forEach((t) => {
    const cell = byDay.get(startOfDay(t.created_at).getTime())
    if (cell) cell.count++
  })
  const lead = (cells[0].date.getDay() + 6) % 7
  return { cells, lead, weeks: Math.ceil((cells.length + lead) / 7) }
}

/* Weekly buckets for the sparklines inside the KPI tiles */
function buildSpark(reviews, pick) {
  const today = startOfDay(new Date())
  const out = []
  for (let w = 11; w >= 0; w--) {
    const end = new Date(today)
    end.setDate(end.getDate() - w * 7 + 1)
    const start = new Date(end)
    start.setDate(start.getDate() - 7)
    const week = reviews.filter((t) => {
      const d = new Date(t.created_at)
      return d >= start && d < end
    })
    out.push(pick ? pick(week) : week.length)
  }
  return out
}

function countBetween(reviews, from, to) {
  return reviews.filter((t) => {
    const d = new Date(t.created_at)
    return d >= from && d < to
  }).length
}

function initials(name) {
  if (!name) return '?'
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

function shortDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function lastReviewLabel(reviews) {
  if (!reviews.length) return null
  const newest = reviews.reduce((a, b) => (new Date(a.created_at) > new Date(b.created_at) ? a : b))
  const days = Math.floor((Date.now() - new Date(newest.created_at).getTime()) / 86400000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return days + ' days ago'
  return 'on ' + shortDate(newest.created_at)
}

/* Animated number for the KPI tiles */
function useCountUp(target, active) {
  const [value, setValue] = useState(active ? 0 : target)
  useEffect(() => {
    let raf = 0
    if (!active) {
      raf = requestAnimationFrame(() => setValue(target))
      return () => cancelAnimationFrame(raf)
    }
    const start = performance.now()
    const duration = 700
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setValue(target * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, active])
  return value
}

function isPaid(business) {
  if (!business) return false
  if (PAID_STATUSES.includes(business.subscription_status)) return true
  if (business.plan && PAID_PLANS.includes(business.plan)) return true
  return false
}

function isExpired(business) {
  if (!business) return false
  if (isPaid(business)) return false
  if (business.subscription_status === 'expired') return true
  if (business.subscription_status === 'trialing' && business.trial_ends_at) {
    return new Date(business.trial_ends_at) <= new Date()
  }
  return false
}

function daysRemaining(business) {
  if (!business?.trial_ends_at) return null
  const ms = new Date(business.trial_ends_at).getTime() - Date.now()
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)))
}

function IconGrid() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="6.4" height="6.4" rx="1.6" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.6" y="4" width="6.4" height="6.4" rx="1.6" stroke="currentColor" strokeWidth="1.6" />
      <rect x="4" y="13.6" width="6.4" height="6.4" rx="1.6" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.6" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}
function IconInbox() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 13.4 5.9 6.5A1.8 1.8 0 0 1 7.6 5h8.8a1.8 1.8 0 0 1 1.7 1.5L20 13.4V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18v-4.6Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M4 13.4h4l1 2h6l1-2h4" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}
function IconBox() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m12 3.5 7.5 4.2v8.6L12 20.5 4.5 16.3V7.7L12 3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="m4.8 7.9 7.2 4 7.2-4M12 11.9v8.6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}
function IconCode() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m9 7-5 5 5 5M15 7l5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IconLink() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M10 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7L11.5 6.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M14 10.5a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.1-1.1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}
function IconCopy() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2.4" stroke="currentColor" strokeWidth="1.7" />
      <path d="M15 6.6A2.6 2.6 0 0 0 12.4 4H6.6A2.6 2.6 0 0 0 4 6.6v5.8A2.6 2.6 0 0 0 6.6 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}
function IconCheck() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="m8.6 12.2 2.3 2.3 4.6-4.7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IconClock() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 8v4.3l2.6 1.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IconStar({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m12 4.4 2.35 4.76 5.25.76-3.8 3.7.9 5.23L12 16.4l-4.7 2.47.9-5.23-3.8-3.7 5.25-.76Z" />
    </svg>
  )
}
function IconArrowUp() {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 19V5m0 0-6 6m6-6 6 6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IconArrowDown() {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14m0 0 6-6m-6 6-6-6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IconArrowOut() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IconPlus() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}
function IconTrash() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 7h14M10 7V5.5A1.5 1.5 0 0 1 11.5 4h1A1.5 1.5 0 0 1 14 5.5V7m-8 0 .8 11.1A2 2 0 0 0 8.8 20h6.4a2 2 0 0 0 2-1.9L18 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}
function IconLogout() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14 8V6.5A2.5 2.5 0 0 0 11.5 4h-4A2.5 2.5 0 0 0 5 6.5v11A2.5 2.5 0 0 0 7.5 20h4a2.5 2.5 0 0 0 2.5-2.5V16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M10 12h10m0 0-3-3m3 3-3 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IconInfo() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 11v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="8" r="1" fill="currentColor" />
    </svg>
  )
}

function BrandMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block' }}>
      <defs>
        <linearGradient id="dsLogo" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1D3557" />
          <stop offset="1" stopColor="#2C4A6E" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#dsLogo)" />
      <path d="M20 9.9 22.7 16.8 30.1 17.2 24.4 22 26.3 29.1 20 25.2 13.7 29.1 15.6 22 9.9 17.2 17.3 16.8Z" fill="#F4A261" />
    </svg>
  )
}

export default function Dashboard() {
  const [testimonials, setTestimonials] = useState([])
  const [products, setProducts] = useState([])
  const [business, setBusiness] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [filterProduct, setFilterProduct] = useState('all')
  const [trendRange, setTrendRange] = useState('day')
  const [noBusiness, setNoBusiness] = useState(false)
  const [productsReady, setProductsReady] = useState(true)
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [newProductName, setNewProductName] = useState('')
  const [savingProduct, setSavingProduct] = useState(false)
  const [productError, setProductError] = useState('')
  const [toast, setToast] = useState('')
  const [loadError, setLoadError] = useState('')
  const [previewMode, setPreviewMode] = useState(false)
  const [visibleReviews, setVisibleReviews] = useState(6)
  const [widgetLayout, setWidgetLayout] = useState('coverflow')
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [savingName, setSavingName] = useState(false)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    if (!showAddProduct) return
    const onKey = (e) => { if (e.key === 'Escape') setShowAddProduct(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showAddProduct])

  async function fetchTestimonials(businessId) {
    try {
      const { data } = await withTimeout(
        supabase
          .from('testimonials')
          .select('*')
          .eq('business_id', businessId)
          .order('created_at', { ascending: false })
      )
      setTestimonials(data || [])
    } catch {
      setTestimonials([])
    }
    setLoading(false)
  }

  async function fetchProducts(businessId) {
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('products')
          .select('*')
          .eq('business_id', businessId)
          .order('created_at', { ascending: true })
      )
      if (error) {
        setProductsReady(false)
        return
      }
      setProductsReady(true)
      setProducts(data || [])
    } catch {
      setProductsReady(false)
    }
  }

  async function checkUser() {
    setLoadError('')

    // ?preview=1 renders the design with sample data (no Supabase needed).
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1') {
      setPreviewMode(true)
      setBusiness(previewBusiness)
      setProducts(previewProducts)
      setTestimonials(previewTestimonials)
      setProductsReady(true)
      setLoading(false)
      return
    }

    let session
    try {
      const res = await withTimeout(supabase.auth.getSession())
      session = res.data.session
    } catch {
      setLoadError('network')
      setLoading(false)
      return
    }

    if (!session) { window.location.href = '/auth'; return }

    let businessData
    try {
      const res = await withTimeout(
        supabase.from('businesses').select('*').eq('id', session.user.id).single()
      )
      businessData = res.data
    } catch {
      setLoadError('network')
      setLoading(false)
      return
    }

    if (!businessData) {
      setNoBusiness(true)
      setLoading(false)
      return
    }
    setBusiness(businessData)
    fetchTestimonials(businessData.id)
    fetchProducts(businessData.id)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkUser()
  }, [])

  async function approveTestimonial(id, currentStatus) {
    if (previewMode) {
      setTestimonials((prev) => prev.map((t) => (t.id === id ? { ...t, approved: !currentStatus } : t)))
      setToast('Preview only - not saved to Supabase')
      return
    }
    try {
      const { error } = await withTimeout(
        supabase.from('testimonials').update({ approved: !currentStatus }).eq('id', id)
      )
      if (error) { setToast('Could not update: ' + error.message); return }
      setToast(currentStatus ? 'Moved back to pending' : 'Review approved')
      fetchTestimonials(business.id)
    } catch {
      setToast('Connection failed - check your Supabase settings')
    }
  }

  async function deleteTestimonial(id) {
    if (previewMode) {
      setTestimonials((prev) => prev.filter((t) => t.id !== id))
      setToast('Preview only - not saved to Supabase')
      return
    }
    try {
      const { error } = await withTimeout(supabase.from('testimonials').delete().eq('id', id))
      if (error) { setToast('Could not delete: ' + error.message); return }
      setToast('Review deleted')
      fetchTestimonials(business.id)
    } catch {
      setToast('Connection failed - check your Supabase settings')
    }
  }

  async function addProduct() {
    const name = newProductName.trim()
    if (!name || !business) return
    setSavingProduct(true)
    setProductError('')

    let slug = slugify(name)
    if (!slug) slug = 'product'
    const taken = new Set(products.map((p) => p.slug))
    if (taken.has(slug)) {
      let n = 2
      while (taken.has(slug + '-' + n)) n++
      slug = slug + '-' + n
    }

    if (previewMode) {
      setProducts((prev) => [...prev, { id: 'preview-' + Date.now(), name, slug, created_at: new Date().toISOString() }])
      setSavingProduct(false)
      setNewProductName('')
      setShowAddProduct(false)
      setToast('Preview only - not saved to Supabase')
      return
    }

    try {
      const { data, error } = await withTimeout(
        supabase.from('products').insert({ business_id: business.id, name, slug }).select().single()
      )
      setSavingProduct(false)
      if (error) {
        setProductError(
          /relation|does not exist|schema/i.test(error.message || '')
            ? 'Products are not set up yet. Run supabase/migrations/20261025_products.sql in the Supabase SQL editor.'
            : error.message
        )
        return
      }
      setProducts((prev) => [...prev, data])
      setNewProductName('')
      setShowAddProduct(false)
      setToast('Product added')
    } catch {
      setSavingProduct(false)
      setProductError('Connection failed - check your Supabase URL and anon key in .env.local.')
    }
  }

  async function deleteProduct(product) {
    if (filterProduct === product.id) setFilterProduct('all')
    if (previewMode) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      setTestimonials((prev) => prev.map((t) => (t.product_id === product.id ? { ...t, product_id: null } : t)))
      setToast('Preview only - not saved to Supabase')
      return
    }
    try {
      const { error } = await withTimeout(supabase.from('products').delete().eq('id', product.id))
      if (error) { setToast('Could not remove: ' + error.message); return }
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      setTestimonials((prev) => prev.map((t) => (t.product_id === product.id ? { ...t, product_id: null } : t)))
      setToast('Product removed')
    } catch {
      setToast('Connection failed - check your Supabase settings')
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  /* Google signups inherit a name derived from the account, which is often the
     owner's personal name. Let them rename the workspace without touching the
     slug, so existing links and embeds keep working. */
  async function saveBusinessName() {
    const next = nameDraft.trim()
    if (!business || !next || next === business.business_name) {
      setEditingName(false)
      return
    }
    if (previewMode) {
      setBusiness((prev) => ({ ...prev, business_name: next }))
      setEditingName(false)
      setToast('Preview only - not saved to Supabase')
      return
    }
    setSavingName(true)
    try {
      const { error } = await withTimeout(
        supabase.from('businesses').update({ business_name: next }).eq('id', business.id)
      )
      if (error) {
        setToast('Could not rename: ' + error.message)
        return
      }
      setBusiness((prev) => ({ ...prev, business_name: next }))
      setEditingName(false)
      setToast('Workspace renamed')
    } catch {
      setToast('Connection failed - check your Supabase settings')
    } finally {
      setSavingName(false)
    }
  }

  function copyText(text, message) {
    const fallback = () => {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(ta)
        setToast(ok ? message : 'Copy blocked - select the link and copy it manually')
      } catch {
        setToast('Copy blocked - select the link and copy it manually')
      }
    }
    if (!navigator.clipboard) { fallback(); return }
    navigator.clipboard.writeText(text).then(() => setToast(message), fallback)
  }

  const liveCount = testimonials.filter((t) => t.approved).length
  const pendingCount = testimonials.length - liveCount
  const approvedShare = testimonials.length ? Math.round((liveCount / testimonials.length) * 100) : 0

  const productName = (t) => {
    const found = products.find((p) => p.id === t.product_id)
    return found ? found.name : t.category || null
  }

  const filtered = testimonials.filter((t) => {
    if (filterProduct !== 'all' && t.product_id !== filterProduct) return false
    if (filter === 'approved') return t.approved
    if (filter === 'pending') return !t.approved
    return true
  })

  const avgRatingNum = testimonials.length
    ? testimonials.reduce((sum, t) => sum + (t.star_rating || 0), 0) / testimonials.length
    : 0
  const avgRating = avgRatingNum.toFixed(1)

  const trendReviews = filterProduct === 'all'
    ? testimonials
    : testimonials.filter((t) => t.product_id === filterProduct)
  const series = buildReviewSeries(trendReviews, trendRange)
  const seriesTotal = series.reduce((n, b) => n + b.count, 0)
  const seriesPeak = Math.max(...series.map((b) => b.count), 1)

  /* 30-day momentum: this half vs the previous half */
  const today = startOfDay(new Date())
  const d30 = new Date(today); d30.setDate(d30.getDate() - 30)
  const d15 = new Date(today); d15.setDate(d15.getDate() - 15)
  const lastHalf = countBetween(testimonials, d15, new Date(today.getTime() + 86400000))
  const prevHalf = countBetween(testimonials, d30, d15)
  const deltaPct = prevHalf === 0 ? (lastHalf > 0 ? 100 : 0) : Math.round(((lastHalf - prevHalf) / prevHalf) * 100)

  const kpiSparks = {
    total: buildSpark(testimonials),
    live: buildSpark(testimonials, (week) => week.filter((t) => t.approved).length),
    pending: buildSpark(testimonials, (week) => week.filter((t) => !t.approved).length),
    rating: buildSpark(testimonials, (week) => {
      const rated = week.filter((t) => t.star_rating)
      if (!rated.length) return 0
      return rated.reduce((s, t) => s + t.star_rating, 0) / rated.length
    }),
  }

  const heat = buildHeatmap(testimonials)

  const ratingBuckets = [5, 4, 3, 2, 1].map((star, i) => {
    const colors = ['var(--chart-2)', 'var(--chart-1)', 'var(--chart-teal)', 'var(--brand)', 'var(--track)']
    return {
      star,
      color: colors[i],
      count: testimonials.filter((t) => (t.star_rating || 0) === star).length,
    }
  })
  const maxRatingBucket = Math.max(...ratingBuckets.map((b) => b.count), 1)

  const totalCount = useCountUp(testimonials.length, productsReady)
  const liveAnimated = useCountUp(liveCount, productsReady)
  const pendingAnimated = useCountUp(pendingCount, productsReady)
  const ratingAnimated = useCountUp(avgRatingNum, productsReady)

  const siteUrl = 'https://trustdrop-lac.vercel.app'
  const reviewUrl = business ? siteUrl + '/collect/' + business.slug : siteUrl
  const widgetBase = business ? siteUrl + '/widget/' + business.slug : siteUrl
  const widgetUrl = widgetLayout === 'grid' ? widgetBase + '?layout=grid' : widgetBase
  const widgetEmbedCode = business
    ? `<iframe\n  src="${widgetUrl}"\n  title="Customer reviews"\n  width="100%"\n  height="620"\n  loading="lazy"\n  style="border:0;border-radius:16px;width:100%;max-width:100%;"\n></iframe>`
    : ''

  const checkoutUrl = 'https://checkout.dodopayments.com/buy/pdt_0NqbFcSkZFAiLERFxk5S2?quantity=1'

  if (loading) {
    return (
      <div className="ds">
        <div className="ds-center">
          <div style={{ textAlign: 'center' }}>
            <div className="ds-spinner" />
            <p style={{ color: 'var(--muted)', fontSize: 12.5 }}>Loading your workspace...</p>
          </div>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="ds">
        <div className="ds-center">
          <div className="ds-state">
            <span className="ds-state-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
              <IconInfo />
            </span>
            <h2 className="ds-state-title">Can&apos;t reach your workspace</h2>
            <p className="ds-state-sub">
              The dashboard could not connect to Supabase. Check that <code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code>.env.local</code> point to your real project, then restart the dev server.
            </p>
            <button className="ds-btn ds-btn-primary ds-btn-block" onClick={() => { setLoading(true); checkUser() }}>
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (noBusiness) {
    return (
      <div className="ds">
        <div className="ds-center">
          <div className="ds-state">
            <span className="ds-state-icon"><IconInfo /></span>
            <h2 className="ds-state-title">No business found</h2>
            <p className="ds-state-sub">
              You are signed in, but we could not find a business record linked to this account. This can happen if signup was interrupted.
            </p>
            <button
              className="ds-btn ds-btn-primary ds-btn-block"
              onClick={async () => { await supabase.auth.signOut(); window.location.href = '/auth?mode=signup' }}
            >
              Log out and sign up again
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (isExpired(business)) {
    return (
      <div className="ds">
        <div className="ds-center">
          <div className="ds-state">
            <span className="ds-state-icon" style={{ background: 'var(--warn-soft)', color: 'var(--warn)' }}><IconClock /></span>
            <h2 className="ds-state-title">Your free trial has ended</h2>
            <p className="ds-state-sub">
              Your 14-day TrustDrop trial is over. Upgrade to keep your dashboard, widget and collection page live.
            </p>
            <a className="ds-btn ds-btn-primary ds-btn-block" href={checkoutUrl} target="_blank" rel="noreferrer" style={{ marginBottom: 8 }}>
              Upgrade for $19/month
            </a>
            <button className="ds-btn ds-btn-ghost ds-btn-block" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </div>
      </div>
    )
  }

  const trialDays = daysRemaining(business)
  const showTrial = !isPaid(business)
  const trialElapsedPct = trialDays === null ? 0 : Math.min(100, Math.max(0, ((14 - trialDays) / 14) * 100))
  const lastReview = lastReviewLabel(testimonials)
  const businessInitials = initials(business?.business_name)
  const firstName = (business?.business_name || 'there').split(' ')[0]

  const kpis = [
    {
      label: 'Reviews collected',
      value: Math.round(totalCount),
      icon: <IconInbox />,
      tint: 'accent',
      note: lastReview ? 'Newest ' + lastReview : 'No reviews yet',
      delta: deltaPct,
      spark: kpiSparks.total,
    },
    {
      label: 'Live on site',
      value: Math.round(liveAnimated),
      icon: <IconCheck />,
      tint: 'good',
      note: approvedShare + '% of all reviews',
      spark: kpiSparks.live,
    },
    {
      label: 'Awaiting approval',
      value: Math.round(pendingAnimated),
      icon: <IconClock />,
      tint: 'warn',
      note: pendingCount ? 'Needs a quick look' : 'All caught up',
      spark: kpiSparks.pending,
    },
    {
      label: 'Average rating',
      value: ratingAnimated.toFixed(1),
      suffix: '/ 5',
      icon: <IconStar size={13} />,
      tint: 'plain',
      note: testimonials.length ? testimonials.length + ' rated' : 'Nothing rated yet',
      spark: kpiSparks.rating,
    },
  ]

  return (
    <div className={'ds' + (reduced ? ' ds-reduced' : '')}>
      <div className="ds-mobile-bar">
        <Link className="ds-brand" href="/">
          <BrandMark size={26} />
          <span className="ds-brand-name">TrustDrop</span>
        </Link>
        <div className="ds-mobile-right">
          <a className="ds-btn ds-btn-ghost ds-btn-sm" href={reviewUrl} target="_blank" rel="noreferrer">
            Review page <IconArrowOut />
          </a>
          <button className="ds-avatar" style={{ background: 'linear-gradient(145deg,#457B9D,#1D3557)', color: '#fff', width: 30, height: 30, fontSize: 10 }} onClick={handleLogout} title="Log out">
            {businessInitials}
          </button>
        </div>
      </div>

      <div className="ds-shell">
        <aside className="ds-rail">
          <Link className="ds-brand" href="/">
            <BrandMark />
            <span className="ds-brand-name">TrustDrop</span>
          </Link>

          <div>
            <p className="ds-rail-label">Workspace</p>
            <nav className="ds-rail-nav">
              <Link className="ds-rail-link is-on" href="/dashboard">
                <IconGrid /> Overview
              </Link>
              <button className="ds-rail-link" onClick={() => setFilter('all')}>
                <IconInbox /> Reviews
                <span className="ds-rail-count">{testimonials.length}</span>
              </button>
              <button className="ds-rail-link" onClick={() => setFilter('pending')}>
                <IconClock /> Approval queue
                <span className="ds-rail-count">{pendingCount}</span>
              </button>
              <button className="ds-rail-link" onClick={() => { setProductError(''); setShowAddProduct(true) }}>
                <IconBox /> Products
                <span className="ds-rail-count">{products.length}</span>
              </button>
            </nav>
          </div>

          <div>
            <p className="ds-rail-label">Collect</p>
            <nav className="ds-rail-nav">
              <a className="ds-rail-link" href={reviewUrl} target="_blank" rel="noreferrer">
                <IconLink /> Review page <IconArrowOut />
              </a>
              <button className="ds-rail-link" onClick={() => copyText(reviewUrl, 'Review link copied')}>
                <IconCopy /> Copy review link
              </button>
              <a className="ds-rail-link" href={widgetUrl} target="_blank" rel="noreferrer">
                <IconCode /> Website widget <IconArrowOut />
              </a>
            </nav>
          </div>

          <div className="ds-rail-spacer" />

          {showTrial ? (
            <div className="ds-rail-card">
              <div className="ds-rail-card-top">
                <span className="ds-rail-card-label">Free trial</span>
                <span className="ds-rail-days">
                  {trialDays === null ? '14d' : trialDays + 'd'}
                </span>
              </div>
              <div className="ds-rail-bar"><i style={{ width: Math.max(4, trialElapsedPct) + '%' }} /></div>
              <p>Upgrade to keep your inbox, widget and review page live.</p>
              <a className="ds-btn ds-btn-primary ds-btn-sm ds-btn-block" href={checkoutUrl} target="_blank" rel="noreferrer">
                Upgrade - $19/mo
              </a>
            </div>
          ) : (
            <div className="ds-rail-card">
              <div className="ds-rail-card-top">
                <span className="ds-rail-card-label">Plan</span>
                <span className="ds-rail-days" style={{ fontSize: 12 }}>Pro</span>
              </div>
              <p>Unlimited reviews, widget embeds and product links.</p>
            </div>
          )}

          <div className="ds-rail-user">
            <span className="ds-avatar" style={{ background: 'linear-gradient(145deg,#457B9D,#1D3557)', color: '#fff', width: 28, height: 28, fontSize: 10 }}>
              {businessInitials}
            </span>
            <div className="ds-rail-who">
              <b>{business?.business_name}</b>
              <span>{isPaid(business) ? 'Pro plan' : 'Trial workspace'}</span>
            </div>
            <button className="ds-rail-logout" onClick={handleLogout} title="Log out" aria-label="Log out">
              <IconLogout />
            </button>
          </div>
        </aside>

        <main className="ds-main">
          <div className="ds-inner">
            {previewMode && (
              <div className="ds-preview-bar">
                <span><i />Preview mode</span>
                <p>Sample data - changes here are not saved. Connect Supabase to go live.</p>
              </div>
            )}

            <header className="ds-head ds-rise">
              <div>
                <p className="ds-eyebrow">Overview</p>
                <h1 className="ds-h1">Good to see you, {firstName}.</h1>
                <p className="ds-sub">Every kind word your customers left, in one calm place.</p>
                <div className="ds-head-meta">
                  <span className="ds-live"><i />{liveCount} live on your site</span>
                  {lastReview && <span aria-hidden="true">{'\u00b7'}</span>}
                  {lastReview && <span>Last review {lastReview}</span>}
                  {pendingCount > 0 && <span aria-hidden="true">{'\u00b7'}</span>}
                  {pendingCount > 0 && <span>{pendingCount} awaiting approval</span>}
                </div>
              </div>
              <div className="ds-head-actions">
                <ThemePicker />
                <a className="ds-btn ds-btn-ghost" href={reviewUrl} target="_blank" rel="noreferrer">
                  Open review page <IconArrowOut />
                </a>
                <button className="ds-btn ds-btn-primary" onClick={() => copyText(reviewUrl, 'Review link copied')}>
                  <IconCopy /> Copy link
                </button>
              </div>
            </header>

            {showTrial && (
              <div className="ds-strip ds-rise" style={{ animationDelay: '.05s' }}>
                <div className="ds-strip-left">
                  <span className="ds-strip-icon"><IconClock /></span>
                  <div>
                    <b>
                      {trialDays === null
                        ? 'Free trial'
                        : trialDays === 0
                          ? 'Your trial ends today'
                          : trialDays + ' day' + (trialDays === 1 ? '' : 's') + ' left in your trial'}
                    </b>
                    <span className="ds-strip-sub">Upgrade to keep your inbox, widget and review page live - cancel anytime.</span>
                  </div>
                </div>
                <a className="ds-btn ds-btn-primary ds-btn-sm" href={checkoutUrl} target="_blank" rel="noreferrer">
                  Upgrade plan <IconArrowOut />
                </a>
              </div>
            )}

            <section className="ds-kpis">
              {kpis.map((k, i) => (
                <div className="ds-card ds-kpi ds-rise" key={k.label} style={{ animationDelay: (0.07 + i * 0.04) + 's' }}>
                  <div className="ds-kpi-top">
                    <span className="ds-kpi-label">{k.label}</span>
                    <span className={'ds-kpi-mark ' + k.tint}>{k.icon}</span>
                  </div>
                  <p className="ds-kpi-value">
                    {k.value}
                    {k.suffix && <em>{k.suffix}</em>}
                  </p>
                  <div className="ds-kpi-foot">
                    <span className="ds-kpi-note">
                      {k.delta !== undefined && k.delta !== 0 ? (
                        <span className={'ds-delta' + (k.delta < 0 ? ' is-down' : '')}>
                          {k.delta > 0 ? <IconArrowUp /> : <IconArrowDown />}
                          {Math.abs(k.delta)}%
                        </span>
                      ) : null}
                      {k.delta !== undefined && <span style={{ marginLeft: 5 }}>{k.note}</span>}
                      {k.delta === undefined && k.note}
                    </span>
                    <Sparkline
                      values={k.spark}
                      color={k.tint === 'good' ? 'var(--good)' : k.tint === 'warn' ? 'var(--warn)' : 'var(--chart-fill)'}
                    />
                  </div>
                </div>
              ))}
            </section>

            <div className="ds-bento">
              <div className="ds-col-8 ds-stack">
                <ReviewTrend
                  series={series}
                  peak={seriesPeak}
                  total={seriesTotal}
                  range={trendRange}
                  onRangeChange={setTrendRange}
                  product={filterProduct}
                  onProductChange={setFilterProduct}
                  products={products}
                  reduced={reduced}
                  delay={0.14}
                />

                <section className="ds-card ds-rows ds-rise" style={{ animationDelay: '.18s' }}>
                  <div className="ds-rows-head">
                    <h2 className="ds-row-title">
                      Reviews <span className="ds-count">{testimonials.length}</span>
                    </h2>
                    <div className="ds-seg">
                      {[
                        { key: 'all', label: 'All', n: testimonials.length },
                        { key: 'approved', label: 'Live', n: liveCount },
                        { key: 'pending', label: 'Pending', n: pendingCount },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          className={'ds-seg-btn' + (filter === tab.key ? ' is-on' : '')}
                          onClick={() => { setFilter(tab.key); setVisibleReviews(6) }}
                        >
                          {tab.label} <span style={{ color: 'var(--faint)' }}>{tab.n}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {filtered.length === 0 ? (
                    <div className="ds-empty">
                      <span className="ds-empty-mark"><IconInbox /></span>
                      <b>{filterProduct === 'all' ? 'Nothing here yet' : 'No reviews for this product yet'}</b>
                      <p>
                        {filterProduct === 'all'
                          ? 'Share your review link to start collecting kind words.'
                          : 'Send that product its own link and its reviews will land here.'}
                      </p>
                      <button
                        className="ds-btn ds-btn-ghost ds-btn-sm"
                        onClick={() => copyText(
                          filterProduct === 'all'
                            ? reviewUrl
                            : reviewUrl + '?product=' + (products.find((p) => p.id === filterProduct)?.slug || ''),
                          'Link copied'
                        )}
                      >
                        <IconCopy /> Copy review link
                      </button>
                    </div>
                  ) : (
                    filtered.slice(0, visibleReviews).map((t, index) => {
                      const tint = REVIEW_TINTS[index % REVIEW_TINTS.length]
                      const label = productName(t)
                      return (
                        <article className="ds-review" key={t.id} style={{ animationDelay: Math.min(index * 0.035, 0.28) + 's' }}>
                          <div className="ds-review-head">
                            <span className="ds-avatar" style={{ background: tint.bg, color: tint.fg }}>
                              {initials(t.reviewer_name)}
                            </span>
                            <div className="ds-review-id">
                              <div className="ds-review-name">
                                {t.reviewer_name}
                                <span className={'ds-chip ' + (t.approved ? 'live' : 'pending')}>
                                  {t.approved ? 'Live' : 'Pending'}
                                </span>
                                {label && <span className="ds-chip product">{label}</span>}
                              </div>
                              <div className="ds-review-meta">
                                {t.reviewer_email && <span>{t.reviewer_email}</span>}
                                {t.reviewer_email && <span>-</span>}
                                <span>{shortDate(t.created_at)}</span>
                              </div>
                            </div>
                            <span className="ds-stars ds-review-stars" aria-label={t.star_rating + ' out of 5'}>
                              {'\u2605'.repeat(t.star_rating)}{'\u2606'.repeat(Math.max(0, 5 - t.star_rating))}
                            </span>
                          </div>

                          <p className="ds-review-text">{t.review_text}</p>

                          <div className="ds-review-foot">
                            <span className="ds-verified"><IconCheck /> Verified customer</span>
                            <div className="ds-review-actions">
                              <button
                                className="ds-btn ds-btn-ghost ds-btn-sm"
                                onClick={() => approveTestimonial(t.id, t.approved)}
                              >
                                {t.approved ? 'Unpublish' : 'Approve'}
                              </button>
                              <button
                                className="ds-icon-btn"
                                onClick={() => deleteTestimonial(t.id)}
                                aria-label={'Delete review from ' + t.reviewer_name}
                                title="Delete"
                              >
                                <IconTrash />
                              </button>
                            </div>
                          </div>
                        </article>
                      )
                    })
                  )}

                  {filtered.length > visibleReviews && (
                    <div className="ds-rows-more">
                      <button
                        className="ds-btn ds-btn-ghost ds-btn-sm"
                        onClick={() => setVisibleReviews((n) => n + 10)}
                      >
                        Show more reviews <span style={{ color: 'var(--faint)' }}>({filtered.length - visibleReviews})</span>
                      </button>
                    </div>
                  )}
                </section>
              </div>

              <div className="ds-col-4 ds-stack">
                <div className="ds-metrics">
                  <section className="ds-card ds-gauge ds-rise" style={{ animationDelay: '.12s' }}>
                  <div className="ds-card-head" style={{ marginBottom: 4 }}>
                    <div>
                      <h2 className="ds-card-title">Approval rate</h2>
                      <p className="ds-card-sub">Reviews you signed off on</p>
                    </div>
                  </div>
                  <div className="ds-gauge-body">
                    <Gauge
                      value={approvedShare}
                      segments={[
                        { value: liveCount, color: 'var(--chart-2)' },
                        { value: pendingCount, color: 'var(--brand)' },
                      ]}
                    />
                    <div className="ds-gauge-legend">
                      <div>
                        <span><i style={{ background: 'var(--accent)' }} /> Live</span>
                        <b>{liveCount}</b>
                      </div>
                      <div>
                        <span><i style={{ background: 'var(--heat-1)' }} /> Pending</span>
                        <b>{pendingCount}</b>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="ds-card ds-donut ds-rise" style={{ animationDelay: '.15s' }}>
                  <div className="ds-card-head" style={{ marginBottom: 12 }}>
                    <div>
                      <h2 className="ds-card-title">Rating mix</h2>
                      <p className="ds-card-sub">How your stars land</p>
                    </div>
                  </div>
                  <div className="ds-donut-body">
                    <RatingDonut
                      buckets={ratingBuckets}
                      total={testimonials.length}
                      average={avgRating}
                    />
                    <div className="ds-ratings">
                      {ratingBuckets.map((b) => (
                        <div className="ds-rating-row" key={b.star}>
                          <b>{b.star} <IconStar size={8} /></b>
                          <span className="ds-rating-track">
                            <i style={{ width: Math.max(2, (b.count / maxRatingBucket) * 100) + '%', background: b.color }} />
                          </span>
                          <span>{b.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="ds-card ds-heat ds-rise" style={{ animationDelay: '.2s' }}>
                  <div className="ds-card-head" style={{ marginBottom: 12 }}>
                    <div>
                      <h2 className="ds-card-title">Collection activity</h2>
                      <p className="ds-card-sub">Daily reviews, 12 weeks</p>
                    </div>
                  </div>
                  <ActivityHeatmap cells={heat.cells} lead={heat.lead} />
                </section>
                </div>

                <section className="ds-card ds-products ds-rise" style={{ animationDelay: '.22s' }}>
                  <div className="ds-card-head" style={{ marginBottom: 8 }}>
                    <div>
                      <h2 className="ds-card-title">Products</h2>
                      <p className="ds-card-sub">A separate link for each</p>
                    </div>
                    <button className="ds-btn ds-btn-ghost ds-btn-sm" onClick={() => { setProductError(''); setShowAddProduct(true) }}>
                      <IconPlus /> Add
                    </button>
                  </div>

                  {products.length === 0 ? (
                    <div className="ds-empty" style={{ padding: '18px 8px 22px' }}>
                      <b>{productsReady ? 'No products yet' : 'Products not set up yet'}</b>
                      <p>Name what you sell and get its own review link.</p>
                      <button className="ds-btn ds-btn-ghost ds-btn-sm" onClick={() => { setProductError(''); setShowAddProduct(true) }}>
                        <IconPlus /> Add your first product
                      </button>
                    </div>
                  ) : (
                    products.map((p, i) => {
                      const tint = PRODUCT_TINTS[i % PRODUCT_TINTS.length]
                      const count = testimonials.filter((t) => t.product_id === p.id).length
                      const url = reviewUrl + '?product=' + p.slug
                      const share = testimonials.length ? (count / testimonials.length) * 100 : 0
                      return (
                        <div className="ds-prod" key={p.id}>
                          <div className="ds-prod-top">
                            <span className="ds-prod-mark" style={{ background: tint.grad }}>{initials(p.name)}</span>
                            <span className="ds-prod-name">{p.name}</span>
                            <span className="ds-prod-n">{count}</span>
                            <div className="ds-prod-actions">
                              <button
                                className="ds-icon-btn"
                                style={{ width: 24, height: 24, borderRadius: 6 }}
                                onClick={() => deleteProduct(p)}
                                title={'Delete ' + p.name}
                                aria-label={'Delete ' + p.name}
                              >
                                <IconTrash />
                              </button>
                            </div>
                          </div>
                          <div className="ds-prod-track"><i style={{ width: Math.max(2, share) + '%', background: tint.fg }} /></div>
                          <div className="ds-prod-link">
                            <span className="ds-prod-url">?product={p.slug}</span>
                            <button className="ds-mini" onClick={() => copyText(url, p.name + ' link copied')}>copy</button>
                          </div>
                        </div>
                      )
                    })
                  )}

                  {!productsReady && (
                    <div className="ds-note">
                      <span>!</span>
                      <span>Run <code>supabase/migrations/20261025_products.sql</code> in Supabase to save products.</span>
                    </div>
                  )}
                </section>

                <section className="ds-card ds-tool ds-rise" style={{ animationDelay: '.25s' }}>
                  <p className="ds-tool-head"><IconCode /> Website widget</p>
                  <p className="ds-tool-sub">Show your approved reviews right on your own site.</p>
                  <div className="ds-tool-actions" role="group" aria-label="Widget layout">
                    <button
                      type="button"
                      className={'ds-btn ds-btn-sm ' + (widgetLayout === 'coverflow' ? 'ds-btn-primary' : 'ds-btn-ghost')}
                      onClick={() => setWidgetLayout('coverflow')}
                      aria-pressed={widgetLayout === 'coverflow'}
                    >
                      Coverflow
                    </button>
                    <button
                      type="button"
                      className={'ds-btn ds-btn-sm ' + (widgetLayout === 'grid' ? 'ds-btn-primary' : 'ds-btn-ghost')}
                      onClick={() => setWidgetLayout('grid')}
                      aria-pressed={widgetLayout === 'grid'}
                    >
                      Grid
                    </button>
                  </div>
                  <input className="ds-input" readOnly value={widgetUrl} onFocus={(e) => e.target.select()} aria-label="Website widget URL" />
                  <div className="ds-tool-actions">
                    <a className="ds-btn ds-btn-primary ds-btn-sm" href={widgetUrl} target="_blank" rel="noreferrer">
                      Open widget
                    </a>
                    <button className="ds-btn ds-btn-ghost ds-btn-sm" onClick={() => copyText(widgetUrl, 'Widget link copied')}>
                      <IconCopy /> Copy
                    </button>
                  </div>

                  <div style={{ marginTop: 13 }}>
                    <span className="ds-field-label">Embed code</span>
                    <textarea
                      className="ds-field ds-code"
                      readOnly
                      rows={5}
                      value={widgetEmbedCode}
                      onFocus={(e) => e.target.select()}
                      aria-label="Website widget embed code"
                    />
                    <button
                      className="ds-btn ds-btn-ghost ds-btn-sm ds-btn-block"
                      style={{ marginTop: 7 }}
                      onClick={() => copyText(widgetEmbedCode, 'Embed code copied')}
                    >
                      <IconCopy /> Copy embed code
                    </button>
                  </div>
                </section>

                <section className="ds-card ds-tool ds-rise" style={{ animationDelay: '.28s' }}>
                  <p className="ds-tool-head"><IconLink /> Your review link</p>
                  <p className="ds-tool-sub">Send it to a happy customer. One tap, thirty seconds, no account.</p>
                  <input className="ds-input" readOnly value={reviewUrl} onFocus={(e) => e.target.select()} aria-label="Review link" />
                  <div className="ds-tool-actions">
                    <button className="ds-btn ds-btn-primary ds-btn-sm" onClick={() => copyText(reviewUrl, 'Review link copied')}>
                      <IconCopy /> Copy
                    </button>
                    <a className="ds-btn ds-btn-ghost ds-btn-sm" href={reviewUrl} target="_blank" rel="noreferrer">
                      Preview <IconArrowOut />
                    </a>
                  </div>
                  <p className="ds-tool-note"><IconInfo /> Nothing appears on your site until you approve it.</p>
                </section>

                <section className="ds-card ds-tool ds-rise" style={{ animationDelay: '.3s' }}>
                  <p className="ds-tool-head">Workspace name</p>
                  <p className="ds-tool-sub">Shown on your review page and widget. Renaming keeps your links and embeds the same.</p>
                  {editingName ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <input
                        className="ds-input"
                        autoFocus
                        value={nameDraft}
                        maxLength={60}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveBusinessName()
                          if (e.key === 'Escape') setEditingName(false)
                        }}
                        aria-label="Workspace name"
                      />
                      <button
                        type="button"
                        className="ds-btn ds-btn-primary ds-btn-sm"
                        onClick={saveBusinessName}
                        disabled={savingName || !nameDraft.trim()}
                      >
                        {savingName ? 'Saving' : 'Save'}
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <input className="ds-input" readOnly value={business?.business_name || ''} aria-label="Workspace name" />
                      <button
                        type="button"
                        className="ds-btn ds-btn-ghost ds-btn-sm"
                        onClick={() => { setNameDraft(business?.business_name || ''); setEditingName(true) }}
                      >
                        Rename
                      </button>
                    </div>
                  )}
                </section>

                {showTrial && (
                  <section className="ds-card ds-trial ds-rise" style={{ animationDelay: '.31s' }}>
                    <p className="ds-card-title">Free trial</p>
                    <p className="ds-trial-big">
                      {trialDays === null ? '14 days' : trialDays + ' day' + (trialDays === 1 ? '' : 's')}
                      {trialDays !== null && <span> left</span>}
                    </p>
                    <div className="ds-progress"><i style={{ width: Math.max(4, trialElapsedPct) + '%' }} /></div>
                    <div className="ds-progress-labels">
                      <span>14-day trial</span>
                      <span>{business?.trial_ends_at ? shortDate(business.trial_ends_at) : ''}</span>
                    </div>
                    <a className="ds-btn ds-btn-primary ds-btn-sm ds-btn-block" href={checkoutUrl} target="_blank" rel="noreferrer">
                      Upgrade for $19/mo
                    </a>
                  </section>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {showAddProduct && (
        <div className="ds-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowAddProduct(false) }}>
          <div className="ds-modal" role="dialog" aria-modal="true" aria-labelledby="ds-add-product-title">
            <h3 id="ds-add-product-title">Add a product</h3>
            <p>Name what you sell - books, flowers, gift boxes, anything. You get a separate review link for each one.</p>
            <input
              className="ds-field"
              autoFocus
              value={newProductName}
              onChange={(e) => setNewProductName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addProduct() }}
              placeholder="e.g. Hardcover novels"
              maxLength={60}
            />
            <p className="ds-slug">Link: {reviewUrl}?product={slugify(newProductName) || '...'}</p>
            {productError && <div className="ds-error">{productError}</div>}
            <div className="ds-modal-actions">
              <button className="ds-btn ds-btn-ghost" onClick={() => setShowAddProduct(false)}>Cancel</button>
              <button
                className="ds-btn ds-btn-primary"
                onClick={addProduct}
                disabled={savingProduct || !newProductName.trim()}
                style={{ opacity: savingProduct || !newProductName.trim() ? 0.5 : 1 }}
              >
                {savingProduct ? 'Adding...' : 'Add product'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="ds-toast" role="status">
          <IconCheck /> {toast}
        </div>
      )}
    </div>
  )
}
