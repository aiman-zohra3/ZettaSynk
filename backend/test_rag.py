"""
Test script for RAG pipeline
"""
import asyncio
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.ai.rag_pipeline import get_rag_pipeline
from app.core.odoo_client import get_odoo_client


async def test_rag_pipeline():
    """Test RAG pipeline with sample Odoo data"""
    print("=" * 60)
    print("RAG Pipeline Test")
    print("=" * 60)
    
    # Get services
    rag_pipeline = get_rag_pipeline()
    odoo_client = get_odoo_client()
    
    # Get RAG stats
    print("\n1. Checking RAG status...")
    stats = rag_pipeline.get_stats()
    print(f"   Vector Store: {stats.get('vector_store_type')}")
    print(f"   Collection: {stats.get('collection_name')}")
    print(f"   Embedding Model: {stats.get('embedding_model')}")
    print(f"   Total Documents: {stats.get('total_documents')}")
    
    # Fetch sample products from Odoo
    print("\n2. Fetching sample products from Odoo...")
    try:
        products = odoo_client.search_read(
            model="product.product",
            domain=[],
            fields=["name", "default_code", "list_price", "description"],
            limit=10
        )
        print(f"   Found {len(products)} products")
        
        if products:
            print(f"   Sample: {products[0].get('name', 'N/A')}")
    except Exception as e:
        print(f"   Error fetching products: {e}")
        products = []
    
    # Index products
    if products:
        print("\n3. Indexing products...")
        result = await rag_pipeline.index_records(products, "product.product")
        print(f"   Success: {result['success']}")
        print(f"   Message: {result['message']}")
        print(f"   Indexed: {result['indexed_count']} document chunks")
    
    # Test retrieval
    print("\n4. Testing retrieval...")
    query = "product pricing information"
    print(f"   Query: '{query}'")
    
    try:
        rag_result = await rag_pipeline.query(query=query, top_k=3)
        print(f"   Retrieved {rag_result['document_count']} documents")
        
        if rag_result['sources']:
            print("\n   Top sources:")
            for i, source in enumerate(rag_result['sources'][:3], 1):
                print(f"   {i}. {source.get('name', 'N/A')} (Score: {source.get('score', 0):.3f})")
    except Exception as e:
        print(f"   Error during retrieval: {e}")
    
    print("\n" + "=" * 60)
    print("Test completed!")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(test_rag_pipeline())
