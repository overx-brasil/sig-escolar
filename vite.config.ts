import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    watch: {
      usePolling: true,
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', 'react-joyride'],
    exclude: [],
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/],
    },
    rollupOptions: {
      output: {
        manualChunks: {
          // React core
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // Supabase core
          'supabase-vendor': ['@supabase/supabase-js', '@supabase/postgrest-js', '@supabase/auth-js'],
          // UI Framework
          'ui-vendor': [
            '@radix-ui/react-accordion', '@radix-ui/react-alert-dialog', '@radix-ui/react-avatar', 
            '@radix-ui/react-checkbox', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', 
            '@radix-ui/react-label', '@radix-ui/react-popover', '@radix-ui/react-select', 
            '@radix-ui/react-separator', '@radix-ui/react-slot', '@radix-ui/react-tabs', 
            '@radix-ui/react-toast', '@radix-ui/react-tooltip', '@radix-ui/react-scroll-area',
            '@radix-ui/react-switch', '@radix-ui/react-slider', '@radix-ui/react-progress'
          ],
          // Data visualization
          'charts': ['recharts'],
          // Maps
          'maps': ['leaflet', 'react-leaflet'],
          // PDF generation
          'pdf': ['jspdf', 'jspdf-autotable'],
          // Form handling
          'forms': ['react-hook-form', '@hookform/resolvers', 'zod'],
          // Date handling
          'dates': ['date-fns', 'react-day-picker'],
          // Animations
          'animations': ['framer-motion', 'tailwindcss-animate'],
          // State management
          'state': ['@tanstack/react-query', '@tanstack/react-query-persist-client', 'zustand', 'idb-keyval'],
          // Icons
          'icons': ['lucide-react'],
        },
      },
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: {
        enabled: false,
      },
      includeAssets: ["pwa-icon-192.png", "pwa-icon-512.png"],
      workbox: {
        navigateFallbackDenylist: [/^\/~oauth/],
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: new RegExp('^' + (process.env.VITE_SUPABASE_URL || 'https://klacqncziyukwjzkscou.supabase.co').replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '\\\\/rest\\\\/v1\\\\/.*', 'i'),
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-api",
              expiration: { maxEntries: 50, maxAgeSeconds: 300 },
              networkTimeoutSeconds: 5,
            },
          },
          {
            urlPattern: new RegExp('^' + (process.env.VITE_SUPABASE_URL || 'https://klacqncziyukwjzkscou.supabase.co').replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '\\\\/storage\\\\/.*', 'i'),
            handler: "CacheFirst",
            options: {
              cacheName: "supabase-storage",
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 7 },
            },
          },
        ],
      },
      manifest: {
        name: "SigEscolar",
        short_name: "SigEscolar",
        description: "Sistema de Gestão Educacional Municipal",
        theme_color: "#1e40af",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [
          {
            src: "pwa-icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom"],
  },
}));
