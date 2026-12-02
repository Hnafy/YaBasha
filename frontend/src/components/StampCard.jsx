import { motion, useReducedMotion } from "framer-motion";
import { relativeDay } from "../lib/format.js";

export function FezIcon({ size = 26, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      role="img"
      aria-label="طربوش"
    >
      <path d="M8.2 5.5h7.6l2.4 11H5.8z" fill="currentColor" />
      <ellipse cx="12" cy="16.6" rx="6.4" ry="1.6" fill="currentColor" />
      <path
        d="M15.6 5.8c2.6.2 3.6 1.8 3.6 4.3"
        stroke="currentColor"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M18.3 10.8h1.8l-.3 3h-1.2z" fill="currentColor" />
    </svg>
  );
}

function GiftIcon({ size = 26 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
    </svg>
  );
}

function rotationFor(id = "") {
  const hash = Array.from(id).reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0,
  );
  return (hash % 17) - 8;
}

export function StampCard({
  stamps = [],
  campaign,
  rewardName = "كابتشينو",
  compact = false,
  className = "",
}) {
  const reduce = useReducedMotion();
  const required = campaign?.requiredStamps || 10;
  const cycleStamps = stamps
    .filter((stamp) => stamp.status === "active" || stamp.status === "pending")
    .sort((a, b) => {
      const byDay = a.day.localeCompare(b.day);
      if (byDay !== 0) return byDay;
      // Same day: keep the order stamps were added so the newest one gets the next number.
      return String(a.scanAt || "").localeCompare(String(b.scanAt || ""));
    });
  const activeCount = cycleStamps.filter(
    (stamp) => stamp.status === "active",
  ).length;
  const pendingCount = cycleStamps.filter(
    (stamp) => stamp.status === "pending",
  ).length;
  const remaining = Math.max(0, required - activeCount);
  const gridCols = required > 15 ? "grid-cols-5 sm:grid-cols-6" : "grid-cols-5";
  const slotSize = compact
    ? "size-9 sm:size-11"
    : required > 15
      ? "size-10 sm:size-12"
      : "size-10 sm:size-14";

  return (
    <div
      className={`primary-card relative overflow-hidden rounded-[28px] p-5 sm:p-6 ${className}`}
    >
      <span className="pointer-events-none absolute -start-8 -top-8 size-36 opacity-10">
        <LogoWatermark />
      </span>
      <span className="absolute start-14 top-5 hidden size-1.5 rounded-full bg-gold-hi sm:block" />
      <span className="absolute start-28 top-18 hidden size-1 rounded-full bg-gold sm:block" />
      <span className="absolute start-40 top-10 hidden size-1 rounded-full bg-gold-hi sm:block" />

      <div className="relative flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gold-400">اختامك الفعّالة</p>
          <p className="mt-1 text-sm font-semibold leading-6 text-cream-50 sm:text-base">
            {remaining > 0 ? (
              <>
                باقي <bdi className="num">{remaining}</bdi> اختم وتاخد{" "}
                {rewardName} ببلاش
              </>
            ) : (
              <>كملت الكارت! جايزتك جاهزة</>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-baseline gap-1" dir="ltr">
          <span className="foil-text font-display text-5xl font-extrabold leading-none sm:text-6xl">
            {activeCount}
          </span>
          <span className="font-display text-xl text-gold-hi/70">
            /{required}
          </span>
        </div>
      </div>

      <div
        className={`relative mt-5 grid gap-1.5 sm:gap-3 ${gridCols}`}
        aria-label={`${activeCount} من ${required} اختم`}
      >
        {Array.from({ length: required }, (_, index) => {
          const stamp = cycleStamps[index];
          const isGift = index === required - 1;
          if (!stamp) {
            return (
              <div
                key={`empty-${index}`}
                className="flex flex-col items-center gap-1"
              >
                <div
                  className={`${slotSize} grid place-items-center rounded-full border-2 border-dashed border-cream-border-300/70 text-cream-border-300/70`}
                  aria-label={`خانة فاضية ${index + 1}`}
                >
                  {isGift ? (
                    <span className="text-gold-400">
                      <GiftIcon size={18} />
                    </span>
                  ) : (
                    <span className="num text-xs sm:text-sm">{index + 1}</span>
                  )}
                </div>
              </div>
            );
          }
          const isPending = stamp.status === "pending";
          return (
            <div
              key={stamp.id}
              className="relative flex flex-col items-center gap-1"
            >
              <motion.div
                initial={
                  reduce
                    ? { opacity: 0 }
                    : {
                        scale: isPending ? 1.05 : 1.35,
                        opacity: 0,
                        y: -10,
                        rotate: 0,
                      }
                }
                animate={{
                  scale: 1,
                  opacity: isPending ? 0.55 : 1,
                  y: 0,
                  rotate: rotationFor(stamp.id),
                }}
                transition={
                  reduce
                    ? { duration: 0.15 }
                    : {
                        type: "spring",
                        stiffness: 700,
                        damping: 22,
                        delay: index * 0.1,
                      }
                }
                className={`${slotSize} grid place-items-center rounded-full border-2 ${isPending ? "stamp-seal-pending border-gold-400/35 text-burgundy-900/50 shadow-none" : "stamp-seal border-gold-500 text-burgundy-950 shadow-stamp"}`}
                aria-label={
                  isPending
                    ? `ختم ${index + 1} معلّق، يتفعّل ${relativeDay(stamp.day)}`
                    : `ختم ${index + 1} مفعّل`
                }
              >
                <FezIcon size={compact ? 18 : 22} />
              </motion.div>
              {isPending ? (
                <span className="whitespace-nowrap rounded-full bg-burgundy-950/45 px-2 py-0.5 text-[10px] font-semibold text-gold-hi/60">
                  {relativeDay(stamp.day)}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="relative mt-5 flex items-center gap-3 rounded-md border border-gold-400/25 bg-burgundy-950/55 px-4 py-3">
        <ClockDot />
        <p className="text-xs leading-5 text-cream-50/85">
          ختم واحد في اليوم.{" "}
          {pendingCount > 0
            ? `عندك ${pendingCount} مستني يتفعّل.`
            : "الختم الباهت بيتفعّل في يومه."}
        </p>
      </div>

      <div className="relative mt-4 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-burgundy-950/60">
          <motion.div
            initial={{ width: 0 }}
            animate={{
              width: `${Math.min(100, (activeCount / required) * 100)}%`,
            }}
            transition={{
              duration: 0.42,
              ease: [0.22, 1, 0.36, 1],
              delay: reduce ? 0 : cycleStamps.length * 0.1,
            }}
            className="h-full rounded-full bg-gradient-to-l from-gold-500 to-gold-hi"
          />
        </div>
        <span className="num text-xs font-bold text-gold-hi">
          {Math.round((activeCount / required) * 100)}%
        </span>
      </div>
    </div>
  );
}

function ClockDot() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="shrink-0 text-gold-400"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function LogoWatermark() {
  return (
    <img
      src="/logo.png"
      alt=""
      className="size-full object-contain"
      aria-hidden="true"
    />
  );
}
