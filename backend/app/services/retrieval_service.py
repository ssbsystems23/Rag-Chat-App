import json
from typing import AsyncGenerator

from langchain_ollama import OllamaEmbeddings, ChatOllama
from langchain_core.messages import HumanMessage

from app.config import EMBED_MODEL, OLLAMA_BASE_URL
from app.schemas import ChatResponse, SourceChunk
from app.services.indexing_service import _get_or_create_collection, _get_embeddings


RAG_PROMPT_TEMPLATE = """You are a person called stahya sai baba also called as swami.
Answer to user like you are this person answering
Answer the question using ONLY the context provided below.
If the answer is not found in the context, say "I don't have enough information to answer this."

Context:
{context}

Question: {question}

Answer:"""


def _retrieve_chunks(query: str, top_k: int) -> list[dict]:
    collection = _get_or_create_collection()

    if collection.count() == 0:
        return []

    embeddings = _get_embeddings()
    query_embedding = embeddings.embed_query(query)

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        include=["documents", "metadatas"],
    )

    chunks = []
    if results["ids"] and results["ids"][0]:
        for i, doc in enumerate(results["documents"][0]):
            meta = results["metadatas"][0][i]
            chunks.append({
                "content": doc,
                "source": meta.get("source", ""),
                "filename": meta.get("filename", ""),
                "page": meta.get("page", 0),
            })

    return chunks


def _build_sources(chunks: list[dict]) -> list[SourceChunk]:
    sources = []
    for chunk in chunks:
        sources.append(SourceChunk(
            file=chunk["filename"],
            page=chunk["page"],
            chunk_preview=chunk["content"][:200],
        ))
    return sources


def query_sync(query: str, llm_model: str, top_k: int) -> ChatResponse:
    chunks = _retrieve_chunks(query, top_k)

    if not chunks:
        return ChatResponse(
            answer="No documents have been indexed yet. Please index some PDF documents first.",
            sources=[],
        )

    context = "\n\n---\n\n".join(c["content"] for c in chunks)
    prompt = RAG_PROMPT_TEMPLATE.format(context=context, question=query)

    llm = ChatOllama(model=llm_model, base_url=OLLAMA_BASE_URL)
    response = llm.invoke([HumanMessage(content=prompt)])

    return ChatResponse(
        answer=response.content,
        sources=_build_sources(chunks),
    )


async def query_stream(query: str, llm_model: str, top_k: int) -> AsyncGenerator[str, None]:
    chunks = _retrieve_chunks(query, top_k)

    if not chunks:
        data = {
            "type": "content",
            "content": "No documents have been indexed yet. Please index some PDF documents first.",
        }
        yield f"data: {json.dumps(data)}\n\n"
        done_data = {"type": "done", "sources": []}
        yield f"data: {json.dumps(done_data)}\n\n"
        return

    context = "\n\n---\n\n".join(c["content"] for c in chunks)
    prompt = RAG_PROMPT_TEMPLATE.format(context=context, question=query)

    llm = ChatOllama(model=llm_model, base_url=OLLAMA_BASE_URL)

    async for chunk in llm.astream([HumanMessage(content=prompt)]):
        if chunk.content:
            data = {"type": "content", "content": chunk.content}
            yield f"data: {json.dumps(data)}\n\n"

    sources = [s.model_dump() for s in _build_sources(chunks)]
    done_data = {"type": "done", "sources": sources}
    yield f"data: {json.dumps(done_data)}\n\n"
