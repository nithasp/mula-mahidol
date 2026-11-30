import { useNuxtApp } from "#app";
import type { AxiosResponse } from "axios";
import type { IEvaluationSummary, IScoreRow, IWeights } from "../interfaces/IEvaluation";
import useGraphql from "./graphql";

// File URLs come back absolute ("/api/v1/..." or https://api.../api/v1/...); they are read through
// the same client so the access token goes with them
export const apiPath = (url: string): string => url.replace(/^.*?\/api\/v1(?=\/)/, "");

export default function useEvaluationService() {
   const { $api } = useNuxtApp();
   const { request } = useGraphql();

   const getEvaluations = async (filter = {}) => {
      try {
         const filterParams = convertObjToQueryString(filter);
         const response: AxiosResponse = await $api.get(`/evaluations?${filterParams}`);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("get evaluations failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const getSummary = (filter: { academicYear?: number | ""; semester?: number | ""; teacherId?: number | "" }) => {
      const clean = Object.fromEntries(Object.entries(filter).filter(([, value]) => value !== ""));
      return request<{ evaluationSummary: IEvaluationSummary }>(
         `query evaluationSummary($filter: EvaluationFilter) {
            evaluationSummary(filter: $filter) { total notStarted draft submitted approved returned }
         }`,
         { filter: clean },
      );
   };

   const getEvaluation = async (evaluationId: number) => {
      try {
         const response: AxiosResponse = await $api.get(`/evaluations/${evaluationId}`);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("get evaluation failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const saveScores = async (evaluationId: number, body: { weights?: IWeights; scores: IScoreRow[] }) => {
      try {
         const response: AxiosResponse = await $api.put(`/evaluations/${evaluationId}/scores`, body);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("save scores failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const transition = async (evaluationId: number, action: "submit" | "approve" | "return", comment?: string) => {
      try {
         const response: AxiosResponse = await $api.post(`/evaluations/${evaluationId}/${action}`, comment ? { comment } : {});
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error(`${action} evaluation failed:`, error);
         return wrapperErrorResp(error);
      }
   };

   const exportEvaluation = async (evaluationId: number, lang: string) => {
      try {
         const response: AxiosResponse = await $api.get(`/evaluations/${evaluationId}/export?lang=${lang}`, { responseType: "blob" });
         saveBlob(response.data, "grades.csv", response.headers["content-disposition"]);
         return { statusCode: 200, message: "success", data: null };
      } catch (error) {
         console.error("export evaluation failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const uploadAttachment = async (evaluationId: number, file: File) => {
      try {
         const response: AxiosResponse = await $api.post(`/evaluations/${evaluationId}/attachments`, toFormData(file), {
            headers: { "Content-Type": "multipart/form-data" },
         });
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("upload attachment failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const deleteAttachment = async (evaluationId: number, attachmentId: number) => {
      try {
         const response: AxiosResponse = await $api.delete(`/evaluations/${evaluationId}/attachments/${attachmentId}`);
         return wrapperSuccessResp(response.data);
      } catch (error) {
         console.error("delete attachment failed:", error);
         return wrapperErrorResp(error);
      }
   };

   const downloadAttachment = async (downloadUrl: string, fileName: string) => {
      try {
         const response: AxiosResponse = await $api.get(apiPath(downloadUrl), { responseType: "blob" });
         saveBlob(response.data, fileName, response.headers["content-disposition"]);
         return { statusCode: 200, message: "success", data: null };
      } catch (error) {
         console.error("download attachment failed:", error);
         return wrapperErrorResp(error);
      }
   };

   return {
      getEvaluations,
      getSummary,
      getEvaluation,
      saveScores,
      submit: (id: number) => transition(id, "submit"),
      approve: (id: number, comment?: string) => transition(id, "approve", comment),
      returnForRevision: (id: number, comment: string) => transition(id, "return", comment),
      exportEvaluation,
      uploadAttachment,
      deleteAttachment,
      downloadAttachment,
   };
}
