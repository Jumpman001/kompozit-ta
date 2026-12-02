import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";

export const SITE_URL = "https://composite.tj";

// В адресе таджикская версия живёт под /tj, но в hreflang нужен код языка
// по ISO 639-1 — "tg". "tj" — это код страны, Google его не распознает.
export const HREFLANG: Record<Locale, string> = {
  ru: "ru",
  tj: "tg",
  en: "en",
};

// У OpenGraph свой формат локали (xx_XX).
export const OG_LOCALE: Record<Locale, string> = {
  ru: "ru_RU",
  tj: "tg_TJ",
  en: "en_US",
};

const OG_IMAGE = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
};

// ru — без префикса, tj/en — с префиксом (/tj/about).
export function localeUrl(locale: string, path: string) {
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  return `${SITE_URL}${prefix}${path}`;
}

export function languageAlternates(path: string) {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[HREFLANG[l]] = localeUrl(l, path);
  languages["x-default"] = localeUrl(routing.defaultLocale, path);
  return languages;
}

/**
 * Полный набор мета-тегов страницы: canonical, hreflang, OpenGraph и Twitter.
 * title — короткое имя страницы; шаблон «%s · КОМПОЗИТ Т.А.» добавит layout.
 * Для главной title не передаём — берётся заголовок сайта по умолчанию.
 */
export async function pageMetadata(
  locale: string,
  path: string,
  { title, description }: { title?: string; description: string }
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Metadata" });
  const siteName = t("siteName");
  const ogTitle = title ? `${title} · ${siteName}` : t("ogTitle");
  const url = localeUrl(locale, path);
  const image = { ...OG_IMAGE, alt: t("ogImageAlt") };

  return {
    ...(title ? { title } : {}),
    description,
    alternates: {
      canonical: url,
      languages: languageAlternates(path),
    },
    openGraph: {
      title: ogTitle,
      description,
      url,
      type: "website",
      locale: OG_LOCALE[locale as Locale] ?? OG_LOCALE.ru,
      siteName,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [image],
    },
  };
}
