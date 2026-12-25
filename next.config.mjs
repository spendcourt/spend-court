/** @type {import('next').NextConfig} */
export default {
  // Fully client-side app -> static export for free Cloudflare Pages hosting.
  // Supabase Auth magic links redirect to window.location.origin and are
  // handled client-side (detectSessionInUrl), so no server is needed.
  output: "export",
  images: { unoptimized: true },
};
