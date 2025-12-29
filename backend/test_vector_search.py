#!/usr/bin/env python3
"""
Test the vector store similarity search
"""

import asyncio
import logging
from app.services.embeddings import get_embedding_service
from app.services.vector_store import VectorStore

logging.basicConfig(level=logging.INFO)

async def main():
    print("="*60)
    print("Testing Vector Store Similarity Search")
    print("="*60)
    
    # Initialize services
    embedding_service = get_embedding_service()
    vector_store = VectorStore()
    
    print(f"\n1. Documents in vector store: {len(vector_store.documents)}")
    
    if vector_store.documents:
        print(f"2. First document: {vector_store.documents[0]['text'][:100]}...")
        print(f"3. Embeddings matrix shape: {vector_store.embeddings_matrix.shape if vector_store.embeddings_matrix is not None else 'None'}")
    
    # Test query
    query = "What products do I have?"
    print(f"\n4. Testing query: '{query}'")
    
    # Generate embedding for query
    query_embedding = await embedding_service.get_embedding_async(query)
    print(f"5. Query embedding generated: {len(query_embedding)} dimensions")
    
    # Search
    results = vector_store.similarity_search(query_embedding, top_k=5)
    print(f"\n6. Search results: {len(results)} documents found")
    
    if results:
        for i, result in enumerate(results[:3], 1):
            print(f"\n   Result {i}:")
            print(f"   Score: {result['score']:.4f}")
            print(f"   Text: {result['text'][:150]}...")
            print(f"   Metadata: {result['metadata']}")
    else:
        print("   No results found!")
    
    print("\n" + "="*60)

if __name__ == "__main__":
    asyncio.run(main())
