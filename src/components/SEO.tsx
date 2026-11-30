import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";

import { useSettings } from "@/lib/app-settings";
import {
  applySeoToDocument,
  buildCanonicalUrl,
  DEFAULT_OG_IMAGE,
  HTML_LANG_BY_LANGUAGE,
  OG_LOCALE_BY_LANGUAGE,
  resolveAbsoluteUrl,
  SITE_NAME,
} from "@/lib/seo";

export interface SEOProps {
  /** Page title used for `<title>`, `og:title`, and `twitter:title`. */
  title?: string;
  /** Meta description used for `description`, `og:description`, and `twitter:description`. */
  description?: string;
  /** Comma-separated SEO keywords for `<meta name="keywords">`. */
  keywords?: string;
  /** OpenGraph / Twitter image path or absolute URL. Defaults to the app icon. */
  image?: string;
  /** Descriptive alt text for OpenGraph and Twitter images. */
  imageAlt?: string;
  /** OpenGraph page type. Defaults to `"website"`. */
  type?: "website" | "article" | "profile";
  /** Explicit canonical path (e.g. `"/premium"`). Defaults to the current router pathname. */
  path?: string;
  /** Controls `<meta name="robots">` (`noindex, nofollow` vs rich-snippet `index, follow`). */
  noIndex?: boolean;
  /** Overrides the `og:site_name` tag. Defaults to `"Digital Tutor"`. */
  siteName?: string;
  /** Optional Schema.org JSON-LD object (or array) embedded in `<head>`. */
  structuredData?: Record<string, unknown> | Record<string, unknown>[] | null;
}

/**
 * Synchronizes document `<head>` title, meta descriptions, keywords, OpenGraph/Twitter social tags,
 * canonical link, robots directives, and Schema.org JSON-LD structured data for the active route.
 */
export function SEO({
  title,
  description,
  keywords,
  image = DEFAULT_OG_IMAGE,
  imageAlt,
  type = "website",
  path,
  noIndex = false,
  siteName = SITE_NAME,
  structuredData,
}: SEOProps) {
  const { settings } = useSettings();
  const pathname = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  });

  const structuredDataJson =
    structuredData === undefined ? undefined : JSON.stringify(structuredData);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const origin = typeof window !== "undefined" ? window.location.origin : undefined;
    const canonicalUrl = buildCanonicalUrl(path ?? pathname, origin);
    const imageUrl = resolveAbsoluteUrl(image, origin);
    const parsedStructuredData =
      structuredDataJson === undefined
        ? undefined
        : (JSON.parse(structuredDataJson) as
            Record<string, unknown> | Record<string, unknown>[] | null);

    applySeoToDocument(document, {
      title,
      description,
      keywords,
      siteName,
      type,
      canonicalUrl,
      imageUrl,
      imageAlt: imageAlt ?? title,
      locale: OG_LOCALE_BY_LANGUAGE[settings.language],
      htmlLang: HTML_LANG_BY_LANGUAGE[settings.language],
      noIndex,
      structuredData: parsedStructuredData,
    });
  }, [
    title,
    description,
    keywords,
    image,
    imageAlt,
    type,
    path,
    pathname,
    noIndex,
    siteName,
    settings.language,
    structuredDataJson,
  ]);

  return null;
}
