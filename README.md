# 구독 관리 웹사이트

넷플릭스, 유튜브 프리미엄 같은 구독 서비스를 한곳에서 관리하는 웹 서비스입니다.
구독 등록·수정·삭제, 해지와 해지 취소, 결제일 D-day, 월평균·1년 예상 지출, 카테고리별 그래프를 제공합니다.

## 기술 스택
- 프론트엔드: HTML, CSS, JavaScript, Chart.js
- 백엔드: FastAPI, SQLAlchemy(비동기), Pydantic
- DB: MySQL 8.0 (테스트는 SQLite 온메모리)
- 실행 환경: Docker, docker compose

## 실행 방법
1. Docker Desktop을 실행합니다.
2. 프로젝트 폴더에서 아래 명령을 실행합니다.
   ```
   docker compose up
   ```
3. 브라우저에서 접속합니다.
   - 화면: http://localhost:8000/app/
   - API 문서: http://localhost:8000/docs

종료할 때는 터미널에서 `Ctrl + C`를 누르거나 `docker compose down`을 실행합니다.

## 테스트 실행
```
docker compose run --rm --entrypoint python api -m pytest
```

## 폴더 구조
```
subscription-project/
├── backend/          FastAPI 서버 (app/main.py, routers, schemas, models, cruds, db.py, tests)
├── frontend/         화면 (index, dashboard, list, form)
├── Dockerfile
└── docker-compose.yaml
```