import type { MetadataRoute } from "next";

// Token links (payment, appointment) are private by URL; keep them out of indexes.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/*/pay/", "/*/appointment/"],
    },
  };
}
