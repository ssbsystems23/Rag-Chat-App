import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from app.config import OLLAMA_BASE_URL
from app.schemas import ChatRequest, ChatResponse
from app.services import retrieval_service

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("/query")
async def chat_query(request: ChatRequest):
    try:
        if request.stream:
            return StreamingResponse(
                retrieval_service.query_stream(
                    query=request.query,
                    llm_model=request.llm_model,
                    top_k=request.top_k,
                ),
                media_type="text/event-stream",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                },
            )
        else:
            result = retrieval_service.query_sync(
                query=request.query,
                llm_model=request.llm_model,
                top_k=request.top_k,
            )
            return result
    except ConnectionError:
        raise HTTPException(status_code=503, detail="Ollama service not reachable")


@router.get("/models")
async def list_models():
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            response.raise_for_status()
            data = response.json()
            models = [m["name"] for m in data.get("models", [])]
            return {"models": models}
    except httpx.ConnectError:
        raise HTTPException(status_code=503, detail="Ollama service not reachable")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
