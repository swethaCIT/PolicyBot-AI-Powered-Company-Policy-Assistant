Place your 4 PDF policy documents in this folder:
  c:\Users\Swethaa\PolicyBot – HR Dashboard + AI Assistant\backend\policy-docs\

Then run the upload script from the backend folder:
  .\upload-documents.ps1

This uploads every .pdf file in this folder to:
  POST http://localhost:8080/api/documents/upload

Note: Do not copy PDFs manually into backend\uploads\.
The backend manages backend\uploads\ automatically and records each uploaded file in MySQL (policybot_db.documents).
