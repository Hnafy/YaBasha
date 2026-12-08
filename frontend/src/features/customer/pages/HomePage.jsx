import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import jsQR from 'jsqr'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowSquareOut,
  Camera,
  Check,
  Clipboard,
  Clock,
  Coffee,
  DeviceMobile,
  Gift,
  Key,
  LockKey,
  Phone,
  QrCode,
  ShieldCheck,
  SignIn,
  Warning,
  WifiSlash,
  X,
} from '@phosphor-icons/react'
import { QRCodeSVG } from 'qrcode.react'
import { Button, BottomSheet, Card, EmptyState, Field, Input, Notice, ProgressBar, StatusPill, Toast } from '../../../components/ui.jsx'
import { CustomerShell } from '../../../components/Layouts.jsx'
import { Logo } from '../../../components/Logo.jsx'
import { StampCard, FezIcon } from '../../../components/StampCard.jsx'
import { RewardTicket } from '../../../components/RewardTicket.jsx'
import { useStore } from '../../../lib/store.jsx'
import { formatClock, formatDate, formatRecoveryCode, maskCode, relativeDay } from '../../../lib/format.js'
export function HomePage() {
  const reduce = useReducedMotion()
  const store = useStore()

  useEffect(() => {
    store.loadCard()
  }, [store.loadCard])

  const rewardName = useMemo(
    () =>
      store.activeCampaign?.rewardName ||
      store.products.find((product) => product.id === store.activeCampaign?.rewardProductId)?.name,
    [store.products, store.activeCampaign],
  )
  const cardLoading = Boolean(store.loadingMap?.card && !store.loadedMap?.card)
  const activeRewardsCount = store.card.rewards.filter((reward) => reward.status === 'active').length

  return (
    <div className="relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(68%_55%_at_50%_0%,rgba(214,170,89,0.18)_0%,rgba(101,30,43,0.05)_52%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="lattice pointer-events-none absolute inset-x-0 top-0 -z-10 h-[540px] opacity-45 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_75%)]"
      />

      <div className="mx-auto min-h-dvh max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="group flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-xl bg-burgundy-950 shadow-md ring-1 ring-gold-400/35 transition group-hover:ring-gold-400/70">
              <Logo className="size-9" />
            </div>
            <div>
              <span className="block font-display text-2xl font-extrabold leading-none text-burgundy-500 sm:text-3xl">يا باشا</span>
              <span className="mt-1 hidden text-[11px] font-semibold text-brown-500 sm:block">كارت الولاء الرقمي</span>
            </div>
          </Link>
          <div className="hidden items-center gap-2 sm:flex">
            <Link to="/admin/login" className="rounded-full border border-cream-border-300 bg-paper/90 px-5 py-2 text-sm font-semibold text-brown-700 shadow-sm transition hover:border-gold-400 hover:bg-gold-50 hover:text-burgundy-600">دخول الأدمن</Link>
            <Link to="/staff/login" className="rounded-full border border-cream-border-300 bg-paper/90 px-5 py-2 text-sm font-semibold text-brown-700 shadow-sm transition hover:border-gold-400 hover:bg-gold-50 hover:text-burgundy-600">دخول الفريق</Link>
          </div>
        </header>

        <section className="mt-10 grid items-center gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/45 bg-gold-50/90 px-4 py-1.5 text-sm font-semibold text-gold-700 shadow-sm">
              <span className="size-2 rounded-full bg-burgundy-500" />
              <Gift size={17} weight="fill" className="text-burgundy-500" />
              نظام ولاء بلا تسجيل
            </span>

            <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.2] text-brown-900 sm:text-6xl lg:text-[4.25rem]">
              نورتنا{' '}
              <span className="relative inline-block text-burgundy-500">
                يا باشا
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 16"
                  fill="none"
                  className="pointer-events-none absolute -bottom-2 start-0 h-3.5 w-full text-gold-400"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M4 11.5C58 3.5 148 2.5 216 10.5"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-9 text-brown-700">
              امسح الـ QR اللي على كوبك، اجمع الأختام، وخد جايزتك من الكاشير. من غير حساب ومن غير بيانات شخصية.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                as={Link}
                to="/card"
                size="xl"
                iconLeft={ArrowSquareOut}
                className="shadow-[0_12px_26px_-10px_rgba(101,30,43,0.55)]"
              >
                شوف كارتي
              </Button>
              <Button
                type="button"
                size="xl"
                variant="secondary"
                iconLeft={QrCode}
                onClick={() => window.dispatchEvent(new CustomEvent('yabasha:open-scan-camera'))}
              >
                جرّب مسح QR
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap gap-2.5 text-xs font-semibold text-brown-700">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-border-200 bg-paper/90 px-3.5 py-2 shadow-sm">
                <Clock size={15} weight="fill" className="text-gold-700" />
                ختم واحد يوميًا
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-border-200 bg-paper/90 px-3.5 py-2 shadow-sm">
                <Gift size={15} weight="fill" className="text-burgundy-500" />
                الجايزة صالحة 7 أيام
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-border-200 bg-paper/90 px-3.5 py-2 shadow-sm">
                <DeviceMobile size={15} weight="fill" className="text-gold-700" />
                الكارت محفوظ على موبايلك
              </span>
            </div>

            <div className="mt-8 grid max-w-xl grid-cols-3 gap-2 rounded-2xl border border-cream-border-200 bg-paper/75 p-3 shadow-sm backdrop-blur-xs sm:gap-3 sm:p-4">
              {[
                { step: '1', label: 'امسح الكود', sub: 'من على الكوباية' },
                { step: '2', label: 'اجمع الأختام', sub: 'ختم كل يوم' },
                { step: '3', label: 'استلم هديتك', sub: 'مباشرة من الكاشير' },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-2 rounded-xl px-1.5 py-1 sm:gap-2.5">
                  <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-burgundy-50 text-xs font-extrabold text-burgundy-500 ring-1 ring-burgundy-500/15 sm:size-7">
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-xs font-bold text-brown-900 sm:text-sm">{item.label}</p>
                    <p className="mt-0.5 hidden text-[11px] text-brown-500 sm:block">{item.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-[440px] space-y-4 lg:col-span-5"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 -z-10 rounded-[36px] bg-[radial-gradient(circle_at_50%_35%,rgba(214,170,89,0.28),rgba(101,30,43,0.12)_55%,transparent_78%)] blur-xl"
            />

            {cardLoading ? (
              <div
                aria-label="جاري تحميل كارتك"
                className="primary-card relative overflow-hidden rounded-[28px] p-5 sm:p-6"
              >
                <div className="flex items-end justify-between gap-3">
                  <div className="space-y-2">
                    <div className="h-3 w-20 animate-pulse rounded-full bg-gold-400/30" />
                    <div className="h-4 w-44 animate-pulse rounded-full bg-cream-50/20" />
                  </div>
                  <div className="h-10 w-16 animate-pulse rounded-lg bg-gold-400/25" />
                </div>
                <div className="mt-5 grid grid-cols-5 gap-1.5 sm:gap-3">
                  {Array.from({ length: 10 }, (_, index) => (
                    <div
                      key={index}
                      className="mx-auto size-9 animate-pulse rounded-full border-2 border-gold-400/25 bg-burgundy-950/35 sm:size-11"
                    />
                  ))}
                </div>
                <div className="mt-5 h-10 animate-pulse rounded-md bg-burgundy-950/55" />
                <div className="mt-4 h-2 animate-pulse rounded-full bg-burgundy-950/60" />
              </div>
            ) : (
              <StampCard
                stamps={store.card.stamps}
                campaign={store.activeCampaign}
                rewardName={rewardName}
                compact
              />
            )}

            {activeRewardsCount > 0 ? (
              <Link
                to="/card"
                className="flex items-center justify-between gap-2 rounded-2xl border border-gold-400/60 bg-gold-50 px-4 py-2.5 text-sm font-bold text-gold-700 shadow-sm transition hover:bg-gold-100"
              >
                <span className="inline-flex items-center gap-2">
                  <Gift size={18} weight="fill" className="text-burgundy-500" />
                  عندك <bdi className="num">{activeRewardsCount}</bdi> جايزة جاهزة للاستلام!
                </span>
                <span className="text-xs text-burgundy-500">عرض ←</span>
              </Link>
            ) : null}

            <DemoScan />
          </motion.div>
        </section>
      </div>
    </div>
  )
}
