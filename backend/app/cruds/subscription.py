#비동기 db세션 가져오기
from sqlalchemy.ext.asyncio import AsyncSession 
#기존 db모델과 입력 스키마 가져오기
from app.models.subscription import Subscription
from app.schemas.subscription import SubscriptionCreate

#비동기 함수 선언
async def create_subscription(
        db: AsyncSession, #db세션을 전달받는 변수, 콜론 뒤의 AsyncSession -> Type Hint: db에 어떤 종류의 객체가 들어올 것으로 예상하는지 알려주는 문법
        data: SubscriptionCreate, #구독 정보를 전달받는 변수
)-> Subscription:

    #사용자 입력값을 db 모델 객체로 전환
    subscription = Subscription(
        name = data.name,
        price = data.price,
        cycle = data.cycle.value,
        next_payment_date=data.next_payment_date,
        category=data.category.value,
    )

    db.add(subscription)
    await db.commit()
    await db.refresh(subscription)

    return subscription