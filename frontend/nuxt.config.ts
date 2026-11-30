// https://nuxt.com/docs/api/configuration/nuxt-config
import deployment from "./deployment.config.js";

export default defineNuxtConfig({
   ssr: false,

   app: {
      head: {
         htmlAttrs: {
            lang: "en",
         },
         title: "MULA",
      },
   },

   devtools: { enabled: true },
   components: false,
   css: ["~/assets/css/main.scss"],

   modules: [
      "@nuxt/ui",
      "@pinia/nuxt",
      '@nuxtjs/svg-sprite',
      [
         "@nuxtjs/i18n",
         {
            vueI18n: "./i18n.config.ts",
            locales: [
               { code: "en", iso: "en-US", name: "English" },
               { code: "th", iso: "th-TH", name: "ไทย" },
            ],
            defaultLocale: "th",
            strategy: "no_prefix",
         },
      ],
      'nuxt-icons',
   ],

   runtimeConfig: {
      public: {
         apiBaseUrl: deployment.baseURL,
         // A visitor without a session is signed in as the shared demo account and lands on the
         // Manage Subjects page; set AUTO_DEMO_LOGIN=false to always show the login page instead
         autoDemoLogin: process.env.AUTO_DEMO_LOGIN !== "false",
         version: "0.0.1",
      },
   },

   // Same-origin API in development, so the HttpOnly refresh cookie needs no cross-site rules
   nitro: {
      devProxy: {
         "/api/v1": { target: `${deployment.apiProxyTarget}/api/v1`, changeOrigin: true },
      },
   },

   devServer: {
      host: "0.0.0.0",
   },

   ui: {
      safelistColors: ["green", "amber", "red", "blue"],
   },

   tailwindcss: {
      viewer: false,
   },
   colorMode: {
      preference: "light",
   },

   compatibilityDate: "2024-08-13",
   plugins: [
      '~/plugins/axios.js'
   ],

});
