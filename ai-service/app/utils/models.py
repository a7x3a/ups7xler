import os
import urllib.request
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

MODELS = {
    '003_realSR_BSRGAN_DFO_s64w8_SwinIR-M_x4_GAN.pth': 'https://github.com/JingyunLiang/SwinIR/releases/download/v0.0/003_realSR_BSRGAN_DFO_s64w8_SwinIR-M_x4_GAN.pth',
    '001_classicalSR_DF2K_s64w8_SwinIR-M_x4.pth': 'https://github.com/JingyunLiang/SwinIR/releases/download/v0.0/001_classicalSR_DF2K_s64w8_SwinIR-M_x4.pth',
}

def download_models():
    """
    Download SwinIR model weights if missing.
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
