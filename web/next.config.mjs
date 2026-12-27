/** The browser talks to one address; Next forwards /api to the Express server. */
export default {
  experimental: { proxyTimeout: 600_000, proxyClientMaxBodySize: "60mb" }, // video messages are larger than the 10 MB default
  poweredByHeader: false,
  async headers() {
    // No other site may frame Setu, guess file types, or learn which page a visitor came from.
    return [{ source: "/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "same-origin" }, { key: "Strict-Transport-Security", value: "max-age=31536000" }] }];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://127.0.0.1:4000"}/api/:path*` }];
  },
};
