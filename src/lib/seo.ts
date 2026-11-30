import type { Language } from "./app-settings";
import type { FaqGroup } from "./faq";
import type { Plan } from "./plan-content";

export const SITE_NAME = "Digital Tutor";
export const DEFAULT_OG_IMAGE = "/icons/icon-512.png";
export const DEFAULT_OG_IMAGE_WIDTH = "512";
export const DEFAULT_OG_IMAGE_HEIGHT = "512";

export const OG_LOCALE_BY_LANGUAGE: Record<Language, string> = {
  ru: "ru_RU",
  uk: "uk_UA",
  en: "en_US",
  zh: "zh_CN",
  fr: "fr_FR",
  es: "es_ES",
  de: "de_DE",
};

export const HTML_LANG_BY_LANGUAGE: Record<Language, string> = {
  ru: "ru",
  uk: "uk",
  en: "en",
  zh: "zh-CN",
  fr: "fr",
  es: "es",
  de: "de",
};

export interface PageSeoCopy {
  title: string;
  description: string;
  keywords: string;
  imageAlt: string;
}

export const LANDING_SEO: Record<Language, PageSeoCopy> = {
  ru: {
    title: "Digital Tutor — CRM и учёт уроков для репетиторов",
    description:
      "Ведите расписание уроков, карточки учеников, домашние задания, оплаты и расчёт дохода репетитора в одном приложении. До 3 учеников бесплатно.",
    keywords:
      "учет уроков репетитора, CRM для репетиторов, расписание репетитора, учет учеников и оплат, калькулятор дохода репетитора, приложение для преподавателя, Digital Tutor",
    imageAlt: "Digital Tutor — приложение учёта уроков и дохода для репетиторов",
  },
  uk: {
    title: "Digital Tutor — CRM та облік уроків для репетиторів",
    description:
      "Ведіть розклад занять, картки учнів, домашні завдання, оплати та автоматичний підрахунок доходу репетитора в одному застосунку. До 3 учнів безкоштовно.",
    keywords:
      "облік уроків репетитора, CRM для репетиторів, розклад репетитора, облік учнів і оплат, дохід репетитора, застосунок для викладача, Digital Tutor",
    imageAlt: "Digital Tutor — застосунок обліку уроків і доходу для репетиторів",
  },
  en: {
    title: "Digital Tutor — Tutor CRM, Lesson & Income Tracker",
    description:
      "Manage tutoring schedules, student cards, homework assignments, payments, and automatic lesson income tracking in one workspace. Free for up to 3 students.",
    keywords:
      "tutor CRM, lesson tracker, private tutor schedule app, student payment tracker, tutoring income calculator, Digital Tutor",
    imageAlt: "Digital Tutor — Tutor schedule, student and income workspace",
  },
  zh: {
    title: "Digital Tutor — 导师课表、学生与收入管理平台",
    description:
      "在一个应用中高效管理您的辅导课表、学生档案、家庭作业、学费记录与每节课收入统计。支持最多 3 名学生免费使用。",
    keywords: "家教管理系统, 导师课表, 学生收费管理, 辅导老师工具, 课程收入统计, Digital Tutor",
    imageAlt: "Digital Tutor — 导师课程、学生与收入管理平台",
  },
  fr: {
    title: "Digital Tutor — CRM, cours et revenus pour professeurs",
    description:
      "Centralisez votre emploi du temps, vos fiches élèves, les devoirs, les paiements et le suivi automatique de vos revenus de professeur. Gratuit jusqu'à 3 élèves.",
    keywords:
      "logiciel professeur particulier, gestion cours particuliers, suivi paiements élèves, planning tuteur, Digital Tutor",
    imageAlt: "Digital Tutor — Gestion de cours, élèves et revenus",
  },
  es: {
    title: "Digital Tutor — CRM, clases e ingresos para profesores",
    description:
      "Organiza tu horario de clases particulares, fichas de alumnos, tareas, pagos y cálculo automático de ingresos en una sola app. Gratis hasta 3 alumnos.",
    keywords:
      "app para profesores particulares, control de clases y pagos, horario tutor, gestión de alumnos, Digital Tutor",
    imageAlt: "Digital Tutor — Gestión de clases, alumnos e ingresos",
  },
  de: {
    title: "Digital Tutor — Stundenplan, Schüler & Einnahmen für Tutoren",
    description:
      "Verwalten Sie Stundenpläne, Schülerprofile, Hausaufgaben, Zahlungen und automatische Einnahmenübersichten in einer App. Bis zu 3 Schüler kostenlos.",
    keywords:
      "Nachhilfe Verwaltung App, Stundenplan Nachhilfelehrer, Schüler Zahlungen verfolgen, Tutor CRM, Digital Tutor",
    imageAlt: "Digital Tutor — Unterricht, Schüler und Einnahmen verwalten",
  },
};

export const PREMIUM_SEO: Record<Language, PageSeoCopy> = {
  ru: {
    title: "Тарифы Digital Tutor — Free, Premium и Premium Pro",
    description:
      "Сравните тарифы Digital Tutor для репетиторов: Free до 3 учеников бесплатно, Premium до 7 учеников и безлимитный Premium Pro с аналитикой дохода.",
    keywords:
      "тарифы Digital Tutor, подписка для репетитора, CRM для репетиторов цена, Premium Pro аналитика уроков",
    imageAlt: "Тарифы Digital Tutor — Free, Premium и Premium Pro",
  },
  uk: {
    title: "Тарифи Digital Tutor — Free, Premium та Premium Pro",
    description:
      "Порівняйте тарифи Digital Tutor для репетиторів: Free до 3 учнів безкоштовно, Premium до 7 учнів і безлімітний Premium Pro з аналітикою доходу.",
    keywords:
      "тарифи Digital Tutor, підписка для репетитора, CRM для репетиторів ціна, Premium Pro аналітика уроків",
    imageAlt: "Тарифи Digital Tutor — Free, Premium та Premium Pro",
  },
  en: {
    title: "Digital Tutor Plans — Free, Premium & Premium Pro",
    description:
      "Compare Digital Tutor pricing tiers for private tutors: Free for up to 3 students, Premium for 7 students, and unlimited Premium Pro with analytics.",
    keywords:
      "Digital Tutor pricing, tutor app plans, student limit, Premium Pro tutoring analytics",
    imageAlt: "Digital Tutor pricing plans comparison",
  },
  zh: {
    title: "Digital Tutor 方案 — Free、Premium 与 Premium Pro",
    description:
      "对比 Digital Tutor 方案：Free 最多支持 3 名学生，Premium 支持 7 名学生，Premium Pro 提供无限学生与收入分析。",
    keywords: "Digital Tutor 价格, 导师工具方案, 无限学生管理, 收入分析",
    imageAlt: "Digital Tutor 方案对比",
  },
  fr: {
    title: "Tarifs Digital Tutor — Free, Premium et Premium Pro",
    description:
      "Comparez les offres Digital Tutor : Free jusqu'à 3 élèves, Premium jusqu'à 7 élèves et Premium Pro illimité avec analyses de revenus.",
    keywords: "tarifs Digital Tutor, abonnement professeur particulier, Premium Pro",
    imageAlt: "Comparatif des offres Digital Tutor",
  },
  es: {
    title: "Planes de Digital Tutor — Free, Premium y Premium Pro",
    description:
      "Compara los planes de Digital Tutor: Free hasta 3 alumnos, Premium hasta 7 alumnos y Premium Pro ilimitado con analíticas de ingresos.",
    keywords: "precios Digital Tutor, planes para profesores, Premium Pro",
    imageAlt: "Comparativa de planes de Digital Tutor",
  },
  de: {
    title: "Digital Tutor Tarife — Free, Premium & Premium Pro",
    description:
      "Vergleichen Sie Digital Tutor Tarife: Free für bis zu 3 Schüler, Premium bis 7 Schüler und unbegrenztes Premium Pro mit Einnahmenanalyse.",
    keywords: "Digital Tutor Preise, Tarife Nachhilfe App, Premium Pro Analyse",
    imageAlt: "Digital Tutor Tarifvergleich",
  },
};

export const LANDING_FAQ_COPY: Record<Language, { title: string; subtitle: string }> = {
  ru: {
    title: "Частые вопросы о Digital Tutor",
    subtitle: "Ответы о расписании, учёте оплат, подтверждённом доходе и тарифах.",
  },
  uk: {
    title: "Часті запитання про Digital Tutor",
    subtitle: "Відповіді про розклад, облік оплат, підтверджений дохід і тарифи.",
  },
  en: {
    title: "Frequently asked questions",
    subtitle: "Answers about scheduling, student payments, verified earnings, and plans.",
  },
  zh: {
    title: "常见问题",
    subtitle: "关于课表安排、学生付款记录、收入统计与方案的常见解答。",
  },
  fr: {
    title: "Questions fréquentes",
    subtitle: "Réponses sur le planning, le suivi des paiements, les revenus et les offres.",
  },
  es: {
    title: "Preguntas frecuentes",
    subtitle: "Respuestas sobre horarios, control de pagos, ingresos confirmados y planes.",
  },
  de: {
    title: "Häufig gestellte Fragen",
    subtitle: "Antworten zu Stundenplan, Zahlungen, bestätigten Einnahmen und Tarifen.",
  },
};

export function resolveSiteOrigin(options?: {
  env?: Record<string, string | undefined>;
  requestUrl?: string;
  headers?: { get(name: string): string | null };
}): string {
  const env = options?.env ?? (typeof process !== "undefined" ? process.env : {});
  const configured = env.APP_URL || env.SITE_URL;
  if (configured && /^https?:\/\//i.test(configured.trim())) {
    return configured.trim().replace(/\/+$/, "");
  }

  const vercelHost = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
  if (vercelHost && vercelHost.trim()) {
    const clean = vercelHost
      .trim()
      .replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "");
    return `https://${clean}`;
  }

  const forwardedHost = options?.headers?.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = forwardedHost || options?.headers?.get("host")?.split(",")[0]?.trim();
  if (hostHeader) {
    const forwardedProto = options?.headers?.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const proto = forwardedProto || (hostHeader.startsWith("localhost") ? "http" : "https");
    return `${proto}://${hostHeader}`;
  }

  if (options?.requestUrl) {
    try {
      return new URL(options.requestUrl).origin;
    } catch {
      /* ignore malformed requestUrl */
    }
  }

  return "";
}

export function resolveAbsoluteUrl(pathOrUrl: string, origin?: string): string {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return origin ?? "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!origin) return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const cleanOrigin = origin.replace(/\/+$/, "");
  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${cleanOrigin}${cleanPath}`;
}

export function buildCanonicalUrl(pathname: string, origin?: string): string {
  const raw = pathname.trim() || "/";
  const normalizedPath = raw === "/" ? "/" : `/${raw.replace(/^\/+|\/+$/g, "")}`;
  if (!origin) return normalizedPath;
  return `${origin.replace(/\/+$/, "")}${normalizedPath}`;
}

export function buildWebApplicationJsonLd(input: {
  name?: string;
  description: string;
  url?: string;
  inLanguage?: string;
  image?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: input.name ?? SITE_NAME,
    applicationCategory: "EducationalApplication",
    operatingSystem: "All",
    description: input.description,
    ...(input.url ? { url: input.url } : {}),
    ...(input.inLanguage ? { inLanguage: input.inLanguage } : {}),
    ...(input.image ? { image: input.image } : {}),
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "UAH",
    },
  };
}

export function buildLandingStructuredData(input: {
  language: Language;
  description: string;
  origin?: string;
  plans: Plan[];
  faqGroups: FaqGroup[];
}): Record<string, unknown> {
  const canonical = buildCanonicalUrl("/", input.origin);
  const image = resolveAbsoluteUrl(DEFAULT_OG_IMAGE, input.origin);
  const inLanguage = HTML_LANG_BY_LANGUAGE[input.language];
  const websiteId = `${canonical}#website`;
  const orgId = `${canonical}#organization`;
  const appId = `${canonical}#software`;

  const faqEntities = input.faqGroups.flatMap((group) =>
    group.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: SITE_NAME,
        url: canonical,
        logo: image,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_NAME,
        url: canonical,
        inLanguage,
        description: input.description,
        publisher: { "@id": orgId },
      },
      {
        "@type": "SoftwareApplication",
        "@id": appId,
        name: SITE_NAME,
        url: canonical,
        image,
        inLanguage,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "EducationalApplication",
        operatingSystem: "Web, iOS, Android",
        description: input.description,
        publisher: { "@id": orgId },
        offers: input.plans.map((plan) => ({
          "@type": "Offer",
          name: plan.name,
          description: plan.tagline,
          price: String(plan.month),
          priceCurrency: "UAH",
          availability: "https://schema.org/InStock",
        })),
      },
      ...(faqEntities.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: faqEntities,
            },
          ]
        : []),
    ],
  };
}

export function buildPremiumStructuredData(input: {
  language: Language;
  title: string;
  description: string;
  origin?: string;
  plans: Plan[];
}): Record<string, unknown> {
  const canonical = buildCanonicalUrl("/premium", input.origin);
  const inLanguage = HTML_LANG_BY_LANGUAGE[input.language];

  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.title,
    description: input.description,
    url: canonical,
    inLanguage,
    mainEntity: {
      "@type": "OfferCatalog",
      name: `${SITE_NAME} Plans`,
      itemListElement: input.plans.map((plan, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Offer",
          name: plan.name,
          description: plan.tagline,
          price: String(plan.month),
          priceCurrency: "UAH",
          url: canonical,
        },
      })),
    },
  };
}

export function buildTutorProfileJsonLd(input: {
  name: string;
  subject?: string | null;
  description: string;
  url?: string;
  image?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: input.name,
      ...(input.subject ? { knowsAbout: input.subject } : {}),
      description: input.description,
      ...(input.image ? { image: input.image } : {}),
    },
    ...(input.url ? { url: input.url } : {}),
  };
}

export interface ResolvedSeoMetadata {
  title?: string;
  description?: string;
  keywords?: string;
  siteName: string;
  type: "website" | "article" | "profile";
  canonicalUrl?: string;
  imageUrl?: string;
  imageAlt?: string;
  locale?: string;
  alternateLocales?: string[];
  htmlLang?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | Record<string, unknown>[] | null;
}

function upsertMeta(doc: Document, attr: "name" | "property", key: string, content: string): void {
  const selector = `meta[${attr}="${key}"]`;
  let el = doc.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = doc.createElement("meta");
    el.setAttribute(attr, key);
    doc.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function removeMeta(doc: Document, attr: "name" | "property", key: string): void {
  const el = doc.head.querySelector(`meta[${attr}="${key}"]`);
  if (el && el.parentNode) {
    el.parentNode.removeChild(el);
  }
}

function upsertLink(doc: Document, rel: string, href: string): void {
  const selector = `link[rel="${rel}"]`;
  let el = doc.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = doc.createElement("link");
    el.setAttribute("rel", rel);
    doc.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function upsertJsonLd(
  doc: Document,
  data: Record<string, unknown> | Record<string, unknown>[] | null | undefined,
): void {
  const selector = 'script[type="application/ld+json"][data-seo-jsonld="true"]';
  const existing = doc.head.querySelector(selector);
  if (!data) {
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? doc.createElement("script");
  if (!existing) {
    script.setAttribute("type", "application/ld+json");
    script.setAttribute("data-seo-jsonld", "true");
    doc.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function applySeoToDocument(doc: Document, metadata: ResolvedSeoMetadata): void {
  if (metadata.htmlLang && doc.documentElement) {
    doc.documentElement.lang = metadata.htmlLang;
  }

  if (metadata.title) {
    doc.title = metadata.title;
    upsertMeta(doc, "property", "og:title", metadata.title);
    upsertMeta(doc, "name", "twitter:title", metadata.title);
  }

  if (metadata.description) {
    upsertMeta(doc, "name", "description", metadata.description);
    upsertMeta(doc, "property", "og:description", metadata.description);
    upsertMeta(doc, "name", "twitter:description", metadata.description);
  }

  if (metadata.keywords) {
    upsertMeta(doc, "name", "keywords", metadata.keywords);
  }

  upsertMeta(doc, "property", "og:type", metadata.type);
  upsertMeta(doc, "property", "og:site_name", metadata.siteName);
  upsertMeta(doc, "name", "twitter:card", "summary_large_image");

  if (metadata.locale) {
    upsertMeta(doc, "property", "og:locale", metadata.locale);
  }

  if (metadata.canonicalUrl) {
    upsertMeta(doc, "property", "og:url", metadata.canonicalUrl);
    upsertLink(doc, "canonical", metadata.canonicalUrl);
  }

  if (metadata.imageUrl) {
    upsertMeta(doc, "property", "og:image", metadata.imageUrl);
    upsertMeta(doc, "property", "og:image:width", DEFAULT_OG_IMAGE_WIDTH);
    upsertMeta(doc, "property", "og:image:height", DEFAULT_OG_IMAGE_HEIGHT);
    upsertMeta(doc, "name", "twitter:image", metadata.imageUrl);
    if (metadata.imageAlt) {
      upsertMeta(doc, "property", "og:image:alt", metadata.imageAlt);
      upsertMeta(doc, "name", "twitter:image:alt", metadata.imageAlt);
    }
  }

  if (metadata.noIndex === true) {
    upsertMeta(doc, "name", "robots", "noindex, nofollow");
  } else if (metadata.noIndex === false) {
    upsertMeta(
      doc,
      "name",
      "robots",
      "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1",
    );
  }

  if (metadata.structuredData !== undefined) {
    upsertJsonLd(doc, metadata.structuredData);
  }
}
