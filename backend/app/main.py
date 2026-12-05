import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.auth import router as auth_router
from app.routes.departments import router as departments_router
from app.routes.health import router as health_router
from app.routes.linux import router as linux_router
from app.routes.copilot import router as copilot_router
from app.routes.azure import router as azure_router
from app.routes.azure_admin import router as azure_admin_router
from app.routes.azure_visual import router as azure_visual_router
from app.routes.aws import router as aws_router
from app.routes.department_tests import router as department_tests_router

DEFAULT_CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://13.201.7.199:3000",
    "http://13.201.7.199:5173",
    "https://fieldnoteskp.netlify.app",
]

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", ",".join(DEFAULT_CORS_ORIGINS)).split(",")
    if origin.strip()
]

app = FastAPI(
    title="Fieldnotes API",
    description="Department metadata for the technical interview preparation platform.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Accept", "Authorization", "Content-Type"],
)

app.include_router(health_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(departments_router, prefix="/api")
app.include_router(linux_router, prefix="/api")
app.include_router(copilot_router, prefix="/api")
app.include_router(azure_router, prefix="/api")
app.include_router(azure_admin_router, prefix="/api")
app.include_router(azure_visual_router, prefix="/api")
app.include_router(aws_router, prefix="/api")
app.include_router(department_tests_router, prefix="/api")
