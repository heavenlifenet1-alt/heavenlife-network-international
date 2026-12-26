import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import nodemailer from 'nodemailer'
import multer from 'multer'
import {
  SUPPORTED_ABOUT_LOCALES,
  SUPPORTED_DOWNLOAD_LOCALES,
  createDefaultAboutTranslations,
  createDefaultDownloadTranslations,
  DEFAULT_DOWNLOAD_SETTINGS,
  DEFAULT_PLATFORMS,
  DEFAULT_FEATURES
} from './server-constants.js'
import { loadSetting, saveSetting, loadCollection, saveCollection, migrateLegacyJson, migrateFromSqlite } from './db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_DIR = path.join(__dirname, 'data')
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads')
// Storage keys (backed by SQLite via db.js; names kept for minimal diff)
const ABOUT_SETTINGS_FILE = 'about-settings'
const SUBSCRIPTIONS_FILE = 'subscriptions'
const ANALYTICS_FILE = 'analytics'
const BRANCHES_FILE = 'branches'
const MEMBERS_FILE = 'members'
const MEMBER_APPLICATIONS_FILE = 'member-applications'
const VISIT_REQUESTS_FILE = 'visit-requests'
const DONATIONS_FILE = 'donations'
const DEVOTIONALS_FILE = 'devotionals'
const DOWNLOAD_PLATFORMS_FILE = 'download-platforms'
const DOWNLOAD_FEATURES_FILE = 'download-features'
const DOWNLOAD_SETTINGS_FILE = 'download-settings'
const DOWNLOAD_FILES_FILE = 'download-files'
const READING_PLAN_FILE = 'reading-plan'
const GIVING_SETTINGS_FILE = 'giving-settings'
const HOME_SETTINGS_FILE = 'home-settings'
const VISIT_SETTINGS_FILE = 'visit-settings'
const SITE_SETTINGS_FILE = 'site-settings'

// Import any legacy JSON files / SQLite data into the database before loading
await migrateLegacyJson()
await migrateFromSqlite()

const app = express()
const PORT = process.env.PORT || 3002
const DIST_DIR = path.join(__dirname, 'dist')
const PUBLIC_DIR = path.join(__dirname, 'public')

// Configure multer for file uploads
// On Vercel the filesystem is read-only, so files are kept in memory and
// persisted to the database instead (see /api/download/upload).
const isServerless = !!process.env.VERCEL
const storage = isServerless ? multer.memoryStorage() : multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'public', 'downloads')
    try {
      fs.mkdirSync(uploadDir, { recursive: true })
    } catch {
      // Read-only filesystem (e.g. Vercel serverless)
    }
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max file size
  fileFilter: (req, file, cb) => {
    // Accept common app file types plus hero media (images/videos)
    const allowedTypes = [
      '.apk',
      '.exe',
      '.dmg',
      '.msi',
      '.pkg',
      '.zip',
      '.ipa',
      '.png',
      '.jpg',
      '.jpeg',
      '.webp',
      '.gif',
      '.mp4',
      '.webm',
      '.mov',
      '.m4v'
    ]
    const ext = path.extname(file.originalname).toLowerCase()
    if (allowedTypes.includes(ext)) {
      cb(null, true)
    } else {
      cb(new Error('Invalid file type. Only .apk, .exe, .dmg, .msi, .pkg, .zip, and .ipa files are allowed.'))
    }
  }
})

// Middleware
app.use(cors())
app.use(express.json({ limit: '10mb' }))

// ---------- Serverless state sync ----------
// Each function instance caches DB state in memory. Reload it when stale so
// edits made through other instances become visible within ~3 seconds
// instead of waiting for a cold start.
const STATE_SYNC_TTL_MS = Number(process.env.STATE_SYNC_TTL_MS || 3000)
let lastStateSync = 0
let stateSyncPromise = null

const syncStateFromDb = async () => {
  if (Date.now() - lastStateSync < STATE_SYNC_TTL_MS) return
  if (stateSyncPromise) return stateSyncPromise

  stateSyncPromise = (async () => {
    const [
      subs, br, mem, apps, visits, dons, devs, files, plats, feats,
      about, dlSettings, plan, giving, home, visitCfg, siteCfg, analytics
    ] = await Promise.all([
      loadCollection(SUBSCRIPTIONS_FILE).catch(() => null),
      loadCollection(BRANCHES_FILE).catch(() => null),
      loadCollection(MEMBERS_FILE).catch(() => null),
      loadCollection(MEMBER_APPLICATIONS_FILE).catch(() => null),
      loadCollection(VISIT_REQUESTS_FILE).catch(() => null),
      loadCollection(DONATIONS_FILE).catch(() => null),
      loadCollection(DEVOTIONALS_FILE).catch(() => null),
      loadCollection(DOWNLOAD_FILES_FILE).catch(() => null),
      loadCollection(DOWNLOAD_PLATFORMS_FILE).catch(() => null),
      loadCollection(DOWNLOAD_FEATURES_FILE).catch(() => null),
      loadSetting(ABOUT_SETTINGS_FILE).catch(() => null),
      loadSetting(DOWNLOAD_SETTINGS_FILE).catch(() => null),
      loadSetting(READING_PLAN_FILE).catch(() => null),
      loadSetting(GIVING_SETTINGS_FILE).catch(() => null),
      loadSetting(HOME_SETTINGS_FILE).catch(() => null),
      loadSetting(VISIT_SETTINGS_FILE).catch(() => null),
      loadSetting(SITE_SETTINGS_FILE).catch(() => null),
      loadSetting(ANALYTICS_FILE).catch(() => null)
    ])

    if (subs) subscriptions = subs
    if (br) branches = br
    if (mem) members = mem
    if (apps) memberApplications = apps
    if (visits) visitRequests = visits
    if (dons) donations = dons
    if (devs) devotionals = devs
    if (files) downloadFiles = files
    if (plats && plats.length > 0) platforms = plats.map(normalizePlatform)
    if (feats && feats.length > 0) features = feats.map(normalizeFeature)
    if (about) aboutSettings = normalizeAboutSettings({ ...defaultAboutSettings, ...about })
    if (dlSettings) downloadSettings = normalizeDownloadSettings(dlSettings)
    if (plan) readingPlan = normalizeReadingPlan(plan)
    if (giving) givingSettings = normalizeGivingSettings(giving)
    if (home) {
      homeSettings = {
        ...defaultHomeSettings,
        ...home,
        heroImages: Array.isArray(home.heroImages) ? home.heroImages : []
      }
    }
    if (visitCfg) visitSettings = normalizeVisitSettings(visitCfg)
    if (siteCfg) siteSettings = normalizeSiteSettings(siteCfg)
    if (analytics) {
      const data = analytics
      if (data.pagePopularity) {
        Object.keys(data.pagePopularity).forEach((page) => {
          if (data.pagePopularity[page].uniqueVisitors) {
            data.pagePopularity[page].uniqueVisitors = new Set(
              Array.isArray(data.pagePopularity[page].uniqueVisitors)
                ? data.pagePopularity[page].uniqueVisitors
                : Object.keys(data.pagePopularity[page].uniqueVisitors)
            )
          }
        })
      }
      if (!Array.isArray(data.searchTerms)) data.searchTerms = []
      analyticsData = data
    }

    lastStateSync = Date.now()
  })().finally(() => { stateSyncPromise = null })

  return stateSyncPromise
}

app.use(async (req, res, next) => {
  if (req.path.startsWith('/api')) {
    try {
      await syncStateFromDb()
    } catch (error) {
      console.error('State sync failed:', error.message)
    }
  }
  next()
})

// Serve runtime uploads first (newly uploaded images go here, not into dist/)
app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: true }))

// Serve public directory for static assets (logo, existing uploads)
app.use(express.static(PUBLIC_DIR, { fallthrough: true, index: false }))

// Serve downloads directory for app files
app.use('/downloads', express.static(path.join(__dirname, 'public', 'downloads'), { fallthrough: true }))

// Serve built frontend assets from dist/ in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { fallthrough: true, index: false, extensions: ['html', 'js', 'css', 'png', 'jpg', 'jpeg', 'svg', 'woff', 'woff2'] }))
}

// SPA Fallback: for non-API/non-upload GET requests, serve the frontend index.html
// This runs BEFORE API routes so React Router pages like /about work immediately.
app.use((req, res, next) => {
  if (req.method !== 'GET') return next()
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next()
  const hasExtension = /\.[^/]+$/.test(req.path)
  if (hasExtension) return next()
  const distIndex = path.join(DIST_DIR, 'index.html')
  if (fs.existsSync(distIndex)) {
    return res.sendFile(distIndex)
  }
  next()
})

// Email configuration - Update with your SMTP credentials
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER || 'your-email@gmail.com',
    pass: process.env.SMTP_PASS || 'your-app-password'
  }
})

const usingPlaceholderCredentials =
  !process.env.SMTP_USER || !process.env.SMTP_PASS ||
  process.env.SMTP_USER === 'your-email@gmail.com' ||
  process.env.SMTP_PASS === 'your-app-password'

if (usingPlaceholderCredentials) {
  console.warn('⚠️  SMTP is not configured. Set SMTP_USER and SMTP_PASS in .env so subscribers can actually receive emails.')
}

const EMAIL_FROM = process.env.EMAIL_FROM || 'Heavenlife Network <noreply@heavenlife.org>'

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())

const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

// Localized labels for devotional emails, keyed by subscriber language
const EMAIL_LABELS = {
  en: {
    heading: 'Your Life-Leaf Devotional', reflection: 'Reflection', royal: 'A Royal Declaration',
    action: "Today's Action", writtenBy: 'Written by',
    footer1: "You're receiving this email because you subscribed to Heavenlife Network devotionals.",
    footer2: 'To unsubscribe, please contact us.', subject: 'Daily Devotional',
    scripture: 'Scripture',
    viewPage: 'View page',
    furtherReadings: 'Further Readings',
    welcomeSubject: 'Welcome to Heavenlife Network Devotionals',
    welcomeLine1: 'Thank you for subscribing! You will now receive each new devotional directly in your inbox — right on your phone.',
    welcomeLine2: 'God bless you,',
    ministryName: 'Heavenlife Network International Ministry'
  },
  sw: {
    heading: 'Devotional Yako ya Maisha', reflection: 'Ufafanuzi', royal: 'Azimio la Kifalme',
    action: 'Hatua ya Leo', writtenBy: 'Imeandikwa na',
    footer1: 'Unapata barua pepe hii kwa sababu umejiandikisha kwenye devotional za Heavenlife Network.',
    footer2: 'Kuitoa kwenye orodha, tafadhali wasiliana nasi.', subject: 'Devotional ya Kila Siku',
    scripture: 'Andiko',
    viewPage: 'Tazama ukurasa',
    furtherReadings: 'Masomo Zaidi',
    welcomeSubject: 'Karibu kwenye Devotional za Heavenlife Network',
    welcomeLine1: 'Asante kwa kujiandikisha! Utapokea kila devotional mpya moja kwa moja kwenye kikasha chako — simu yako ya mkononi.',
    welcomeLine2: 'Mungu akubariki,',
    ministryName: 'Heavenlife Network International Ministry'
  },
  es: {
    heading: 'Tu Devocional Life-Leaf', reflection: 'Reflexión', royal: 'Una Declaración Real',
    action: 'Acción de Hoy', writtenBy: 'Escrito por',
    footer1: 'Recibes este correo porque te suscribiste a las devocionales de Heavenlife Network.',
    footer2: 'Para darte de baja, contáctanos.', subject: 'Devocional Diario',
    scripture: 'Escritura',
    viewPage: 'Ver página',
    furtherReadings: 'Lecturas Adicionales',
    welcomeSubject: 'Bienvenido a las Devocionales de Heavenlife Network',
    welcomeLine1: '¡Gracias por suscribirte! Ahora recibirás cada nuevo devocional directamente en tu bandeja de entrada — en tu teléfono.',
    welcomeLine2: 'Dios te bendiga,',
    ministryName: 'Heavenlife Network International Ministry'
  },
  ar: {
    heading: 'تأملك اليومي لايف-ليف', reflection: 'التأمل', royal: 'إعلان ملكي',
    action: 'إجراء اليوم', writtenBy: 'من تأليف',
    footer1: 'تصلك هذه الرسالة لأنك اشتركت في التأملات اليومية الخاصة بشبكة Heavenlife.',
    footer2: 'لإلغاء الاشتراك، يرجى التواصل معنا.', subject: 'تأملك اليومي',
    scripture: 'العدد',
    viewPage: 'عرض الصفحة',
    furtherReadings: 'قراءات إضافية',
    welcomeSubject: 'مرحباً بك في تأملات Heavenlife Network',
    welcomeLine1: 'شكراً لاشتراكك! ستتلقى كل تأمل جديد مباشرة في بريدك الوارد — على هاتفك.',
    welcomeLine2: 'باركك الله،',
    ministryName: 'Heavenlife Network International Ministry'
  },
  fr: {
    heading: 'Votre Dévotionnel Life-Leaf', reflection: 'Réflexion', royal: 'Une Déclaration Royale',
    action: "Action du Jour", writtenBy: 'Écrit par',
    footer1: "Vous recevez cet e-mail car vous êtes abonné aux dévotionnels de Heavenlife Network.",
    footer2: 'Pour vous désabonner, veuillez nous contacter.', subject: 'Dévotionnel Quotidien',
    scripture: 'Écriture',
    viewPage: 'Voir la page',
    furtherReadings: 'Lectures Complémentaires',
    welcomeSubject: 'Bienvenue dans les Dévotionnels Heavenlife Network',
    welcomeLine1: 'Merci pour votre inscription ! Vous recevrez désormais chaque nouveau dévotionnel directement dans votre boîte de réception — sur votre téléphone.',
    welcomeLine2: 'Que Dieu vous bénisse,',
    ministryName: 'Heavenlife Network International Ministry'
  }
}

const SUPPORTED_EMAIL_LOCALES = Object.keys(EMAIL_LABELS)

const buildDevotionalEmail = ({ title, scripture, scriptureText, reflection, prayer, action, author, date, image, furtherReadings = [], labels = EMAIL_LABELS.en, lang = 'en' }) => {
  const safe = (v) => escapeHtml(v)
  const dateLabel = safe(date) || new Date().toLocaleDateString(lang === 'ar' ? 'ar' : lang, { year: 'numeric', month: 'long', day: 'numeric' })
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  // Only embed images reachable by URL — inline data: URLs are too large for email
  const emailImage = typeof image === 'string' && !image.startsWith('data:')
    ? (image.startsWith('http') ? image : `${apiBaseUrl}${image.startsWith('/') ? '' : '/'}${image}`)
    : ''

  const html = `
    <div dir="${dir}" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">${safe(labels.heading)}</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">${dateLabel}</p>
      </div>

      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #333; margin: 0 0 20px 0;">${safe(title)}</h2>

        ${emailImage ? `<img src="${safe(emailImage)}" alt="" style="width: 100%; max-height: 300px; object-fit: cover; border-radius: 8px; margin: 0 0 20px 0;" />` : ''}

        <div style="background: #e8f4f8; padding: 20px; border-left: 4px solid #667eea; margin: 20px 0;">
          <p style="color: #667eea; font-weight: bold; margin: 0 0 10px 0;">${safe(scripture)}</p>
          <p style="color: #555; font-style: italic; margin: 0;">"${safe(scriptureText)}"</p>
        </div>

        <h3 style="color: #333; margin: 25px 0 15px 0;">${safe(labels.reflection)}</h3>
        <p style="color: #555; line-height: 1.6; margin: 0;">${safe(reflection)}</p>

        <h3 style="color: #333; margin: 25px 0 15px 0;">${safe(labels.royal)}</h3>
        <p style="color: #555; line-height: 1.6; font-style: italic; margin: 0;">${safe(prayer)}</p>

        <div style="background: #fff3cd; padding: 20px; border-left: 4px solid #ffc107; margin: 25px 0;">
          <p style="color: #856404; font-weight: bold; margin: 0 0 10px 0;">${safe(labels.action)}</p>
          <p style="color: #856404; margin: 0;">${safe(action)}</p>
        </div>

        ${Array.isArray(furtherReadings) && furtherReadings.length > 0 ? `
        <h3 style="color: #333; margin: 25px 0 15px 0;">${safe(labels.furtherReadings)}</h3>
        <ul style="color: #555; line-height: 1.7; margin: 0; padding-inline-start: 20px;">
          ${furtherReadings.map((r) => `<li>${r.url ? `<a href="${safe(r.url)}" style="color: #667eea;">${safe(r.title || r.url)}</a>` : safe(r.title || '')}</li>`).join('')}
        </ul>` : ''}

        <div style="text-align: center; margin: 25px 0;">
          <a href="${apiBaseUrl}/devotional" style="display: inline-block; background: #667eea; color: #ffffff; padding: 12px 28px; border-radius: 6px; text-decoration: none; font-weight: bold;">${safe(labels.viewPage)}</a>
        </div>

        <p style="color: #999; font-size: 12px; margin: 30px 0 0 0; text-align: center;">
          ${safe(labels.writtenBy)} ${safe(author)}
        </p>
      </div>

      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>${safe(labels.footer1)}</p>
        <p>${safe(labels.footer2)}</p>
      </div>
    </div>
  `

  const text = [
    `${labels.subject}: ${title}`,
    dateLabel,
    '',
    `${labels.scripture}: ${scripture}`,
    `"${scriptureText}"`,
    '',
    `${labels.reflection}:`,
    reflection,
    '',
    `${labels.royal}:`,
    prayer,
    '',
    `${labels.action}:`,
    action,
    '',
    ...(Array.isArray(furtherReadings) && furtherReadings.length > 0
      ? [`${labels.furtherReadings}:`, ...furtherReadings.map((r) => `- ${r.title || r.url}${r.url ? ` (${r.url})` : ''}`), '']
      : []),
    `${labels.writtenBy} ${author}`,
    '',
    `${labels.viewPage}: ${apiBaseUrl}/devotional`,
    '',
    labels.footer1
  ].join('\n')

  return { html, text }
}

const sendWelcomeEmail = async (subscription) => {
  if (usingPlaceholderCredentials) return
  const lang = SUPPORTED_EMAIL_LOCALES.includes(subscription.language) ? subscription.language : 'en'
  const labels = EMAIL_LABELS[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  try {
    await transporter.sendMail({
      from: EMAIL_FROM,
      to: subscription.email,
      subject: labels.welcomeSubject,
      text: `${labels.welcomeLine1}\n\n${labels.welcomeLine2}\n${labels.ministryName}`,
      html: `
        <div dir="${dir}" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">${escapeHtml(labels.welcomeSubject)}</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #555; line-height: 1.6;">${escapeHtml(labels.welcomeLine1)}</p>
            <p style="color: #555; line-height: 1.6;">${escapeHtml(labels.welcomeLine2)}<br/>${escapeHtml(labels.ministryName)}</p>
          </div>
        </div>
      `
    })
    console.log(`Welcome email sent to ${subscription.email}`)
  } catch (error) {
    console.error(`Welcome email failed for ${subscription.email}:`, error.message)
  }
}

// Persisted storage for subscriptions (database so they survive restarts)
const loadSubscriptions = async () => loadCollection(SUBSCRIPTIONS_FILE)

const persistSubscriptions = () => {
  saveCollection(SUBSCRIPTIONS_FILE, subscriptions)
}

let subscriptions = await loadSubscriptions()

// Helper functions for data persistence
const loadData = async (file, defaultData = []) => {
  const data = await loadCollection(file)
  return data.length > 0 ? data : defaultData
}

const saveData = (file, data) => {
  saveCollection(file, data)
}

// Initialize data from the database
let branches = await loadData(BRANCHES_FILE)
let members = await loadData(MEMBERS_FILE)
let memberApplications = await loadData(MEMBER_APPLICATIONS_FILE)
let visitRequests = await loadData(VISIT_REQUESTS_FILE)
let donations = await loadData(DONATIONS_FILE)
let devotionals = await loadData(DEVOTIONALS_FILE)

const defaultAboutSettings = {
  founderImage: '/founder-image.jpg',
  translations: createDefaultAboutTranslations(),
  updatedAt: null
}

const normalizeAboutSettings = (settings = {}) => {
  const baseTranslations = createDefaultAboutTranslations()
  const existingTranslations = settings.translations && typeof settings.translations === 'object' ? settings.translations : {}
  const normalizedTranslations = {}

  const legacyValues = {
    founderName: settings.founderName || '',
    founderTitle: settings.founderTitle || '',
    founderBio1: settings.founderBio1 || '',
    founderBio2: settings.founderBio2 || '',
    founderBio3: settings.founderBio3 || ''
  }

  for (const locale of SUPPORTED_ABOUT_LOCALES) {
    const localeData = existingTranslations[locale] && typeof existingTranslations[locale] === 'object'
      ? existingTranslations[locale]
      : {}

    const hasLegacyValue = locale === 'en' && (legacyValues.founderName || legacyValues.founderTitle || legacyValues.founderBio1 || legacyValues.founderBio2 || legacyValues.founderBio3)

    normalizedTranslations[locale] = {
      founderName: localeData.founderName || (hasLegacyValue ? legacyValues.founderName : '') || baseTranslations[locale].founderName,
      founderTitle: localeData.founderTitle || (hasLegacyValue ? legacyValues.founderTitle : '') || baseTranslations[locale].founderTitle,
      founderBio1: localeData.founderBio1 || (hasLegacyValue ? legacyValues.founderBio1 : '') || baseTranslations[locale].founderBio1,
      founderBio2: localeData.founderBio2 || (hasLegacyValue ? legacyValues.founderBio2 : '') || baseTranslations[locale].founderBio2,
      founderBio3: localeData.founderBio3 || (hasLegacyValue ? legacyValues.founderBio3 : '') || baseTranslations[locale].founderBio3
    }
  }

  return {
    founderImage: settings.founderImage || '/founder-image.jpg',
    translations: normalizedTranslations,
    updatedAt: settings.updatedAt || null
  }
}

const ensureStorageDirectories = () => {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true })
    fs.mkdirSync(UPLOADS_DIR, { recursive: true })
  } catch {
    // Read-only filesystem (e.g. Vercel serverless)
  }
}

const loadAboutSettings = async () => {
  ensureStorageDirectories()

  try {
    const savedSettings = await loadSetting(ABOUT_SETTINGS_FILE)
    if (savedSettings) {
      return normalizeAboutSettings({ ...defaultAboutSettings, ...savedSettings })
    }
  } catch (error) {
    console.error('Error loading about settings:', error)
  }

  return normalizeAboutSettings(defaultAboutSettings)
}

const persistAboutSettings = (settings) => {
  ensureStorageDirectories()
  saveSetting(ABOUT_SETTINGS_FILE, normalizeAboutSettings(settings))
}

const saveImageData = (imageData, currentImage, prefix) => {
  if (imageData === '' || imageData === null) {
    return ''
  }

  if (typeof imageData !== 'string') {
    return currentImage
  }

  if (!imageData.startsWith('data:image/')) {
    return imageData.startsWith('/') ? imageData : currentImage
  }

  const matches = imageData.match(/^data:image\/(\w+);base64,(.+)$/)
  if (!matches) {
    return currentImage
  }

  const extension = matches[1] === 'jpeg' ? 'jpg' : matches[1]
  const filename = `${prefix}-${Date.now()}.${extension}`
  const filepath = path.join(UPLOADS_DIR, filename)

  try {
    fs.writeFileSync(filepath, Buffer.from(matches[2], 'base64'))
    return `/uploads/${filename}`
  } catch {
    // Read-only filesystem (e.g. Vercel): store the image inline as a data URL
    return imageData
  }
}

// Delete files that were referenced before but are no longer referenced after
// a settings update. Only removes files inside the given directory and never
// touches data: URLs or paths still present in the keep-list.
const removeOrphanedMedia = (oldItems, newItems, pickSrc, baseDir, extraKeepSrcs = []) => {
  const oldSrcs = (oldItems || [])
    .map(pickSrc)
    .filter((s) => typeof s === 'string' && s.startsWith('/') && !s.startsWith('//'))
  const keep = new Set(
    [...(newItems || []).map(pickSrc), ...extraKeepSrcs]
      .filter((s) => typeof s === 'string')
  )

  for (const src of oldSrcs) {
    if (keep.has(src)) continue
    const filename = path.basename(src.split('?')[0])
    if (!filename) continue
    try {
      fs.unlinkSync(path.join(baseDir, filename))
    } catch {
      // File may not exist or be locked — ignore
    }
  }
}

const saveFounderImage = (imageData, currentImage = defaultAboutSettings.founderImage) =>
  saveImageData(imageData, currentImage, 'founder')

const saveAppLogo = (imageData, currentImage = '') =>
  saveImageData(imageData, currentImage, 'app-logo')

// createDefaultDownloadTranslations is now imported from server-constants.js

const normalizeDownloadSettings = (settings = {}) => {
  const baseTranslations = createDefaultDownloadTranslations()
  const existingTranslations = settings.translations && typeof settings.translations === 'object' ? settings.translations : {}
  const translations = {}

  for (const locale of SUPPORTED_DOWNLOAD_LOCALES) {
    const localeData = existingTranslations[locale] && typeof existingTranslations[locale] === 'object' ? existingTranslations[locale] : {}
    const localeStats = localeData.stats && typeof localeData.stats === 'object' ? localeData.stats : {}
    translations[locale] = {
      heroTitle: localeData.heroTitle || baseTranslations[locale].heroTitle,
      heroSubtitle: localeData.heroSubtitle || baseTranslations[locale].heroSubtitle,
      availableBadge: localeData.availableBadge || baseTranslations[locale].availableBadge,
      choosePlatformTitle: localeData.choosePlatformTitle || baseTranslations[locale].choosePlatformTitle,
      choosePlatformDesc: localeData.choosePlatformDesc || baseTranslations[locale].choosePlatformDesc,
      whyDownloadTitle: localeData.whyDownloadTitle || baseTranslations[locale].whyDownloadTitle,
      whyDownloadDesc: localeData.whyDownloadDesc || baseTranslations[locale].whyDownloadDesc,
      stats: {
        activeUsers: localeStats.activeUsers || baseTranslations[locale].stats.activeUsers,
        appRating: localeStats.appRating || baseTranslations[locale].stats.appRating,
        support: localeStats.support || baseTranslations[locale].stats.support
      },
      ctaTitle: localeData.ctaTitle || baseTranslations[locale].ctaTitle,
      ctaDesc: localeData.ctaDesc || baseTranslations[locale].ctaDesc,
      ctaButton: localeData.ctaButton || baseTranslations[locale].ctaButton
    }
  }

  const englishData = translations.en
  const fallbackStats = englishData.stats

  return {
    ...settings,
    heroTitle: settings.heroTitle || englishData.heroTitle,
    heroSubtitle: settings.heroSubtitle || englishData.heroSubtitle,
    availableBadge: settings.availableBadge || englishData.availableBadge,
    choosePlatformTitle: settings.choosePlatformTitle || englishData.choosePlatformTitle,
    choosePlatformDesc: settings.choosePlatformDesc || englishData.choosePlatformDesc,
    whyDownloadTitle: settings.whyDownloadTitle || englishData.whyDownloadTitle,
    whyDownloadDesc: settings.whyDownloadDesc || englishData.whyDownloadDesc,
    stats: {
      activeUsers: settings.stats?.activeUsers || fallbackStats.activeUsers,
      appRating: settings.stats?.appRating || fallbackStats.appRating,
      support: settings.stats?.support || fallbackStats.support
    },
    ctaTitle: settings.ctaTitle || englishData.ctaTitle,
    ctaDesc: settings.ctaDesc || englishData.ctaDesc,
    ctaButton: settings.ctaButton || englishData.ctaButton,
    heroMedia: Array.isArray(settings.heroMedia) ? settings.heroMedia : [],
    translations
  }
}

const normalizePlatform = (platform = {}) => {
  const translations = platform.translations && typeof platform.translations === 'object' ? platform.translations : {}
  const normalizedTranslations = {}

  for (const locale of SUPPORTED_DOWNLOAD_LOCALES) {
    const localeData = translations[locale] && typeof translations[locale] === 'object' ? translations[locale] : {}
    normalizedTranslations[locale] = {
      name: localeData.name || platform.name || '',
      description: localeData.description || platform.description || ''
    }
  }

  return {
    ...platform,
    name: platform.name || normalizedTranslations.en?.name || '',
    description: platform.description || normalizedTranslations.en?.description || '',
    translations: normalizedTranslations
  }
}

const normalizeFeature = (feature = {}) => {
  const translations = feature.translations && typeof feature.translations === 'object' ? feature.translations : {}
  const normalizedTranslations = {}

  for (const locale of SUPPORTED_DOWNLOAD_LOCALES) {
    const localeData = translations[locale] && typeof translations[locale] === 'object' ? translations[locale] : {}
    normalizedTranslations[locale] = {
      title: localeData.title || feature.title || '',
      description: localeData.description || feature.description || ''
    }
  }

  return {
    ...feature,
    title: feature.title || normalizedTranslations.en?.title || '',
    description: feature.description || normalizedTranslations.en?.description || '',
    translations: normalizedTranslations
  }
}

let aboutSettings = await loadAboutSettings()

// Load download page data from files
const loadDownloadSettings = async () => {
  try {
    const saved = await loadSetting(DOWNLOAD_SETTINGS_FILE)
    if (saved) {
      return normalizeDownloadSettings(saved)
    }
  } catch (error) {
    console.error('Error loading download settings:', error)
  }
  return normalizeDownloadSettings(DEFAULT_DOWNLOAD_SETTINGS)
}

const loadDownloadPlatforms = async () => {
  try {
    const saved = await loadCollection(DOWNLOAD_PLATFORMS_FILE)
    if (saved.length > 0) {
      return saved.map(normalizePlatform)
    }
  } catch (error) {
    console.error('Error loading download platforms:', error)
  }
  return DEFAULT_PLATFORMS.map(normalizePlatform)
}

const loadDownloadFeatures = async () => {
  try {
    const saved = await loadCollection(DOWNLOAD_FEATURES_FILE)
    if (saved.length > 0) {
      return saved.map(normalizeFeature)
    }
  } catch (error) {
    console.error('Error loading download features:', error)
  }
  return DEFAULT_FEATURES.map(normalizeFeature)
}

const persistDownloadSettings = (settings) => {
  saveSetting(DOWNLOAD_SETTINGS_FILE, settings)
}

const persistDownloadPlatforms = (platforms) => {
  saveCollection(DOWNLOAD_PLATFORMS_FILE, platforms)
}

const persistDownloadFeatures = (features) => {
  saveCollection(DOWNLOAD_FEATURES_FILE, features)
}

let downloadSettings = await loadDownloadSettings()
let platforms = await loadDownloadPlatforms()
let features = await loadDownloadFeatures()
let downloadFiles = await loadCollection(DOWNLOAD_FILES_FILE).catch(() => [])

// Bible Marathon reading plan (shared, persisted)
const normalizeReadingPlan = (plan) => {
  plan = plan || {}
  return {
  title: plan.title || 'Current Reading Plan',
  description: plan.description || 'Follow our daily devotional reading plan',
  startDate: plan.startDate || new Date().toISOString().split('T')[0],
  endDate: plan.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  devotionals: Array.isArray(plan.devotionals) ? plan.devotionals : []
  }
}
let readingPlan = normalizeReadingPlan(await loadSetting(READING_PLAN_FILE).catch(() => null))

// Giving/donation payment details (bank, mobile money, QR codes)
const DEFAULT_GIVING_SETTINGS = {
  bankAccounts: [
    {
      id: 'bank-1',
      enabled: true,
      accountName: 'Heavenlife Network International',
      bankName: 'CRDB BANK',
      accountNumber: '1002 4456 7788',
      branch: 'Chanika Branch',
      currency: 'USD',
      icon: ''
    }
  ],
  mobileMoney: [
    {
      id: 'mobile-1',
      enabled: true,
      provider: 'M Pesa',
      phoneNumber: '+255748 232 086',
      accountName: 'Heavenlife Network International',
      referenceHint: 'Use your name and donation amount',
      icon: ''
    }
  ],
  qrCodes: [],
  exchangeRate: 2600
}

const normalizeMobileProvider = (provider = {}, index = 0) => ({
  id: provider.id || `mobile-${Date.now()}-${index}`,
  enabled: provider.enabled !== false,
  provider: provider.provider || '',
  phoneNumber: provider.phoneNumber || '',
  accountName: provider.accountName || '',
  referenceHint: provider.referenceHint || '',
  icon: typeof provider.icon === 'string' ? provider.icon : ''
})

const normalizeBankAccount = (account = {}, index = 0) => ({
  id: account.id || `bank-${Date.now()}-${index}`,
  enabled: account.enabled !== false,
  accountName: account.accountName || '',
  bankName: account.bankName || '',
  accountNumber: account.accountNumber || '',
  branch: account.branch || '',
  currency: account.currency || 'USD',
  icon: typeof account.icon === 'string' ? account.icon : ''
})

const normalizeGivingSettings = (settings) => {
  settings = settings || {}

  // Multiple bank accounts; migrate the legacy single `bank` object
  let bankAccounts = []
  if (Array.isArray(settings.bankAccounts) && settings.bankAccounts.length > 0) {
    bankAccounts = settings.bankAccounts.map(normalizeBankAccount)
  } else if (settings.bank && (settings.bank.accountNumber || settings.bank.bankName)) {
    bankAccounts = [normalizeBankAccount({ id: 'bank-1', ...settings.bank })]
  }

  // Multiple mobile money providers; migrate the legacy single `mobile` object
  let mobileMoney = []
  if (Array.isArray(settings.mobileMoney) && settings.mobileMoney.length > 0) {
    mobileMoney = settings.mobileMoney.map(normalizeMobileProvider)
  } else if (settings.mobile && (settings.mobile.provider || settings.mobile.phoneNumber)) {
    mobileMoney = [normalizeMobileProvider({ id: 'mobile-1', ...settings.mobile })]
  }

  const qrCodes = Array.isArray(settings.qrCodes)
    ? settings.qrCodes
        .filter((qr) => qr && typeof qr === 'object')
        .map((qr, i) => ({
          id: qr.id || `qr-${i}-${Date.now()}`,
          label: qr.label || '',
          image: typeof qr.image === 'string' ? qr.image : '',
          link: typeof qr.link === 'string' ? qr.link : ''
        }))
        .filter((qr) => qr.image || qr.link)
    : []
  const exchangeRate = Number(settings.exchangeRate) > 0 ? Number(settings.exchangeRate) : 2600
  return { bankAccounts, mobileMoney, qrCodes, exchangeRate }
}

let givingSettings = normalizeGivingSettings(await loadSetting(GIVING_SETTINGS_FILE).catch(() => null))

// Visit page settings (service times + contact details shown to visitors)
const DEFAULT_VISIT_SETTINGS = {
  serviceTimes: [
    { id: 'svc-1', day: 'Sunday', time: '09:00 AM & 04:00 PM' },
    { id: 'svc-2', day: 'Thursday', time: '03:00 PM' }
  ],
  contact: {
    phone: '+255748 232 087',
    email: 'visit@heavenlife.org',
    address: 'Chanika Daresalaam Tanzania',
    intlEmail: 'international@heavenlife.org',
    intlPhone: '+255748 232 087'
  }
}

const normalizeServiceTime = (service = {}, index = 0) => ({
  id: service.id || `svc-${Date.now()}-${index}`,
  day: service.day || '',
  time: service.time || ''
})

const normalizeVisitSettings = (settings) => {
  settings = settings || {}
  const contact = settings.contact && typeof settings.contact === 'object' ? settings.contact : {}
  return {
    serviceTimes: Array.isArray(settings.serviceTimes)
      ? settings.serviceTimes.map(normalizeServiceTime).filter((s) => s.day || s.time)
      : [],
    contact: {
      phone: contact.phone ?? DEFAULT_VISIT_SETTINGS.contact.phone,
      email: contact.email ?? DEFAULT_VISIT_SETTINGS.contact.email,
      address: contact.address ?? DEFAULT_VISIT_SETTINGS.contact.address,
      intlEmail: contact.intlEmail ?? DEFAULT_VISIT_SETTINGS.contact.intlEmail,
      intlPhone: contact.intlPhone ?? DEFAULT_VISIT_SETTINGS.contact.intlPhone
    }
  }
}

const loadVisitSettings = async () => {
  try {
    const saved = await loadSetting(VISIT_SETTINGS_FILE)
    if (saved) {
      return normalizeVisitSettings({ ...DEFAULT_VISIT_SETTINGS, ...saved })
    }
  } catch (error) {
    console.error('Error loading visit settings:', error)
  }
  return normalizeVisitSettings(DEFAULT_VISIT_SETTINGS)
}

let visitSettings = await loadVisitSettings()

// Site-wide settings (social media links shown in the footer, etc.)
const DEFAULT_SITE_SETTINGS = {
  socialLinks: [
    { id: 'social-1', platform: 'facebook', url: 'https://www.facebook.com/frank.chalz.1232/', enabled: true },
    { id: 'social-2', platform: 'youtube', url: 'https://www.youtube.com/@heavenlifetv', enabled: true }
  ]
}

const SOCIAL_PLATFORMS = ['facebook', 'instagram', 'youtube', 'twitter', 'linkedin', 'tiktok', 'whatsapp', 'telegram']

const normalizeSocialLink = (link = {}, index = 0) => ({
  id: link.id || `social-${Date.now()}-${index}`,
  platform: SOCIAL_PLATFORMS.includes(link.platform) ? link.platform : 'facebook',
  url: typeof link.url === 'string' ? link.url : '',
  enabled: link.enabled !== false
})

const normalizeSiteSettings = (settings) => {
  settings = settings || {}
  return {
    socialLinks: Array.isArray(settings.socialLinks)
      ? settings.socialLinks.map(normalizeSocialLink).filter((l) => l.url)
      : []
  }
}

const loadSiteSettings = async () => {
  try {
    const saved = await loadSetting(SITE_SETTINGS_FILE)
    if (saved) {
      return normalizeSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...saved })
    }
  } catch (error) {
    console.error('Error loading site settings:', error)
  }
  return normalizeSiteSettings(DEFAULT_SITE_SETTINGS)
}

let siteSettings = await loadSiteSettings()

const apiBaseUrl = process.env.APP_URL || 'http://localhost:3000'
const stripeSecretKey = process.env.STRIPE_SECRET_KEY

// Get all subscriptions
app.get('/api/subscriptions', (req, res) => {
  res.json(subscriptions)
})

// Add subscription
app.post('/api/subscriptions', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()

  if (!email) {
    return res.status(400).json({ error: 'Email is required' })
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address' })
  }

  const existing = subscriptions.find(s => s.email.toLowerCase() === email)
  if (existing) {
    return res.json({ ...existing, alreadySubscribed: true })
  }

  const language = SUPPORTED_EMAIL_LOCALES.includes(req.body?.language) ? req.body.language : 'en'

  const newSubscription = {
    id: Date.now(),
    email,
    language,
    status: 'active',
    subscribedDate: new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString()
  }

  subscriptions.push(newSubscription)
  persistSubscriptions()

  // Fire-and-forget welcome email so subscribers can verify delivery works
  sendWelcomeEmail(newSubscription)

  res.json(newSubscription)
})

// Update subscription (language preference, status)
app.put('/api/subscriptions/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const index = subscriptions.findIndex(s => s.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Subscription not found' })
  }
  const updates = {}
  if (req.body?.language !== undefined) {
    updates.language = SUPPORTED_EMAIL_LOCALES.includes(req.body.language) ? req.body.language : 'en'
  }
  if (req.body?.status !== undefined) {
    updates.status = req.body.status === 'active' ? 'active' : 'inactive'
  }
  subscriptions[index] = { ...subscriptions[index], ...updates }
  persistSubscriptions()
  res.json(subscriptions[index])
})

// Delete subscription
app.delete('/api/subscriptions/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const before = subscriptions.length
  subscriptions = subscriptions.filter(s => s.id !== id)
  persistSubscriptions()
  res.json({ success: true, removed: before !== subscriptions.length })
})

// Send a test email to verify SMTP delivery
app.post('/api/subscriptions/test-email', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address' })
  }

  if (usingPlaceholderCredentials) {
    return res.status(500).json({ error: 'SMTP is not configured. Set SMTP_USER and SMTP_PASS in the .env file first.' })
  }

  try {
    await transporter.sendMail({
      from: EMAIL_FROM,
      to: email,
      subject: 'Heavenlife Network - Test Email',
      text: 'This is a test email from Heavenlife Network. If you can read this, email delivery is working and you will receive every new devotional on your phone.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Test Email</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="color: #555; line-height: 1.6;">This is a test email from Heavenlife Network. If you can read this, email delivery is working and you will receive every new devotional on your phone.</p>
          </div>
        </div>
      `
    })
    res.json({ success: true, message: `Test email sent to ${email}` })
  } catch (error) {
    console.error('Test email failed:', error)
    res.status(500).json({ error: `Failed to send test email: ${error.message}` })
  }
})

// Send devotional email to all subscribers, localized per subscriber language
app.post('/api/send-devotional', async (req, res) => {
  const devotional = req.body || {}
  const { translations } = devotional

  // Resolve a field for a locale: subscriber locale -> English -> top-level
  const resolveField = (field, lang) =>
    translations?.[lang]?.[field] ||
    translations?.en?.[field] ||
    devotional[field] ||
    ''

  const enContent = {
    title: resolveField('title', 'en'),
    scripture: resolveField('scripture', 'en')
  }

  if (!enContent.title || !enContent.scripture) {
    return res.status(400).json({ error: 'Title and scripture are required' })
  }

  const activeSubscribers = subscriptions.filter(s => s.status === 'active')

  if (activeSubscribers.length === 0) {
    return res.json({ success: true, sent: 0, failed: 0, total: 0, message: 'No active subscribers to notify' })
  }

  if (usingPlaceholderCredentials) {
    return res.status(500).json({ error: 'SMTP is not configured. Set SMTP_USER and SMTP_PASS in the .env file first.' })
  }

  let sent = 0
  let failed = 0
  const results = []

  // Send to every subscriber independently so one bad address never blocks the rest
  await Promise.all(activeSubscribers.map(async (subscription) => {
    const lang = SUPPORTED_EMAIL_LOCALES.includes(subscription.language) ? subscription.language : 'en'
    const labels = EMAIL_LABELS[lang]
    const content = {
      title: resolveField('title', lang),
      scripture: resolveField('scripture', lang),
      scriptureText: resolveField('scriptureText', lang),
      reflection: resolveField('reflection', lang),
      prayer: resolveField('prayer', lang),
      action: resolveField('action', lang),
      author: resolveField('author', lang),
      date: devotional.date,
      image: devotional.image,
      furtherReadings: Array.isArray(translations?.[lang]?.furtherReadings) && translations[lang].furtherReadings.length > 0
        ? translations[lang].furtherReadings
        : (Array.isArray(translations?.en?.furtherReadings) && translations.en.furtherReadings.length > 0
          ? translations.en.furtherReadings
          : (Array.isArray(devotional.furtherReadings) ? devotional.furtherReadings : []))
    }
    const { html, text } = buildDevotionalEmail({ ...content, labels, lang })

    try {
      await transporter.sendMail({
        from: EMAIL_FROM,
        to: subscription.email,
        subject: `${labels.subject}: ${content.title}`,
        text,
        html
      })
      sent++
      subscription.lastSentAt = new Date().toISOString()
      subscription.lastSentTitle = content.title
      subscription.sentCount = (subscription.sentCount || 0) + 1
      results.push({ email: subscription.email, ok: true })
    } catch (error) {
      failed++
      console.error(`Failed to send devotional to ${subscription.email}:`, error.message)
      results.push({ email: subscription.email, ok: false, error: error.message })
    }
  }))

  persistSubscriptions()

  res.json({
    success: failed === 0,
    sent,
    failed,
    total: activeSubscribers.length,
    message: `Email sent to ${sent} of ${activeSubscribers.length} subscribers${failed > 0 ? ` (${failed} failed)` : ''}`,
    results
  })
})

// Create a donation payment session
app.post('/api/donations/create-payment', async (req, res) => {
  const { amount, currency = 'USD', donorInfo = {}, donationType, paymentMethod, transferReference } = req.body
  const parsedAmount = Number(amount)
  const donationCurrency = String(currency).toUpperCase() === 'TZS' ? 'TZS' : 'USD'

  if (!parsedAmount || parsedAmount <= 0) {
    return res.status(400).json({ error: 'A valid donation amount is required.' })
  }

  const donationRecord = {
    id: Date.now(),
    donor: donorInfo.name || 'Anonymous',
    email: donorInfo.email || 'anonymous@email.com',
    amount: parsedAmount,
    currency: donationCurrency,
    type: donationType || 'one-time',
    paymentMethod: paymentMethod || 'bank',
    transferReference: transferReference || `GIVE-${Date.now()}`,
    status: 'pending',
    date: new Date().toISOString().split('T')[0]
  }
  donations.push(donationRecord)

  if (stripeSecretKey) {
    try {
      const params = new URLSearchParams({
        mode: 'payment',
        success_url: `${apiBaseUrl}/give?status=success`,
        cancel_url: `${apiBaseUrl}/give?status=cancelled`,
        'line_items[0][price_data][currency]': donationCurrency.toLowerCase(),
        'line_items[0][price_data][product_data][name]': 'Donation to Heavenlife Network International',
        'line_items[0][price_data][unit_amount]': String(donationCurrency === 'TZS' ? Math.round(parsedAmount) : Math.round(parsedAmount * 100)),
        'line_items[0][quantity]': '1',
        customer_email: donorInfo.email || '',
        'metadata[donation_id]': String(donationRecord.id),
        'metadata[donation_type]': donationType || 'one-time',
        'metadata[transfer_reference]': donationRecord.transferReference
      })

      const stripeResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeSecretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params
      })

      const stripeData = await stripeResponse.json()

      if (!stripeResponse.ok) {
        return res.status(502).json({ error: stripeData.error?.message || 'Unable to create an online payment session.' })
      }

      return res.json({
        ok: true,
        paymentUrl: stripeData.url,
        paymentProvider: 'stripe',
        donation: donationRecord
      })
    } catch (error) {
      console.error('Stripe checkout error:', error)
      return res.status(500).json({ error: 'Unable to create an online payment session.' })
    }
  }

  return res.json({
    ok: true,
    paymentUrl: null,
    paymentProvider: 'manual-transfer',
    donation: donationRecord,
    instructions: {
      bank: givingSettings.bankAccounts.find((a) => a.enabled !== false) || null,
      mobile: givingSettings.mobileMoney.find((p) => p.enabled !== false) || null
    }
  })
})

// Download Page Management API
// Get download settings
app.get('/api/download/settings', (req, res) => {
  res.json(downloadSettings)
})

// Update download settings
app.put('/api/download/settings', (req, res) => {
  const payload = { ...req.body }
  const previousMedia = downloadSettings.heroMedia || []
  if (Object.prototype.hasOwnProperty.call(payload, 'appLogo')) {
    payload.appLogo = saveAppLogo(payload.appLogo, downloadSettings.appLogo || '')
  }
  const nextMedia = Array.isArray(payload.heroMedia) ? payload.heroMedia : previousMedia
  // Keep files still used by platform downloads or the app logo
  const keepSrcs = [
    ...(platforms || []).map((p) => p.downloadUrl),
    downloadSettings.appLogo
  ]
  removeOrphanedMedia(previousMedia, nextMedia, (m) => m?.src, path.join(__dirname, 'public', 'downloads'), keepSrcs)
  downloadSettings = normalizeDownloadSettings({ ...downloadSettings, ...payload })
  persistDownloadSettings(downloadSettings)
  res.json(downloadSettings)
})

// Get platforms
app.get('/api/download/platforms', (req, res) => {
  res.json(platforms)
})

// Update platforms
app.put('/api/download/platforms', (req, res) => {
  platforms = req.body.map(normalizePlatform)
  persistDownloadPlatforms(platforms)
  res.json(platforms)
})

// Get features
app.get('/api/download/features', (req, res) => {
  res.json(features)
})

// Update features
app.put('/api/download/features', (req, res) => {
  features = req.body.map(normalizeFeature)
  persistDownloadFeatures(features)
  res.json(features)
})

// Upload app file
app.post('/api/download/upload', upload.single('appFile'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' })
  }

  if (isServerless) {
    // Vercel: filesystem is ephemeral — store the file in the database
    const record = {
      id: Date.now(),
      filename: `db-${Date.now()}-${Math.round(Math.random() * 1E9)}`,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype || 'application/octet-stream',
      data: req.file.buffer.toString('base64'),
      size: req.file.size,
      createdAt: new Date().toISOString()
    }
    downloadFiles.push(record)
    saveCollection(DOWNLOAD_FILES_FILE, downloadFiles)
    return res.json({
      success: true,
      filename: record.filename,
      url: `/api/download/file/${record.id}`,
      originalName: record.originalName,
      size: record.size
    })
  }

  const fileUrl = `/downloads/${req.file.filename}`
  res.json({
    success: true,
    filename: req.file.filename,
    url: fileUrl,
    originalName: req.file.originalname,
    size: req.file.size
  })
})

// Serve a database-stored file (Vercel serverless uploads)
app.get('/api/download/file/:id', (req, res) => {
  const record = downloadFiles.find(f => String(f.id) === String(req.params.id))
  if (!record) {
    return res.status(404).json({ error: 'File not found' })
  }
  const buffer = Buffer.from(record.data, 'base64')
  res.setHeader('Content-Type', record.mimeType || 'application/octet-stream')
  res.setHeader('Content-Length', buffer.length)
  res.setHeader('Content-Disposition', `attachment; filename="${record.originalName || record.filename}"`)
  res.send(buffer)
})

// Delete app file
app.delete('/api/download/file/:filename', (req, res) => {
  const filename = req.params.filename

  if (isServerless) {
    const before = downloadFiles.length
    downloadFiles = downloadFiles.filter(f => f.filename !== filename && String(f.id) !== String(filename))
    if (downloadFiles.length === before) {
      return res.status(404).json({ error: 'File not found' })
    }
    saveCollection(DOWNLOAD_FILES_FILE, downloadFiles)
    return res.json({ success: true, message: 'File deleted successfully' })
  }

  const filePath = path.join(__dirname, 'public', 'downloads', filename)

  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
      return res.json({ success: true, message: 'File deleted successfully' })
    } else {
      return res.status(404).json({ error: 'File not found' })
    }
  } catch (error) {
   console.error('Error deleting file:', error)
    return res.status(500).json({ error: 'Failed to delete file' })
  }
})

// About Page Management API
// Get about settings
app.get('/api/about/settings', (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.json(aboutSettings)
})

// Update about settings
app.put('/api/about/settings', (req, res) => {
  const founderFields = ['founderName', 'founderTitle', 'founderBio1', 'founderBio2', 'founderBio3']
  const updatedSettings = normalizeAboutSettings({ ...aboutSettings })

  if (Object.prototype.hasOwnProperty.call(req.body, 'founderImage')) {
    const previousFounderImage = aboutSettings.founderImage
    updatedSettings.founderImage = saveFounderImage(req.body.founderImage, aboutSettings.founderImage)
    const keepSrcs = [...(homeSettings.heroImages || []), downloadSettings.appLogo]
    removeOrphanedMedia([previousFounderImage], [updatedSettings.founderImage], (s) => s, UPLOADS_DIR, keepSrcs)
  }

  if (req.body.translations && typeof req.body.translations === 'object') {
    for (const locale of SUPPORTED_ABOUT_LOCALES) {
      if (req.body.translations[locale] && typeof req.body.translations[locale] === 'object') {
        updatedSettings.translations[locale] = {
          ...updatedSettings.translations[locale],
          ...req.body.translations[locale]
        }
      }
    }
  } else {
    for (const field of founderFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updatedSettings.translations.en[field] = req.body[field]
      }
    }
  }

  updatedSettings.updatedAt = new Date().toISOString()
  aboutSettings = updatedSettings
  persistAboutSettings(aboutSettings)
  res.json(aboutSettings)
})

// Home Page Management API
const defaultHomeSettings = { heroImages: [] }

const loadHomeSettings = async () => {
  try {
    const saved = await loadSetting(HOME_SETTINGS_FILE)
    if (saved) {
      return {
        ...defaultHomeSettings,
        ...saved,
        heroImages: Array.isArray(saved.heroImages) ? saved.heroImages : []
      }
    }
  } catch (error) {
    console.error('Error loading home settings:', error)
  }
  return { ...defaultHomeSettings }
}

const persistHomeSettings = (settings) => {
  saveSetting(HOME_SETTINGS_FILE, settings)
}

let homeSettings = await loadHomeSettings()

app.get('/api/home/settings', (req, res) => {
  res.json(homeSettings)
})

app.put('/api/home/settings', (req, res) => {
  const payload = { ...req.body }
  const previousImages = homeSettings.heroImages || []
  if (Array.isArray(payload.heroImages)) {
    payload.heroImages = payload.heroImages
      .map((image, index) => saveImageData(image, '', `hero-${index}`))
      .filter(Boolean)
    // Keep files still referenced elsewhere (founder image, app logo)
    const keepSrcs = [aboutSettings.founderImage, downloadSettings.appLogo]
    removeOrphanedMedia(previousImages, payload.heroImages, (s) => s, UPLOADS_DIR, keepSrcs)
  }
  homeSettings = { ...homeSettings, ...payload, heroImages: payload.heroImages ?? homeSettings.heroImages }
  persistHomeSettings(homeSettings)
  res.json(homeSettings)
})

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', subscribers: subscriptions.length, donations: donations.length })
})

// Branches API
app.get('/api/branches', (req, res) => {
  res.json(branches)
})

app.post('/api/branches', (req, res) => {
  const newBranch = { ...req.body, id: Date.now() }
  branches.push(newBranch)
  saveData(BRANCHES_FILE, branches)
  res.json(newBranch)
})

app.put('/api/branches/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const index = branches.findIndex(b => b.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Branch not found' })
  }
  branches[index] = { ...branches[index], ...req.body }
  saveData(BRANCHES_FILE, branches)
  res.json(branches[index])
})

app.delete('/api/branches/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const before = branches.length
  branches = branches.filter(b => b.id !== id)
  saveData(BRANCHES_FILE, branches)
  res.json({ success: true, removed: before !== branches.length })
})

// Members API
app.get('/api/members', (req, res) => {
  res.json(members)
})

app.post('/api/members', (req, res) => {
  const newMember = { ...req.body, id: Date.now(), status: 'pending', joinDate: new Date().toISOString().split('T')[0] }
  members.push(newMember)
  saveData(MEMBERS_FILE, members)
  res.json(newMember)
})

app.put('/api/members/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const index = members.findIndex(m => m.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Member not found' })
  }
  members[index] = { ...members[index], ...req.body }
  saveData(MEMBERS_FILE, members)
  res.json(members[index])
})

app.delete('/api/members/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const before = members.length
  members = members.filter(m => m.id !== id)
  saveData(MEMBERS_FILE, members)
  res.json({ success: true, removed: before !== members.length })
})

app.patch('/api/members/:id/approve', (req, res) => {
  const id = parseInt(req.params.id)
  const index = members.findIndex(m => m.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Member not found' })
  }
  members[index].status = 'approved'
  saveData(MEMBERS_FILE, members)
  res.json(members[index])
})

// Member Applications API
app.get('/api/member-applications', (req, res) => {
  res.json(memberApplications)
})

app.post('/api/member-applications', (req, res) => {
  const newApplication = { ...req.body, id: Date.now(), status: 'pending', submittedDate: new Date().toISOString().split('T')[0] }
  memberApplications.push(newApplication)
  saveData(MEMBER_APPLICATIONS_FILE, memberApplications)
  res.json(newApplication)
})

app.put('/api/member-applications/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const index = memberApplications.findIndex(a => a.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Application not found' })
  }
  memberApplications[index] = { ...memberApplications[index], ...req.body }
  saveData(MEMBER_APPLICATIONS_FILE, memberApplications)
  res.json(memberApplications[index])
})

app.delete('/api/member-applications/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const before = memberApplications.length
  memberApplications = memberApplications.filter(a => a.id !== id)
  saveData(MEMBER_APPLICATIONS_FILE, memberApplications)
  res.json({ success: true, removed: before !== memberApplications.length })
})

app.patch('/api/member-applications/:id/approve', (req, res) => {
  const id = parseInt(req.params.id)
  const index = memberApplications.findIndex(a => a.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Application not found' })
  }
  memberApplications[index].status = 'approved'
  saveData(MEMBER_APPLICATIONS_FILE, memberApplications)
  // Also add to members
  const newMember = { ...memberApplications[index], id: Date.now(), status: 'approved', joinDate: new Date().toISOString().split('T')[0] }
  members.push(newMember)
  saveData(MEMBERS_FILE, members)
  res.json(memberApplications[index])
})

// Visit Requests API
app.get('/api/visit-requests', (req, res) => {
  res.json(visitRequests)
})

app.post('/api/visit-requests', (req, res) => {
  const newRequest = { ...req.body, id: Date.now(), status: 'pending', submittedDate: new Date().toISOString().split('T')[0] }
  visitRequests.push(newRequest)
  saveData(VISIT_REQUESTS_FILE, visitRequests)
  res.json(newRequest)
})

app.put('/api/visit-requests/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const index = visitRequests.findIndex(r => r.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Visit request not found' })
  }
  visitRequests[index] = { ...visitRequests[index], ...req.body }
  saveData(VISIT_REQUESTS_FILE, visitRequests)
  res.json(visitRequests[index])
})

app.delete('/api/visit-requests/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const before = visitRequests.length
  visitRequests = visitRequests.filter(r => r.id !== id)
  saveData(VISIT_REQUESTS_FILE, visitRequests)
  res.json({ success: true, removed: before !== visitRequests.length })
})

app.patch('/api/visit-requests/:id/approve', (req, res) => {
  const id = parseInt(req.params.id)
  const index = visitRequests.findIndex(r => r.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Visit request not found' })
  }
  visitRequests[index].status = 'approved'
  saveData(VISIT_REQUESTS_FILE, visitRequests)
  res.json(visitRequests[index])
})

// Donations API
app.get('/api/donations', (req, res) => {
  res.json(donations)
})

app.post('/api/donations', (req, res) => {
  const newDonation = { ...req.body, id: Date.now(), status: req.body.status || 'completed', date: new Date().toISOString().split('T')[0] }
  donations.push(newDonation)
  saveData(DONATIONS_FILE, donations)
  res.json(newDonation)
})

app.put('/api/donations/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const index = donations.findIndex(d => d.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Donation not found' })
  }
  donations[index] = { ...donations[index], ...req.body }
  saveData(DONATIONS_FILE, donations)
  res.json(donations[index])
})

app.delete('/api/donations/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const before = donations.length
  donations = donations.filter(d => d.id !== id)
  saveData(DONATIONS_FILE, donations)
  res.json({ success: true, removed: before !== donations.length })
})

// Devotionals API
app.get('/api/devotionals', (req, res) => {
  res.json(devotionals)
})

app.post('/api/devotionals', (req, res) => {
  const newDevotional = { ...req.body, id: Date.now() }
  devotionals.push(newDevotional)
  saveData(DEVOTIONALS_FILE, devotionals)
  res.json(newDevotional)
})

app.put('/api/devotionals/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const index = devotionals.findIndex(d => d.id === id)
  if (index === -1) {
    return res.status(404).json({ error: 'Devotional not found' })
  }
  devotionals[index] = { ...devotionals[index], ...req.body }
  saveData(DEVOTIONALS_FILE, devotionals)
  res.json(devotionals[index])
})

app.delete('/api/devotionals/:id', (req, res) => {
  const id = parseInt(req.params.id)
  const before = devotionals.length
  devotionals = devotionals.filter(d => d.id !== id)
  saveData(DEVOTIONALS_FILE, devotionals)
  res.json({ success: true, removed: before !== devotionals.length })
})

// Reading Plan (Bible Marathon) API
app.get('/api/reading-plan', (req, res) => {
  res.json(readingPlan)
})

app.put('/api/reading-plan', (req, res) => {
  readingPlan = normalizeReadingPlan({ ...readingPlan, ...req.body })
  saveSetting(READING_PLAN_FILE, readingPlan)
  res.json(readingPlan)
})

// Live USD->TZS exchange rate (cached for 1 hour, falls back to configured rate)
let exchangeRateCache = { rate: null, fetchedAt: 0 }
app.get('/api/exchange-rate', async (req, res) => {
  const fallback = givingSettings.exchangeRate || 2600
  if (exchangeRateCache.rate && Date.now() - exchangeRateCache.fetchedAt < 60 * 60 * 1000) {
    return res.json({ rate: exchangeRateCache.rate, source: 'live', cached: true, fallback })
  }
  try {
    const upstream = await fetch('https://open.er-api.com/v6/latest/USD')
    const data = await upstream.json()
    const rate = Number(data?.rates?.TZS)
    if (upstream.ok && data?.result === 'success' && rate > 0) {
      exchangeRateCache = { rate, fetchedAt: Date.now() }
      return res.json({ rate, source: 'live', fallback })
    }
  } catch (error) {
    console.error('Exchange rate fetch failed:', error.message)
  }
  res.json({ rate: fallback, source: 'fallback', fallback })
})

// Giving settings API (bank details, mobile money, QR codes)
app.get('/api/giving/settings', (req, res) => {
  res.json(givingSettings)
})

app.put('/api/giving/settings', (req, res) => {
  const payload = { ...req.body }
  const previousQrImages = (givingSettings.qrCodes || []).map((qr) => qr.image)

  if (Array.isArray(payload.qrCodes)) {
    payload.qrCodes = payload.qrCodes.map((qr, index) => ({
      ...qr,
      image: saveImageData(qr?.image, '', `qr-${index}`)
    }))
    const nextImages = payload.qrCodes.map((qr) => qr.image)
    removeOrphanedMedia(previousQrImages, nextImages, (s) => s, UPLOADS_DIR, [
      ...(homeSettings.heroImages || []),
      aboutSettings.founderImage,
      downloadSettings.appLogo
    ])
  }

  if (Array.isArray(payload.bankAccounts)) {
    const previousIcons = (givingSettings.bankAccounts || []).map((p) => p.icon)
    payload.bankAccounts = payload.bankAccounts.map((p, i) => ({
      ...p,
      icon: saveImageData(p?.icon, '', `bank-icon-${i}`)
    }))
    const nextIcons = payload.bankAccounts.map((p) => p.icon)
    const otherIcons = [
      ...(payload.mobileMoney || givingSettings.mobileMoney || []).map((p) => p.icon),
      ...(payload.qrCodes || givingSettings.qrCodes || []).map((qr) => qr.image)
    ]
    removeOrphanedMedia(previousIcons, nextIcons, (s) => s, UPLOADS_DIR, [
      ...(homeSettings.heroImages || []),
      aboutSettings.founderImage,
      downloadSettings.appLogo,
      ...otherIcons
    ])
  }

  if (Array.isArray(payload.mobileMoney)) {
    const previousIcons = (givingSettings.mobileMoney || []).map((p) => p.icon)
    payload.mobileMoney = payload.mobileMoney.map((p, i) => ({
      ...p,
      icon: saveImageData(p?.icon, '', `mobile-icon-${i}`)
    }))
    const nextIcons = payload.mobileMoney.map((p) => p.icon)
    const qrImages = (payload.qrCodes || givingSettings.qrCodes || []).map((qr) => qr.image)
    const bankIcons = (payload.bankAccounts || givingSettings.bankAccounts || []).map((p) => p.icon)
    removeOrphanedMedia(previousIcons, nextIcons, (s) => s, UPLOADS_DIR, [
      ...(homeSettings.heroImages || []),
      aboutSettings.founderImage,
      downloadSettings.appLogo,
      ...qrImages,
      ...bankIcons
    ])
  }

  givingSettings = normalizeGivingSettings({ ...givingSettings, ...payload })
  saveSetting(GIVING_SETTINGS_FILE, givingSettings)
  res.json(givingSettings)
})

// Visit page settings (service times + contact details)
app.get('/api/visit/settings', (req, res) => {
  res.json(visitSettings)
})

app.put('/api/visit/settings', (req, res) => {
  visitSettings = normalizeVisitSettings(req.body)
  saveSetting(VISIT_SETTINGS_FILE, visitSettings)
  res.json(visitSettings)
})

// Site-wide settings (social media links)
app.get('/api/site/settings', (req, res) => {
  res.json(siteSettings)
})

app.put('/api/site/settings', (req, res) => {
  siteSettings = normalizeSiteSettings(req.body)
  saveSetting(SITE_SETTINGS_FILE, siteSettings)
  res.json(siteSettings)
})

// Analytics API

// Temporary diagnostic: which DB backend/env the function is actually using
app.get('/api/debug/db', (req, res) => {
  const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || ''
  let host = null
  try { host = new URL(url).hostname } catch {}
  res.json({
    hasDatabaseUrl: Boolean(url),
    dbHost: host,
    vercel: Boolean(process.env.VERCEL),
    envKeys: Object.keys(process.env).filter((k) => /DATABASE|MYSQL|POSTGRES|PRISMA/i.test(k))
  })
})

// Classify a visit's traffic source from utm_source (preferred) or referrer host.
// Social apps (WhatsApp, Instagram, TikTok...) often strip the referrer,
// so utm_source is the reliable signal when present.
const UTM_SOURCE_NAMES = {
  facebook: 'Facebook', fb: 'Facebook', meta: 'Facebook',
  instagram: 'Instagram', ig: 'Instagram',
  whatsapp: 'WhatsApp', wa: 'WhatsApp',
  tiktok: 'TikTok', musical_ly: 'TikTok',
  youtube: 'YouTube', yt: 'YouTube',
  twitter: 'Twitter/X', x: 'Twitter/X', tw: 'Twitter/X',
  linkedin: 'LinkedIn', li: 'LinkedIn',
  telegram: 'Telegram', tg: 'Telegram',
  pinterest: 'Pinterest', pin: 'Pinterest',
  snapchat: 'Snapchat',
  reddit: 'Reddit',
  threads: 'Threads',
  bluesky: 'Bluesky', bsky: 'Bluesky',
  google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo',
  email: 'Email', newsletter: 'Email', mailchimp: 'Email',
  spotify: 'Spotify', podcast: 'Podcast'
}

const classifyTrafficSource = ({ referrer = '', utmSource = '' } = {}) => {
  const utm = String(utmSource || '').trim().toLowerCase()
  if (utm) {
    return UTM_SOURCE_NAMES[utm] || utm.charAt(0).toUpperCase() + utm.slice(1)
  }

  const ref = String(referrer || '').trim().toLowerCase()
  if (!ref) return 'Direct'

  let host = ''
  try {
    host = new URL(ref).hostname.replace(/^www\./, '')
  } catch {
    host = ref
  }
  if (!host || host === 'localhost' || host.startsWith('127.')) return 'Direct'

  const rules = [
    ['google', 'Google'], ['bing', 'Bing'], ['duckduckgo', 'DuckDuckGo'], ['yahoo', 'Yahoo'], ['baidu', 'Baidu'],
    ['facebook', 'Facebook'], ['fb.', 'Facebook'], ['fb.me', 'Facebook'], ['messenger', 'Facebook'],
    ['instagram', 'Instagram'],
    ['whatsapp', 'WhatsApp'], ['wa.me', 'WhatsApp'],
    ['tiktok', 'TikTok'],
    ['youtube', 'YouTube'], ['youtu.be', 'YouTube'],
    ['twitter', 'Twitter/X'], ['x.com', 'Twitter/X'], ['t.co', 'Twitter/X'],
    ['linkedin', 'LinkedIn'],
    ['telegram', 'Telegram'], ['t.me', 'Telegram'],
    ['pinterest', 'Pinterest'],
    ['snapchat', 'Snapchat'],
    ['reddit', 'Reddit'],
    ['threads.', 'Threads'], ['threads.net', 'Threads'],
    ['bsky', 'Bluesky'], ['bluesky', 'Bluesky'],
    ['spotify', 'Spotify'],
    ['mail', 'Email'], ['gmail', 'Email'], ['outlook', 'Email'], ['yahoo.', 'Email']
  ]
  for (const [needle, name] of rules) {
    if (host.includes(needle)) return name
  }
  return host
}

// Initialize analytics data
let analyticsData = {
  pageViews: [],
  linkClicks: [],
  pageTimings: [],
  geographicData: {},
  pagePopularity: {},
  userSessions: [],
  totalVisitors: 0,
  totalPageViews: 0
}

// Load analytics from database if exists
const loadedAnalytics = await loadSetting(ANALYTICS_FILE)
if (loadedAnalytics) {
  try {
    const loadedData = loadedAnalytics
    
    // Convert loaded uniqueVisitors objects back to Sets
    if (loadedData.pagePopularity) {
      Object.keys(loadedData.pagePopularity).forEach(page => {
        if (loadedData.pagePopularity[page].uniqueVisitors) {
          loadedData.pagePopularity[page].uniqueVisitors = new Set(
            Array.isArray(loadedData.pagePopularity[page].uniqueVisitors) 
              ? loadedData.pagePopularity[page].uniqueVisitors 
              : Object.keys(loadedData.pagePopularity[page].uniqueVisitors)
          )
        }
      })
    }
    
    analyticsData = loadedData
  } catch (error) {
    console.error('Error loading analytics data:', error)
  }
}
if (!Array.isArray(analyticsData.searchTerms)) {
  analyticsData.searchTerms = []
}

// Save analytics to file
const persistAnalytics = () => {
  // Convert Sets to arrays for JSON serialization
  const dataToSave = { ...analyticsData }
  if (dataToSave.pagePopularity) {
    Object.keys(dataToSave.pagePopularity).forEach(page => {
      if (dataToSave.pagePopularity[page].uniqueVisitors instanceof Set) {
        dataToSave.pagePopularity[page].uniqueVisitors = Array.from(dataToSave.pagePopularity[page].uniqueVisitors)
      }
    })
  }
  saveSetting(ANALYTICS_FILE, dataToSave)
}

// Get analytics data
app.get('/api/analytics', (req, res) => {
  res.json(analyticsData)
})

// In-memory dedup for page views: same session+page within 3s is a double-fire
// (e.g. React StrictMode remount), not a real second view.
const recentPageViews = new Map()

// Track page view
app.post('/api/analytics/pageview', (req, res) => {
  const { page, sessionId, country, region, continent, referrer, userAgent, utmSource, utmMedium, utmCampaign, utmTerm, utmContent, searchQuery, landingPage } = req.body

  // Skip double-fires: same session viewing the same page within 3 seconds
  const dedupeKey = `${sessionId}|${page}`
  const now = Date.now()
  if (now - (recentPageViews.get(dedupeKey) || 0) < 3000) {
    if (recentPageViews.size > 10000) recentPageViews.clear()
    return res.json({ success: true, deduplicated: true })
  }
  recentPageViews.set(dedupeKey, now)

  const pageView = {
    id: Date.now(),
    page,
    sessionId,
    country: country || 'Unknown',
    region: region || 'Unknown',
    continent: continent || 'Unknown',
    referrer: referrer || 'Direct',
    userAgent: userAgent || 'Unknown',
    utmSource: utmSource || '',
    utmMedium: utmMedium || '',
    utmCampaign: utmCampaign || '',
    utmTerm: utmTerm || '',
    utmContent: utmContent || '',
    searchQuery: searchQuery || '',
    landingPage: landingPage || '',
    timestamp: new Date().toISOString()
  }
  
  analyticsData.pageViews.push(pageView)
  analyticsData.totalPageViews++
  
  // Update page popularity
  if (!analyticsData.pagePopularity[page]) {
    analyticsData.pagePopularity[page] = { views: 0, uniqueVisitors: new Set() }
  }
  analyticsData.pagePopularity[page].views++
  // Ensure uniqueVisitors is a Set (it might be an array after loading from JSON)
  if (!(analyticsData.pagePopularity[page].uniqueVisitors instanceof Set)) {
    analyticsData.pagePopularity[page].uniqueVisitors = new Set(analyticsData.pagePopularity[page].uniqueVisitors || [])
  }
  analyticsData.pagePopularity[page].uniqueVisitors.add(sessionId)
  
  // Update geographic data (skip unresolvable/test countries)
  const SKIP_GEO_COUNTRIES = ['Unknown', 'Testland', 'Localhost', '']
  if (!SKIP_GEO_COUNTRIES.includes(country)) {
    if (!analyticsData.geographicData[country]) {
      analyticsData.geographicData[country] = { views: 0, regions: {} }
    }
    analyticsData.geographicData[country].views++

    if (region && region !== 'Unknown') {
      if (!analyticsData.geographicData[country].regions[region]) {
        analyticsData.geographicData[country].regions[region] = { views: 0 }
      }
      analyticsData.geographicData[country].regions[region].views++
    }
  }
  
  persistAnalytics()
  res.json({ success: true })
})

// Track link click
app.post('/api/analytics/linkclick', (req, res) => {
  const { link, page, sessionId, country } = req.body
  
  const linkClick = {
    id: Date.now(),
    link,
    page,
    sessionId,
    country: country || 'Unknown',
    timestamp: new Date().toISOString()
  }
  
  analyticsData.linkClicks.push(linkClick)
  persistAnalytics()
  res.json({ success: true })
})

// Track time spent on a page
app.post('/api/analytics/time', (req, res) => {
  const { page, sessionId, duration } = req.body
  const seconds = Number(duration)

  if (!page || !sessionId || !Number.isFinite(seconds) || seconds <= 0) {
    return res.status(400).json({ error: 'page, sessionId and a positive duration are required' })
  }

  if (!Array.isArray(analyticsData.pageTimings)) {
    analyticsData.pageTimings = []
  }

  analyticsData.pageTimings.push({
    id: Date.now(),
    page,
    sessionId,
    duration: Math.min(Math.round(seconds), 3600), // cap at 1 hour
    timestamp: new Date().toISOString()
  })

  persistAnalytics()
  res.json({ success: true })
})

// Track user session
app.post('/api/analytics/session', (req, res) => {
  const { sessionId, country, region, continent, userAgent, utmSource, utmMedium, utmCampaign, utmTerm, utmContent, searchQuery, landingPage } = req.body
  
  const existingSession = analyticsData.userSessions.find(s => s.sessionId === sessionId)
  
  if (!existingSession) {
    analyticsData.userSessions.push({
      sessionId,
      country: country || 'Unknown',
      region: region || 'Unknown',
      continent: continent || 'Unknown',
      userAgent: userAgent || 'Unknown',
      utmSource: utmSource || '',
      utmMedium: utmMedium || '',
      utmCampaign: utmCampaign || '',
      utmTerm: utmTerm || '',
      utmContent: utmContent || '',
      searchQuery: searchQuery || '',
      landingPage: landingPage || '',
      firstVisit: new Date().toISOString(),
      lastVisit: new Date().toISOString(),
      pageViews: 1
    })
    analyticsData.totalVisitors++
  } else {
    const msSinceLastVisit = Date.now() - new Date(existingSession.lastVisit).getTime()
    existingSession.lastVisit = new Date().toISOString()
    // Don't count rapid repeat pings (StrictMode remounts) as extra page views
    if (msSinceLastVisit >= 2000) {
      existingSession.pageViews++
    }
  }
  
  persistAnalytics()
  res.json({ success: true })
})

// Track a search term (internal site search or utm_term/q URL param)
app.post('/api/analytics/searchterm', (req, res) => {
  const { term, sessionId, page, source } = req.body
  const cleaned = String(term || '').trim().toLowerCase().slice(0, 100)

  if (!cleaned || cleaned.length < 2 || !sessionId) {
    return res.status(400).json({ error: 'term and sessionId are required' })
  }

  analyticsData.searchTerms.push({
    id: Date.now(),
    term: cleaned,
    sessionId,
    page: page || '',
    source: source || 'site-search',
    timestamp: new Date().toISOString()
  })

  // Keep the array bounded
  if (analyticsData.searchTerms.length > 10000) {
    analyticsData.searchTerms = analyticsData.searchTerms.slice(-5000)
  }

  persistAnalytics()
  res.json({ success: true })
})

// Reset all analytics data
app.post('/api/analytics/reset', (req, res) => {
  analyticsData = {
    pageViews: [],
    linkClicks: [],
    pageTimings: [],
    geographicData: {},
    pagePopularity: {},
    userSessions: [],
    searchTerms: [],
    totalVisitors: 0,
    totalPageViews: 0
  }
  recentPageViews.clear()
  persistAnalytics()
  res.json({ success: true })
})

// Get analytics summary
app.get('/api/analytics/summary', (req, res) => {
  const linkClickCounts = analyticsData.linkClicks.reduce((acc, click) => {
    acc[click.link] = (acc[click.link] || 0) + 1
    return acc
  }, {})
  
  const topLinks = Object.entries(linkClickCounts)
    .map(([link, count]) => ({ link, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
  
  // Calculate traffic trends by date
  const pageViewsByDate = analyticsData.pageViews.reduce((acc, view) => {
    const date = new Date(view.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    acc[date] = (acc[date] || 0) + 1
    return acc
  }, {})
  
  const trafficTrends = Object.entries(pageViewsByDate)
    .map(([date, views]) => ({ date, views }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-30) // Last 30 days
  
  // Calculate device breakdown from user agent
  const deviceBreakdown = analyticsData.userSessions.reduce((acc, session) => {
    const ua = session.userAgent.toLowerCase()
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      acc.mobile = (acc.mobile || 0) + 1
    } else if (ua.includes('tablet') || ua.includes('ipad')) {
      acc.tablet = (acc.tablet || 0) + 1
    } else {
      acc.desktop = (acc.desktop || 0) + 1
    }
    return acc
  }, { desktop: 0, mobile: 0, tablet: 0 })
  
  // Calculate browser breakdown from user agent
  const browserBreakdown = analyticsData.userSessions.reduce((acc, session) => {
    const ua = session.userAgent.toLowerCase()
    if (ua.includes('chrome')) {
      acc.chrome = (acc.chrome || 0) + 1
    } else if (ua.includes('firefox')) {
      acc.firefox = (acc.firefox || 0) + 1
    } else if (ua.includes('safari')) {
      acc.safari = (acc.safari || 0) + 1
    } else if (ua.includes('edge')) {
      acc.edge = (acc.edge || 0) + 1
    } else {
      acc.other = (acc.other || 0) + 1
    }
    return acc
  }, { chrome: 0, firefox: 0, safari: 0, edge: 0, other: 0 })
  
  // Calculate referral sources (utm_source takes priority — social apps strip referrers)
  const referralSources = analyticsData.pageViews.reduce((acc, view) => {
    const referrer = String(view.referrer || '').toLowerCase()
    const utm = String(view.utmSource || '').toLowerCase()
    const source = classifyTrafficSource({ referrer, utmSource: utm })
    acc[source] = (acc[source] || 0) + 1
    return acc
  }, {})
  
  // Average time on page per page (seconds)
  const timingsByPage = {}
  ;(analyticsData.pageTimings || []).forEach((t) => {
    if (!timingsByPage[t.page]) timingsByPage[t.page] = { total: 0, count: 0 }
    timingsByPage[t.page].total += t.duration
    timingsByPage[t.page].count++
  })
  const avgTimeByPage = Object.fromEntries(
    Object.entries(timingsByPage).map(([page, data]) => [
      page,
      Math.round((data.total / data.count) * 10) / 10
    ])
  )

  // Bounce rate: sessions that viewed only one distinct page
  const totalSessions = analyticsData.userSessions.length
  const pagesBySession = {}
  ;(analyticsData.pageViews || []).forEach((v) => {
    if (!pagesBySession[v.sessionId]) pagesBySession[v.sessionId] = new Set()
    pagesBySession[v.sessionId].add(v.page)
  })
  const bouncedSessions = analyticsData.userSessions.filter(
    (s) => (pagesBySession[s.sessionId]?.size || 0) <= 1
  ).length
  const bounceRate = totalSessions > 0 ? Math.round((bouncedSessions / totalSessions) * 100) : 0

  const summary = {
    totalVisitors: analyticsData.totalVisitors,
    totalPageViews: analyticsData.totalPageViews,
    uniquePages: Object.keys(analyticsData.pagePopularity).length,
    totalLinkClicks: analyticsData.linkClicks.length,
    topPages: Object.entries(analyticsData.pagePopularity)
      .map(([page, data]) => {
        const uv = data?.uniqueVisitors
        const uniqueCount = uv instanceof Set ? uv.size : Array.isArray(uv) ? uv.length : 0
        return { page, views: data?.views || 0, uniqueVisitors: uniqueCount }
      })
      .sort((a, b) => b.views - a.views)
      .slice(0, 10),
    topCountries: Object.entries(analyticsData.geographicData)
      .map(([country, data]) => ({ country, views: data?.views || 0 }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10),
    topLinks,
    trafficTrends,
    deviceBreakdown,
    browserBreakdown,
    referralSources,
    geographicData: analyticsData.geographicData,
    avgTimeByPage,
    bounceRate,
    totalSessions
  }
  
  res.json(summary)
})

// Final 404 handler for anything not matched
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    res.status(404).json({ error: 'API endpoint not found' })
  } else {
    const distIndex = path.join(DIST_DIR, 'index.html')
    if (fs.existsSync(distIndex) && req.method === 'GET') {
      res.status(404).sendFile(distIndex)
    } else {
      res.status(404).json({
        error: 'Not found.',
        hint: fs.existsSync(DIST_DIR) ? '' : 'Run `npm run build` to generate the frontend first.'
      })
    }
  }
})

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
}

export default app
