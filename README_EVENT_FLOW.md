---

## ¿Qué ocurre si un suscriptor no escucha el mensaje?

Si un suscriptor (por ejemplo, `analytics-projection` o `inventory-service`) no escucha el mensaje en Kafka (por caída, reinicio, desconexión, etc.), al volver a conectarse Kafka le entregará automáticamente todos los mensajes pendientes desde el último offset confirmado.

Esto es posible porque:
- Kafka almacena los mensajes en el topic durante un tiempo configurado (por defecto, varios días).
- Cada consumidor lleva un offset (posición) por grupo de consumo. Kafka garantiza entrega al menos una vez.
- Si el consumidor se desconecta y luego se reconecta, reanuda desde el último offset procesado.

**Resultado:**
El suscriptor procesará todos los eventos pendientes y se pondrá al día, manteniendo la consistencia de la proyección o el stock.

**Nota:**
Si el código del consumidor no es idempotente, podría procesar el mismo evento más de una vez (por ejemplo, si falla después de procesar pero antes de confirmar el offset). Por eso, es importante que las operaciones sean idempotentes o que el código maneje duplicados correctamente.
# Documentación: Plataforma de Inventario y Órdenes (Event-Driven)

## Arquitectura General

El sistema está compuesto por varios microservicios Node.js, una base de datos PostgreSQL y un clúster Kafka, orquestados con Docker Compose. El flujo de datos sigue el patrón Outbox y proyección analítica.

### Servicios principales

- **api-orders**: expone endpoints REST para crear y consultar órdenes.
- **outbox-dispatcher**: lee eventos de la tabla outbox y los publica en Kafka.
- **inventory-service**: mantiene el inventario y consume eventos de órdenes.
- **analytics-projection**: consume eventos de órdenes y mantiene una proyección analítica.
- **gateway**: (opcional) expone endpoints agregados.
- **postgres**: base de datos relacional.
- **kafka/zookeeper**: mensajería de eventos.

---

## Flujo de una orden

1. **Creación de orden**
   - El usuario realiza un POST a `/orders` en `api-orders`.
   - El servicio valida y guarda la orden en la tabla `orders`.
   - En la misma transacción, inserta un evento `order.created` en la tabla `outbox` (patrón Outbox).

2. **Publicación de eventos**
   - El servicio `outbox-dispatcher` consulta periódicamente la tabla `outbox` por eventos no procesados.
   - Por cada evento, lo publica en el topic Kafka `order.created` y marca el evento como procesado en la base de datos.

3. **Consumo de eventos**
   - **inventory-service** y **analytics-projection** están suscritos al topic `order.created` en Kafka.
   - Cada vez que reciben un evento:
     - `inventory-service` actualiza el stock del producto.
     - `analytics-projection` incrementa el contador de órdenes en la tabla `analytics_orders_count`.

4. **Proyección y consulta**
   - El endpoint `/analytics/resumen` de `analytics-projection` expone el total de órdenes procesadas.
   - El usuario puede consultar este endpoint para ver la métrica agregada.

---

## Diagrama de flujo simplificado


---

## Ejemplos de requests y responses

### Crear una orden

**Request:**

```bash
curl -X POST localhost:3001/orders \
   -H "Content-Type: application/json" \
   -d '{"customer_name":"Juan","product":"laptop","quantity":2}'
```

**Response:**

```json
{
   "id": 7,
   "customer_name": "Juan",
   "product": "laptop",
   "quantity": 2,
   "status": "pending",
   "created_at": "2025-09-10T15:00:00.000Z"
}
```

---

### Consultar órdenes

**Request:**

```bash
curl -s localhost:3001/orders
```

**Response:**

```json
[
   {
      "id": 7,
      "customer_name": "Juan",
      "product": "laptop",
      "quantity": 2,
      "status": "pending",
      "created_at": "2025-09-10T15:00:00.000Z"
   }
   // ...más órdenes
]
```

---

### Consultar inventario

**Request:**

```bash
curl -s localhost:3002/inventory
```

**Response:**

```json
[
   {
      "product": "laptop",
      "stock": 8
   }
   // ...otros productos
]
```

---

### Consultar resumen analítico

**Request:**

```bash
curl -s localhost:3003/analytics/resumen
```

**Response:**

```json
{
   "id": 1,
   "total_orders": 7
}
```

---
[Usuario] --(POST /orders)--> [api-orders] --(INSERT order + outbox)--> [Postgres]
                                                           |
                                                           v
                                                [outbox-dispatcher]
                                                           |
                                                           v
                                                      [Kafka topic]
                                                           |
                          +--------------------------------+-------------------+
                          |                                                    |
                [inventory-service]                                  [analytics-projection]
                          |                                                    |
                (actualiza stock)                                   (incrementa contador)
                          |                                                    |
                          v                                                    v
                [GET /inventory]                                   [GET /analytics/resumen]
```

---

## Resumen de endpoints

- `POST /orders` (api-orders): crea una orden.
- `GET /orders` (api-orders): lista órdenes.
- `GET /inventory` (inventory-service): consulta inventario.
- `GET /analytics/resumen` (analytics-projection): muestra el total de órdenes procesadas.
- `GET /health` (todos): healthcheck de cada servicio.

---

## Puntos clave del diseño

- **Patrón Outbox**: asegura consistencia entre la base de datos y los eventos publicados.
- **Kafka**: desacopla los servicios y permite escalar consumidores/proyecciones.
- **Proyección analítica**: permite métricas agregadas en tiempo real, sin impactar la base de datos transaccional.
- **Docker Compose**: facilita el desarrollo y despliegue local de todos los servicios.

---
