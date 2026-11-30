<template>
   <main class="relative min-h-screen bg-[url('~/assets/images/login/mula-login-bg.jpg')] bg-cover bg-center">
      <div class="lang absolute top-4 right-4 flex gap-1">
         <ToggleLanguage />
      </div>
      <div class="min-h-screen flex items-center justify-items-center px-4 py-10 text-[#333333]">
         <div class="rounded-[22px] bg-white m-auto px-6 sm:px-[51px] py-6 max-w-[579px] w-full text-center">
            <div v-if="loginStep === 'choose'">
               <img :src="MulaLogo" alt="mula-logo" class="mx-auto" />
               <div>
                  <h1 class="font-kanit-semibold text-[26px] mt-8 mb-6">{{ $t("login_title") }}</h1>
                  <p class="font-kanit-medium text-xl mb-8">{{ $t("login_desc") }}</p>
                  <div class="grid grid-cols-[1fr_65px_1fr]">
                     <div>
                        <h2 class="font-kanit-medium text-xl">{{ $t("personnel") }}</h2>
                        <UButton size="xl" variant="solid" :label="$t('login_text')" block
                           class="rounded-lg mt-2 font-kanit-semibold" @click="loginStep = 'login'" />
                     </div>
                     <div class="relative">
                        <div
                           class="text-[#BEBEBE] text-xs bg-white absolute -translate-x-2/4 -translate-y-2/4 p-1 left-2/4 top-2/4">
                           {{ $t("or") }}</div>
                        <div class="line h-full w-[1px] bg-[#BEBEBE] mx-auto"></div>
                     </div>
                     <div>
                        <h2 class="font-kanit-medium text-xl">{{ $t("student") }}</h2>
                        <UButton size="xl" variant="solid" :label="$t('student_schedule')" block :loading="isDemoLoading"
                           class="rounded-lg mt-2 font-kanit-semibold" @click="openStudentSchedule" />
                     </div>
                  </div>
                  <div class="version text-center text-sm text-[#58585C] mt-4">{{ deployment.version }}</div>
               </div>
            </div>

            <div v-else-if="loginStep === 'login'" class="text-left">
               <img :src="MulaLogo" alt="mula-logo" class="mx-auto w-[150px]" />
               <h1 class="font-kanit-semibold text-[22px] text-center mt-5">{{ $t("auth.sign_in_title") }}</h1>
               <p class="text-sm text-center text-grayy-75 mt-1 mb-6">{{ $t("auth.sign_in_subtitle") }}</p>
               <form class="grid gap-4" @submit.prevent="submitLogin" novalidate>
                  <Input :label="$t('auth.username')" v-model="loginForm.username" :placeholder="$t('auth.username')"
                     customIcon="user" :helpText="loginErrors.username" />
                  <InputPassword :label="$t('auth.password')" v-model="loginForm.password" :placeholder="$t('auth.password')"
                     customIcon="unlock" :error="loginErrors.password" />
                  <UButton type="submit" size="xl" block :loading="isLoading" :disabled="isDemoLoading"
                     :label="$t('login_text')" class="rounded-lg mt-1" />
               </form>

               <template v-if="demoEnabled">
                  <div class="flex items-center gap-3 my-5 text-xs text-[#BEBEBE]">
                     <span class="h-px flex-1 bg-[#E4E4E4]"></span>{{ $t("or") }}<span class="h-px flex-1 bg-[#E4E4E4]"></span>
                  </div>
                  <UButton size="xl" block icon="i-heroicons-sparkles" :label="$t('auth.explore_demo')" :loading="isDemoLoading"
                     :disabled="isLoading" @click="enterDemo"
                     class="rounded-lg !bg-white [&_span]:!text-primaryy-500 border border-primaryy-500 hover:!bg-[#FBF6EA]" />
                  <p class="text-xs text-center text-grayy-75 mt-2">{{ $t("auth.explore_demo_hint") }}</p>
               </template>

               <div class="flex items-center justify-between text-sm mt-6">
                  <button type="button" class="text-grayy-75 hover:text-[#152536] flex items-center gap-1" @click="loginStep = 'choose'">
                     <UIcon name="i-heroicons-chevron-left-20-solid" class="w-4 h-4" />{{ $t("back") }}
                  </button>
                  <p class="text-grayy-75">
                     {{ $t("auth.no_account") }}
                     <button type="button" class="text-primaryy-500 font-kanit-medium hover:underline" @click="loginStep = 'register'">
                        {{ $t("auth.register") }}
                     </button>
                  </p>
               </div>
            </div>

            <div v-else-if="loginStep === 'register'" class="text-left">
               <img :src="MulaLogo" alt="mula-logo" class="mx-auto w-[130px]" />
               <h1 class="font-kanit-semibold text-[22px] text-center mt-5">{{ $t("auth.register_title") }}</h1>
               <p class="text-sm text-center text-grayy-75 mt-1 mb-6">{{ $t("auth.register_subtitle") }}</p>
               <form class="grid grid-cols-2 gap-4" @submit.prevent="submitRegister" novalidate>
                  <Input :label="$t('profile.first_name')" v-model="registerForm.firstName" :helpText="registerErrors.firstName" />
                  <Input :label="$t('profile.last_name')" v-model="registerForm.lastName" :helpText="registerErrors.lastName" />
                  <Input class="col-span-2" :label="$t('auth.username')" v-model="registerForm.username" customIcon="user"
                     :helpText="registerErrors.username" />
                  <InputPassword :label="$t('auth.password')" v-model="registerForm.password" autocomplete="new-password"
                     :error="registerErrors.password" />
                  <InputPassword :label="$t('auth.confirm_password')" v-model="registerForm.confirmPassword"
                     autocomplete="new-password" :error="registerErrors.confirmPassword" />
                  <UButton type="submit" size="xl" block :loading="isLoading" :label="$t('auth.create_account')"
                     class="rounded-lg col-span-2 mt-1" />
               </form>
               <p class="text-sm text-center text-grayy-75 mt-6">
                  {{ $t("auth.have_account") }}
                  <button type="button" class="text-primaryy-500 font-kanit-medium hover:underline" @click="loginStep = 'login'">
                     {{ $t("login_text") }}
                  </button>
               </p>
            </div>

            <div v-else class="h-[450px] flex items-center justify-center">
               <div>
                  <img :src="IconLoading" alt="icon-loading" class="mx-auto" />
                  <h1 class="font-kanit-medium text-xl mt-8 mb-4">{{ $t("auth.signing_in") }}</h1>
                  <h2 class="text-xl">Loading.....</h2>
               </div>
            </div>
         </div>
      </div>
   </main>
</template>

<script setup lang="ts">
import MulaLogo from "~/assets/images/login/mula-logo.png";
import IconLoading from "~/assets/images/loading_mula_forever.gif";
import deployment from "~/deployment.config.js";
import ToggleLanguage from "~/components/ui/toggleLanguage.vue";
import Input from "~/components/form/u-input.vue";
import InputPassword from "~/components/form/u-input-password.vue";
import { LANDING_PAGE } from "~/core/constants";
import { useAuthStore } from "~/stores/auth";

definePageMeta({
   layout: false,
   guestOnly: true,
});

type Step = "choose" | "login" | "register" | "loading";

const { t } = useI18n();
const route = useRoute();
const config = useRuntimeConfig();
const auth = useAuthStore();
const toast = useToast();
const { messageOf } = useApiMessage();

const demoEnabled = config.public.autoDemoLogin;
const loginStep = ref<Step>(route.query.redirect ? "login" : "choose");
const isLoading = ref(false);
const isDemoLoading = ref(false);

const loginForm = ref({ username: "", password: "" });
const loginErrors = ref<Record<string, string>>({});
const registerForm = ref({ firstName: "", lastName: "", username: "", password: "", confirmPassword: "" });
const registerErrors = ref<Record<string, string>>({});

const pendingTarget = ref<string | null>(null);

const target = (fallback = LANDING_PAGE) => {
   if (pendingTarget.value) return pendingTarget.value;
   const redirect = route.query.redirect;
   return typeof redirect === "string" && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : fallback;
};

const finish = (path: string) => {
   loginStep.value = "loading";
   setTimeout(() => navigateTo(path, { replace: true }), 900);
};

const errorText = (error: unknown) => {
   const res = wrapperErrorResp(error);
   return res.code === "invalid_credentials" ? t("login_error_message") : messageOf(res);
};

const submitLogin = async () => {
   const { username, password } = loginForm.value;
   loginErrors.value = {
      ...(username.trim() ? {} : { username: t("required") }),
      ...(password ? {} : { password: t("required") }),
   };
   if (Object.keys(loginErrors.value).length || isLoading.value) return;

   isLoading.value = true;
   try {
      const session = await auth.login(username.trim(), password);
      toast.add({ title: t("auth.welcome_back", { name: session.user.name }), color: "green" });
      finish(target());
   } catch (error) {
      loginForm.value.password = "";
      toast.add({ title: t("login_error_title"), description: errorText(error), color: "red" });
   } finally {
      isLoading.value = false;
   }
};

const submitRegister = async () => {
   const form = registerForm.value;
   const errors: Record<string, string> = {};
   if (!form.firstName.trim()) errors.firstName = t("required");
   if (!form.lastName.trim()) errors.lastName = t("required");
   if (form.username.trim().length < 3) errors.username = t("auth.username_rule");
   if (form.password.length < 8) errors.password = t("auth.password_rule");
   if (form.confirmPassword !== form.password) errors.confirmPassword = t("auth.password_mismatch");
   registerErrors.value = errors;
   if (Object.keys(errors).length || isLoading.value) return;

   isLoading.value = true;
   try {
      const session = await auth.register({
         firstName: form.firstName.trim(),
         lastName: form.lastName.trim(),
         username: form.username.trim(),
         password: form.password,
      });
      toast.add({ title: t("auth.account_created", { name: session.user.name }), color: "green" });
      finish(target());
   } catch (error) {
      toast.add({ title: t("login_error_title"), description: errorText(error), color: "red" });
   } finally {
      isLoading.value = false;
   }
};

// The same entry the route guard makes on a fresh tab, offered again to someone who signed out
const enterDemo = async (path = target()) => {
   if (isLoading.value || isDemoLoading.value) return;
   isDemoLoading.value = true;
   try {
      const session = await auth.enterDemo();
      toast.add({ title: t("auth.browsing_as", { name: session.user.name }), color: "green" });
      finish(path);
   } catch (error) {
      toast.add({ title: t("auth.demo_unavailable"), description: messageOf(wrapperErrorResp(error)), color: "red" });
   } finally {
      isDemoLoading.value = false;
   }
};

// Students do not sign in: the schedule opens with the shared guest session, which is what lets
// every API call still carry an access token
const openStudentSchedule = () => {
   if (demoEnabled) {
      enterDemo("/student-schedule");
      return;
   }
   pendingTarget.value = "/student-schedule";
   loginStep.value = "login";
   toast.add({ title: t("auth.login_for_schedule"), color: "orange" });
};
</script>
