"""
SwinIR Upscaler Service — singleton model loader with tiling support.
"""
import os
import cv2
import torch
import numpy as np
import logging
import gc
from app.core.config import settings

logger = logging.getLogger(__name__)

# Global model cache — load once, reuse across requests
_model_cache: dict = {}


def _get_model_config(model_name: str) -> dict:
    """Return SwinIR constructor args + weight filename for a given model name."""
    configs = {
        "SwinIR_General": {
            "weight_file": "003_realSR_BSRGAN_DFO_s64w8_SwinIR-M_x4_GAN.pth",
            "params": dict(
                upscale=4,
                in_chans=3,
                img_size=64,
                window_size=8,
                img_range=1.0,
                depths=[6, 6, 6, 6, 6, 6],
                embed_dim=180,
                num_heads=[6, 6, 6, 6, 6, 6],
                mlp_ratio=2,
                upsampler="nearest+conv",
                resi_connection="1conv",
            ),
        },
        "SwinIR_Anime": {
            "weight_file": "001_classicalSR_DF2K_s64w8_SwinIR-M_x4.pth",
            "params": dict(
                upscale=4,
                in_chans=3,
                img_size=64,
                window_size=8,
                img_range=1.0,
                depths=[6, 6, 6, 6, 6, 6],
                embed_dim=180,
                num_heads=[6, 6, 6, 6, 6, 6],
                mlp_ratio=2,
                upsampler="pixelshuffle",
                resi_connection="1conv",
            ),
        },
    }
    if model_name not in configs:
        raise ValueError(f"Unknown model: {model_name}. Allowed: {list(configs.keys())}")
    return configs[model_name]


def _load_model(model_name: str, device: torch.device):
    """Instantiate SwinIR and load pretrained weights."""
    from app.services.swinir import SwinIR

    cfg = _get_model_config(model_name)
    model = SwinIR(**cfg["params"])

    weight_path = os.path.join(settings.MODELS_DIR, cfg["weight_file"])
    if not os.path.exists(weight_path):
        raise FileNotFoundError(
            f"Weight file not found: {weight_path}. Run model download first."
        )

    pretrained = torch.load(weight_path, map_location=device)
    # Some checkpoints wrap state_dict under 'params' or 'params_ema'
    if "params_ema" in pretrained:
        pretrained = pretrained["params_ema"]
    elif "params" in pretrained:
        pretrained = pretrained["params"]

    model.load_state_dict(pretrained, strict=True)
    model.eval()
    model = model.to(device)
    logger.info(f"Loaded SwinIR model '{model_name}' on {device}")
    return model


def get_model(model_name: str, device: torch.device):
    """Return cached model or load it."""
    key = f"{model_name}_{device}"
    if key not in _model_cache:
        _model_cache[key] = _load_model(model_name, device)
    return _model_cache[key]


class SwinIRUpscaler:
    """
    High-level upscaler that handles:
    - Device selection (CUDA / CPU)
    - Tiling for large images
    - Memory cleanup
    """

    def __init__(self, model_name: str = None, scale: int = 4):
        self.device = torch.device(
            "cuda" if torch.cuda.is_available() and not settings.FORCE_CPU else "cpu"
        )
        self.model_name = model_name or settings.DEFAULT_MODEL
        self.scale = scale
        self.window_size = 8
        self.tile_size = 400  # Process in tiles to prevent VRAM overflow
        self.tile_overlap = 32
        self.model = get_model(self.model_name, self.device)

    def _pad_to_window(self, img_tensor: torch.Tensor) -> torch.Tensor:
        """Pad image so H and W are multiples of window_size."""
        _, _, h, w = img_tensor.shape
        pad_h = (self.window_size - h % self.window_size) % self.window_size
        pad_w = (self.window_size - w % self.window_size) % self.window_size
        if pad_h > 0 or pad_w > 0:
            img_tensor = torch.nn.functional.pad(
                img_tensor, (0, pad_w, 0, pad_h), mode="reflect"
            )
        return img_tensor

    @torch.no_grad()
    def _inference_whole(self, img_tensor: torch.Tensor) -> torch.Tensor:
        """Run inference on the whole image (small images)."""
        img_tensor = self._pad_to_window(img_tensor)
        output = self.model(img_tensor)
        return output

    @torch.no_grad()
    def _inference_tiled(self, img_tensor: torch.Tensor) -> torch.Tensor:
        """Run inference with tiling for large images."""
        b, c, h, w = img_tensor.shape
        tile = self.tile_size
        overlap = self.tile_overlap
        stride = tile - overlap
        sf = self.scale

        # Calculate output size
        out_h = h * sf
        out_w = w * sf
        output = torch.zeros((b, c, out_h, out_w), device=img_tensor.device)
        weight_map = torch.zeros((b, 1, out_h, out_w), device=img_tensor.device)

        h_idx_list = list(range(0, h - tile, stride)) + [max(0, h - tile)]
        w_idx_list = list(range(0, w - tile, stride)) + [max(0, w - tile)]

        for h_idx in h_idx_list:
            for w_idx in w_idx_list:
                in_patch = img_tensor[:, :, h_idx: h_idx + tile, w_idx: w_idx + tile]
                in_patch = self._pad_to_window(in_patch)
                out_patch = self.model(in_patch)

                # Crop to actual tile output size
                out_patch = out_patch[:, :, : tile * sf, : tile * sf]

                oh = h_idx * sf
                ow = w_idx * sf
                out_tile_h = min(tile * sf, out_h - oh)
                out_tile_w = min(tile * sf, out_w - ow)

                output[:, :, oh: oh + out_tile_h, ow: ow + out_tile_w] += out_patch[
                    :, :, :out_tile_h, :out_tile_w
                ]
                weight_map[:, :, oh: oh + out_tile_h, ow: ow + out_tile_w] += 1

        output = output / weight_map.clamp(min=1)
        return output

    def process(self, input_path: str, output_path: str) -> str:
        """Upscale a single image file."""
        try:
            # Read image
            img = cv2.imread(input_path, cv2.IMREAD_COLOR)
            if img is None:
                raise ValueError(f"Could not read image at {input_path}")

            # BGR -> RGB -> float32 [0, 1] -> (1, C, H, W)
            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
            img_tensor = (
                torch.from_numpy(img_rgb).permute(2, 0, 1).unsqueeze(0).to(self.device)
            )

            # Use fp16 on CUDA for speed
            if self.device.type == "cuda":
                img_tensor = img_tensor.half()
                self.model.half()
            else:
                img_tensor = img_tensor.float()
                self.model.float()

            _, _, h, w = img_tensor.shape

            # Choose tiled vs whole inference
            if h * w > self.tile_size * self.tile_size:
                logger.info(f"Using tiled inference ({h}x{w}) for {os.path.basename(input_path)}")
                output_tensor = self._inference_tiled(img_tensor)
            else:
                output_tensor = self._inference_whole(img_tensor)

            # Crop to exact upscaled size
            output_tensor = output_tensor[:, :, : h * self.scale, : w * self.scale]

            # Tensor -> numpy -> BGR -> uint8
            output_np = (
                output_tensor.squeeze(0)
                .float()
                .clamp(0, 1)
                .cpu()
                .numpy()
            )
            output_np = (output_np * 255.0).round().astype(np.uint8)
            output_np = np.transpose(output_np, (1, 2, 0))  # C, H, W -> H, W, C
            output_bgr = cv2.cvtColor(output_np, cv2.COLOR_RGB2BGR)

            cv2.imwrite(output_path, output_bgr)
            logger.info(f"Saved upscaled image to {output_path}")
            return output_path

        except Exception as e:
            logger.error(f"SwinIR upscaling failed: {str(e)}")
            raise e
        finally:
            # Cleanup
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            gc.collect()
