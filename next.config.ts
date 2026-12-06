import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    reactStrictMode: true,
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: false,
    },
    serverExternalPackages: ['node:sqlite', 'mysql2', '@google/genai', 'nodemailer'],
    outputFileTracingExcludes: {
      '*': ['./public/assets/**', './data/**', './.next-dev/**', './dist/**', './src/**'],
    },
    experimental: {
      webpackMemoryOptimizations: true,
    },
    images: {
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
          port: '',
          pathname: '/**',
        },
      ],
    },
    webpack: (config, {dev, isServer}) => {
      if (dev && process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      }
      if (isServer) {
        const existing = Array.isArray(config.externals)
          ? config.externals
          : config.externals
            ? [config.externals]
            : [];
        config.externals = [...existing, 'node:sqlite', 'mysql2'];
      }
      return config;
    },
  };
}
