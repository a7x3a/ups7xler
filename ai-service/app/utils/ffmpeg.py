import os
import subprocess
import shutil
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

def extract_frames(video_path: str, output_dir: str):
    """
    Extract frames from a video using FFmpeg.
    """
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    command = [
        settings.FFMPEG_PATH,
        '-i', video_path,
        '-qscale:v', '2',
        os.path.join(output_dir, 'frame_%08d.png')
    ]
    
    logger.info(f"Extracting frames: {' '.join(command)}")
    result = subprocess.run(command, capture_output=True, text=True)
    
    if result.returncode != 0:
        logger.error(f"FFmpeg error: {result.stderr}")
        raise Exception(f"Failed to extract frames: {result.stderr}")
    
    return True

def get_video_info(video_path: str):
    """
    Get video information using FFprobe.
    """
    command = [
        settings.FFPROBE_PATH,
        '-v', 'error',
        '-select_streams', 'v:0',
        '-show_entries', 'stream=r_frame_rate,duration,width,height',
        '-of', 'default=noprint_wrappers=1:nokey=1',
        video_path
    ]
    
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        raise Exception(f"Failed to get video info: {result.stderr}")
    
    info = result.stdout.strip().split('\n')
    # info[0] is frame rate (e.g. 30/1 or 24000/1001)
    # info[1] is duration
    # info[2] is width
    # info[3] is height
    fps_str = info[0]
    if '/' in fps_str:
        num, den = map(float, fps_str.split('/'))
        fps = num / den
    else:
        fps = float(fps_str)
        
    return {
        "fps": fps,
        "width": int(info[2]),
        "height": int(info[3]),
        "duration": float(info[1])
    }

def assemble_video(frames_dir: str, output_path: str, fps: float, original_video: str = None):
    """
    Assemble frames into a video using FFmpeg.
    If original_video is provided, copies audio.
    """
    command = [
        settings.FFMPEG_PATH,
        '-y',
        '-framerate', str(fps),
        '-i', os.path.join(frames_dir, 'frame_%08d.png'),
    ]
    
    if original_video:
        command += [
            '-i', original_video,
            '-map', '0:v:0',
            '-map', '1:a:0?', # Optional audio
            '-c:a', 'copy'
        ]
    
    command += [
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-crf', '18',
        output_path
    ]
    
    logger.info(f"Assembling video: {' '.join(command)}")
    result = subprocess.run(command, capture_output=True, text=True)
    
    if result.returncode != 0:
        logger.error(f"FFmpeg error: {result.stderr}")
        raise Exception(f"Failed to assemble video: {result.stderr}")
    
    return True
