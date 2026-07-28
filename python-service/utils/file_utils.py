import os
import aiofiles
from fastapi import UploadFile

STORAGE_DATASETS_DIR = "storage/datasets"

async def save_upload(file: UploadFile) -> str:
    os.makedirs(STORAGE_DATASETS_DIR, exist_ok=True)
    file_path = os.path.join(STORAGE_DATASETS_DIR, file.filename)
    async with aiofiles.open(file_path, 'wb') as out_file:
        content = await file.read()
        await out_file.write(content)
    return file_path
