// The API reads the real type from the file's bytes; these checks only spare the user a failed upload

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export const DOCUMENT_TYPES = [
   "application/pdf",
   "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
   "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
   "image/png",
   "image/jpeg",
];

export const MAX_AVATAR_MB = 5;
export const MAX_ATTACHMENT_MB = 20;

export const checkFile = (file, types, maxMb) => {
   if (!file) return "file_required";
   if (!types.includes(file.type)) return "file_type";
   if (file.size > maxMb * 1024 * 1024) return "file_size";
   return null;
};

export const toFormData = (file) => {
   const formData = new FormData();
   formData.append("file", file);
   return formData;
};
