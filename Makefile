PROJECT_NAME := matcha
COMPOSE := docker compose -p $(PROJECT_NAME) -f docker-compose.yml

GREEN := \033[0;32m
NO_COLOR := \033[0m

SEED_ARGS := $(filter-out seed,$(MAKECMDGOALS))
SEED_COUNT := $(or $(firstword $(SEED_ARGS)),100)
pass ?= Azerty12

all: up

help:
	@printf "$(GREEN)Commandes:$(NO_COLOR)\n"
	@printf "  up         Démarrer l'environnement complet\n"
	@printf "  down       Arrêter les conteneurs\n"
	@printf "  logs       Afficher les logs en temps réel\n"
	@printf "  typecheck  Vérifier les types TS (shared, backend, frontend)\n"
	@printf "  lint       Linter le projet (shared, backend, frontend)\n"
	@printf "  clean      Nettoyer les builds temporaires\n"
	@printf "  fclean     Suppression totale (volumes, images, node_modules)\n"
	@printf "  re         fclean + up\n"

node_modules: package.json shared/package.json backend/package.json frontend/package.json
	@npm install
	@touch node_modules

typecheck: node_modules
	@npm --workspace=shared run typecheck
	@npm --workspace=backend run typecheck
	@npm --workspace=frontend run build

lint: node_modules
	@npx eslint .

up: node_modules
	@$(COMPOSE) up -d --build

down:
	@$(COMPOSE) down

logs:
	@$(COMPOSE) logs -f

seed:
	@$(COMPOSE) exec backend npx tsx --env-file-if-exists=.env backend/src/seed.ts $(SEED_COUNT) "$(pass)"

ifneq ($(filter seed,$(MAKECMDGOALS)),)
$(eval $(SEED_ARGS):;@:)
endif

clean:
	@rm -rf frontend/dist backend/dist

fclean: clean
	@$(COMPOSE) down -v --rmi all --remove-orphans 2>/dev/null || true
	@rm -rf node_modules shared/node_modules backend/node_modules frontend/node_modules

re: fclean up

.PHONY: all help typecheck lint up down logs seed clean fclean re
