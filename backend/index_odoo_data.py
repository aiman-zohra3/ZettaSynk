#!/usr/bin/env python3
"""
Script to index Odoo data into the RAG vector store
This populates the RAG system with data from various Odoo models
"""

import asyncio
import logging
from app.services.odoo_service import get_odoo_service
from app.ai.rag_pipeline import get_rag_pipeline
from app.config import settings

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# Models to index with their configurations
MODELS_TO_INDEX = [
    {
        "model": "product.product",
        "name": "Products",
        "limit": 100,
        "fields": ["name", "default_code", "list_price", "type", "categ_id", "description_sale"]
    },
    {
        "model": "res.partner",
        "name": "Customers/Partners",
        "limit": 100,
        "fields": ["name", "email", "phone", "city", "country_id", "customer_rank", "supplier_rank"]
    },
    {
        "model": "sale.order",
        "name": "Sales Orders",
        "limit": 50,
        "fields": ["name", "partner_id", "date_order", "amount_total", "state"]
    },
    {
        "model": "account.move",
        "name": "Invoices",
        "limit": 50,
        "fields": ["name", "partner_id", "invoice_date", "amount_total", "state", "move_type"]
    },
    {
        "model": "stock.quant",
        "name": "Inventory/Stock",
        "limit": 100,
        "fields": ["product_id", "location_id", "quantity", "reserved_quantity"]
    },
    {
        "model": "crm.lead",
        "name": "CRM Leads",
        "limit": 50,
        "fields": ["name", "partner_id", "expected_revenue", "probability", "stage_id", "user_id"]
    },
]


async def index_model_data(model_config: dict):
    """Index data from a single Odoo model"""
    try:
        logger.info(f"\n{'='*60}")
        logger.info(f"Indexing {model_config['name']} ({model_config['model']})")
        logger.info(f"{'='*60}")
        
        # Get services
        odoo_service = get_odoo_service()
        rag_pipeline = get_rag_pipeline()
        
        if not odoo_service.client:
            logger.error("Odoo client not initialized. Check your .env configuration.")
            return False
        
        # Fetch records from Odoo
        logger.info(f"Fetching up to {model_config['limit']} records...")
        records = odoo_service.client.search_read(
            model_name=model_config['model'],
            domain=[],
            fields=model_config.get('fields'),
            limit=model_config['limit']
        )
        
        if not records:
            logger.warning(f"No records found for {model_config['model']}")
            return False
        
        logger.info(f"Retrieved {len(records)} records")
        
        # Index into RAG system
        logger.info("Indexing records into vector store...")
        result = await rag_pipeline.index_records(
            records=records,
            model=model_config['model']
        )
        
        logger.info(f"✅ Successfully indexed {result['indexed_count']} records")
        logger.info(f"   Total chunks: {result.get('chunks_created', 'N/A')}")
        
        return True
        
    except Exception as e:
        logger.error(f"❌ Error indexing {model_config['model']}: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        return False


async def main():
    """Main function to index all configured models"""
    logger.info("="*60)
    logger.info("Starting Odoo Data Indexing for RAG System")
    logger.info("="*60)
    logger.info(f"Odoo URL: {settings.ODOO_URL}")
    logger.info(f"Odoo DB: {settings.ODOO_DB}")
    logger.info(f"Models to index: {len(MODELS_TO_INDEX)}")
    logger.info("="*60)
    
    # Check if Odoo is configured
    odoo_service = get_odoo_service()
    if not odoo_service.client:
        logger.error("\n❌ ODOO NOT CONFIGURED!")
        logger.error("Please ensure the following are set in your .env file:")
        logger.error("  - ODOO_URL")
        logger.error("  - ODOO_DB")
        logger.error("  - ODOO_USERNAME")
        logger.error("  - ODOO_PASSWORD")
        return
    
    logger.info("✅ Odoo connection verified\n")
    
    # Track results
    results = {
        "success": [],
        "failed": []
    }
    
    # Index each model
    for model_config in MODELS_TO_INDEX:
        success = await index_model_data(model_config)
        
        if success:
            results["success"].append(model_config["name"])
        else:
            results["failed"].append(model_config["name"])
        
        # Small delay between models
        await asyncio.sleep(1)
    
    # Print summary
    logger.info("\n" + "="*60)
    logger.info("INDEXING SUMMARY")
    logger.info("="*60)
    logger.info(f"✅ Successfully indexed: {len(results['success'])} models")
    for model_name in results['success']:
        logger.info(f"   - {model_name}")
    
    if results['failed']:
        logger.info(f"\n❌ Failed to index: {len(results['failed'])} models")
        for model_name in results['failed']:
            logger.info(f"   - {model_name}")
    
    # Get final stats
    try:
        rag_pipeline = get_rag_pipeline()
        stats = await rag_pipeline.get_stats()
        logger.info("\n" + "="*60)
        logger.info("RAG SYSTEM STATISTICS")
        logger.info("="*60)
        logger.info(f"Total documents: {stats['total_documents']}")
        logger.info(f"Vector store: {stats['vector_store_type']}")
        logger.info(f"Embedding model: {stats['embedding_model']}")
        logger.info("="*60)
    except Exception as e:
        logger.warning(f"Could not retrieve stats: {str(e)}")
    
    logger.info("\n✅ Indexing complete!")
    logger.info("You can now query the AI assistant and it will use this Odoo data.\n")


if __name__ == "__main__":
    asyncio.run(main())
