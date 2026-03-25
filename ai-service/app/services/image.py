import os
import logging
from app.services.swinir_upscaler import SwinIRUpscaler

logger = logging.getLogger(__name__)


class ImageUpscaler:
    """
    Wrapper that delegates to SwinIRUpscaler.
    Maintains the same interface used by routes and VideoUpscaler.
    """

    def __init__(self, model_name: str = None, scale: int = 4):
        self.upscaler = SwinIRUpscaler(model_name=model_name, scale=scale)

    def process(self, input_path: str, output_path: str) -> str:
        return self.upscaler.process(input_path, output_path)
