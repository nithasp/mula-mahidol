import { useNuxtApp } from "#app";
import type { AxiosResponse } from "axios";
import { apiPath } from "./evaluation";

const imageCache = new Map<string, Promise<string | null>>();

export default function useProfileService() {
   const { $api } = useNuxtApp();

   const updateProfile = async (body: { firstName: string; lastName: string }) => {
      try {
         const response: AxiosResponse = await $api.patch("/users/me", body);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("update profile failed:", error);
         return wrapperErrorResp(error);
      }
   };

   // Stored by the API in Cloudflare R2 (or on its local disk in development)
   const uploadAvatar = async (file: File) => {
      try {
         const response: AxiosResponse = await $api.put("/users/me/avatar", toFormData(file), {
            headers: { "Content-Type": "multipart/form-data" },
         });
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("upload avatar failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const removeAvatar = async () => {
      try {
         const response: AxiosResponse = await $api.delete("/users/me/avatar");
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("remove avatar failed:", error);
         return wrapperErrorResp(error);
      }
   };

   // An <img> cannot send the access token, so the photo is fetched with it and shown from a blob
   const imageUrl = (url: string): Promise<string | null> => {
      if (!imageCache.has(url)) {
         imageCache.set(
            url,
            $api
               .get(apiPath(url), { responseType: "blob" })
               .then((response: AxiosResponse) => URL.createObjectURL(response.data))
               .catch(() => {
                  imageCache.delete(url);
                  return null;
               }),
         );
      }
      return imageCache.get(url)!;
   };

   return { updateProfile, uploadAvatar, removeAvatar, imageUrl };
}
