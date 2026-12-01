from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.db import engine, init_db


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


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}

