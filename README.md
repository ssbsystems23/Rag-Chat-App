# RAG Chat Application

A fully local Retrieval-Augmented Generation (RAG) chat application. Index PDF documents and chat with them using local LLMs via Ollama.

## Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- **Ollama** installed and running ([ollama.com](https://ollama.com))

Pull the required models:

```bash
ollama pull nomic-embed-text
ollama pull llama3.2
```

## Backend Setup

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.

## Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The frontend will be available at `http://localhost:5173`.

## Usage

1. Make sure Ollama is running (`ollama serve`)
2. Start the backend server
3. Start the frontend dev server
4. Open the frontend in your browser
5. Go to **Admin** tab to index PDF documents (by folder path or individual file paths)
6. Go to **Chat** tab to ask questions about your indexed documents

## Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Backend     | Python, FastAPI, Uvicorn            |
| Vector DB   | ChromaDB (persistent local storage) |
| Embeddings  | Ollama / nomic-embed-text           |
| LLM         | Ollama / llama3.2 (configurable)    |
| PDF Parsing | LangChain + pypdf                   |
| Frontend    | React + Vite + TypeScript           |
| Styling     | TailwindCSS                         |

## Configuration

Edit `backend/.env` to customize:

```env
LLM_MODEL=llama3.2
EMBED_MODEL=nomic-embed-text
CHROMA_PERSIST_DIR=./chroma_store
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
```
