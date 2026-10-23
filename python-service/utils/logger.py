import logging
import os

# Create a log file in the project root for easy viewing
log_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../service.log"))

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_path),
        logging.StreamHandler()
    ]
)

def get_logger(name):
    return logging.getLogger(name)
