import os
import shutil
import uuid
import logging
from app.core.config import settings
from app.utils.ffmpeg import extract_frames, assemble_video, get_video_info
from app.services.image import ImageUpscaler

logger = logging.getLogger(__name__)

class VideoUpscaler:
    def __init__(self, model_name: str = None, scale: int = 4):
        self.model_name = model_name
        self.scale = scale
        self.image_upscaler = ImageUpscaler(model_name=model_name, scale=scale)

    def process(self, input_path: str, output_path: str, progress_callback=None):
        """
        Upscale a video: extract frames -> upscale frames -> assemble video.
        """
        job_id = str(uuid.uuid4())
        work_dir = os.path.join(settings.TEMP_DIR, f"video_job_{job_id}")
        frames_in = os.path.join(work_dir, "frames_in")
        frames_out = os.path.join(work_dir, "frames_out")
        
        os.makedirs(frames_in, exist_ok=True)
        os.makedirs(frames_out, exist_ok=True)
        
        try:
            # 1. Get video info
            info = get_video_info(input_path)
            fps = info['fps']
            
            # 2. Extract frames
            extract_frames(input_path, frames_in)
            
            # 3. Upscale each frame
            frame_files = sorted([f for f in os.listdir(frames_in) if f.endswith('.png')])
            total_frames = len(frame_files)
            
            for i, frame_file in enumerate(frame_files):
                in_f = os.path.join(frames_in, frame_file)
                out_f = os.path.join(frames_out, frame_file)
                
                self.image_upscaler.process(in_f, out_f)
                
                if progress_callback:
                    progress_callback(i + 1, total_frames)
            
            # 4. Assemble video
            assemble_video(frames_out, output_path, fps, original_video=input_path)
            
            return output_path
            
        except Exception as e:
            logger.error(f"Error upscaling video: {str(e)}")
            raise e
        finally:
            # Cleanup
            if os.path.exists(work_dir):
                shutil.rmtree(work_dir)
