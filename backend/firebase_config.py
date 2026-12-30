
import os
from pathlib import Path

import firebase_admin
from firebase_admin import credentials, get_app, initialize_app
from dotenv import load_dotenv


# Load backend environment variables
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

# Read service account path
credentials_path = os.getenv("FIREBASE_CREDENTIALS_PATH")

if not credentials_path:
    raise ValueError("FIREBASE_CREDENTIALS_PATH is not configured")

# Resolve relative paths from the backend directory
credentials_file = Path(credentials_path)

if not credentials_file.is_absolute():
    credentials_file = BASE_DIR / credentials_file

if not credentials_file.is_file():
    raise FileNotFoundError(
        f"Firebase credentials file not found: {credentials_file}"
    )

# Initialize Firebase Admin only once
try:
    firebase_app = get_app()
except ValueError:
    firebase_credentials = credentials.Certificate(str(credentials_file))
    firebase_app = initialize_app(firebase_credentials)
