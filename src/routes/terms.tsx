import { createFileRoute } from "@tanstack/react-router";

import { LegalDocumentPage } from "@/components/LegalDocumentPage";
import { ROUTE_SEO } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: ROUTE_SEO.terms.en.title },
      { name: "description", content: ROUTE_SEO.terms.en.description },
      { property: "og:title", content: ROUTE_SEO.terms.en.title },
      { property: "og:description", content: ROUTE_SEO.terms.en.description },
      { property: "og:type", content: "website" },
    ],
  }),
  component: () => <LegalDocumentPage docId="terms" />,
});
