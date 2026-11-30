import { useNuxtApp } from "#app";
import type { AxiosResponse } from "axios";
import type { ISectionRequest } from "../interfaces/ISection";

export default function useSectionService() {
   const { $api } = useNuxtApp();

   const getSections = async (filter = {}) => {
      try {
         const filterParams = convertObjToQueryString(filter);
         const response: AxiosResponse = await $api.get(`/sections?${filterParams}`);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("get sections failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const getSection = async (sectionId: number) => {
      try {
         const response: AxiosResponse = await $api.get(`/sections/${sectionId}`);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("get section failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const createSection = async (body: ISectionRequest) => {
      try {
         const response: AxiosResponse = await $api.post("/sections", { ...body });
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("create section failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const updateSection = async (sectionId: number, body: ISectionRequest) => {
      try {
         const response: AxiosResponse = await $api.put(`/sections/${sectionId}`, { ...body });
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("update section failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const deleteSection = async (sectionId: number) => {
      try {
         const response: AxiosResponse = await $api.delete(`/sections/${sectionId}`);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("delete section failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const exportSections = async (filter = {}) => {
      try {
         const filterParams = convertObjToQueryString(filter);
         const response: AxiosResponse = await $api.get(`/sections/export?${filterParams}`, { responseType: "blob" });
         saveBlob(response.data, "mula-sections.csv", response.headers["content-disposition"]);
         return { statusCode: 200, message: "success", data: null };
      } catch (error) {
         console.error("export sections failed:", error);
         return wrapperErrorResp(error);
      }
   };

   return {
      getSections,
      getSection,
      createSection,
      updateSection,
      deleteSection,
      exportSections,
   };
}
