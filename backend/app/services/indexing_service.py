import hashlib
import os
from datetime import datetime, timezone
from pathlib import Path

from langchain_community.document_loaders import PyPDFLoader
from langchain_ollama import OllamaEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
import chromadb

from app.config import (
    CHROMA_PERSIST_DIR,
    COLLECTION_NAME,
    CHUNK_SIZE,
    CHUNK_OVERLAP,
    EMBED_MODEL,
    OLLAMA_BASE_URL,
)
from app.schemas import IndexResult, IndexedFileInfo


def _get_chroma_client():
    return chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)


def _get_or_create_collection():
    client = _get_chroma_client()
    return client.get_or_create_collection(name=COLLECTION_NAME)


def _get_embeddings():
    return OllamaEmbeddings(model=EMBED_MODEL, base_url=OLLAMA_BASE_URL)


def _compute_file_hash(file_path: str) -> str:
    h = hashlib.md5()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            h.update(chunk)
    return h.hexdigest()


def _is_already_indexed(collection, file_hash: str) -> bool:
    results = collection.get(where={"file_hash": file_hash}, limit=1)
    return len(results["ids"]) > 0


def _index_single_file(
    file_path: str,
    collection,
    embeddings: OllamaEmbeddings,
    text_splitter: RecursiveCharacterTextSplitter,
) -> tuple[int, bool]:
    """Index a single PDF file. Returns (chunk_count, was_skipped)."""
    file_hash = _compute_file_hash(file_path)

    if _is_already_indexed(collection, file_hash):
        return 0, True

    loader = PyPDFLoader(file_path)
    documents = loader.load()

    chunks = text_splitter.split_documents(documents)
    if not chunks:
        return 0, False

    indexed_at = datetime.now(timezone.utc).isoformat()
    filename = os.path.basename(file_path)

    ids = []
    texts = []
    metadatas = []
    for i, chunk in enumerate(chunks):
        chunk_id = f"{file_hash}_{i}"
        ids.append(chunk_id)
        texts.append(chunk.page_content)
        metadatas.append({
            "source": file_path,
            "filename": filename,
            "page": chunk.metadata.get("page", 0),
            "chunk_index": i,
            "file_hash": file_hash,
            "indexed_at": indexed_at,
        })

    embedding_vectors = embeddings.embed_documents(texts)

    collection.add(
        ids=ids,
        documents=texts,
        embeddings=embedding_vectors,
        metadatas=metadatas,
    )

    return len(chunks), False


def _find_pdfs_in_folder(folder_path: str) -> list[str]:
    pdf_files = []
    for root, _, files in os.walk(folder_path):
        for f in files:
            if f.lower().endswith(".pdf"):
                pdf_files.append(os.path.join(root, f))
    return sorted(pdf_files)


def index_folder(folder_path: str) -> IndexResult:
    if not os.path.isdir(folder_path):
        raise ValueError(f"Folder does not exist: {folder_path}")

    pdf_files = _find_pdfs_in_folder(folder_path)
    return _index_file_list(pdf_files)


def index_files(file_paths: list[str]) -> IndexResult:
    for fp in file_paths:
        if not os.path.isfile(fp):
            raise ValueError(f"File does not exist: {fp}")
        if not fp.lower().endswith(".pdf"):
            raise ValueError(f"Not a PDF file: {fp}")

    return _index_file_list(file_paths)


def _index_file_list(file_paths: list[str]) -> IndexResult:
    collection = _get_or_create_collection()
    embeddings = _get_embeddings()
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )

    total_files = len(file_paths)
    indexed_files = 0
    skipped_files = 0
    total_chunks = 0
    errors: list[str] = []

    for fp in file_paths:
        try:
            chunks, skipped = _index_single_file(fp, collection, embeddings, text_splitter)
            if skipped:
                skipped_files += 1
            else:
                indexed_files += 1
                total_chunks += chunks
        except Exception as e:
            errors.append(f"{fp}: {str(e)}")

    return IndexResult(
        total_files=total_files,
        indexed_files=indexed_files,
        skipped_files=skipped_files,
        total_chunks=total_chunks,
        errors=errors,
    )


def get_indexed_files() -> list[IndexedFileInfo]:
    collection = _get_or_create_collection()
    all_data = collection.get(include=["metadatas"])

    if not all_data["ids"]:
        return []

    file_map: dict[str, dict] = {}
    for meta in all_data["metadatas"]:
        source = meta["source"]
        if source not in file_map:
            file_map[source] = {
                "file_path": source,
                "filename": meta.get("filename", os.path.basename(source)),
                "pages": set(),
                "chunk_count": 0,
                "indexed_at": meta.get("indexed_at", ""),
            }
        file_map[source]["pages"].add(meta.get("page", 0))
        file_map[source]["chunk_count"] += 1

    result = []
    for info in file_map.values():
        result.append(IndexedFileInfo(
            file_path=info["file_path"],
            filename=info["filename"],
            page_count=len(info["pages"]),
            chunk_count=info["chunk_count"],
            indexed_at=info["indexed_at"],
        ))

    return sorted(result, key=lambda x: x.filename)


def delete_file(file_path: str) -> bool:
    collection = _get_or_create_collection()
    results = collection.get(where={"source": file_path})
    if not results["ids"]:
        return False
    collection.delete(ids=results["ids"])
    return True


def clear_all():
    client = _get_chroma_client()
    try:
        client.delete_collection(name=COLLECTION_NAME)
    except Exception:
        pass
    client.get_or_create_collection(name=COLLECTION_NAME)
