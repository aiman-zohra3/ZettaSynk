"""
RAG (Retrieval-Augmented Generation) Pipeline
Orchestrates document retrieval and context preparation for LLM
"""

import os
import logging
from typing import List, Dict, Any, Optional
import asyncio

from app.services.embeddings import get_embedding_service, get_embedding
from app.services.vector_store import get_vector_store
from app.services.document_processor import get_document_processor
from app.config import settings

logger = logging.getLogger(__name__)

# Configuration from settings
RAG_TOP_K = settings.RAG_TOP_K
RAG_MIN_RELEVANCE_SCORE = settings.RAG_MIN_RELEVANCE_SCORE
RAG_CONTEXT_MAX_TOKENS = settings.RAG_CONTEXT_MAX_TOKENS


class RAGPipeline:
    """RAG Pipeline for retrieving relevant context from Odoo data"""
    
    def __init__(self):
        self.embedding_service = get_embedding_service()
        self.vector_store = get_vector_store()
        self.document_processor = get_document_processor()
        logger.info("Initialized RAG Pipeline")
    
    async def index_records(self, records: List[Dict[str, Any]], model: str) -> Dict[str, Any]:
        """
        Index Odoo records into the vector store
        
        Args:
            records: List of Odoo records
            model: Odoo model name
            
        Returns:
            Dict with indexing stats
        """
        try:
            logger.info(f"Starting indexing of {len(records)} records from model {model}")
            
            # Process records into documents
            documents = self.document_processor.process_odoo_records(records, model)
            
            if not documents:
                logger.warning(f"No documents generated from {len(records)} records")
                return {
                    "success": False,
                    "message": "No documents generated",
                    "indexed_count": 0
                }
            
            # Generate embeddings in batch
            texts = [doc["text"] for doc in documents]
            embeddings = await self.embedding_service.get_embeddings_batch_async(texts)
            
            # Prepare documents for vector store
            vector_docs = []
            for i, doc in enumerate(documents):
                vector_docs.append({
                    "id": doc["id"],
                    "embedding": embeddings[i],
                    "text": doc["text"],
                    "metadata": doc["metadata"]
                })
            
            # Upsert to vector store
            self.vector_store.upsert(vector_docs)
            
            logger.info(f"Successfully indexed {len(vector_docs)} document chunks")
            
            return {
                "success": True,
                "message": f"Indexed {len(vector_docs)} document chunks",
                "indexed_count": len(vector_docs),
                "records_processed": len(records),
                "model": model
            }
            
        except Exception as e:
            logger.error(f"Error indexing records: {str(e)}")
            return {
                "success": False,
                "message": f"Error: {str(e)}",
                "indexed_count": 0
            }
    
    async def retrieve(
        self, 
        query: str, 
        top_k: int = RAG_TOP_K,
        filter_model: Optional[str] = None,
        min_score: float = RAG_MIN_RELEVANCE_SCORE
    ) -> List[Dict[str, Any]]:
        """
        Retrieve relevant documents for a query
        
        Args:
            query: User query
            top_k: Number of documents to retrieve
            filter_model: Optional filter by Odoo model
            min_score: Minimum relevance score threshold
            
        Returns:
            List of relevant documents with metadata
        """
        try:
            logger.info(f"Retrieving documents for query: {query[:100]}...")
            
            # Generate query embedding
            query_embedding = await get_embedding(query)
            
            # Search vector store
            filter_metadata = {"model": filter_model} if filter_model else None
            results = self.vector_store.similarity_search(
                query_embedding=query_embedding,
                top_k=top_k * 2,  # Get more results to filter
                filter_metadata=filter_metadata
            )
            
            # Filter by relevance score
            filtered_results = [
                doc for doc in results 
                if doc.get("score", 0) >= min_score
            ][:top_k]
            
            logger.info(f"Retrieved {len(filtered_results)} relevant documents")
            return filtered_results
            
        except Exception as e:
            logger.error(f"Error retrieving documents: {str(e)}")
            return []
    
    async def prepare_context(
        self, 
        query: str, 
        top_k: int = RAG_TOP_K,
        filter_model: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Prepare context for LLM from retrieved documents
        
        Args:
            query: User query
            top_k: Number of documents to retrieve
            filter_model: Optional filter by Odoo model
            
        Returns:
            Dict with context and metadata
        """
        try:
            # Retrieve relevant documents
            documents = await self.retrieve(query, top_k, filter_model)
            
            if not documents:
                return {
                    "context": "",
                    "sources": [],
                    "document_count": 0
                }
            
            # Build context string
            context_parts = []
            sources = []
            
            for i, doc in enumerate(documents, 1):
                metadata = doc.get("metadata", {})
                model = metadata.get("model", "unknown")
                record_id = metadata.get("record_id", "unknown")
                name = metadata.get("name", "")
                score = doc.get("score", 0)
                
                # Format context entry
                context_entry = f"[Document {i}] (Model: {model}, ID: {record_id}, Relevance: {score:.2f})\n"
                if name:
                    context_entry += f"Name: {name}\n"
                context_entry += f"Content: {doc['text']}\n"
                
                context_parts.append(context_entry)
                
                # Track sources
                sources.append({
                    "model": model,
                    "record_id": record_id,
                    "name": name,
                    "score": score
                })
            
            context = "\n---\n\n".join(context_parts)
            
            # Truncate if too long (approximate token count)
            max_chars = RAG_CONTEXT_MAX_TOKENS * 4  # Rough estimate: 1 token ≈ 4 chars
            if len(context) > max_chars:
                context = context[:max_chars] + "\n\n[Context truncated...]"
            
            logger.info(f"Prepared context with {len(documents)} documents")
            
            return {
                "context": context,
                "sources": sources,
                "document_count": len(documents)
            }
            
        except Exception as e:
            logger.error(f"Error preparing context: {str(e)}")
            return {
                "context": "",
                "sources": [],
                "document_count": 0
            }
    
    async def query(
        self, 
        query: str, 
        top_k: int = RAG_TOP_K,
        filter_model: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Main RAG query method - retrieve and prepare context
        
        Args:
            query: User query
            top_k: Number of documents to retrieve
            filter_model: Optional filter by Odoo model
            
        Returns:
            Dict with context, sources, and query info
        """
        logger.info(f"RAG query: {query[:100]}...")
        
        context_data = await self.prepare_context(query, top_k, filter_model)
        
        return {
            "query": query,
            "context": context_data["context"],
            "sources": context_data["sources"],
            "document_count": context_data["document_count"],
            "filter_model": filter_model
        }
    
    def get_stats(self) -> Dict[str, Any]:
        """
        Get statistics about the vector store
        
        Returns:
            Dict with stats
        """
        try:
            total_docs = self.vector_store.count()
            
            return {
                "total_documents": total_docs,
                "vector_store_type": "chromadb",
                "embedding_model": self.embedding_service.model_name,
                "collection_name": self.vector_store.collection_name
            }
        except Exception as e:
            logger.error(f"Error getting stats: {str(e)}")
            return {}
    
    async def clear_index(self) -> Dict[str, Any]:
        """
        Clear all documents from the vector store
        
        Returns:
            Dict with operation result
        """
        try:
            self.vector_store.clear()
            logger.info("Cleared vector store index")
            return {
                "success": True,
                "message": "Index cleared successfully"
            }
        except Exception as e:
            logger.error(f"Error clearing index: {str(e)}")
            return {
                "success": False,
                "message": f"Error: {str(e)}"
            }


# Global singleton
_rag_pipeline_instance = None


def get_rag_pipeline() -> RAGPipeline:
    """Get or create the global RAG pipeline instance"""
    global _rag_pipeline_instance
    if _rag_pipeline_instance is None:
        _rag_pipeline_instance = RAGPipeline()
    return _rag_pipeline_instance
