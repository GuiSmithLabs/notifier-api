# Vars env
-include .env
export

.PHONY: dev-up dev-migrate build push up migrate down psql bkp

# Desenvolvimento
dev-up:
	docker container stop notifier || true
	([ -d node_modules ] || npm ci) && docker compose up notifier-dev -d --wait
	docker logs -f notifier-dev
dev-migrate:
	docker exec notifier-dev npx prisma format
	docker exec -it notifier-dev npx prisma migrate dev
	docker exec -it notifier-dev npx prisma generate
dev-restart:
	docker container restart notifier-dev

# Produção
build:
	docker build --no-cache -t guismith/notifier-api:latest .
push:
	docker push guismith/notifier-api:latest
up:
	docker container stop notifier-dev || true
	docker compose pull notifier
	docker compose up notifier -d --wait
	docker logs -f notifier
migrate:
	docker exec -it notifier npx prisma migrate deploy
restart:
	docker container restart notifier

# Derrubar containers
down:
	docker compose down

# DB
psql:
	docker exec -it notifier-db psql -U $$POSTGRES_USER -d $$POSTGRES_DB

# Backup
bkp:
	bash scripts/backup.sh "$(BKP_DIR)"
