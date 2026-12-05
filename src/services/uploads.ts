import { api, fileToBase64 } from "./api";

export interface UploadResult {
  id: string;
  kind: string;
  fileName: string;
  mime: string;
  sizeBytes: number;
  url: string;
  visibility: string;
}

export const uploadService = {
  async upload(file: File, kind: "license" | "logo" | "cover" | "image" | "event_media"): Promise<UploadResult> {
    const dataBase64 = await fileToBase64(file);
    return api<UploadResult>("/uploads", {
      method: "POST",
      body: { kind, fileName: file.name, mime: file.type || "application/octet-stream", dataBase64, visibility: kind === "license" ? "private" : "public" },
    });
  },
  url(id: string): string {
    return `${import.meta.env.VITE_API_BASE_URL || "/api"}/uploads/${id}`;
  },
};
