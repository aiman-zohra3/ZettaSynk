"""
Embedding Service for RAG Pipeline
Handles text-to-vector embeddings using SentenceTransformers
"""

import os
import asyncio
from typing import List, Union
from sentence_transformers import SentenceTransformer
import numpy as np
from functools import lru_cache
import logging

logger = logging.getLogger(__name__)

# Configuration
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
EMBEDDING_DIMENSION = int(os.getenv("EMBEDDING_DIMENSION", "384"))


class EmbeddingService:
    """Service for generating embeddings from text"""
    
    def __init__(self, model_name: str = EMBEDDING_MODEL):
        self.model_name = model_name
        self._model = None
        logger.info(f"Initializing EmbeddingService with model: {model_name}")
    
    @property
    def model(self):
        """Lazy load the embedding model"""
        if self._model is None:
            logger.info(f"Loading embedding model: {self.model_name}")
            self._model = SentenceTransformer(self.model_name)
            logger.info("Embedding model loaded successfully")
        return self._model
    
    def get_embedding(self, text: str) -> List[float]:
        """
        Generate embedding for a single text
        
        Args:
            text: Input text to embed
            
        Returns:
            List of floats representing the embedding vector
        """
        if not text or not text.strip():
            logger.warning("Empty text provided for embedding")
            return [0.0] * EMBEDDING_DIMENSION
        
        try:
            embedding = self.model.encode(text, convert_to_numpy=True)
            return embedding.tolist()
        except Exception as e:
            logger.error(f"Error generating embedding: {str(e)}")
            raise
    
    async def get_embedding_async(self, text: str) -> List[float]:
        """
        Async wrapper for get_embedding
        
        Args:
            text: Input text to embed
            
        Returns:
            List of floats representing the embedding vector
        """
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self.get_embedding, text)
    
    def get_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for multiple texts in batch (more efficient)
        
        Args:
            texts: List of input texts to embed
            
        Returns:
            List of embedding vectors
        """
        if not texts:
            return []
        
        try:
            # Filter out empty texts
            valid_texts = [t if t and t.strip() else " " for t in texts]
            embeddings = self.model.encode(valid_texts, convert_to_numpy=True, show_progress_bar=True)
            return embeddings.tolist()
        except Exception as e:
            logger.error(f"Error generating batch embeddings: {str(e)}")
            raise
    
    async def get_embeddings_batch_async(self, texts: List[str]) -> List[List[float]]:
        """
        Async wrapper for get_embeddings_batch
        
        Args:
            texts: List of input texts to embed
            
        Returns:
            List of embedding vectors
        """
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self.get_embeddings_batch, texts)
    
    def compute_similarity(self, embedding1: List[float], embedding2: List[float]) -> float:
        """
        Compute cosine similarity between two embeddings
        
        Args:
            embedding1: First embedding vector
            embedding2: Second embedding vector
            
        Returns:
            Similarity score between 0 and 1
        """
        vec1 = np.array(embedding1)
        vec2 = np.array(embedding2)
        
        # Cosine similarity
        dot_product = np.dot(vec1, vec2)
        norm1 = np.linalg.norm(vec1)
        norm2 = np.linalg.norm(vec2)
        
        if norm1 == 0 or norm2 == 0:
            return 0.0
        
        similarity = dot_product / (norm1 * norm2)
        return float(similarity)


# Global singleton instance
@lru_cache(maxsize=1)
def get_embedding_service() -> EmbeddingService:
    """Get or create the global embedding service instance"""
    return EmbeddingService()


# Convenience functions
async def get_embedding(text: str) -> List[float]:
    """Get embedding for a single text"""
    service = get_embedding_service()
    return await service.get_embedding_async(text)


async def get_embeddings(texts: List[str]) -> List[List[float]]:
    """Get embeddings for multiple texts"""
    service = get_embedding_service()
    return await service.get_embeddings_batch_async(texts)
