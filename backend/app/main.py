from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import index_router, chat_router

app = FastAPI(title="RAG Chat API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(index_router.router)
app.include_router(chat_router.router)


@app.get("/")
def root():
    return {"message": "RAG Chat API is running"}


@app.get("/health")
def health():
    return {"status": "ok"}
