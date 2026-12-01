from datetime import date, datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class BillingCycle(str, Enum):
    MONTHLY = "monthly"
    YEARLY = "yearly"


class Category(str, Enum):
    VIDEO = "영상"
    MUSIC = "음악"
    SHOPPING = "쇼핑"
    OTHER = "기타"


class SubscriptionBase(BaseModel):
    name: str = Field(min_length=1, max_length=30)
    price: int = Field(ge=1, le=1_000_000)
    cycle: BillingCycle
    next_payment_date: date
    category: Category

    @field_validator("name")
    @classmethod
    def name_must_not_be_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("서비스 이름은 비워둘 수 없습니다.")
        return cleaned


class SubscriptionCreate(SubscriptionBase):
    pass


class SubscriptionUpdate(SubscriptionBase):
    pass


class SubscriptionRestoreRequest(BaseModel):
    next_payment_date: date


class SubscriptionResponse(SubscriptionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    canceled: bool
    created_at: datetime
    updated_at: datetime


class SubscriptionSummaryResponse(BaseModel):
    monthly_average: int
    yearly_total: int
    active_count: int
    by_category: dict[str, int]

