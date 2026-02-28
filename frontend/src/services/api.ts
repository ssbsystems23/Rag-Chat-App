import axios from "axios";

const API_BASE = "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE,
});

// Indexing APIs
export const indexFolder = (folderPath: string) =>
  api.post("/api/index/folder", { folder_path: folderPath });

export const indexFiles = (filePaths: string[]) =>
  api.post("/api/index/files", { file_paths: filePaths });

export const getIndexStatus = () =>
  api.get("/api/index/status");

export const deleteFile = (filePath: string) =>
  api.delete("/api/index/file", { data: { file_path: filePath } });

export const clearAllIndex = () =>
  api.delete("/api/index/all");

// Chat APIs
export const chatQuery = (query: string, llmModel: string, topK: number) =>
  api.post("/api/chat/query", {
    query,
    llm_model: llmModel,
    top_k: topK,
    stream: false,
  });

export const getModels = () =>
  api.get("/api/chat/models");

// SSE streaming chat
export function streamChat(
  query: string,
  llmModel: string,
  topK: number,
  onContent: (text: string) => void,
  onDone: (sources: SourceChunk[]) => void,
  onError: (error: string) => void,
): AbortController {
  const controller = new AbortController();

  fetch(`${API_BASE}/api/chat/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      llm_model: llmModel,
      top_k: topK,
      stream: true,
    }),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        const err = await response.json().catch(() => ({ detail: "Request failed" }));
        onError(err.detail || "Request failed");
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        onError("No response stream");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === "content") {
                onContent(data.content);
              } else if (data.type === "done") {
                onDone(data.sources || []);
              }
            } catch {
              // skip malformed lines
            }
          }
        }
      }
    })
    .catch((err) => {
      if (err.name !== "AbortError") {
        onError(err.message || "Stream error");
      }
    });

  return controller;
}

// Types
export interface SourceChunk {
  file: string;
  page: number;
  chunk_preview: string;
}

export interface IndexResult {
  total_files: number;
  indexed_files: number;
  skipped_files: number;
  total_chunks: number;
  errors: string[];
}

export interface IndexedFileInfo {
  file_path: string;
  filename: string;
  page_count: number;
  chunk_count: number;
  indexed_at: string;
}
