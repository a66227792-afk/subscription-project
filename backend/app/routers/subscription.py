from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.cruds import subscription as crud
from app.db import get_db
from app.models.subscription import Subscription
from app.schemas.subscription import (
    SubscriptionCreate,
    SubscriptionResponse,
    SubscriptionRestoreRequest,
    SubscriptionSummaryResponse,
    SubscriptionUpdate,
)


router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])
DatabaseSession = Annotated[AsyncSession, Depends(get_db)]


async def find_or_404(db: AsyncSession, subscription_id: int) -> Subscription:
    subscription = await crud.get_subscription(db, subscription_id)
    if subscription is None:
        raise HTTPException(status_code=404, detail="구독을 찾을 수 없습니다")
    return subscription


@router.get("", response_model=list[SubscriptionResponse])
async def list_subscriptions(
    db: DatabaseSession,
    status: Literal["all", "active", "canceled"] = "all",
) -> list[Subscription]:
    return await crud.list_subscriptions(db, status)


@router.post(
    "",
    response_model=SubscriptionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_subscription(
    data: SubscriptionCreate,
    db: DatabaseSession,
) -> Subscription:
    return await crud.create_subscription(db, data)


# 고정 주소는 /{subscription_id}보다 먼저 등록해야 합니다.
@router.get("/summary", response_model=SubscriptionSummaryResponse)
async def get_summary(db: DatabaseSession) -> dict[str, object]:
    return await crud.subscription_summary(db)


@router.get("/{subscription_id}", response_model=SubscriptionResponse)
async def get_subscription(
    subscription_id: int,
    db: DatabaseSession,
) -> Subscription:
    return await find_or_404(db, subscription_id)


@router.put("/{subscription_id}", response_model=SubscriptionResponse)
async def update_subscription(
    subscription_id: int,
    data: SubscriptionUpdate,
    db: DatabaseSession,
) -> Subscription:
    subscription = await find_or_404(db, subscription_id)
    return await crud.update_subscription(db, subscription, data)


@router.delete("/{subscription_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subscription(
    subscription_id: int,
    db: DatabaseSession,
) -> Response:
    subscription = await find_or_404(db, subscription_id)
    await crud.delete_subscription(db, subscription)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.patch("/{subscription_id}/cancel", response_model=SubscriptionResponse)
async def cancel_subscription(
    subscription_id: int,
    db: DatabaseSession,
) -> Subscription:
    subscription = await find_or_404(db, subscription_id)
    if subscription.canceled:
        raise HTTPException(status_code=400, detail="이미 해지된 구독입니다")
    return await crud.cancel_subscription(db, subscription)


@router.patch("/{subscription_id}/restore", response_model=SubscriptionResponse)
async def restore_subscription(
    subscription_id: int,
    data: SubscriptionRestoreRequest,
    db: DatabaseSession,
) -> Subscription:
    subscription = await find_or_404(db, subscription_id)
    if not subscription.canceled:
        raise HTTPException(status_code=400, detail="해지된 구독이 아닙니다")
    return await crud.restore_subscription(db, subscription, data.next_payment_date)
