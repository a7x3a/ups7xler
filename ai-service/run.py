import uvicorn
import os
from app.core.config import settings

if __name__ == "__main__":
    # Ensure necessary directories exist before starting
    os.makedirs(settings.TEMP_DIR, exist_ok=True)
    os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
    os.makedirs(settings.MODELS_DIR, exist_ok=True)
    
    print(f"Starting {settings.PROJECT_NAME}...")
    print(f"API Documentation available at: http://localhost:8000/docs")
    
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
