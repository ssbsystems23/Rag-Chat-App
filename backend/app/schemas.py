from pydantic import BaseModel


class FolderIndexRequest(BaseModel):
    folder_path: str


class FilesIndexRequest(BaseModel):
    file_paths: list[str]


class IndexResult(BaseModel):
    total_files: int
    indexed_files: int
    skipped_files: int
    total_chunks: int
    errors: list[str]


class ChatRequest(BaseModel):
    query: str
    llm_model: str = "llama3.2"
    top_k: int = 5
    stream: bool = True


class SourceChunk(BaseModel):
    file: str
    page: int
    chunk_preview: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceChunk]


class DeleteFileRequest(BaseModel):
    file_path: str


class IndexedFileInfo(BaseModel):
    file_path: str
    filename: str
    page_count: int
    chunk_count: int
    indexed_at: str
