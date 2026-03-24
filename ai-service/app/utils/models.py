import os
import urllib.request
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

MODELS = {
    'RealESRGAN_x4plus.pth': 'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth',
    'RealESRGAN_x4plus_anime_6B.pth': 'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.2.4/RealESRGAN_x4plus_anime_6B.pth'
}

def download_models():
    """
    Download Real-ESRGAN model weights if missing.
    """
    os.makedirs(settings.MODELS_DIR, exist_ok=True)
    
    for filename, url in MODELS.items():
        path = os.path.join(settings.MODELS_DIR, filename)
        if not os.path.exists(path):
            logger.info(f"Downloading {filename}...")
            try:
                urllib.request.urlretrieve(url, path)
                logger.info(f"Successfully downloaded {filename}")
            except Exception as e:
                logger.error(f"Failed to download {filename}: {str(e)}")
        else:
            logger.info(f"Model {filename} already exists.")
