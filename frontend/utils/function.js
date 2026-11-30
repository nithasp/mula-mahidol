export const wrapperSuccessResp = (resp) => {
   return {
      statusCode: resp?.status ?? 200,
      message: resp?.message ?? "success",
      data: resp?.data,
      translation: "",
   };
};

// A request that never reached the API (offline, server down) has no response; it is reported with
// status 0 instead of throwing while the error is being read
export const wrapperErrorResp = (error) => {
   const response = error?.response;
   const body = response && typeof response.data === "object" && response.data !== null ? response.data : null;
   return {
      statusCode: response?.status ?? 0,
      message: body?.message ?? error?.message ?? "",
      code: body?.code ?? (response ? "unknown_error" : "network_error"),
      details: body?.details ?? null,
      data: {},
      translation: "",
   };
};

export const formatFileSize = (size) => {
   const units = ["bytes", "KB", "MB", "GB", "TB"];
   let index = 0;
   let formattedSize = size;

   while (formattedSize >= 1024 && index < units.length - 1) {
      formattedSize /= 1024;
      index++;
   }

   return `${formattedSize?.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
};

export const convertObjToQueryString = (params) => {
   const queryString = Object.keys(params)
      .filter((key) => params[key] !== "" && params[key] !== 0 && params[key] !== null && params[key] !== undefined)
      .map((key) => encodeURIComponent(key) + "=" + encodeURIComponent(params[key]))
      .join("&");

   return queryString;
};

export const getNumCountPagination = (index, currentPage, pageSize) => {
   const baseIndex = (currentPage - 1) * pageSize;
   const rowNumber = baseIndex + index + 1;
   return rowNumber;
};

export const debounce = (fn, delay) => {
   let timeout;
   return function (...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => fn.apply(this, args), delay);
   };
};

export const saveBlob = (blob, fallbackName, disposition) => {
   const match = /filename\*=UTF-8''([^;]+)/i.exec(disposition || "") || /filename="([^"]+)"/i.exec(disposition || "");
   const fileName = match ? decodeURIComponent(match[1]) : fallbackName;
   const url = URL.createObjectURL(blob);
   const link = document.createElement("a");
   link.href = url;
   link.download = fileName;
   document.body.appendChild(link);
   link.click();
   link.remove();
   setTimeout(() => URL.revokeObjectURL(url), 1000);
};
