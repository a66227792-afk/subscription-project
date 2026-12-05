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

## GCP Cloud Run 배포 방법

### 배포 환경

- GCP 프로젝트: `subscription-manager-516507`
- 리전: `asia-northeast3`
- Artifact Registry 저장소: `subscription-repo`
- Cloud Run 서비스: `subscription-app`
- Cloud SQL 인스턴스: `subscription-db`
- Secret Manager 시크릿: `database-url`

일부 리소스와 권한은 Google Cloud Console에서 설정했습니다. 아래 명령은 같은 배포 환경을 다시 만들 수 있도록 실제 최종 설정을 기준으로 정리한 것입니다. 배포용 Dockerfile 실행 명령은 사용한 내용을 그대로 적었습니다.

### 1. 프로젝트 설정

```bash
gcloud config set project subscription-manager-516507

gcloud services enable run.googleapis.com sqladmin.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com
```

### 2. 컨테이너 이미지 빌드 및 업로드

```bash
gcloud auth configure-docker asia-northeast3-docker.pkg.dev

docker build -t asia-northeast3-docker.pkg.dev/subscription-manager-516507/subscription-repo/subscription-app:latest .

docker push asia-northeast3-docker.pkg.dev/subscription-manager-516507/subscription-repo/subscription-app:latest
```

### 3. 데이터베이스 연결 설정

Cloud SQL에 MySQL 데이터베이스를 만들고, 데이터베이스 연결 문자열은 코드나 README에 직접 적지 않았습니다. 연결 문자열은 Secret Manager의 `database-url`에 저장하고 Cloud Run의 `DATABASE_URL` 환경변수로 전달했습니다.

Cloud Run 실행 서비스 계정에는 다음 권한을 설정했습니다.

- Cloud SQL Client
- Secret Manager Secret Accessor

실제 데이터베이스 비밀번호와 연결 문자열은 공개 저장소에 올리지 않습니다.

### 4. Cloud Run 배포

```bash
gcloud run deploy subscription-app \
  --image asia-northeast3-docker.pkg.dev/subscription-manager-516507/subscription-repo/subscription-app:latest \
  --region asia-northeast3 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --add-cloudsql-instances subscription-manager-516507:asia-northeast3:subscription-db \
  --set-secrets DATABASE_URL=database-url:latest \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 1
```

Cloud Run이 전달하는 `PORT` 환경변수를 사용하기 위해 배포용 Dockerfile의 실행 명령을 아래와 같이 변경했습니다. 로컬 실행 시에는 기본값으로 8080 포트를 사용합니다.

```dockerfile
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
```

개발용 Dockerfile에 있던 `--reload` 옵션은 배포용에서는 제외했습니다. 배포용 복사본에는 빌드에 필요하지 않은 파일을 제외하기 위한 `.dockerignore`도 추가했습니다. 백엔드·프론트엔드 애플리케이션 코드는 GitHub에 올라간 코드와 같습니다.

### 5. 배포 확인

- 웹사이트: https://subscription-app-336737616608.asia-northeast3.run.app/app/
- API 문서: https://subscription-app-336737616608.asia-northeast3.run.app/docs
- 상태 확인: https://subscription-app-336737616608.asia-northeast3.run.app/health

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
