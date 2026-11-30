import type { Metadata } from "next";
import { headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { CookieConsentBanner } from "@/components/analytics/CookieConsentBanner";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { AnimatedGridPattern } from "@/components/magicui/animated-grid-pattern";
import { AuthProvider } from "@/contexts/AuthContext";
import { BASE_URL } from "@/lib/constants";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Common");
  const title = t("appName");
  const description = t("description");

  return {
    // Built from the request instead of NEXT_PUBLIC_BASE_URL, which the
    // production image sets to the container's localhost; og:image must be
    // an absolute URL that crawlers can reach
    metadataBase: await getRequestOrigin(),
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: title,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function getRequestOrigin(): Promise<URL> {
  const headerList = await headers();
  // Proxies may append values ("https,http"); the first one is the client-facing hop
  const firstValue = (name: string) =>
    headerList.get(name)?.split(",")[0]?.trim() || undefined;

  const host = firstValue("x-forwarded-host") ?? firstValue("host");
  // Cloud Run terminates TLS in front of the container and reports the
  // original scheme only through x-forwarded-proto
  const protocol =
    firstValue("x-forwarded-proto") === "http" ? "http" : "https";
  if (!host) return new URL(BASE_URL);

  // This runs for every page in the root layout, so a malformed header must
  // degrade the preview URL instead of failing the whole page with a 500
  try {
    return new URL(`${protocol}://${host}`);
  } catch {
    return new URL(BASE_URL);
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html lang={locale}>
      <body className={"antialiased"}>
        <GoogleAnalytics />
        <NextIntlClientProvider locale={locale}>
          <AuthProvider>
            <div className="-z-10 fixed inset-0">
              <AnimatedGridPattern
                className="[mask-image:radial-gradient(500px_circle_at_center,transparent,white)]"
                width={64}
                height={64}
                numSquares={10}
                maxOpacity={0.2}
                duration={5}
                repeatDelay={1}
              />
            </div>
            <Header />
            <main className="relative mx-auto max-w-2xl px-4 pb-24">
              {children}
            </main>
            <Footer />
            <CookieConsentBanner />
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
