import test from "node:test";
import assert from "node:assert/strict";

import {
  applySeoToDocument,
  buildCanonicalUrl,
  buildLandingStructuredData,
  buildPremiumStructuredData,
  buildTutorProfileJsonLd,
  buildWebApplicationJsonLd,
  LANDING_FAQ_COPY,
  LANDING_SEO,
  PREMIUM_SEO,
  resolveAbsoluteUrl,
  resolveSiteOrigin,
  ROUTE_SEO,
  type InternalRouteKey,
} from "./seo";
import { FAQ } from "./faq";
import { legalDocument, legalNavCopy, type LegalDocId } from "./legal-content";
import { planContent } from "./plan-content";
import type { Language } from "./app-settings";

const ALL_LANGUAGES: Language[] = ["ru", "uk", "en", "zh", "fr", "es", "de"];
const ALL_INTERNAL_ROUTES: InternalRouteKey[] = [
  "dashboard",
  "students",
  "finances",
  "schedule",
  "calendar",
  "profile",
  "settings",
  "admin",
  "u",
  "auth",
  "resetPassword",
  "terms",
  "privacy",
  "refund",
];

interface MockElement {
  tagName: string;
  attrs: Record<string, string>;
  textContent: string | null;
  parentNode: MockParent | null;
  setAttribute(name: string, value: string): void;
  getAttribute(name: string): string | null;
}

interface MockParent {
  children: MockElement[];
  appendChild(el: MockElement): MockElement;
  removeChild(el: MockElement): MockElement;
  querySelector(selector: string): MockElement | null;
}

function createMockDocument() {
  const makeEl = (tagName: string): MockElement => ({
    tagName,
    attrs: {},
    textContent: null,
    parentNode: null,
    setAttribute(name: string, value: string) {
      this.attrs[name] = value;
    },
    getAttribute(name: string) {
      return this.attrs[name] ?? null;
    },
  });

  const head: MockParent = {
    children: [],
    appendChild(el: MockElement) {
      el.parentNode = head;
      head.children.push(el);
      return el;
    },
    removeChild(el: MockElement) {
      head.children = head.children.filter((c) => c !== el);
      el.parentNode = null;
      return el;
    },
    querySelector(selector: string) {
      const metaMatch = selector.match(/^meta\[(name|property)="(.+)"\]$/);
      if (metaMatch) {
        const [, attr, val] = metaMatch;
        return head.children.find((c) => c.tagName === "meta" && c.attrs[attr] === val) ?? null;
      }
      const linkMatch = selector.match(/^link\[rel="(.+)"\]$/);
      if (linkMatch) {
        return (
          head.children.find((c) => c.tagName === "link" && c.attrs.rel === linkMatch[1]) ?? null
        );
      }
      if (selector === 'script[type="application/ld+json"][data-seo-jsonld="true"]') {
        return (
          head.children.find(
            (c) =>
              c.tagName === "script" &&
              c.attrs.type === "application/ld+json" &&
              c.attrs["data-seo-jsonld"] === "true",
          ) ?? null
        );
      }
      return null;
    },
  };

  return {
    title: "",
    documentElement: { lang: "ru" },
    head,
    createElement(tag: string) {
      return makeEl(tag.toLowerCase());
    },
  } as unknown as Document & {
    head: MockParent;
    documentElement: { lang: string };
  };
}

test("LANDING_SEO, PREMIUM_SEO, ROUTE_SEO, legal docs, and LANDING_FAQ_COPY provide complete metadata for all 7 languages", () => {
  const legalDocs: LegalDocId[] = ["terms", "privacy", "refund"];
  for (const lang of ALL_LANGUAGES) {
    const minTitle = lang === "zh" ? 15 : 20;
    const minDesc = lang === "zh" ? 35 : 70;
    assert.ok(LANDING_SEO[lang].title.length >= minTitle, `landing title for ${lang}`);
    assert.ok(LANDING_SEO[lang].description.length >= minDesc, `landing description for ${lang}`);
    assert.ok(LANDING_SEO[lang].keywords.length >= 15, `landing keywords for ${lang}`);
    assert.ok(LANDING_SEO[lang].imageAlt.length >= 10, `landing imageAlt for ${lang}`);

    assert.ok(PREMIUM_SEO[lang].title.length >= minTitle, `premium title for ${lang}`);
    assert.ok(PREMIUM_SEO[lang].description.length >= minDesc, `premium description for ${lang}`);
    assert.ok(PREMIUM_SEO[lang].keywords.length >= 15, `premium keywords for ${lang}`);

    assert.ok(LANDING_FAQ_COPY[lang].title.length > 0, `faq title for ${lang}`);
    assert.ok(LANDING_FAQ_COPY[lang].subtitle.length > 0, `faq subtitle for ${lang}`);

    for (const routeKey of ALL_INTERNAL_ROUTES) {
      assert.ok(
        ROUTE_SEO[routeKey][lang].title.includes("Digital Tutor"),
        `${routeKey} title ${lang}`,
      );
      assert.ok(ROUTE_SEO[routeKey][lang].description.length > 10, `${routeKey} desc ${lang}`);
    }

    const nav = legalNavCopy(lang);
    assert.ok(nav.tabTerms.length > 0 && nav.tabPrivacy.length > 0 && nav.tabRefund.length > 0);
    for (const docId of legalDocs) {
      const doc = legalDocument(docId, lang);
      assert.ok(doc.title.length > 10, `${docId} title ${lang}`);
      assert.ok(doc.sections.length >= 3, `${docId} sections ${lang}`);
    }
  }
});

test("resolveSiteOrigin prioritizes APP_URL, Vercel host, headers, and request URL", () => {
  assert.equal(
    resolveSiteOrigin({ env: { APP_URL: "https://digitaltutor.app/" } }),
    "https://digitaltutor.app",
  );
  assert.equal(
    resolveSiteOrigin({ env: { VERCEL_PROJECT_PRODUCTION_URL: "digital-tutor.vercel.app" } }),
    "https://digital-tutor.vercel.app",
  );
  assert.equal(
    resolveSiteOrigin({
      env: {},
      headers: new Headers({
        "x-forwarded-host": "tutor.example.com",
        "x-forwarded-proto": "https",
      }),
    }),
    "https://tutor.example.com",
  );
  assert.equal(
    resolveSiteOrigin({ env: {}, requestUrl: "http://localhost:3000/sitemap.xml" }),
    "http://localhost:3000",
  );
});

test("resolveAbsoluteUrl and buildCanonicalUrl normalize paths cleanly", () => {
  assert.equal(
    resolveAbsoluteUrl("/icons/icon-512.png", "https://digital-tutor.example/"),
    "https://digital-tutor.example/icons/icon-512.png",
  );
  assert.equal(
    resolveAbsoluteUrl("https://cdn.example.com/og.png", "https://digital-tutor.example"),
    "https://cdn.example.com/og.png",
  );
  assert.equal(
    buildCanonicalUrl("/", "https://digital-tutor.example/"),
    "https://digital-tutor.example/",
  );
  assert.equal(
    buildCanonicalUrl("/premium/", "https://digital-tutor.example/"),
    "https://digital-tutor.example/premium",
  );
});

test("JSON-LD builders produce valid Schema.org graphs and payloads", () => {
  const appLd = buildWebApplicationJsonLd({
    description: "Tutor management",
    url: "https://digital-tutor.example/",
    inLanguage: "en",
  });
  assert.equal(appLd["@type"], "WebApplication");
  assert.equal(appLd.name, "Digital Tutor");

  const landingGraph = buildLandingStructuredData({
    language: "ru",
    description: LANDING_SEO.ru.description,
    origin: "https://digital-tutor.example",
    plans: planContent("ru").plans,
    faqGroups: FAQ.ru,
  });
  const nodes = landingGraph["@graph"] as Record<string, unknown>[];
  assert.deepEqual(
    nodes.map((n) => n["@type"]),
    ["Organization", "WebSite", "SoftwareApplication", "FAQPage"],
  );
  const faqNode = nodes[3] as { mainEntity: unknown[] };
  assert.ok(faqNode.mainEntity.length >= 6);

  const premiumLd = buildPremiumStructuredData({
    language: "en",
    title: PREMIUM_SEO.en.title,
    description: PREMIUM_SEO.en.description,
    origin: "https://digital-tutor.example",
    plans: planContent("en").plans,
  });
  assert.equal(premiumLd["@type"], "WebPage");

  const profileLd = buildTutorProfileJsonLd({
    name: "Анна Ковальчук",
    subject: "Математика",
    description: "Репетитор по математике",
  });
  assert.equal(profileLd["@type"], "ProfilePage");
  assert.equal((profileLd.mainEntity as Record<string, unknown>).name, "Анна Ковальчук");
});

test("applySeoToDocument updates existing tags without duplicating and switches robots cleanly", () => {
  const doc = createMockDocument();

  applySeoToDocument(doc, {
    title: "Digital Tutor — Initial",
    description: "Initial description for tutors",
    keywords: "tutor, crm",
    siteName: "Digital Tutor",
    type: "website",
    canonicalUrl: "https://example.com/",
    imageUrl: "https://example.com/icons/icon-512.png",
    imageAlt: "Digital Tutor preview",
    locale: "ru_RU",
    htmlLang: "ru",
    noIndex: true,
    structuredData: buildWebApplicationJsonLd({ description: "Initial description" }),
  });

  const firstCount = doc.head.children.length;
  assert.equal(doc.title, "Digital Tutor — Initial");
  assert.equal(
    doc.head.querySelector('meta[name="robots"]')?.getAttribute("content"),
    "noindex, nofollow",
  );
  assert.equal(
    doc.head.querySelector('meta[name="keywords"]')?.getAttribute("content"),
    "tutor, crm",
  );

  applySeoToDocument(doc, {
    title: "Digital Tutor — Updated",
    description: "Updated description for tutors",
    keywords: "tutor crm, lessons",
    siteName: "Digital Tutor",
    type: "profile",
    canonicalUrl: "https://example.com/premium",
    imageUrl: "https://example.com/icons/icon-512.png",
    imageAlt: "Digital Tutor updated preview",
    locale: "en_US",
    htmlLang: "en",
    noIndex: false,
    structuredData: null,
  });

  assert.equal(doc.title, "Digital Tutor — Updated");
  assert.equal(doc.documentElement.lang, "en");
  assert.equal(
    doc.head.querySelector('meta[property="og:title"]')?.getAttribute("content"),
    "Digital Tutor — Updated",
  );
  assert.equal(
    doc.head.querySelector('meta[name="twitter:description"]')?.getAttribute("content"),
    "Updated description for tutors",
  );
  assert.equal(
    doc.head.querySelector('link[rel="canonical"]')?.getAttribute("href"),
    "https://example.com/premium",
  );
  assert.match(
    doc.head.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "",
    /^index, follow/,
  );
  assert.equal(
    doc.head.querySelector('script[type="application/ld+json"][data-seo-jsonld="true"]'),
    null,
  );
  // jsonld removed => count dropped by 1 without duplicating any remaining meta/link tags
  assert.equal(doc.head.children.length, firstCount - 1);
});
