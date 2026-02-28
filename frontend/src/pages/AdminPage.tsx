import { useState, useEffect } from "react";
import {
  indexFolder,
  indexFiles,
  getIndexStatus,
  deleteFile,
  clearAllIndex,
  type IndexResult,
  type IndexedFileInfo,
} from "../services/api";

export default function AdminPage() {
  const [folderPath, setFolderPath] = useState("");
  const [filePaths, setFilePaths] = useState<string[]>([""]);
  const [folderResult, setFolderResult] = useState<IndexResult | null>(null);
  const [filesResult, setFilesResult] = useState<IndexResult | null>(null);
  const [indexedFiles, setIndexedFiles] = useState<IndexedFileInfo[]>([]);
  const [selectedFile, setSelectedFile] = useState("");
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  const fetchStatus = async () => {
    try {
      const res = await getIndexStatus();
      setIndexedFiles(res.data);
    } catch {
      setError("Failed to fetch indexed files");
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleIndexFolder = async () => {
    if (!folderPath.trim()) return;
    setLoading("folder");
    setError("");
    setFolderResult(null);
    try {
      const res = await indexFolder(folderPath.trim());
      setFolderResult(res.data);
      fetchStatus();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to index folder");
    } finally {
      setLoading("");
    }
  };

  const handleIndexFiles = async () => {
    const paths = filePaths.filter((p) => p.trim());
    if (paths.length === 0) return;
    setLoading("files");
    setError("");
    setFilesResult(null);
    try {
      const res = await indexFiles(paths);
      setFilesResult(res.data);
      fetchStatus();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to index files");
    } finally {
      setLoading("");
    }
  };

  const handleDeleteFile = async () => {
    if (!selectedFile) return;
    if (!confirm(`Delete all chunks for "${selectedFile}"?`)) return;
    setLoading("delete");
    setError("");
    try {
      await deleteFile(selectedFile);
      setSelectedFile("");
      fetchStatus();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to delete file");
    } finally {
      setLoading("");
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Are you sure you want to clear ALL indexed documents?")) return;
    setLoading("clear");
    setError("");
    try {
      await clearAllIndex();
      setIndexedFiles([]);
      setSelectedFile("");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to clear index");
    } finally {
      setLoading("");
    }
  };

  const addFilePath = () => setFilePaths([...filePaths, ""]);
  const updateFilePath = (i: number, val: string) => {
    const updated = [...filePaths];
    updated[i] = val;
    setFilePaths(updated);
  };
  const removeFilePath = (i: number) => {
    if (filePaths.length <= 1) return;
    setFilePaths(filePaths.filter((_, idx) => idx !== i));
  };

  const ResultCard = ({ result }: { result: IndexResult }) => (
    <div className="mt-3 rounded-lg bg-green-50 p-4 dark:bg-green-900/20">
      <div className="grid grid-cols-2 gap-2 text-sm">
        <span>Total files: <strong>{result.total_files}</strong></span>
        <span>Indexed: <strong>{result.indexed_files}</strong></span>
        <span>Skipped: <strong>{result.skipped_files}</strong></span>
        <span>Chunks created: <strong>{result.total_chunks}</strong></span>
      </div>
      {result.errors.length > 0 && (
        <div className="mt-2 text-sm text-red-600 dark:text-red-400">
          <p className="font-semibold">Errors:</p>
          {result.errors.map((e, i) => (
            <p key={i}>{e}</p>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin — Document Indexing</h1>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Section 1: Index by Folder */}
      <section className="rounded-lg border border-gray-200 p-5 dark:border-gray-700">
        <h2 className="mb-3 text-lg font-semibold text-gray-800 dark:text-gray-200">Index by Folder Path</h2>
        <div className="flex gap-3">
          <input
            type="text"
            value={folderPath}
            onChange={(e) => setFolderPath(e.target.value)}
            placeholder="e.g. C:\Users\Raghu\Documents\pdfs"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
          <button
            onClick={handleIndexFolder}
            disabled={loading === "folder"}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading === "folder" ? (
              <span className="flex items-center gap-2">
                <Spinner /> Indexing...
              </span>
            ) : (
              "Index Folder"
            )}
          </button>
        </div>
        {folderResult && <ResultCard result={folderResult} />}
      </section>

      {/* Section 2: Index Individual Files */}
      <section className="rounded-lg border border-gray-200 p-5 dark:border-gray-700">
        <h2 className="mb-3 text-lg font-semibold text-gray-800 dark:text-gray-200">Index Individual Files</h2>
        <div className="space-y-2">
          {filePaths.map((fp, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="text"
                value={fp}
                onChange={(e) => updateFilePath(i, e.target.value)}
                placeholder="Absolute path to PDF file"
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              />
              {filePaths.length > 1 && (
                <button
                  onClick={() => removeFilePath(i)}
                  className="rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-3">
          <button
            onClick={addFilePath}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            + Add File Path
          </button>
          <button
            onClick={handleIndexFiles}
            disabled={loading === "files"}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading === "files" ? (
              <span className="flex items-center gap-2">
                <Spinner /> Indexing...
              </span>
            ) : (
              "Index Files"
            )}
          </button>
        </div>
        {filesResult && <ResultCard result={filesResult} />}
      </section>

      {/* Section 3: Indexed Files List */}
      <section className="rounded-lg border border-gray-200 p-5 dark:border-gray-700">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Indexed Files</h2>
          <button
            onClick={handleClearAll}
            disabled={loading === "clear" || indexedFiles.length === 0}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {loading === "clear" ? "Clearing..." : "Clear All"}
          </button>
        </div>

        {indexedFiles.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No files indexed yet.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-400">
                  <tr>
                    <th className="pb-2 pr-4">Filename</th>
                    <th className="pb-2 pr-4">Pages</th>
                    <th className="pb-2 pr-4">Chunks</th>
                    <th className="pb-2">Indexed At</th>
                  </tr>
                </thead>
                <tbody className="text-gray-800 dark:text-gray-200">
                  {indexedFiles.map((f) => (
                    <tr key={f.file_path} className="border-b border-gray-100 dark:border-gray-800">
                      <td className="py-2 pr-4">{f.filename}</td>
                      <td className="py-2 pr-4">{f.page_count}</td>
                      <td className="py-2 pr-4">{f.chunk_count}</td>
                      <td className="py-2">{new Date(f.indexed_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Delete by dropdown */}
            <div className="mt-4 flex items-center gap-3">
              <select
                value={selectedFile}
                onChange={(e) => setSelectedFile(e.target.value)}
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                <option value="">Select a file to remove...</option>
                {indexedFiles.map((f) => (
                  <option key={f.file_path} value={f.file_path}>
                    {f.filename}
                  </option>
                ))}
              </select>
              <button
                onClick={handleDeleteFile}
                disabled={!selectedFile || loading === "delete"}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {loading === "delete" ? "Removing..." : "Remove"}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
