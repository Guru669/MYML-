import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ml-service")

def info(message: str):
    logger.info(message)

def error(message: str):
    logger.error(message)
