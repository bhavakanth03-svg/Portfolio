"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useInView } from "motion/react";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Mail,
  Maximize2,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useExperience } from "@/components/PortfolioExperience";
import { portfolioSfx } from "@/lib/sfx";
import {
  submitContactInquiry,
  validateEmail,
  validateName,
  validatePhone,
} from "@/lib/supabase";

const CONTACT_EMAIL = "bhavakanth1047@gmail.com";
const CONTACT_PHONE_DISPLAY = "+91 6380650379";
const CONTACT_PHONE_RAW = "916380650379";
const WHATSAPP_URL = `https://wa.me/${CONTACT_PHONE_RAW}?text=${encodeURIComponent(
  "Hi Bhavan! I just explored your portfolio and would love to connect."
)}`;

interface StampCardData {
  id: "whatsapp" | "instagram-private";
  title: string;
  subtitle: string;
  image: string;
  alt: string;
  accent: string;
  glow: string;
  href?: string;
  actionLabel?: string;
}

const SOCIAL_STAMPS: StampCardData[] = [
  {
    id: "whatsapp",
    title: "WhatsApp",
    subtitle: "Scan or tap to chat",
    image: "/media/qr-whatsapp.jpg",
    alt: "WhatsApp QR stamp featuring Bhavan in a green shirt",
    accent: "#25d366",
    glow: "rgba(37, 211, 102, 0.28)",
    href: WHATSAPP_URL,
    actionLabel: "Open Chat",
  },
  {
    id: "instagram-private",
    title: "Private Instagram",
    subtitle: "Scan stamp to view",
    image: "/media/qr-instagram-private.jpg",
    alt: "Private Instagram QR stamp featuring Bhavan in a pink shirt",
    accent: "#ff2e55",
    glow: "rgba(255, 46, 85, 0.28)",
  },
];

function InstagramGlyph({
  className = "h-4 w-4",
  color,
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={color ? { color } : undefined}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const AMBIENT_SPARKS = [
  { left: "10%", top: "18%", size: 2.5, delay: "0s", color: "#25d366" },
  { left: "88%", top: "16%", size: 3, delay: "-1.1s", color: "#ff2e55" },
  { left: "18%", top: "80%", size: 2, delay: "-2.3s", color: "#59c2ff" },
  { left: "78%", top: "82%", size: 2.5, delay: "-0.6s", color: "#ff2e55" },
  { left: "52%", top: "12%", size: 2, delay: "-1.9s", color: "#ffffff" },
  { left: "92%", top: "54%", size: 2, delay: "-3.1s", color: "#25d366" },
] as const;

export function ContactSection() {
  const { toast, triggerParty } = useExperience();
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(gridRef, { amount: 0.12, once: true });

  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(null);
  const [activeStamp, setActiveStamp] = useState<StampCardData | null>(null);
  const [mounted, setMounted] = useState(false);
  const qrCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeStamp) {
      window.setTimeout(() => qrCloseRef.current?.focus(), 40);
    }
  }, [activeStamp]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [touched, setTouched] = useState<{
    name: boolean;
    email: boolean;
    phone: boolean;
  }>({ name: false, email: false, phone: false });
  const [submitting, setSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{
    message: string;
    tableMissing?: boolean;
  } | null>(null);

  const nameValidation = validateName(name);
  const emailValidation = validateEmail(email);
  const phoneValidation = validatePhone(phone);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!activeStamp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveStamp(null);
        portfolioSfx.playModal(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeStamp]);

  const handleCopy = async (value: string, field: "email" | "phone") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      portfolioSfx.playCopyTick();
      toast(
        field === "email" ? "Email copied to clipboard" : "Mobile copied to clipboard",
        "#25d366"
      );
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      portfolioSfx.playErrorBuzz();
    }
  };

  const handleStampTilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    const rx = -(ny - 0.5) * 10;
    const ry = (nx - 0.5) * 12;
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px)`;
  };

  const resetStampTilt = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform =
      "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)";
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorState(null);
    setTouched({ name: true, email: true, phone: true });

    const nameCheck = validateName(name);
    const emailCheck = validateEmail(email);
    const phoneCheck = validatePhone(phone);

    if (!nameCheck.valid || !emailCheck.valid || !phoneCheck.valid) {
      portfolioSfx.playErrorBuzz();
      toast("Please check highlighted fields", "#ff2e55");
      return;
    }

    setSubmitting(true);
    const result = await submitContactInquiry({
      name: nameCheck.normalized ?? name,
      email: emailCheck.normalized ?? email,
      phone: phoneCheck.normalized ?? phone,
    });
    setSubmitting(false);

    if (!result.ok) {
      portfolioSfx.playErrorBuzz();
      setErrorState({
        message: result.tableMissing
          ? "The contact table hasn't been created in Supabase yet."
          : result.error || "Could not send right now. Please try again.",
        tableMissing: result.tableMissing,
      });
      return;
    }

    portfolioSfx.playSuccessChime();
    triggerParty();
    toast("Details received! Talk soon", "#25d366");
    setSubmittedName(nameCheck.normalized ?? name.trim());
    setName("");
    setEmail("");
    setPhone("");
    setTouched({ name: false, email: false, phone: false });
  };

  const mailtoFallbackHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    `Know Me More — ${name.trim() || "Portfolio Visitor"}`
  )}&body=${encodeURIComponent(
    `Name: ${name.trim()}\nE-mail: ${email.trim()}\nMobile: ${phone.trim()}`
  )}`;

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative z-20 overflow-x-clip border-t border-white/[0.06] bg-[#06060b]/86 px-5 pt-16 pb-32 sm:px-8 sm:pt-20 sm:pb-36 lg:px-14"
    >
      {/* Drifting emerald / rose / sky atmospheric backdrop (fixed CSS classes!) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="aurora-orb-a absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full opacity-28 blur-[130px]"
          style={{
            background: "radial-gradient(circle, rgba(37,211,102,0.45) 0%, transparent 72%)",
          }}
        />
        <div
          className="aurora-orb-b absolute top-1/3 -right-24 h-[520px] w-[520px] rounded-full opacity-28 blur-[140px]"
          style={{
            background: "radial-gradient(circle, rgba(255,46,85,0.48) 0%, transparent 72%)",
          }}
        />
        <div
          className="aurora-orb-c absolute -bottom-24 left-1/3 h-[420px] w-[420px] rounded-full opacity-24 blur-[130px]"
          style={{
            background: "radial-gradient(circle, rgba(89,194,255,0.4) 0%, transparent 72%)",
          }}
        />

        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse at 50% 42%, black 20%, transparent 78%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 42%, black 20%, transparent 78%)",
          }}
        />

        {AMBIENT_SPARKS.map((s, i) => (
          <span
            key={i}
            className="sparkle-twinkle absolute rounded-full"
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              backgroundColor: s.color,
              boxShadow: `0 0 12px ${s.color}`,
              animationDelay: s.delay,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 font-mono text-[10px] tracking-[0.26em] text-white/70 uppercase backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#25d366] shadow-[0_0_10px_#25d366]" />
            04 &middot; Connect &amp; Collaborate
          </span>

          <h2 className="mt-5 font-serif text-[clamp(2.2rem,5vw,4.1rem)] leading-[1.06] font-light tracking-[-0.02em] text-white">
            Say hello, or{" "}
            <span
              className="liquid-name-sheen bg-clip-text font-normal italic text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(90deg, #25d366, #ffffff, #ff2e55, #59c2ff, #25d366)",
              }}
            >
              know me more
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/55 sm:text-[15px]">
            Scan either encoded QR stamp for my WhatsApp or private Instagram,
            reach me directly, or leave your details beside them.
          </p>
        </motion.div>

        <div
          ref={gridRef}
          className="mt-12 grid grid-cols-1 items-start gap-7 lg:mt-14 lg:grid-cols-12 lg:gap-8"
        >
          {/* LEFT: Direct Contact + 3D Tilt QR Stamps */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5 lg:col-span-6"
          >
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div
                onMouseEnter={() => portfolioSfx.playHover(720)}
                className="spotlight-card group relative overflow-hidden rounded-2xl border border-white/[0.11] bg-white/[0.03] p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-sky-300/40 hover:bg-white/[0.055]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-sky-300/90 uppercase">
                    <Mail className="h-3.5 w-3.5" />
                    E-mail
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(CONTACT_EMAIL, "email")}
                    aria-label="Copy email address"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-white/65 transition-colors hover:border-sky-300/50 hover:text-white"
                  >
                    {copiedField === "email" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="mt-3 block break-all font-mono text-[12px] font-medium text-white transition-colors group-hover:text-sky-200 sm:text-[12.5px]"
                >
                  {CONTACT_EMAIL}
                </a>
                <span className="mt-1.5 inline-flex items-center gap-1 font-mono text-[9.5px] tracking-[0.14em] text-white/40 uppercase">
                  {copiedField === "email" ? "Copied to clipboard" : "Tap to mail"}
                </span>
              </div>

              <div
                onMouseEnter={() => portfolioSfx.playHover(820)}
                className="spotlight-card group relative overflow-hidden rounded-2xl border border-white/[0.11] bg-white/[0.03] p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-400/40 hover:bg-white/[0.055]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-emerald-300/90 uppercase">
                    <Phone className="h-3.5 w-3.5" />
                    Mobile
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(CONTACT_PHONE_DISPLAY, "phone")}
                    aria-label="Copy mobile number"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-white/65 transition-colors hover:border-emerald-400/50 hover:text-white"
                  >
                    {copiedField === "phone" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <a
                  href={`tel:+${CONTACT_PHONE_RAW}`}
                  className="mt-3 block font-mono text-[13px] font-medium text-white transition-colors group-hover:text-emerald-200"
                >
                  {CONTACT_PHONE_DISPLAY}
                </a>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 font-mono text-[9.5px] tracking-[0.14em] text-emerald-300/75 uppercase transition-colors hover:text-emerald-200"
                >
                  {copiedField === "phone" ? "Copied to clipboard" : "WhatsApp direct"}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
              {SOCIAL_STAMPS.map((stamp, idx) => (
                <motion.div
                  key={stamp.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                  transition={{
                    duration: 0.6,
                    delay: 0.1 + idx * 0.09,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onPointerMove={handleStampTilt}
                  onPointerLeave={resetStampTilt}
                  onMouseEnter={() =>
                    portfolioSfx.playHover(stamp.id === "whatsapp" ? 660 : 900)
                  }
                  className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/[0.12] bg-white/[0.03] p-3 backdrop-blur-xl transition-[transform,border-color] duration-200 ease-out will-change-transform hover:border-white/30 sm:p-4"
                  style={{
                    boxShadow: "0 20px 50px -28px rgba(0,0,0,0.9)",
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background: `radial-gradient(circle at 50% 28%, ${stamp.glow}, transparent 72%)`,
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setActiveStamp(stamp);
                      portfolioSfx.playShutterSnap();
                      portfolioSfx.playModal(true);
                    }}
                    aria-label={`Enlarge ${stamp.title} QR stamp to scan`}
                    className="relative z-10 block aspect-square w-full overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.85)] transition-transform duration-300 group-hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    <img
                      src={stamp.image}
                      alt={stamp.alt}
                      className="h-full w-full rounded-xl object-cover"
                    />
                    <span className="pointer-events-none absolute right-2 bottom-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white opacity-80 backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:opacity-100 sm:h-7 sm:w-7">
                      <Maximize2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    </span>
                  </button>

                  <div className="relative z-10 mt-3 flex flex-1 flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        {stamp.id === "whatsapp" ? (
                          <MessageCircle
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: stamp.accent }}
                          />
                        ) : (
                          <InstagramGlyph className="h-3.5 w-3.5 shrink-0" color={stamp.accent} />
                        )}
                        <h3 className="truncate font-serif text-base font-normal text-white sm:text-lg">
                          {stamp.title}
                        </h3>
                      </div>
                      <p className="mt-0.5 font-mono text-[9.5px] tracking-[0.08em] text-white/45 uppercase sm:text-[10px]">
                        {stamp.subtitle}
                      </p>
                    </div>

                    {stamp.href ? (
                      <a
                        href={stamp.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-1.5 font-mono text-[10px] font-medium tracking-[0.12em] text-emerald-200 uppercase transition-all hover:border-emerald-300/60 hover:bg-emerald-500/22"
                      >
                        {stamp.actionLabel}
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStamp(stamp);
                          portfolioSfx.playShutterSnap();
                          portfolioSfx.playModal(true);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-rose-400/35 bg-rose-500/12 px-2.5 py-1.5 font-mono text-[10px] font-medium tracking-[0.12em] text-rose-200 uppercase transition-all hover:border-rose-300/60 hover:bg-rose-500/22"
                      >
                        Scan Stamp
                        <Maximize2 className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Subtle availability note balancing left column height */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.02] px-4 py-3 font-mono text-[10px] tracking-[0.14em] text-white/55 uppercase backdrop-blur-md">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#25d366] shadow-[0_0_10px_#25d366]" />
                Open for Collaborations
              </span>
              <span className="text-white/40">Reels &middot; Creative Web &middot; Motion</span>
            </div>
          </motion.div>

          {/* RIGHT: Supabase Contact Form */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl border border-white/[0.13] bg-white/[0.035] p-6 shadow-[0_32px_90px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-8 lg:col-span-6"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
              style={{
                background:
                  "linear-gradient(90deg, transparent, #25d366 22%, #ff2e55 52%, #59c2ff 82%, transparent)",
              }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(255,46,85,0.2)_0%,transparent_70%)] blur-2xl"
            />

            <div className="relative z-10">
              <div className="flex items-center gap-2">
                <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-[9px] tracking-[0.14em] text-rose-200/85 uppercase sm:gap-2 sm:text-[10px] sm:tracking-[0.22em]">
                  <Sparkles className="h-3 w-3 shrink-0 text-[#ff2e55] sm:h-3.5 sm:w-3.5" />
                  Direct Intro
                </span>
              </div>

              <h3 className="mt-4 font-serif text-3xl font-light text-white sm:text-[2.15rem]">
                Leave your{" "}
                <span className="font-normal italic text-rose-200">details</span>
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/55">
                Share your name, e-mail, and number — I&apos;ll receive it and
                reach back out personally.
              </p>

              <AnimatePresence mode="wait">
                {submittedName ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -12 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-8 flex flex-col items-center rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.07] px-6 py-10 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 320, damping: 20, delay: 0.08 }}
                      className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-300/50 bg-emerald-400/15 text-emerald-300 shadow-[0_0_32px_rgba(37,211,102,0.45)]"
                    >
                      <Check className="h-7 w-7" />
                    </motion.div>
                    <h4 className="mt-5 font-serif text-2xl font-normal text-white">
                      Thank you, {submittedName}
                    </h4>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/65">
                      Your details are safely sent. Looking forward to connecting
                      with you soon!
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedName(null);
                        portfolioSfx.playHover(760);
                      }}
                      className="mt-6 rounded-full border border-white/18 bg-white/[0.06] px-5 py-2 font-mono text-[10px] tracking-[0.2em] text-white/85 uppercase transition-colors hover:border-white/35 hover:bg-white/[0.12]"
                    >
                      Send Another Note
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit}
                    noValidate
                    className="mt-6 space-y-4"
                  >
                    <label className="block">
                      <span className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-white/60 uppercase">
                        <User className="h-3 w-3 text-rose-300/80" />
                        Name
                      </span>
                      <div className="relative">
                        <input
                          type="text"
                          name="name"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (e.target.value.length % 2 === 0) portfolioSfx.playKeyTick();
                          }}
                          onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                          onFocus={() => portfolioSfx.playHover(640)}
                          placeholder="Your full name"
                          aria-invalid={touched.name && !nameValidation.valid}
                          className={`w-full rounded-2xl border bg-[#0b0c14] px-4 py-3 pr-10 text-sm text-white placeholder-white/30 outline-none transition-colors duration-200 focus:bg-[#0f111c] ${
                            touched.name && !nameValidation.valid
                              ? "border-rose-400/70 focus:border-rose-400 focus:outline-2 focus:outline-rose-500/25"
                              : nameValidation.valid
                                ? "border-emerald-400/45 focus:border-emerald-400/75 focus:outline-2 focus:outline-emerald-400/20"
                                : "border-white/12 focus:border-[#ff2e55]/65 focus:outline-2 focus:outline-rose-500/20"
                          }`}
                        />
                        {nameValidation.valid && (
                          <Check className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-emerald-400" />
                        )}
                      </div>
                      {touched.name && !nameValidation.valid && (
                        <span className="mt-1.5 block text-[11px] text-rose-300">
                          {nameValidation.error}
                        </span>
                      )}
                    </label>

                    <label className="block">
                      <span className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-white/60 uppercase">
                        <Mail className="h-3 w-3 text-sky-300/80" />
                        E-mail
                      </span>
                      <div className="relative">
                        <input
                          type="email"
                          name="email"
                          required
                          autoComplete="email"
                          inputMode="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (e.target.value.length % 2 === 0) portfolioSfx.playKeyTick();
                          }}
                          onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                          onFocus={() => portfolioSfx.playHover(720)}
                          placeholder="you@gmail.com"
                          aria-invalid={touched.email && !emailValidation.valid}
                          className={`w-full rounded-2xl border bg-[#0b0c14] px-4 py-3 pr-10 text-sm text-white placeholder-white/30 outline-none transition-colors duration-200 focus:bg-[#0f111c] ${
                            touched.email && !emailValidation.valid
                              ? "border-rose-400/70 focus:border-rose-400 focus:outline-2 focus:outline-rose-500/25"
                              : emailValidation.valid
                                ? "border-emerald-400/45 focus:border-emerald-400/75 focus:outline-2 focus:outline-emerald-400/20"
                                : "border-white/12 focus:border-sky-400/65 focus:outline-2 focus:outline-sky-400/20"
                          }`}
                        />
                        {emailValidation.valid && (
                          <Check className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-emerald-400" />
                        )}
                      </div>
                      {touched.email && !emailValidation.valid && (
                        <span className="mt-1.5 block text-[11px] text-rose-300">
                          {emailValidation.error}
                        </span>
                      )}
                    </label>

                    <label className="block">
                      <span className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-white/60 uppercase">
                        <Phone className="h-3 w-3 text-emerald-300/80" />
                        Mobile Number
                      </span>
                      <div className="relative">
                        <input
                          type="tel"
                          name="phone"
                          required
                          autoComplete="tel"
                          inputMode="tel"
                          maxLength={18}
                          value={phone}
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(/[^\d+\s()-]/g, "");
                            setPhone(cleaned);
                            portfolioSfx.playKeyTick();
                          }}
                          onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                          onFocus={() => portfolioSfx.playHover(800)}
                          placeholder="+91 98765 43210"
                          aria-invalid={touched.phone && !phoneValidation.valid}
                          className={`w-full rounded-2xl border bg-[#0b0c14] px-4 py-3 pr-10 text-sm text-white placeholder-white/30 outline-none transition-colors duration-200 focus:bg-[#0f111c] ${
                            touched.phone && !phoneValidation.valid
                              ? "border-rose-400/70 focus:border-rose-400 focus:outline-2 focus:outline-rose-500/25"
                              : phoneValidation.valid
                                ? "border-emerald-400/45 focus:border-emerald-400/75 focus:outline-2 focus:outline-emerald-400/20"
                                : "border-white/12 focus:border-emerald-400/65 focus:outline-2 focus:outline-emerald-400/20"
                          }`}
                        />
                        {phoneValidation.valid && (
                          <Check className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-emerald-400" />
                        )}
                      </div>
                      {touched.phone && !phoneValidation.valid && (
                        <span className="mt-1.5 block text-[11px] text-rose-300">
                          {phoneValidation.error}
                        </span>
                      )}
                    </label>

                    {errorState && (
                      <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-100">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                          <div className="space-y-1.5">
                            <p>{errorState.message}</p>
                            {errorState.tableMissing && (
                              <p className="text-[11px] text-rose-200/80">
                                Run{" "}
                                <code className="rounded bg-black/40 px-1 py-0.5 font-mono">
                                  supabase/schema.sql
                                </code>{" "}
                                in your Supabase SQL Editor once to enable saving.
                              </p>
                            )}
                            <a
                              href={mailtoFallbackHref}
                              className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.14em] text-white uppercase underline decoration-rose-300/70 underline-offset-4 hover:text-rose-200"
                            >
                              Send via Mail App
                              <ArrowUpRight className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      onMouseEnter={() => portfolioSfx.playHover(920)}
                      className="group/btn relative mt-2 inline-flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl border border-white/20 px-6 py-3.5 font-mono text-[11px] font-semibold tracking-[0.22em] text-white uppercase shadow-[0_18px_42px_-16px_rgba(255,46,85,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-70"
                      style={{
                        background:
                          "linear-gradient(120deg, #ff2e55 0%, #c0266d 45%, #2563eb 100%)",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover/btn:translate-x-full"
                      />
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                          Know Me More
                        </>
                      )}
                    </button>

                    <p className="pt-1 text-center font-mono text-[9.5px] tracking-[0.12em] text-white/38 uppercase">
                      Replies directly from {CONTACT_EMAIL}
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        <div className="mt-14 flex items-center justify-center gap-2 text-center font-mono text-[9px] tracking-[0.16em] text-white/40 uppercase sm:gap-3 sm:text-[10px] sm:tracking-[0.26em]">
          <Sparkles className="h-3 w-3 shrink-0 text-emerald-300/70" />
          <span className="whitespace-nowrap">
            Bhavakanth as Bhavan &middot; Always Building
          </span>
          <Sparkles className="h-3 w-3 shrink-0 text-rose-300/70" />
        </div>
      </div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {activeStamp && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={`${activeStamp.title} QR code`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                onClick={() => {
                  setActiveStamp(null);
                  portfolioSfx.playModal(false);
                }}
                className="fixed inset-0 z-[120] flex items-center justify-center bg-black/82 p-5 backdrop-blur-md"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 14 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.92, opacity: 0, y: 10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-sm rounded-3xl border border-white/15 bg-[#0c0d16] p-5 text-center shadow-[0_40px_120px_rgba(0,0,0,0.95)]"
                >
                  <button
                    ref={qrCloseRef}
                    type="button"
                    onClick={() => {
                      setActiveStamp(null);
                      portfolioSfx.playModal(false);
                    }}
                    aria-label="Close QR preview"
                    className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/75 transition-colors hover:border-white/40 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <span
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.22em] uppercase"
                    style={{ color: activeStamp.accent }}
                  >
                    {activeStamp.id === "whatsapp" ? (
                      <MessageCircle className="h-3.5 w-3.5" />
                    ) : (
                      <InstagramGlyph className="h-3.5 w-3.5" />
                    )}
                    {activeStamp.title}
                  </span>

                  <div className="mx-auto mt-4 aspect-square w-full max-w-[290px] overflow-hidden rounded-2xl bg-white p-2.5 shadow-2xl">
                    <img
                      src={activeStamp.image}
                      alt={activeStamp.alt}
                      className="h-full w-full rounded-xl object-cover"
                    />
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-white/60">
                    Point your phone camera at this stamp to open{" "}
                    <span className="text-white">{activeStamp.title}</span>.
                  </p>

                  {activeStamp.href && (
                    <a
                      href={activeStamp.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 font-mono text-[10.5px] font-medium tracking-[0.16em] text-emerald-200 uppercase transition-colors hover:bg-emerald-500/25"
                    >
                      Open WhatsApp Directly
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
