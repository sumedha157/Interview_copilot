"""
File parser utilities for extracting text from PDF and DOCX files.
"""
import os
from pathlib import Path


def extract_text_from_pdf(file_path: str) -> str:
    """Extract text content from a PDF file."""
    try:
        import PyPDF2
        text_content = []
        with open(file_path, "rb") as pdf_file:
            reader = PyPDF2.PdfReader(pdf_file)
            for page_num, page in enumerate(reader.pages):
                text = page.extract_text()
                if text:
                    text_content.append(text)
        return "\n".join(text_content)
    except Exception as e:
        raise ValueError(f"Failed to extract text from PDF: {str(e)}")


def extract_text_from_docx(file_path: str) -> str:
    """Extract text content from a DOCX file."""
    try:
        from docx import Document
        doc = Document(file_path)
        paragraphs = []
        for para in doc.paragraphs:
            if para.text.strip():
                paragraphs.append(para.text)
        # Also extract text from tables
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        paragraphs.append(cell.text)
        return "\n".join(paragraphs)
    except Exception as e:
        raise ValueError(f"Failed to extract text from DOCX: {str(e)}")


def extract_text_from_file(file_path: str, file_type: str) -> str:
    """Extract text from a resume file based on its type."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")

    file_type_lower = file_type.lower()
    if file_type_lower == "pdf":
        return extract_text_from_pdf(file_path)
    elif file_type_lower in ["docx", "doc"]:
        return extract_text_from_docx(file_path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")


def get_file_extension(filename: str) -> str:
    """Get the extension of a file."""
    return Path(filename).suffix.lstrip(".").lower()


def is_allowed_file(filename: str) -> bool:
    """Check if a file type is allowed for upload."""
    allowed = {"pdf", "docx", "doc"}
    return get_file_extension(filename) in allowed
