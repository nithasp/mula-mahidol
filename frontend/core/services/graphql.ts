import { useNuxtApp } from "#app";

const CODE_ALIASES: Record<string, string> = {
   bad_user_input: "invalid_request",
   bad_request: "invalid_request",
   unauthenticated: "token_invalid",
};

// GraphQL answers business errors with HTTP 200 and an errors array; they are reported in the same
// shape as a failed REST call so pages handle both alike
export default function useGraphql() {
   const { $api } = useNuxtApp();

   const request = async <T>(query: string, variables: Record<string, unknown> = {}) => {
      try {
         const response = await $api.post("/graphql", { query, variables });
         const error = response.data.errors?.[0];
         if (error) {
            const code = String(error.extensions?.code ?? "graphql_error").toLowerCase();
            return {
               statusCode: Number(error.extensions?.statusCode ?? 400),
               message: error.message as string,
               code: CODE_ALIASES[code] ?? code,
               details: error.extensions?.details ?? null,
               data: null as T | null,
            };
         }
         return { statusCode: 200, message: "success", code: "", details: null, data: response.data.data as T };
      } catch (error) {
         return { ...wrapperErrorResp(error), data: null as T | null };
      }
   };

   return { request };
}
