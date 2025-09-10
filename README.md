# Inventory Platform (Monorepo)

Plataforma de ejemplo para flujo de pedidos e inventario usando patrón Outbox + Kafka + proyecciones analíticas.

Este proyecto implementa una arquitectura de microservicios Node.js con Kafka y PostgreSQL, dockerizada para facilitar el desarrollo y despliegue.

## Estado actual (Fase 1 - Bootstrap)

Implementado:

- Infra docker: Postgres, Kafka, Zookeeper
- Servicios HTTP base: gateway (3000), api-orders (3001), inventory-service (3002)
- Endpoints `/health` en cada servicio
- Logging estructurado con pino/pino-pretty (dev)

Pendiente (siguientes fases):

1. Módulo común de conexión a Postgres y runner de migraciones
2. Tablas: orders, inventory, outbox
3. Endpoint POST /orders (api-orders) con transacción + outbox
4. Servicio outbox-dispatcher: publicación Kafka `order.created`
5. inventory-service: consumidor `order.created` -> actualización stock -> `inventory.updated`
6. analytics-projection: consumidor y construcción de proyección (ej. totales, volumen diario)
7. gateway: endpoints de lectura agregada (/orders, /inventory, /analytics/resumen)
8. Tests (unit + integración mínima) y documentación de contratos de eventos
9. Hardening: healthchecks avanzados (dependencias), retry policies, observabilidad (trace/span ids)

## Decisiones de diseño

- Patrón Outbox para garantizar entrega de eventos tras commit DB.
- Pino para logging estructurado; pretty sólo en dev.
- Migraciones iniciales con script ligero (posible evolución a herramienta dedicada).
- Kafka topics plan (propuesto): `order.created`, `inventory.updated`.

## Estructura

- `services/` — Microservicios independientes:
  - `api-orders`: API REST para crear pedidos
  - `outbox-dispatcher`: Publica eventos desde la base de datos a Kafka
  - `inventory-service`: Gestiona inventario y consume eventos
  - `analytics-projection`: Proyecciones para dashboards
  - `gateway`: API de consulta agregada
- `docker-compose.yml` — Orquesta todos los servicios, Kafka y PostgreSQL

## Comandos básicos

```bash
docker compose up --build
```

## Requisitos

- Docker y Docker Compose

## Desarrollo local

Levantar stack completo:

```bash
docker compose up --build
```

Verificar health:

```bash
curl -s localhost:3000/health | jq
curl -s localhost:3001/health | jq
curl -s localhost:3002/health | jq
```

## Estructura

... (sin cambios principales) ...

## Próximos pasos inmediatos (Fase 2)

1. Añadir librería común `db` y `migrations`
2. Crear migraciones iniciales (orders, inventory, outbox)
3. Implementar POST /orders + validación básica
4. Esqueleto outbox-dispatcher (polling + locking optimista)

---

Última actualización: Fase 1 (bootstrap)
