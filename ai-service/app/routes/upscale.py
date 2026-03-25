import os
import shutil
import uuid
import logging
import json
import asyncio
from typing import Optional
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException, Form
from app.core.config import settings
from app.services.image import ImageUpscaler
from app.services.video import VideoUpscaler

router = APIRouter()
logger = logging.getLogger(__name__)

JOBS_FILE = os.path.join(settings.OUTPUT_DIR, "jobs.json")

def load_jobs():
    if os.path.exists(JOBS_FILE):
        try:
            with open(JOBS_FILE, "r") as f:
                return json.load(f)
        except:
            return {}
    return {}

def save_jobs():
    try:
        os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
        with open(JOBS_FILE, "w") as f:
            json.dump(jobs, f)
    except Exception as e:
        logger.error(f"Failed to save jobs: {e}")

jobs = load_jobs()

@router.post("/image")
async def upscale_image(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    model: str = Form(settings.DEFAULT_MODEL),
    scale: int = Form(4)
):
    if model not in settings.ALLOWED_MODELS:
        raise HTTPException(status_code=400, detail=f"Invalid model. Allowed: {settings.ALLOWED_MODELS}")

    job_id = str(uuid.uuid4())
    input_filename = f"{job_id}_{file.filename}"
    input_path = os.path.join(settings.TEMP_DIR, input_filename)
    output_filename = f"upscaled_{input_filename}"
    output_path = os.path.join(settings.OUTPUT_DIR, output_filename)

    with open(input_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    originals_dir = os.path.join(settings.OUTPUT_DIR, "originals")
    os.makedirs(originals_dir, exist_ok=True)
    shutil.copy2(input_path, os.path.join(originals_dir, input_filename))

    jobs[job_id] = {
        "id": job_id,
        "originalName": file.filename,
        "filename": output_filename,
        "status": "processing",
        "progress": 0,
        "type": "image",
        "originalUrl": f"http://localhost:8000/outputs/originals/{input_filename}"
    }
    save_jobs()
    background_tasks.add_task(process_image_job, job_id, input_path, output_path, model, scale)

    return jobs[job_id]

@router.post("/video")
async def upscale_video(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    model: str = Form(settings.DEFAULT_MODEL),
    scale: int = Form(4)
):
    if model not in settings.ALLOWED_MODELS:
        raise HTTPException(status_code=400, detail=f"Invalid model. Allowed: {settings.ALLOWED_MODELS}")

    job_id = str(uuid.uuid4())
    input_filename = f"{job_id}_{file.filename}"
    input_path = os.path.join(settings.TEMP_DIR, input_filename)
    output_filename = f"upscaled_{input_filename}"
    output_path = os.path.join(settings.OUTPUT_DIR, output_filename)

    with open(input_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    originals_dir = os.path.join(settings.OUTPUT_DIR, "originals")
    os.makedirs(originals_dir, exist_ok=True)
    shutil.copy2(input_path, os.path.join(originals_dir, input_filename))

    jobs[job_id] = {
        "id": job_id,
        "originalName": file.filename,
        "filename": output_filename,
        "status": "processing",
        "progress": 0,
        "type": "video",
        "originalUrl": f"http://localhost:8000/outputs/originals/{input_filename}"
    }
    save_jobs()
    background_tasks.add_task(process_video_job, job_id, input_path, output_path, model, scale)

    return jobs[job_id]

@router.get("/jobs")
async def list_jobs():
    return list(jobs.values())

@router.get("/status/{job_id}")
async def get_status(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    return jobs[job_id]

@router.delete("/jobs/{job_id}")
async def delete_job(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    del jobs[job_id]
    save_jobs()
    return {"status": "deleted", "id": job_id}


async def process_image_job(job_id: str, input_path: str, output_path: str, model: str, scale: int):
    try:
        upscaler = ImageUpscaler(model_name=model, scale=scale)
        # We start processing, update progress to 50% visually
        jobs[job_id]["progress"] = 50
        save_jobs()
        
        # Give event loop a breath to return 50% to frontend before heavy blocking call if possible
        await asyncio.sleep(0.1)
        
        upscaler.process(input_path, output_path)
        
        jobs[job_id]["status"] = "completed"
        jobs[job_id]["progress"] = 100
        jobs[job_id]["outputUrl"] = f"http://localhost:8000/outputs/{os.path.basename(output_path)}"
        logger.info(f"Image {job_id} successfully upscaled.")
    except Exception as e:
        logger.error(f"Job {job_id} failed: {str(e)}")
        jobs[job_id]["status"] = "failed"
        jobs[job_id]["error"] = str(e)
    finally:
        save_jobs()
        if os.path.exists(input_path):
            os.remove(input_path)

async def process_video_job(job_id: str, input_path: str, output_path: str, model: str, scale: int):
    try:
        upscaler = VideoUpscaler(model_name=model, scale=scale)
        
        def progress_callback(current, total):
            jobs[job_id]["progress"] = int((current / total) * 100)
            # In an intense loop we hesitate to save_jobs() every frame, but let's do it simply
            save_jobs()
            
        upscaler.process(input_path, output_path, progress_callback=progress_callback)

        jobs[job_id]["status"] = "completed"
        jobs[job_id]["progress"] = 100
        jobs[job_id]["outputUrl"] = f"http://localhost:8000/outputs/{os.path.basename(output_path)}"
        logger.info(f"Video {job_id} successfully upscaled.")
    except Exception as e:
        logger.error(f"Job {job_id} failed: {str(e)}")
        jobs[job_id]["status"] = "failed"
        jobs[job_id]["error"] = str(e)
    finally:
        save_jobs()
        if os.path.exists(input_path):
            os.remove(input_path)
