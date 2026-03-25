import os
from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    # Base paths
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    APP_DIR: str = os.path.join(BASE_DIR, "app")
    MODELS_DIR: str = os.path.join(BASE_DIR, "models")
    TEMP_DIR: str = os.path.join(BASE_DIR, "temp")
    OUTPUT_DIR: str = os.path.join(BASE_DIR, "outputs")
    
    # API Settings
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "AI Media Upscaler"
    
    # SwinIR Settings
    DEFAULT_MODEL: str = "SwinIR_General"
    ALLOWED_MODELS: List[str] = [
        "SwinIR_General",
        "SwinIR_Anime",
    ]
    
    # FFmpeg Settings
    FFMPEG_PATH: str = "ffmpeg"
    FFPROBE_PATH: str = "ffprobe"
    
    # GPU Settings
    FORCE_CPU: bool = False
    
    class Config:
        case_sensitive = True

settings = Settings()

# Ensure directories exist
os.makedirs(settings.MODELS_DIR, exist_ok=True)
os.makedirs(settings.TEMP_DIR, exist_ok=True)
os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
