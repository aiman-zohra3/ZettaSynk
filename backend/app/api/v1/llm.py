"""LLM API Endpoints - Stub"""
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class QueryRequest(BaseModel):
    query: str
    context: str = "all"
    include_sources: bool = True


@router.post("/query")
async def query_llm(request: QueryRequest):
    """Query LLM with RAG"""
    return {
        "answer": "LLM query endpoint - TODO: Implement RAG pipeline",
        "query": request.query,
        "sources": []
    }


@router.get("/embeddings")
async def get_embeddings():
    """Get vector embeddings"""
    return {"message": "Embeddings endpoint - TODO: Implement"}
