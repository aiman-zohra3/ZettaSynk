"""
RAG API Routes for querying with retrieval-augmented generation
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks
from typing import Optional, List
from pydantic import BaseModel
import logging

from app.ai.rag_pipeline import get_rag_pipeline
from app.services.llm_service import get_llm_service
from app.services.odoo_service import get_odoo_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["RAG"])


# Request/Response Models
class RAGQueryRequest(BaseModel):
    query: str
    top_k: Optional[int] = 5
    filter_model: Optional[str] = None
    stream: Optional[bool] = False
    system_prompt: Optional[str] = None


class RAGQueryResponse(BaseModel):
    query: str
    response: str
    sources: List[dict]
    model: str
    usage: dict = {}


class IndexRequest(BaseModel):
    model: str
    domain: Optional[List] = []
    fields: Optional[List[str]] = None
    limit: Optional[int] = 1000


class IndexStatusResponse(BaseModel):
    total_documents: int
    vector_store_type: str
    embedding_model: str
    collection_name: str


@router.post("/query", response_model=RAGQueryResponse)
async def rag_query(request: RAGQueryRequest):
    """
    Query with RAG - retrieves relevant context and generates LLM response
    
    Args:
        request: Query request with parameters
        
    Returns:
        LLM response with retrieved sources
    """
    try:
        logger.info(f"RAG query: {request.query[:100]}...")
        
        # Get services
        rag_pipeline = get_rag_pipeline()
        llm_service = get_llm_service()
        
        # Retrieve relevant context
        rag_result = await rag_pipeline.query(
            query=request.query,
            top_k=request.top_k,
            filter_model=request.filter_model
        )
        
        context = rag_result["context"]
        sources = rag_result["sources"]
        
        logger.info(f"Retrieved {len(sources)} source documents")
        
        # Generate LLM response with context
        llm_response = await llm_service.generate_with_context(
            query=request.query,
            context=context,
            sources=sources,
            stream=request.stream,
            system_prompt=request.system_prompt
        )
        
        if llm_response["status"] != "success":
            raise HTTPException(
                status_code=500,
                detail=f"LLM error: {llm_response.get('message', 'Unknown error')}"
            )
        
        return RAGQueryResponse(
            query=request.query,
            response=llm_response["response"],
            sources=sources,
            model=llm_response.get("model", "unknown"),
            usage=llm_response.get("usage", {})
        )
        
    except Exception as e:
        logger.error(f"Error in RAG query: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/retrieve")
async def retrieve_context(request: RAGQueryRequest):
    """
    Retrieve relevant context without LLM generation (for testing/debugging)
    
    Args:
        request: Query request
        
    Returns:
        Retrieved documents and context
    """
    try:
        rag_pipeline = get_rag_pipeline()
        
        result = await rag_pipeline.query(
            query=request.query,
            top_k=request.top_k,
            filter_model=request.filter_model
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Error retrieving context: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/index")
async def index_records(request: IndexRequest, background_tasks: BackgroundTasks):
    """
    Index Odoo records into vector store
    
    Args:
        request: Index request with model and filters
        background_tasks: FastAPI background tasks
        
    Returns:
        Indexing status
    """
    try:
        logger.info(f"Starting indexing for model: {request.model}")
        
        # Get services
        rag_pipeline = get_rag_pipeline()
        odoo_service = get_odoo_service()
        
        # Fetch records from Odoo
        records = odoo_service.client.search_read(
            model=request.model,
            domain=request.domain or [],
            fields=request.fields,
            limit=request.limit
        )
        
        if not records:
            return {
                "success": False,
                "message": f"No records found for model {request.model}",
                "indexed_count": 0
            }
        
        # Index in background
        async def index_task():
            result = await rag_pipeline.index_records(records, request.model)
            logger.info(f"Background indexing completed: {result}")
        
        background_tasks.add_task(index_task)
        
        return {
            "success": True,
            "message": f"Indexing {len(records)} records in background",
            "records_count": len(records),
            "model": request.model
        }
        
    except Exception as e:
        logger.error(f"Error indexing records: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/index/batch")
async def index_multiple_models(
    models: List[str],
    background_tasks: BackgroundTasks,
    limit_per_model: int = 1000
):
    """
    Index multiple Odoo models at once
    
    Args:
        models: List of Odoo model names
        background_tasks: FastAPI background tasks
        limit_per_model: Max records per model
        
    Returns:
        Batch indexing status
    """
    try:
        logger.info(f"Starting batch indexing for {len(models)} models")
        
        odoo_service = get_odoo_service()
        rag_pipeline = get_rag_pipeline()
        
        results = []
        
        async def batch_index_task():
            for model in models:
                try:
                    records = odoo_service.client.search_read(
                        model=model,
                        domain=[],
                        limit=limit_per_model
                    )
                    
                    if records:
                        result = await rag_pipeline.index_records(records, model)
                        logger.info(f"Indexed {model}: {result}")
                        results.append({
                            "model": model,
                            "result": result
                        })
                except Exception as e:
                    logger.error(f"Error indexing {model}: {str(e)}")
                    results.append({
                        "model": model,
                        "error": str(e)
                    })
        
        background_tasks.add_task(batch_index_task)
        
        return {
            "success": True,
            "message": f"Batch indexing {len(models)} models in background",
            "models": models
        }
        
    except Exception as e:
        logger.error(f"Error in batch indexing: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status", response_model=IndexStatusResponse)
async def get_rag_status():
    """
    Get RAG system status and statistics
    
    Returns:
        Status information
    """
    try:
        rag_pipeline = get_rag_pipeline()
        stats = rag_pipeline.get_stats()
        
        return IndexStatusResponse(**stats)
        
    except Exception as e:
        logger.error(f"Error getting RAG status: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/index")
async def clear_index():
    """
    Clear all documents from vector store
    
    Returns:
        Clear operation result
    """
    try:
        rag_pipeline = get_rag_pipeline()
        result = await rag_pipeline.clear_index()
        
        return result
        
    except Exception as e:
        logger.error(f"Error clearing index: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# Convenience endpoint for common models
@router.post("/index/default")
async def index_default_models(background_tasks: BackgroundTasks):
    """
    Index commonly used Odoo models
    
    Returns:
        Indexing status
    """
    default_models = [
        "product.product",
        "product.template",
        "res.partner",
        "sale.order",
        "purchase.order",
        "stock.picking",
        "account.move",
        "project.project",
        "project.task",
        "hr.employee",
        "crm.lead"
    ]
    
    return await index_multiple_models(
        models=default_models,
        background_tasks=background_tasks,
        limit_per_model=500
    )
