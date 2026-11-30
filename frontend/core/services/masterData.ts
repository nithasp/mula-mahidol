import { useNuxtApp } from "#app";
import type { AxiosResponse } from "axios";
import type { IMasterDataFilter, IMasterForm, MasterDataKind } from "../interfaces/IMasterData";

export default function useMasterDataService() {
   const { $api } = useNuxtApp();

   const getRecords = async (kind: MasterDataKind, filter: IMasterDataFilter) => {
      try {
         const response: AxiosResponse = await $api.get(`/master-data/${kind}?${convertObjToQueryString(filter)}`);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error(`get ${kind} failed:`, error);
         return wrapperErrorResp(error);
      }
   };

   const createRecord = async (kind: MasterDataKind, body: IMasterForm) => {
      try {
         const response: AxiosResponse = await $api.post(`/master-data/${kind}`, body);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error(`create ${kind} failed:`, error);
         return wrapperErrorResp(error);
      }
   };

   const updateRecord = async (kind: MasterDataKind, id: number, body: IMasterForm) => {
      try {
         const response: AxiosResponse = await $api.put(`/master-data/${kind}/${id}`, body);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error(`update ${kind} failed:`, error);
         return wrapperErrorResp(error);
      }
   };

   const deleteRecord = async (kind: MasterDataKind, id: number) => {
      try {
         const response: AxiosResponse = await $api.delete(`/master-data/${kind}/${id}`);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error(`delete ${kind} failed:`, error);
         return wrapperErrorResp(error);
      }
   };

   return { getRecords, createRecord, updateRecord, deleteRecord };
}
