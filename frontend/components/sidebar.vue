<template>
   <aside class="relative h-full flex flex-col justify-between rounded-[20px]">
      <div :class="[fullSidebar ? '' : 'p-2 pt-4', 'h-full flex flex-col overflow-x-hidden overflow-y-auto']">
         <div :class="[
            !fullSidebar ? '!p-0 !justify-center' : '',
            'border-b border-solid border-b-[#EAECF0] flex items-center justify-between pl-2 pr-3 pt-0 pb-2 mb-2',
         ]">
            <img :src="fullSidebar ? LogoSidebar : LogoMini" alt="MULA Logo"
               :class="[!fullSidebar ? '!w-[30px] !h-[30px]' : '', '']" />
         </div>
         <div id="sidebar-items" class="bg-[#1D4F91] flex-1 flex flex-col px-2 py-6 rounded-[0px_40px_0px_0px]">
            <div id="main-menu" v-for="menu in menus" :key="menu.key"
               :class="[!fullSidebar ? 'flex mb-3' : '', 'select-none']">
               <div id="title"
                  class="w-full cursor-pointer rounded-md transition-colors hover:!bg-[#017DEB] flex justify-between items-center"
                  @click="onMenuClick(menu)">
                  <component :is="menu.subMenus.length ? 'div' : NuxtLink" v-bind="menu.subMenus.length ? {} : { to: menu.path }" :class="[
                     !menu.subMenus.length && isActive(menu.path) ? 'bg-[#13417F]' : '',
                     'text-white w-full rounded-md flex content-center justify-center',
                  ]">
                     <UTooltip v-if="!fullSidebar" :text="$t(menu.textKey)"
                        :popper="{ placement: 'right', arrow: true, offsetDistance: 20 }" :ui="{
                           ring: 'ring-gray-50',
                           shadow: 'shadow-none',
                           base: 'py-[6px] h-auto text-sm text-primary-500',
                           rounded: 'rounded-md',
                           arrow: {
                              base: 'before:w-4 before:h-4',
                              background: 'before:bg-white',
                              ring: 'ring-0 before:ring-[#eaeaea]',
                              shadow: 'before:shadow-none',
                           },
                        }" class="px-3 py-2">
                        <NuxtIcon :name="menu.icon" size="xl" class="text-white" />
                     </UTooltip>
                     <div v-else class="flex items-center gap-3 transition-colors w-full px-3 py-2 rounded-md">
                        <NuxtIcon :name="menu.icon" size="2xl" color="text-white" />
                        <p class="text-sm text-white text-nowrap relative top-[2px]">
                           {{ $t(menu.textKey) }}
                        </p>
                     </div>
                  </component>
                  <img v-if="menu.subMenus.length && fullSidebar" :src="ArrowIcon" alt="Arrow Icon"
                     :class="[openItem === menu.key ? '!rotate-0' : '', 'me-3 rotate-[-180deg] transition-transform']" />
               </div>
               <div v-if="menu.subMenus.length && fullSidebar"
                  :class="[openItem === menu.key ? 'opacity-1' : 'opacity-0 h-0', '[transition:opacity_0.3s,height_0.3s] relative overflow-hidden']"
                  :style="`height: ${openItem === menu.key ? 45 * menu.subMenus.length + 10 : '0'}px;`" :id="menu.key">
                  <div id="sub-menu" v-for="subMenu in menu.subMenus" :key="subMenu.path" class="my-1 h-10">
                     <NuxtLink :to="subMenu.path" class="text-white">
                        <div :class="[
                           isActive(subMenu.path) ? 'bg-[#13417F]' : '',
                           'flex items-center cursor-pointer transition-colors rounded-md hover:bg-[#13417F] h-10 w-full ps-11 pr-3 py-2',
                        ]">
                           <p class="text-sm text-white">{{ $t(subMenu.textKey) }}</p>
                        </div>
                     </NuxtLink>
                  </div>
               </div>
            </div>

            <div class="mt-auto pt-6">
               <div v-if="fullSidebar" class="rounded-xl bg-white/10 p-3">
                  <div class="flex items-center gap-3">
                     <UserAvatar :url="auth.user?.avatarUrl" :name="auth.user?.name" />
                     <div class="min-w-0">
                        <p class="text-sm text-white truncate">{{ auth.user?.name }}</p>
                        <p class="text-xs text-white/70 truncate">{{ auth.user ? $t(`roles.${auth.user.role}`) : "" }}</p>
                     </div>
                  </div>
                  <p v-if="auth.user?.isDemo" class="mt-2 text-[11px] leading-4 text-[#FCE7B2]">{{ $t("demo_badge") }}</p>
                  <div class="grid grid-cols-2 gap-2 mt-3">
                     <button type="button" class="flex items-center justify-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs py-1.5 transition-colors"
                        @click="profileOpen = true">
                        <UIcon name="i-heroicons-user-circle" class="w-4 h-4" /> {{ $t("profile.title") }}
                     </button>
                     <button type="button" class="flex items-center justify-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs py-1.5 transition-colors"
                        @click="isLogoutDialogOpen = true">
                        <UIcon name="i-heroicons-arrow-right-on-rectangle" class="w-4 h-4" /> {{ $t("logout") }}
                     </button>
                  </div>
               </div>
               <div v-else class="flex flex-col items-center gap-3">
                  <button type="button" @click="profileOpen = true" :title="$t('profile.title')">
                     <UserAvatar :url="auth.user?.avatarUrl" :name="auth.user?.name" size="sm" />
                  </button>
                  <UTooltip :text="$t('logout')" :popper="{ placement: 'right' }">
                     <button type="button" class="text-white" @click="isLogoutDialogOpen = true">
                        <UIcon name="i-heroicons-arrow-right-on-rectangle" class="w-5 h-5" />
                     </button>
                  </UTooltip>
               </div>
            </div>
         </div>
      </div>
      <UButton icon="i-heroicons-chevron-double-left" size="lg" color="primary" :class="[
         !fullSidebar ? 'rotate-180 !bottom-[50px]' : '',
         'flex justify-center bg-[#6F4A9E] w-[38px] h-[38px] absolute bottom-[190px] right-[-14px] transition-all duration-300',
      ]" square variant="solid" :ui="{ rounded: 'rounded-full' }" @click="setNavbar(!fullSidebar)" />
   </aside>
   <DialogConfirm :title="$t('logout')" :desc="$t('logout_confirm')" icon="warning" :labelConfirm="$t('logout')"
      :labelCancel="$t('cancel')" :isDialogOpen="isLogoutDialogOpen" :dialogCancel="dialogCancel" :dialogConfirm="dialogConfirm" />
   <ProfileModal v-model:open="profileOpen" />
</template>
<script setup>
import ArrowIcon from "~/assets/icons/arrow-down.png";
import LogoMini from "~/assets/images/logo-mini.png";
import LogoSidebar from "~/assets/images/logo-sidebar.png";
import DialogConfirm from "~/components/dialog/confirm.vue";
import ProfileModal from "~/components/profile/profileModal.vue";
import UserAvatar from "~/components/ui/userAvatar.vue";
import NuxtIcon from "./ui/nuxtIcon.vue";
import { useAuthStore } from "~/stores/auth";

defineProps({
   fullSidebar: Boolean,
   setNavbar: Function,
});

const NuxtLink = resolveComponent("NuxtLink");
const route = useRoute();
const auth = useAuthStore();
const openItem = ref("teaching-schedule");
const profileOpen = ref(false);
const isLogoutDialogOpen = ref(false);

const menus = [
   {
      key: "teaching-schedule",
      textKey: "teaching_schedule_teacher",
      icon: "home",
      path: "/teaching-schedule",
      subMenus: [
         { textKey: "manage_subjects", path: "/teaching-schedule/manage-subjects" },
         { textKey: "teaching_schedule", path: "/teaching-schedule/schedule" },
      ],
   },
   { key: "evaluation", textKey: "evaluation_menu", icon: "bank", path: "/evaluation-educational", subMenus: [] },
   { key: "student-schedule", textKey: "student_schedule", icon: "calendar", path: "/student-schedule", subMenus: [] },
   { key: "master-data", textKey: "master_data.menu", icon: "database", path: "/master-data", subMenus: [] },
];

const isActive = (path) => route.path === path || route.path.startsWith(`${path}/`);

const onMenuClick = (menu) => {
   if (menu.subMenus.length) openItem.value = openItem.value === menu.key ? "" : menu.key;
};

const dialogCancel = () => {
   isLogoutDialogOpen.value = false;
};

const dialogConfirm = () => {
   isLogoutDialogOpen.value = false;
   auth.logout();
   navigateTo("/login");
};
</script>
