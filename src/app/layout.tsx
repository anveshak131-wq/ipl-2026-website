import type { Metadata } from "next";
import "./globals.css";
import TermsGuard from "@/components/TermsGuard";
import { LeagueProvider } from "@/contexts/LeagueContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { BookmarkProvider } from "@/contexts/BookmarkContext";
import { AdminLayoutWrapper } from "@/components/admin/AdminLayoutWrapper";
import MatchNotificationManager from "@/components/notifications/MatchNotificationManager";
import PageViewTracker from "@/components/analytics/PageViewTracker";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "CricDeck18 - IPL 2027 Live Scores, Fixtures & Stats",
  description: "CricDeck18 brings IPL and WPL 2027 live scores, fixtures, points tables, squads, player stats, Orange Cap, Purple Cap, match reports, and cricket news into one match centre.",
  keywords: "CricDeck18, IPL 2027, WPL 2027, cricket live scores, fixtures, points table, Orange Cap, Purple Cap, Indian Premier League, Women's Premier League, teams, players, scorecards",
  authors: [{ name: "CricDeck18" }],
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  openGraph: {
    title: "CricDeck18 - IPL 2027 Match Centre",
    description: "Live scores, fixtures, points tables, squads, player stats, match reports, and cricket news for IPL and WPL 2027.",
    type: "website",
    locale: "en_US",
    images: ["/favicon.svg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ThemeProvider>
          <BookmarkProvider>
            <LeagueProvider>
              <AdminLayoutWrapper>
                <Suspense fallback={null}>
                  <PageViewTracker />
                </Suspense>
                <MatchNotificationManager />
                {children}
              </AdminLayoutWrapper>
            </LeagueProvider>
          </BookmarkProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
