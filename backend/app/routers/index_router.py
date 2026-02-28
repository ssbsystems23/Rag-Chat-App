from fastapi import APIRouter, HTTPException

from app.schemas import (
    FolderIndexRequest,
    FilesIndexRequest,
    IndexResult,
    DeleteFileRequest,
    IndexedFileInfo,
)
from app.services import indexing_service

router = APIRouter(prefix="/api/index", tags=["indexing"])


@router.post("/folder", response_model=IndexResult)
def index_folder(request: FolderIndexRequest):
    try:
        return indexing_service.index_folder(request.folder_path)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except ConnectionError:
        raise HTTPException(status_code=503, detail="Ollama service not reachable")


@router.post("/files", response_model=IndexResult)
def index_files(request: FilesIndexRequest):
    try:
        return indexing_service.index_files(request.file_paths)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except ConnectionError:
        raise HTTPException(status_code=503, detail="Ollama service not reachable")


@router.get("/status", response_model=list[IndexedFileInfo])
def get_status():
    return indexing_service.get_indexed_files()


@router.delete("/file")
def delete_file(request: DeleteFileRequest):
    deleted = indexing_service.delete_file(request.file_path)
    if not deleted:
        raise HTTPException(status_code=404, detail="File not found in index")
    return {"message": f"Deleted all chunks for {request.file_path}"}


@router.delete("/all")
def clear_all():
    indexing_service.clear_all()
    return {"message": "All indexed documents have been cleared"}
