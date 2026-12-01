from datetime import date
from math import floor

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.subscription import Subscription
from app.schemas.subscription import SubscriptionCreate, SubscriptionUpdate


CATEGORIES = ("영상", "음악", "쇼핑", "기타")


async def create_subscription(
    db: AsyncSession,
    data: SubscriptionCreate,
) -> Subscription:
    subscription = Subscription(
        name=data.name,
        price=data.price,
        cycle=data.cycle.value,
        next_payment_date=data.next_payment_date,
        category=data.category.value,
    )

    db.add(subscription)
    await db.commit()
    await db.refresh(subscription)
    return subscription


async def list_subscriptions(
    db: AsyncSession,
    status: str,
) -> list[Subscription]:
    statement = select(Subscription)

    if status == "active":
        statement = statement.where(Subscription.canceled.is_(False))
    elif status == "canceled":
        statement = statement.where(Subscription.canceled.is_(True))

    statement = statement.order_by(
        Subscription.canceled.asc(),
        Subscription.next_payment_date.asc(),
        Subscription.id.asc(),
    )
    result = await db.execute(statement)
    return list(result.scalars().all())


async def get_subscription(
    db: AsyncSession,
    subscription_id: int,
) -> Subscription | None:
    return await db.get(Subscription, subscription_id)


async def update_subscription(
    db: AsyncSession,
    subscription: Subscription,
    data: SubscriptionUpdate,
) -> Subscription:
    subscription.name = data.name
    subscription.price = data.price
    subscription.cycle = data.cycle.value
    subscription.next_payment_date = data.next_payment_date
    subscription.category = data.category.value

    await db.commit()
    await db.refresh(subscription)
    return subscription


async def delete_subscription(
    db: AsyncSession,
    subscription: Subscription,
) -> None:
    await db.delete(subscription)
    await db.commit()


async def cancel_subscription(
    db: AsyncSession,
    subscription: Subscription,
) -> Subscription:
    subscription.canceled = True
    await db.commit()
    await db.refresh(subscription)
    return subscription


async def restore_subscription(
    db: AsyncSession,
    subscription: Subscription,
    next_payment_date: date,
) -> Subscription:
    subscription.canceled = False
    subscription.next_payment_date = next_payment_date
    await db.commit()
    await db.refresh(subscription)
    return subscription


async def subscription_summary(db: AsyncSession) -> dict[str, object]:
    active = await list_subscriptions(db, "active")
    by_category: dict[str, int] = {}
    monthly_sum = 0
    yearly_sum = 0

    for category in CATEGORIES:
        category_items = [item for item in active if item.category == category]
        category_monthly = sum(
            item.price for item in category_items if item.cycle == "monthly"
        )
        category_yearly = sum(
            item.price for item in category_items if item.cycle == "yearly"
        )

        by_category[category] = floor(category_monthly + category_yearly / 12)
        monthly_sum += category_monthly
        yearly_sum += category_yearly

    return {
        "monthly_average": sum(by_category.values()),
        "yearly_total": monthly_sum * 12 + yearly_sum,
        "active_count": len(active),
        "by_category": by_category,
    }
