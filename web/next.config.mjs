/** The browser talks to one address; Next forwards /api to the Express server. */
export default {
  experimental: { proxyTimeout: 600_000, proxyClientMaxBodySize: "60mb" }, // video messages are larger than the 10 MB default
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://127.0.0.1:4000"}/api/:path*` }];
  },
};
