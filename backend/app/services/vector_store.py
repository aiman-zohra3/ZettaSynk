"""
Vector Store Service
Handles storage and retrieval of embeddings
Uses in-memory storage with numpy for similarity search (fallback for ChromaDB)
"""

import os
import logging
import numpy as np
from typing import List, Dict, Any, Optional
import json
import pickle

# Temporary: Disable ChromaDB for Python 3.14 compatibility
try:
    import chromadb
    from chromadb.config import Settings
    from chromadb.utils import embedding_functions
    CHROMADB_AVAILABLE = True
except ImportError:
    chromadb = None
    CHROMADB_AVAILABLE = False

logger = logging.getLogger(__name__)

# Configuration
CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "./data/chroma")
CHROMA_COLLECTION = os.getenv("CHROMA_COLLECTION", "zettasynk_embeddings")
EMBEDDING_DIMENSION = int(os.getenv("EMBEDDING_DIMENSION", "384"))
VECTOR_STORE_FILE = "./data/vector_store.pkl"


class VectorStore:
    """Vector store for RAG using in-memory numpy (fallback for ChromaDB)"""
    
    def __init__(self, collection_name: str = CHROMA_COLLECTION):
        self.collection_name = collection_name
        self._client = None
        self._collection = None
        self.use_chromadb = CHROMADB_AVAILABLE
        
        # In-memory storage for fallback
        self.documents = []  # List of {id, text, metadata, embedding}
        self.embeddings_matrix = None
        
        logger.info(f"Initializing VectorStore with collection: {collection_name}")
        logger.info(f"ChromaDB available: {CHROMADB_AVAILABLE}, using: {'ChromaDB' if self.use_chromadb else 'In-Memory'}")
        
        # Load existing data if available
        if not self.use_chromadb:
            self._load_from_disk()
    
    def _load_from_disk(self):
        """Load vector store from disk"""
        try:
            if os.path.exists(VECTOR_STORE_FILE):
                with open(VECTOR_STORE_FILE, 'rb') as f:
                    data = pickle.load(f)
                    self.documents = data.get('documents', [])
                    logger.info(f"Loaded {len(self.documents)} documents from disk")
                    # Rebuild embeddings matrix after loading
                    if self.documents:
                        self._build_embeddings_matrix()
                        logger.info(f"Rebuilt embeddings matrix with shape: {self.embeddings_matrix.shape}")
        except Exception as e:
            logger.warning(f"Could not load vector store from disk: {e}")
    
    def _save_to_disk(self):
        """Save vector store to disk"""
        try:
            os.makedirs(os.path.dirname(VECTOR_STORE_FILE), exist_ok=True)
            with open(VECTOR_STORE_FILE, 'wb') as f:
                pickle.dump({
                    'documents': self.documents
                }, f)
            logger.info(f"Saved {len(self.documents)} documents to disk")
        except Exception as e:
            logger.error(f"Could not save vector store to disk: {e}")
    
    def _build_embeddings_matrix(self):
        """Build numpy matrix from embeddings for fast similarity search"""
        if self.documents:
            self.embeddings_matrix = np.array([doc['embedding'] for doc in self.documents])
    
    @property
    def client(self):
        """Lazy load ChromaDB client or return None for in-memory mode"""
        if not self.use_chromadb:
            return None
            
        if self._client is None:
            logger.info(f"Initializing ChromaDB client at {CHROMA_PERSIST_DIR}")
            self._client = chromadb.Client(Settings(
                chroma_db_impl="duckdb+parquet",
                persist_directory=CHROMA_PERSIST_DIR,
                anonymized_telemetry=False
            ))
            logger.info("ChromaDB client initialized")
        return self._client
    
    @property
    def collection(self):
        """Get or create the collection"""
        if self._collection is None:
            try:
                self._collection = self.client.get_collection(name=self.collection_name)
                logger.info(f"Retrieved existing collection: {self.collection_name}")
            except Exception:
                logger.info(f"Creating new collection: {self.collection_name}")
                self._collection = self.client.create_collection(
                    name=self.collection_name,
                    metadata={"description": "ZettaSynk Odoo embeddings for RAG"}
                )
        return self._collection
    
    def upsert(self, documents: List[Dict[str, Any]]) -> None:
        """
        Insert or update documents in the vector store
        
        Args:
            documents: List of dicts with keys: id, embedding, text, metadata
        """
        if not documents:
            logger.warning("No documents to upsert")
            return
        
        try:
            # In-memory mode
            if not self.use_chromadb:
                for doc in documents:
                    # Remove existing document with same ID
                    self.documents = [d for d in self.documents if d['id'] != doc['id']]
                    # Add new document
                    self.documents.append({
                        'id': doc['id'],
                        'text': doc['text'],
                        'metadata': doc.get('metadata', {}),
                        'embedding': doc['embedding']
                    })
                self._build_embeddings_matrix()
                self._save_to_disk()
                logger.info(f"Upserted {len(documents)} documents (in-memory mode)")
                return
            
            # ChromaDB mode
            ids = [str(doc["id"]) for doc in documents]
            embeddings = [doc["embedding"] for doc in documents]
            texts = [doc["text"] for doc in documents]
            metadatas = [doc.get("metadata", {}) for doc in documents]
            
            self.collection.upsert(
                ids=ids,
                embeddings=embeddings,
                documents=texts,
                metadatas=metadatas
            )
            
            logger.info(f"Upserted {len(documents)} documents to vector store")
        except Exception as e:
            logger.error(f"Error upserting documents: {str(e)}")
            raise
    
    def similarity_search(
        self, 
        query_embedding: List[float], 
        top_k: int = 5,
        filter_metadata: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Search for similar documents using embedding
        
        Args:
            query_embedding: Query vector
            top_k: Number of results to return
            filter_metadata: Optional metadata filters
            
        Returns:
            List of dicts with keys: id, text, score, metadata
        """
        try:
            # In-memory mode with numpy cosine similarity
            if not self.use_chromadb:
                if not self.documents:
                    logger.warning("No documents in vector store")
                    return []
                
                if self.embeddings_matrix is None:
                    self._build_embeddings_matrix()
                
                # Compute cosine similarity
                query_vec = np.array(query_embedding)
                similarities = np.dot(self.embeddings_matrix, query_vec) / (
                    np.linalg.norm(self.embeddings_matrix, axis=1) * np.linalg.norm(query_vec)
                )
                
                # Get top_k indices
                top_indices = np.argsort(similarities)[-top_k:][::-1]
                
                # Build results
                results = []
                for idx in top_indices:
                    doc = self.documents[idx]
                    # Apply metadata filter if provided
                    if filter_metadata:
                        match = all(doc['metadata'].get(k) == v for k, v in filter_metadata.items())
                        if not match:
                            continue
                    results.append({
                        'id': doc['id'],
                        'text': doc['text'],
                        'score': float(similarities[idx]),
                        'metadata': doc['metadata']
                    })
                
                logger.info(f"Found {len(results)} similar documents (in-memory mode)")
                return results
            
            # ChromaDB mode
            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=top_k,
                where=filter_metadata
            )
            
            if not results or not results.get("ids"):
                logger.warning("No results found for query")
                return []
            
            # Format results
            documents = []
            for i in range(len(results["ids"][0])):
                doc = {
                    "id": results["ids"][0][i],
                    "text": results["documents"][0][i],
                    "score": 1.0 - results["distances"][0][i] if "distances" in results else 1.0,
                    "metadata": results["metadatas"][0][i] if results.get("metadatas") else {}
                }
                documents.append(doc)
            
            logger.info(f"Found {len(documents)} similar documents")
            return documents
            
        except Exception as e:
            logger.error(f"Error searching vector store: {str(e)}")
            return []
    
    def delete(self, ids: List[str]) -> None:
        """
        Delete documents by IDs
        
        Args:
            ids: List of document IDs to delete
        """
        try:
            self.collection.delete(ids=ids)
            logger.info(f"Deleted {len(ids)} documents from vector store")
        except Exception as e:
            logger.error(f"Error deleting documents: {str(e)}")
            raise
    
    def clear(self) -> None:
        """Clear all documents from the collection"""
        try:
            if not self.use_chromadb:
                self.documents = []
                self.embeddings_matrix = None
                self._save_to_disk()
                logger.info("Cleared in-memory vector store")
                return
                
            self.client.delete_collection(name=self.collection_name)
            self._collection = None
            logger.info(f"Cleared collection: {self.collection_name}")
        except Exception as e:
            logger.error(f"Error clearing collection: {str(e)}")
            raise
    
    def count(self) -> int:
        """Get total number of documents in the collection"""
        try:
            if not self.use_chromadb:
                return len(self.documents)
                
            count = self.collection.count()
            return count
        except Exception as e:
            logger.error(f"Error counting documents: {str(e)}")
            return 0
    
    def get_by_ids(self, ids: List[str]) -> List[Dict[str, Any]]:
        """
        Retrieve documents by their IDs
        
        Args:
            ids: List of document IDs
            
        Returns:
            List of documents
        """
        try:
            results = self.collection.get(ids=ids)
            
            documents = []
            for i in range(len(results["ids"])):
                doc = {
                    "id": results["ids"][i],
                    "text": results["documents"][i],
                    "metadata": results["metadatas"][i] if results.get("metadatas") else {}
                }
                documents.append(doc)
            
            return documents
        except Exception as e:
            logger.error(f"Error getting documents by IDs: {str(e)}")
            return []


# Global singleton
_vector_store_instance = None


def get_vector_store() -> VectorStore:
    """Get or create the global vector store instance"""
    global _vector_store_instance
    if _vector_store_instance is None:
        _vector_store_instance = VectorStore()
    return _vector_store_instance
