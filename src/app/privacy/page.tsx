"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type LegalPanel = { id: string; title: string; body: string };

const FALLBACK_LAST_UPDATED = "December 21, 2026";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function parsePanels(raw: string, prefix: string): LegalPanel[] | null {
  try {
    const maybeJson = JSON.parse(raw);
    if (!Array.isArray(maybeJson)) return null;

    const parsed = maybeJson
      .map((item: any, index: number) => {
        if (!item) return null;
        const title =
          typeof item.title === "string" && item.title.trim()
            ? item.title
            : `Panel ${index + 1}`;
        const body = typeof item.body === "string" ? item.body : "";
        const id =
          typeof item.id === "string" && item.id.trim()
            ? item.id
            : `${prefix}-${index + 1}`;
        if (!body.trim()) return null;
        return { id, title, body };
      })
      .filter((panel): panel is LegalPanel => panel !== null);

    return parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default function PrivacyPage() {
  const [customContent, setCustomContent] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [panels, setPanels] = useState<LegalPanel[] | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch("/api/legal?page=privacy");
        if (!res.ok) return;
        const data = await res.json();
        if (data?.content && typeof data.content === "string") {
          if (cancelled) return;
          const raw = data.content as string;
          setCustomContent(raw);
          setUpdatedAt(typeof data.updatedAt === "string" ? data.updatedAt : null);
          setPanels(parsePanels(raw, "privacy"));
        }
      } catch (e) {
        console.error("Failed to load privacy content", e);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <div className="max-w-5xl mx-auto px-6 py-12 md:py-16">
        <header className="mb-6 md:mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-ipl-gold/80 uppercase mb-2">
              Legal &amp; Info
            </p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-gray-500">
              Last updated:{" "}
              {updatedAt ? formatDate(updatedAt) : FALLBACK_LAST_UPDATED}
            </p>
            <p className="mt-3 text-sm md:text-base text-gray-400 max-w-2xl">
              This page explains what information is collected when you use SportsUP99
              (IPL &amp; WPL 2027), how it is stored in Cloudflare D1/KV, and how you can
              request deletion of your account data.
            </p>
          </div>
          <Link
            href="/"
            className="hidden md:inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-gray-200 hover:bg-white/10 transition-colors"
          >
            <span>Back to Home</span>
          </Link>
        </header>

        {/* Legal navigation pills */}
        <nav className="mb-10 flex flex-wrap gap-3 text-xs md:text-sm">
          <Link
            href="/legal"
            className="px-4 py-2 rounded-full border border-white/15 bg-white/5 text-gray-200 hover:bg-white/10 transition-colors"
          >
            Legal Information
          </Link>
          <Link
            href="/privacy"
            className="px-4 py-2 rounded-full border border-ipl-gold/70 bg-ipl-gold/10 text-ipl-gold font-semibold tracking-wide shadow-sm shadow-yellow-900/40"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="px-4 py-2 rounded-full border border-white/15 bg-white/5 text-gray-200 hover:bg-white/10 transition-colors"
          >
            Terms of Service
          </Link>
          <Link
            href="/rules"
            className="px-4 py-2 rounded-full border border-white/15 bg-white/5 text-gray-200 hover:bg-white/10 transition-colors"
          >
            IPL &amp; WPL Rules
          </Link>
        </nav>

        {panels && panels.length > 0 ? (
          <section className="space-y-6 mb-10">
            {panels.map((panel) => (
              <div
                key={panel.id}
                className="rounded-2xl border border-white/10 bg-slate-900/60 p-6"
              >
                <h2 className="text-lg font-semibold mb-3">{panel.title}</h2>
                <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                  {panel.body}
                </div>
              </div>
            ))}
          </section>
        ) : customContent ? (
          <section className="space-y-6 mb-10">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
              <h2 className="text-lg font-semibold mb-3">Privacy Policy</h2>
              <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                {customContent}
              </div>
            </div>
          </section>
        ) : (
          <section className="space-y-6 mb-10">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
              <h2 className="text-lg font-semibold mb-3">1. Summary</h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                SportsUP99 is a fan-made IPL &amp; WPL 2027 experience platform. We
                collect and process only the minimum information needed to run accounts,
                predictions, notifications, and security. We do not sell personal data or
                run third-party ad trackers.
              </p>
              <ul className="mt-4 list-disc list-inside text-sm text-gray-300 space-y-1">
                <li>
                  Sign-in uses Google OAuth — we do not collect or store passwords.
                </li>
                <li>
                  Account profiles and sessions are stored in Cloudflare D1 (SQLite) and KV.
                </li>
                <li>
                  We use cookies/localStorage for sign-in sessions, league preference, and
                  terms acceptance.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-lg font-semibold mb-2">2. Information we collect</h2>
              <p className="text-sm text-gray-300">
                Depending on how you use SportsUP18, we may process:
              </p>
              <ul className="list-disc list-inside text-sm text-gray-300 space-y-1">
                <li>
                  <span className="font-medium">Google OAuth account data</span> – email
                  address, display name, profile picture URL, and Google account ID when you
                  choose to sign in with Google. We never receive or store your Google
                  password.
                </li>
                <li>
                  <span className="font-medium">Preferences</span> – league selection,
                  notification settings, and other in-app preferences you choose.
                </li>
                <li>
                  <span className="font-medium">User content</span> – chat messages and
                  related metadata (timestamps, match ID, moderation flags).
                </li>
                <li>
                  <span className="font-medium">Device &amp; log data</span> – IP address
                  (typically via hosting/CDN logs), browser type, and timestamps of
                  requests or sign-ins.
                </li>
                <li>
                  <span className="font-medium">Email data</span> – if you opt in to match
                  reminders/notifications, we process your email address and delivery
                  events (e.g., sent timestamps).
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-lg font-semibold mb-2">3. How we use information</h2>
              <p className="text-sm text-gray-300">We use information to:</p>
              <ul className="list-disc list-inside text-sm text-gray-300 space-y-1">
                <li>Provide the service (accounts, live scores, chat, and features).</li>
                <li>Authenticate users, prevent abuse, and keep the service secure.</li>
                <li>Moderate content and enforce our Terms of Service.</li>
                <li>Send notifications you enable (e.g., match reminders).</li>
                <li>Debug, improve, and measure performance and reliability.</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-lg font-semibold mb-2">4. How we share information</h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                We may share information with:
              </p>
              <ul className="list-disc list-inside text-sm text-gray-300 space-y-1">
                <li>
                  <span className="font-medium">Service providers</span> – Cloudflare
                  (Pages, D1 database, KV storage, and Edge Cache) for hosting and data
                  storage, Google OAuth for sign-in, and email delivery providers (if match
                  reminders are enabled).
                </li>
                <li>
                  <span className="font-medium">Security providers</span> – anti-abuse
                  services such as Cloudflare Turnstile (if enabled).
                </li>
                <li>
                  <span className="font-medium">Legal &amp; safety</span> – when required
                  by law, to protect users, or to protect the integrity of the service.
                </li>
              </ul>
              <p className="text-sm text-gray-400 leading-relaxed">
                We do not share personal information for third-party advertising.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-lg font-semibold mb-2">5. Cookies &amp; local storage</h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                SportsUP99 uses session tokens and browser localStorage to keep you signed
                in and remember preferences (such as league selection and terms version
                acceptance). You can clear these at any time by signing out or clearing your
                browser storage.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-lg font-semibold mb-2">6. Data retention</h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                We retain data for as long as needed to operate the service, then delete
                or aggregate it. Typical retention periods include:
              </p>
              <ul className="list-disc list-inside text-sm text-gray-300 space-y-1">
                <li>
                  <span className="font-medium">Accounts</span> – stored while the account
                  is active (and may expire after extended inactivity).
                </li>
                <li>
                  <span className="font-medium">Auth tokens</span> – typically up to 30 days.
                </li>
                <li>
                  <span className="font-medium">Chat messages</span> – typically up to 7 days
                  (and capped per match).
                </li>
                <li>
                  <span className="font-medium">Email logs/unsubscribe tokens</span> – typically
                  up to 30 days.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-lg font-semibold mb-2">7. Your choices &amp; data deletion (DPDP / GDPR)</h2>
              <ul className="list-disc list-inside text-sm text-gray-300 space-y-1">
                <li>
                  <span className="font-medium">Email notifications</span> – you can opt in or
                  out via settings or by contacting us.
                </li>
                <li>
                  <span className="font-medium">Account &amp; data deletion</span> – email{" "}
                  <a
                    href="mailto:sportsup99.info@gmail.com"
                    className="text-ipl-gold hover:text-ipl-gold/80 underline underline-offset-4"
                  >
                    sportsup99.info@gmail.com
                  </a>{" "}
                  from your registered address to request access to or permanent deletion of
                  your D1 account and session records. You can also revoke SportsUP99 access
                  anytime from your Google Account permissions.
                </li>
                <li>
                  <span className="font-medium">Browser controls</span> – you can clear cookies
                  and localStorage at any time.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-lg font-semibold mb-2">8. Security</h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                We protect data using HTTPS/TLS encryption in transit, Google OAuth
                authentication, and access-controlled Cloudflare D1/KV storage. No method of
                transmission or storage is 100% secure, so we cannot guarantee absolute
                security.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-3">
              <h2 className="text-lg font-semibold mb-2">9. Contact</h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                If you have any questions about this Privacy Policy or want to exercise a
                data-related right, please contact us by email:
              </p>
              <p className="text-sm text-gray-200">
                Email:{" "}
                <a
                  href="mailto:sportsup99.info@gmail.com"
                  className="text-ipl-gold hover:text-ipl-gold/80 underline underline-offset-4 font-semibold"
                >
                  sportsup99.info@gmail.com
                </a>
              </p>
            </div>
          </section>
        )}

        {/* Contact highlight */}
        <section className="mt-4 mb-8">
          <div className="rounded-2xl border border-ipl-gold/40 bg-gradient-to-r from-ipl-gold/10 via-amber-500/10 to-sky-500/10 px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg shadow-black/40">
            <div>
              <p className="text-xs font-semibold tracking-[0.25em] uppercase text-ipl-gold/80 mb-1">
                Privacy &amp; data questions
              </p>
              <p className="text-sm md:text-base text-gray-200 max-w-xl">
                Need to request data removal or ask how information is used on SportsUP99?
                Send us a short email and we will review your request as quickly as
                possible.
              </p>
            </div>
            <a
              href="mailto:sportsup99.info@gmail.com"
              className="inline-flex items-center gap-2 rounded-full bg-ipl-gold text-slate-900 px-4 py-2 text-xs md:text-sm font-semibold shadow-md shadow-yellow-900/40 hover:bg-yellow-300 transition-colors"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/10">
                @
              </span>
              <span className="whitespace-nowrap">sportsup99.info@gmail.com</span>
            </a>
          </div>
        </section>

        <footer className="border-t border-white/10 pt-6 mt-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-gray-500">
          <p>&copy; {new Date().getFullYear()} SportsUP99 IPL &amp; WPL 2027 Experience Platform.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/legal" className="hover:text-ipl-gold transition-colors">
              Legal
            </Link>
            <Link href="/terms" className="hover:text-ipl-gold transition-colors">
              Terms of Service
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
