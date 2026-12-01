import os

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"

from fastapi.testclient import TestClient

from app.main import app


MONTHLY = {
    "name": "넷플릭스",
    "price": 17000,
    "cycle": "monthly",
    "next_payment_date": "2026-12-05",
    "category": "영상",
}

YEARLY = {
    "name": "노션",
    "price": 120000,
    "cycle": "yearly",
    "next_payment_date": "2027-01-10",
    "category": "기타",
}


def test_complete_subscription_flow() -> None:
    with TestClient(app) as client:
        assert client.get("/health").json() == {"status": "ok"}

        monthly_response = client.post("/subscriptions", json=MONTHLY)
        yearly_response = client.post("/subscriptions", json=YEARLY)
        assert monthly_response.status_code == 201
        assert yearly_response.status_code == 201

        monthly_id = monthly_response.json()["id"]
        yearly_id = yearly_response.json()["id"]

        all_items = client.get("/subscriptions?status=all").json()
        assert [item["name"] for item in all_items] == ["넷플릭스", "노션"]

        one_item = client.get(f"/subscriptions/{monthly_id}").json()
        assert one_item["price"] == 17000
        assert client.get("/subscriptions/summary").json() == {
            "monthly_average": 27000,
            "yearly_total": 324000,
            "active_count": 2,
            "by_category": {
                "영상": 17000,
                "음악": 0,
                "쇼핑": 0,
                "기타": 10000,
            },
        }
        
        updated = {**MONTHLY, "price": 18000}
        update_response = client.put(
            f"/subscriptions/{monthly_id}",
            json=updated,
        )
        assert update_response.status_code == 200
        assert update_response.json()["price"] == 18000

        summary = client.get("/subscriptions/summary").json()
        assert summary == {
            "monthly_average": 28000,
            "yearly_total": 336000,
            "active_count": 2,
            "by_category": {
                "영상": 18000,
                "음악": 0,
                "쇼핑": 0,
                "기타": 10000,
            },
        }

        cancel_response = client.patch(f"/subscriptions/{monthly_id}/cancel")
        assert cancel_response.status_code == 200
        assert cancel_response.json()["canceled"] is True
        assert len(client.get("/subscriptions?status=canceled").json()) == 1

        duplicate_cancel = client.patch(f"/subscriptions/{monthly_id}/cancel")
        assert duplicate_cancel.status_code == 400
        assert duplicate_cancel.json()["detail"] == "이미 해지된 구독입니다"

        restore_response = client.patch(
            f"/subscriptions/{monthly_id}/restore",
            json={"next_payment_date": "2026-12-20"},
        )
        assert restore_response.status_code == 200
        assert restore_response.json()["canceled"] is False
        assert restore_response.json()["next_payment_date"] == "2026-12-20"

        delete_response = client.delete(f"/subscriptions/{yearly_id}")
        assert delete_response.status_code == 204
        assert client.get(f"/subscriptions/{yearly_id}").status_code == 404


def test_input_validation() -> None:
    with TestClient(app) as client:
        invalid = {**MONTHLY, "price": 0}
        assert client.post("/subscriptions", json=invalid).status_code == 422

        invalid = {**MONTHLY, "name": "가" * 31}
        assert client.post("/subscriptions", json=invalid).status_code == 422

        assert client.get("/subscriptions?status=wrong").status_code == 422
        invalid = {**MONTHLY, "next_payment_date": "2024-12-32"}
        assert client.post("/subscriptions", json=invalid).status_code == 422