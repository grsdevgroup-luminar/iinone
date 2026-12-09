import type { MetadataRoute } from "next";

// Token links (payment, appointment, password set) are private by URL; keep them out of indexes.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/set-password/", "/*/pay/", "/*/appointment/"],
    },
  };
}
