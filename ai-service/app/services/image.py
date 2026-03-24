import os
import cv2
import torch
import logging
import gc
from realesrgan import RealESRGANer
from basicsr.archs.rrdbnet_arch import RRDBNet
from app.core.config import settings

logger = logging.getLogger(__name__)

class ImageUpscaler:
    def __init__(self, model_name: str = None, scale: int = 4):
        self.device = torch.device('cuda' if torch.cuda.is_available() and not settings.FORCE_CPU else 'cpu')
        self.model_name = model_name or settings.DEFAULT_MODEL
        self.scale = scale
        self.upscaler = self._get_upscaler()

    def _get_upscaler(self):
        # Determine model architectural parameters based on model name
        if 'anime' in self.model_name.lower():
            model = RRDBNet(num_in_ch=3, num_out_ch=3, num_feat=64, num_block=23, num_grow_ch=32, scale=4)
            model_path = os.path.join(settings.MODELS_DIR, 'RealESRGAN_x4plus_anime_6B.pth')
        else:
            model = RRDBNet(num_in_ch=3, num_out_ch=3, num_feat=64, num_block=23, num_grow_ch=32, scale=4)
            model_path = os.path.join(settings.MODELS_DIR, 'RealESRGAN_x4plus.pth')

        # Fallback if path doesn't exist (check in root 'weights' too)
        if not os.path.exists(model_path):
            root_weights = os.path.join(settings.BASE_DIR, 'weights', os.path.basename(model_path))
            if os.path.exists(root_weights):
                model_path = root_weights
            else:
                logger.warning(f"Model weight {model_path} not found. CLI usage might fail if not pre-downloaded.")

        return RealESRGANer(
            scale=self.scale,
            model_path=model_path,
            model=model,
            tile=400, # Using tiling to prevent VRAM overflow
            tile_pad=10,
            pre_pad=0,
            half=True if self.device.type == 'cuda' else False,
            device=self.device
        )

    def process(self, input_path: str, output_path: str):
        """
        Upscale a single image.
        """
        try:
            img = cv2.imread(input_path, cv2.IMREAD_UNCHANGED)
            if img is None:
                raise ValueError(f"Could not read image at {input_path}")
                
            output, _ = self.upscaler.enhance(img, outscale=self.scale)
            cv2.imwrite(output_path, output)
            return output_path
        except Exception as e:
            logger.error(f"Error upscaling image: {str(e)}")
            raise e
        finally:
            # Free unused variables and clear CUDA cache to prevent RAM/VRAM overflow
            img = None
            output = None
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            gc.collect()
