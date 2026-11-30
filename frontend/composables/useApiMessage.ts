const EXPLAINED_BY_API = new Set(["invalid_request", "conflict", "incomplete_scores", "bad_request"]);

export function useApiMessage() {
   const { t, te } = useI18n();
   const toast = useToast();

   const messageOf = (res: { code?: string; message?: string }): string => {
      const code = res.code || "unknown_error";
      const key = `errors.${code}`;
      if (!te(key)) return res.message || t("errors.unknown_error");
      return EXPLAINED_BY_API.has(code) && res.message ? `${t(key)}: ${res.message}` : t(key);
   };

   const showError = (res: { code?: string; message?: string }) => {
      toast.add({ title: messageOf(res), color: "red", timeout: 6000 });
   };

   const showSuccess = (title: string) => {
      toast.add({ title, color: "green" });
   };

   return { messageOf, showError, showSuccess };
}
