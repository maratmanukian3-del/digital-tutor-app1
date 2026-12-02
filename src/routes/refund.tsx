import { createFileRoute } from "@tanstack/react-router";

import { LegalDocumentPage } from "@/components/LegalDocumentPage";
import { ROUTE_SEO } from "@/lib/seo";

export const Route = createFileRoute("/refund")({
  head: () => ({
    meta: [
      { title: ROUTE_SEO.refund.en.title },
      { name: "description", content: ROUTE_SEO.refund.en.description },
      { property: "og:title", content: ROUTE_SEO.refund.en.title },
      { property: "og:description", content: ROUTE_SEO.refund.en.description },
      { property: "og:type", content: "website" },
    ],
  }),
  component: () => <LegalDocumentPage docId="refund" />,
});
