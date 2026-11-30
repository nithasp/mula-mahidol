import { useNuxtApp } from "#app";
import type { AxiosResponse } from "axios";

export default function useLookupService() {
   const { $api } = useNuxtApp();

   const getLookups = async () => {
      try {
         const response: AxiosResponse = await $api.get("/lookups");
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("get lookups failed:", error);
         return wrapperErrorResp(error);
      }
   };

   return { getLookups };
}
