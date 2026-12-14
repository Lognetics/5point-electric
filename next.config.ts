import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  // Google tag (Ads conversions and GA4) domains, per Google's CSP guidance.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://www.googletagmanager.com https://*.doubleclick.net https://www.googleadservices.com https://www.google.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com https://*.doubleclick.net https://www.googleadservices.com https://www.google.com https://www.google.com.ng",
  "font-src 'self'",
  "connect-src 'self' https://www.google.com.ng https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.doubleclick.net https://www.googleadservices.com https://www.google.com https://pagead2.googlesyndication.com",
  "frame-src https://www.google.com https://challenges.cloudflare.com https://*.doubleclick.net https://www.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const baseHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const config: NextConfig = {
  poweredByHeader: false,
  // Images are resized at build time (scripts/build-images.mjs), not by Vercel's paid optimiser.
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: [640, 1080, 1920],
    imageSizes: [128, 384],
  },
  async headers() {
    return [
      { source: "/:path*", headers: baseHeaders },
      // Resized photos and station clips rarely change, so browsers can keep them for a week.
      ...["/_img/:path*", "/videos/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      })),
      // The CMS admin loads its editor from a CDN, so it is excluded from the site CSP.
      { source: "/((?!admin|api/cms).*)", headers: [{ key: "Content-Security-Policy", value: csp }] },
    ];
  },
  async rewrites() {
    return [{ source: "/admin", destination: "/admin/index.html" }];
  },
};

export default config;
