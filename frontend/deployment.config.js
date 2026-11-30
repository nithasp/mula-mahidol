const target = process.env.TARGET || "dev";

// Empty means the API is reached on the web app's own origin: the dev server proxies /api to it
// (see nitro.devProxy in nuxt.config.ts), and a reverse proxy does the same in production.
// Set API_ORIGIN (e.g. https://api.mula.example.com) when the API lives on another origin.
const apiOrigin = (process.env.API_ORIGIN || "").replace(/\/+$/, "");

let versionDEV = "1.0.0";
let versionSTG = "1.0.0";
let versionUAT = "1.0.0";
let version = "";

switch (target) {
   case "dev":
      version = "DEV: " + versionDEV;
      break;
   case "stg":
      version = "STG: " + versionSTG;
      break;
   case "prd":
      version = "PROD: " + versionUAT;
      break;
   case "uat":
      version = "UAT: " + versionUAT;
      break;
   default:
      break;
}

export default {
   baseURL: `${apiOrigin}/api/v1`,
   apiProxyTarget: process.env.API_PROXY_TARGET || "http://localhost:4100",
   version: `(${version})`,
   target: target,
};
