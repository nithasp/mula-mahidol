import type { RouteLocationNormalized } from "vue-router";
import { LANDING_PAGE } from "~/core/constants";
import { useAuthStore } from "~/stores/auth";

// Only a path inside this app is followed, so ?redirect= cannot send someone to another site
function landingFor(route: RouteLocationNormalized): string {
   const redirect = route.query.redirect;
   return typeof redirect === "string" && redirect.startsWith("/") && !redirect.startsWith("//") && !redirect.startsWith("/login")
      ? redirect
      : LANDING_PAGE;
}

// Every page needs a session. A visitor without one is signed in to the shared demo account, so the
// site opens like it does after a login; the login page is for someone who signed out, or for when
// demo entry is switched off.
export default defineNuxtRouteMiddleware(async (to) => {
   const auth = useAuthStore();
   await auth.initialize();
   const guestOnly = to.meta.guestOnly === true;

   if (auth.isLoggedIn) {
      return guestOnly ? navigateTo(landingFor(to)) : undefined;
   }

   if (auth.canEnterAsDemo()) {
      try {
         await auth.enterDemo();
         return guestOnly ? navigateTo(landingFor(to)) : undefined;
      } catch {
         // Demo entry is unavailable; the login page takes over
      }
   }

   if (guestOnly) return;
   return navigateTo({ path: "/login", query: to.fullPath === "/" ? {} : { redirect: to.fullPath } });
});
