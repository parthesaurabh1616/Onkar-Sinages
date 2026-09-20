/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    optimizePackageImports: ["framer-motion", "gsap"],
  },
  // Nodes is a separate static application in public/nodes/, exported there
  // from its own source project. /nodes serves its entry page, and so does an
  // address naming one of its sections (/nodes/pyq/<id>), which the application
  // turns into its own #/ form. Every other Nodes file is an ordinary static
  // file under /nodes/.
  async rewrites() {
    return [
      { source: "/nodes", destination: "/nodes/index.html" },
      {
        source: "/nodes/:section(dashboard|study|syllabus|concept|pyq|ca|revision|analytics|search|method)/:path*",
        destination: "/nodes/index.html",
      },
    ];
  },
  // Nodes carries third-party study material, so every Nodes address asks
  // search engines not to index or follow it. The rest of the site is unchanged.
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/nodes", headers: noindex },
      { source: "/nodes/:path*", headers: noindex },
    ];
  },
};

export default nextConfig;
