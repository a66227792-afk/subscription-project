from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse

from app.db import engine, init_db
from app.routers.subscription import router as subscription_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield
    await engine.dispose()


app = FastAPI(
    title="구독 관리 API",
    description="구독 서비스와 월평균 지출을 관리하는 백엔드 API",
    version="0.1.0",
    lifespan=lifespan,
)

app.include_router(subscription_router)


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}

FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend"

app.mount(
    "/app",
    StaticFiles(directory=FRONTEND_DIR, html=True),
    name="frontend",
)


@app.get("/")
async def root():
    return RedirectResponse(url="/app/")