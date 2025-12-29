"""
Document Processor for RAG Pipeline
Handles text chunking and preprocessing of Odoo records
"""

import logging
from typing import List, Dict, Any, Optional
import re

logger = logging.getLogger(__name__)

# Configuration
DEFAULT_CHUNK_SIZE = 500
DEFAULT_CHUNK_OVERLAP = 50


class DocumentProcessor:
    """Process and chunk documents for embedding"""
    
    def __init__(self, chunk_size: int = DEFAULT_CHUNK_SIZE, chunk_overlap: int = DEFAULT_CHUNK_OVERLAP):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        logger.info(f"Initialized DocumentProcessor (chunk_size={chunk_size}, overlap={chunk_overlap})")
    
    def clean_text(self, text: str) -> str:
        """
        Clean and normalize text
        
        Args:
            text: Raw text
            
        Returns:
            Cleaned text
        """
        if not text:
            return ""
        
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Remove special characters but keep basic punctuation
        text = re.sub(r'[^\w\s.,!?;:()\-\'"/@]', '', text)
        
        # Strip leading/trailing whitespace
        text = text.strip()
        
        return text
    
    def chunk_text(self, text: str, chunk_size: Optional[int] = None, chunk_overlap: Optional[int] = None) -> List[str]:
        """
        Split text into overlapping chunks
        
        Args:
            text: Text to chunk
            chunk_size: Size of each chunk (default: self.chunk_size)
            chunk_overlap: Overlap between chunks (default: self.chunk_overlap)
            
        Returns:
            List of text chunks
        """
        if not text:
            return []
        
        chunk_size = chunk_size or self.chunk_size
        chunk_overlap = chunk_overlap or self.chunk_overlap
        
        # Split by sentences first
        sentences = re.split(r'(?<=[.!?])\s+', text)
        
        chunks = []
        current_chunk = []
        current_length = 0
        
        for sentence in sentences:
            sentence_length = len(sentence)
            
            if current_length + sentence_length > chunk_size and current_chunk:
                # Save current chunk
                chunks.append(' '.join(current_chunk))
                
                # Start new chunk with overlap
                overlap_text = ' '.join(current_chunk)
                if len(overlap_text) > chunk_overlap:
                    overlap_text = overlap_text[-chunk_overlap:]
                
                current_chunk = [overlap_text, sentence] if overlap_text else [sentence]
                current_length = len(' '.join(current_chunk))
            else:
                current_chunk.append(sentence)
                current_length += sentence_length + 1  # +1 for space
        
        # Add remaining chunk
        if current_chunk:
            chunks.append(' '.join(current_chunk))
        
        return chunks
    
    def extract_text_from_record(self, record: Dict[str, Any], model: str) -> str:
        """
        Extract meaningful text from an Odoo record
        
        Args:
            record: Odoo record dictionary
            model: Odoo model name
            
        Returns:
            Extracted text
        """
        text_parts = []
        
        # Priority fields to extract
        priority_fields = ['name', 'display_name', 'title', 'subject']
        text_fields = ['description', 'note', 'notes', 'comment', 'body', 'message', 'details']
        
        # Extract priority fields first
        for field in priority_fields:
            if field in record and record[field]:
                text_parts.append(str(record[field]))
        
        # Extract text fields
        for field in text_fields:
            if field in record and record[field]:
                text_parts.append(str(record[field]))
        
        # Extract other string fields (limit to avoid noise)
        for key, value in record.items():
            if key not in priority_fields + text_fields and isinstance(value, str):
                if len(value) > 10 and len(value) < 500:  # Reasonable length
                    text_parts.append(value)
        
        # Combine with model context
        text = f"Model: {model}\n" + "\n".join(text_parts)
        
        return self.clean_text(text)
    
    def process_odoo_record(self, record: Dict[str, Any], model: str) -> List[Dict[str, Any]]:
        """
        Process a single Odoo record into document chunks
        
        Args:
            record: Odoo record dictionary
            model: Odoo model name
            
        Returns:
            List of document chunks with metadata
        """
        # Extract text
        text = self.extract_text_from_record(record, model)
        
        if not text or len(text) < 10:
            logger.warning(f"Insufficient text for record {record.get('id')} in model {model}")
            return []
        
        # Chunk if text is too long
        if len(text) > self.chunk_size:
            chunks = self.chunk_text(text)
        else:
            chunks = [text]
        
        # Create document objects
        documents = []
        for i, chunk in enumerate(chunks):
            doc = {
                "id": f"{model}_{record.get('id')}_{i}",
                "text": chunk,
                "metadata": {
                    "model": model,
                    "record_id": record.get('id'),
                    "chunk_index": i,
                    "total_chunks": len(chunks),
                    "name": record.get('name') or record.get('display_name', ''),
                    "create_date": record.get('create_date', ''),
                    "write_date": record.get('write_date', '')
                }
            }
            documents.append(doc)
        
        return documents
    
    def process_odoo_records(self, records: List[Dict[str, Any]], model: str) -> List[Dict[str, Any]]:
        """
        Process multiple Odoo records into document chunks
        
        Args:
            records: List of Odoo records
            model: Odoo model name
            
        Returns:
            List of document chunks
        """
        all_documents = []
        
        for record in records:
            try:
                docs = self.process_odoo_record(record, model)
                all_documents.extend(docs)
            except Exception as e:
                logger.error(f"Error processing record {record.get('id')}: {str(e)}")
                continue
        
        logger.info(f"Processed {len(records)} records into {len(all_documents)} document chunks")
        return all_documents


# Global singleton
_processor_instance = None


def get_document_processor() -> DocumentProcessor:
    """Get or create the global document processor instance"""
    global _processor_instance
    if _processor_instance is None:
        _processor_instance = DocumentProcessor()
    return _processor_instance
