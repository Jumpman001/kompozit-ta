import type { Metadata } from "next";
import { CookieConsent } from "@/components/cookie-consent";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Unbounded, Manrope, JetBrains_Mono } from "next/font/google";
import { routing, type Locale } from "@/i18n/routing";
import { HREFLANG, OG_LOCALE, SITE_URL, localeUrl } from "@/lib/seo";
import "../globals.css";

// "cyrillic" не включает таджикские буквы ғ, қ, ӯ, ҳ, ҷ — браузер брал их
// из системного шрифта, отсюда разнобой начертания. Нужен "cyrillic-ext".
const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  // 800 добавлен: на таджикской версии Manrope подменяет собой жирные
  // заголовки (см. globals.css), а без веса 800 браузер брал вместо
  // него случайный системный шрифт — тот самый "не жирный" на скрине.
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["400", "500", "600"],
  display: "swap",
});

// Данные о компании для Google (schema.org Organization). Только проверенные
// факты: адрес, телефоны и дата открытия завода — из презентации компании.
async function organizationJsonLd(locale: string) {
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: t("siteName"),
    legalName: t("orgLegalName"),
    url: localeUrl(locale, ""),
    logo: `${SITE_URL}/logo-ru.png`,
    image: `${SITE_URL}/opengraph-image.jpg`,
    description: t("description"),
    email: "info@composite.tj",
    telephone: ["+992 44 610 11 99", "+992 900 84 11 77"],
    foundingDate: "2021-08-28",
    address: {
      "@type": "PostalAddress",
      streetAddress: t("orgStreet"),
      addressLocality: t("orgCity"),
      addressCountry: "TJ",
    },
    areaServed: "TJ",
    inLanguage: HREFLANG[locale as Locale] ?? "ru",
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t("title"),
      template: `%s · ${t("siteName")}`,
    },
    description: t("description"),
    keywords: t("keywords")
      .split(",")
      .map((k) => k.trim()),
    openGraph: {
      title: t("ogTitle"),
      description: t("ogDescription"),
      type: "website",
      locale: OG_LOCALE[locale as Locale] ?? "ru_RU",
      siteName: t("siteName"),
      images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: t("ogImageAlt") }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("ogTitle"),
      description: t("ogDescription"),
      images: ["/opengraph-image.jpg"],
    },
    robots: { index: true, follow: true },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Разрешает статический рендер (SSG) страниц под этот язык.
  setRequestLocale(locale);

  // "<" экранируется, чтобы текст из переводов не мог закрыть тег <script>.
  const jsonLd = JSON.stringify(await organizationJsonLd(locale)).replace(/</g, "\\u003c");

  return (
    <html
      lang={locale}
      data-locale={locale}
      className={`${unbounded.variable} ${manrope.variable} ${jetbrains.variable} antialiased`}
    >
      <body className="min-h-svh overflow-x-clip bg-[var(--paper)] text-[var(--ink)] font-[family-name:var(--font-body)] selection:bg-[var(--cyan)]/20">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        <NextIntlClientProvider>
          {children}
          <CookieConsent />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
