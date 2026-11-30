import { defineStore } from "pinia";
import type { AxiosInstance } from "axios";
import type { IAuthSession, IAuthUser, IRegisterRequest, IUserPermissions } from "~/core/interfaces/IAuth";

const USER_KEY = "profileUser";
const DEMO_OPT_OUT_KEY = "demoEntryDeclined";

const NO_PERMISSIONS: IUserPermissions = {
   manageSections: false,
   reviewEvaluations: false,
   gradeAllSections: false,
   manageMasterData: false,
};

let authClient: AxiosInstance | null = null;
let autoDemoLogin = true;
let refreshInFlight: Promise<string> | null = null;
let initializing: Promise<void> | null = null;

// Called once by the axios plugin: the auth routes go through a client without the refresh
// interceptor, so a failed refresh can never trigger another refresh
export function configureAuth(options: { client: AxiosInstance; autoDemoLogin: boolean }) {
   authClient = options.client;
   autoDemoLogin = options.autoDemoLogin;
}

function client(): AxiosInstance {
   if (!authClient) throw new Error("[auth] the auth client is not configured");
   return authClient;
}

// JWT segments are base64url without padding, which a plain atob() rejects for some tokens
function decodeJwtSegment(segment: string): Record<string, unknown> {
   const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
   const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
   return JSON.parse(atob(padded));
}

function tokenExpiry(token: string | null): number {
   if (!token) return 0;
   try {
      const exp = decodeJwtSegment(token.split(".")[1] ?? "")["exp"];
      return typeof exp === "number" ? exp * 1000 : 0;
   } catch {
      return 0;
   }
}

// A browser restores sessionStorage for a reopened tab too, so only the navigation type tells a
// refresh apart from a tab that was opened again
function isTabRefresh(): boolean {
   return performance
      .getEntriesByType("navigation")
      .some((entry) => (entry as PerformanceNavigationTiming).type === "reload");
}

const session = {
   get: (key: string) => {
      try {
         return sessionStorage.getItem(key);
      } catch {
         return null;
      }
   },
   set: (key: string, value: string | null) => {
      try {
         if (value === null) sessionStorage.removeItem(key);
         else sessionStorage.setItem(key, value);
      } catch {
         // Storage switched off: every visitor simply gets the demo
      }
   },
};

function readCachedUser(): IAuthUser | null {
   try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as IAuthUser) : null;
   } catch {
      return null;
   }
}

export const useAuthStore = defineStore("auth", {
   state: () => ({
      // Kept in memory only; the session itself lives in an HttpOnly cookie a script cannot read
      accessToken: null as string | null,
      user: readCachedUser(),
      initialized: false,
      demoUnavailable: false,
   }),

   getters: {
      isLoggedIn: (state) => Boolean(state.accessToken && state.user),
      permissions: (state): IUserPermissions => state.user?.permissions ?? NO_PERMISSIONS,
   },

   actions: {
      hasValidToken(): boolean {
         return tokenExpiry(this.accessToken) > Date.now() + 5_000;
      },

      canEnterAsDemo(): boolean {
         return autoDemoLogin && !this.demoUnavailable && session.get(DEMO_OPT_OUT_KEY) === null;
      },

      // A tab that was opened rather than refreshed starts over as a visitor, so the demo greets
      // whoever opens the site next even if the last person in this tab signed out
      initialize(): Promise<void> {
         if (this.initialized) return Promise.resolve();
         initializing ??= (async () => {
            if (!isTabRefresh()) session.set(DEMO_OPT_OUT_KEY, null);
            if (this.user) {
               try {
                  await this.refresh();
               } catch {
                  this.clearSession();
               }
            }
            this.initialized = true;
         })();
         return initializing;
      },

      storeSession(data: IAuthSession) {
         this.accessToken = data.accessToken;
         this.setUser(data.user);
         this.demoUnavailable = false;
         session.set(DEMO_OPT_OUT_KEY, null);
      },

      setUser(user: IAuthUser) {
         this.user = user;
         try {
            localStorage.setItem(USER_KEY, JSON.stringify(user));
         } catch {
            // The profile cache is only a hint that a session may exist
         }
      },

      clearSession() {
         this.accessToken = null;
         this.user = null;
         try {
            localStorage.removeItem(USER_KEY);
         } catch {
            // Nothing cached to remove
         }
      },

      async login(username: string, password: string): Promise<IAuthSession> {
         const res = await client().post("/auth/login", { username, password });
         this.storeSession(res.data.data);
         return res.data.data;
      },

      async register(request: IRegisterRequest): Promise<IAuthSession> {
         const res = await client().post("/auth/register", request);
         this.storeSession(res.data.data);
         return res.data.data;
      },

      async enterDemo(): Promise<IAuthSession> {
         try {
            const res = await client().post("/auth/demo");
            this.storeSession(res.data.data);
            return res.data.data;
         } catch (error) {
            this.demoUnavailable = true;
            throw error;
         }
      },

      // A burst of 401s makes one refresh call; every caller waits on the same attempt
      refresh(): Promise<string> {
         refreshInFlight ??= client()
            .post("/auth/refresh")
            .then((res) => {
               this.storeSession(res.data.data);
               return res.data.data.accessToken as string;
            })
            .finally(() => {
               refreshInFlight = null;
            });
         return refreshInFlight;
      },

      logout() {
         // Declined first: the cleared session sends the app to /login, whose guard reads this flag
         session.set(DEMO_OPT_OUT_KEY, "1");
         client()
            .post("/auth/logout")
            .catch(() => undefined);
         this.clearSession();
      },
   },
});
