import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
  reactStrictMode: true,
  // Keep dev server cache separate from production builds so `npm run build`
  // never corrupts an active `npm run dev` Fast Refresh session.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'
});

export default nextConfig;
