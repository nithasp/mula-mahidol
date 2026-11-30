<template>
   <UModal :modelValue="open" @update:modelValue="$emit('update:open', $event)" :ui="{ width: 'sm:max-w-[460px]', rounded: 'rounded-xl' }">
      <div class="p-6">
         <div class="flex items-center justify-between mb-5">
            <h2 class="font-kanit-semibold text-lg text-[#152536]">{{ $t("profile.title") }}</h2>
            <UButton icon="i-heroicons-x-mark-20-solid" variant="ghost" size="sm" square
               class="!bg-transparent hover:!bg-grayy-50 [&_span]:!text-grayy-400" @click="$emit('update:open', false)" />
         </div>

         <div class="flex items-center gap-5">
            <UserAvatar :url="auth.user?.avatarUrl" :name="auth.user?.name" size="xl" />
            <div class="flex flex-col gap-2">
               <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" @change="onFileChosen" />
               <UButton size="sm" icon="i-heroicons-arrow-up-tray" :label="$t('profile.change_photo')" :loading="uploading"
                  @click="fileInput?.click()" />
               <UButton v-if="auth.user?.avatarUrl" size="sm" icon="i-heroicons-trash" :label="$t('profile.remove_photo')"
                  class="!bg-white [&_span]:!text-error-500 border border-error-300 hover:!bg-error-50" :disabled="uploading"
                  @click="removePhoto" />
               <p class="text-xs text-grayy-75">{{ $t("profile.photo_hint", { size: MAX_AVATAR_MB }) }}</p>
            </div>
         </div>

         <UDivider class="my-5" />

         <div class="grid grid-cols-2 gap-3">
            <Input :label="$t('profile.first_name')" v-model="form.firstName" />
            <Input :label="$t('profile.last_name')" v-model="form.lastName" />
            <Input :label="$t('profile.username')" :modelValue="auth.user?.username" disabled />
            <Input :label="$t('profile.role')" :modelValue="$t(`roles.${auth.user?.role}`)" disabled />
         </div>
         <p v-if="auth.user?.isDemo" class="text-xs text-grayy-75 mt-3">{{ $t("profile.demo_note") }}</p>

         <div class="flex justify-end gap-2 mt-6">
            <UButton :label="$t('close')" class="!bg-white [&_span]:!text-grayy-400 border border-grayy-100 hover:!bg-grayy-50"
               @click="$emit('update:open', false)" />
            <UButton :label="$t('save')" :loading="saving" :disabled="!form.firstName.trim() || !form.lastName.trim()"
               @click="saveProfile" />
         </div>
      </div>
   </UModal>
</template>

<script setup>
import Input from "~/components/form/u-input.vue";
import UserAvatar from "~/components/ui/userAvatar.vue";
import useProfileService from "~/core/services/profile";
import { useAuthStore } from "~/stores/auth";

const props = defineProps({ open: Boolean });
defineEmits(["update:open"]);

const { t } = useI18n();
const auth = useAuthStore();
const profileService = useProfileService();
const { showError, showSuccess } = useApiMessage();

const fileInput = ref(null);
const uploading = ref(false);
const saving = ref(false);
const form = ref({ firstName: "", lastName: "" });

watch(
   () => props.open,
   (open) => {
      if (open) form.value = { firstName: auth.user?.firstName ?? "", lastName: auth.user?.lastName ?? "" };
   }
);

const onFileChosen = async (event) => {
   const file = event.target.files?.[0];
   event.target.value = "";
   const problem = checkFile(file, IMAGE_TYPES, MAX_AVATAR_MB);
   if (problem) {
      showError({ code: problem });
      return;
   }
   uploading.value = true;
   const res = await profileService.uploadAvatar(file);
   uploading.value = false;
   if (res.statusCode === 200) {
      auth.setUser(res.data);
      showSuccess(t("profile.photo_saved"));
   } else {
      showError(res);
   }
};

const removePhoto = async () => {
   uploading.value = true;
   const res = await profileService.removeAvatar();
   uploading.value = false;
   if (res.statusCode === 200) auth.setUser(res.data);
   else showError(res);
};

const saveProfile = async () => {
   saving.value = true;
   const res = await profileService.updateProfile({ firstName: form.value.firstName.trim(), lastName: form.value.lastName.trim() });
   saving.value = false;
   if (res.statusCode === 200) {
      auth.setUser(res.data);
      showSuccess(t("profile.saved"));
   } else {
      showError(res);
   }
};
</script>
