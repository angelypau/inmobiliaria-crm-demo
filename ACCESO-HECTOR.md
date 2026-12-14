# Acceso para Héctor

Hola Héctor — esto es un CRM inmobiliario que construí como proyecto de portfolio. Está
desplegado de verdad (no son capturas): puedes crear datos, moverlos, y se guardan.

## Entrar

**URL:** _(pendiente — se añade aquí en cuanto esté desplegado en Vercel)_
**Contraseña:** `mentor123`

No hace falta usuario, solo la contraseña en la pantalla de login.

## Qué probar (5-10 min)

1. **Dashboard** (`/`) — KPIs generales de la inmobiliaria ficticia ("Inmobiliaria Horizonte").
2. **Da de alta una propiedad** en `/propiedades` — al crearla, se te pide también el
   propietario y el % de comisión pactado.
3. **Crea un lead** en `/leads` y arrástralo entre las columnas del pipeline
   (Nuevo → Contactado → Visita agendada → Oferta → Cerrado).
4. **Entra en el detalle del lead** — verás propiedades sugeridas automáticamente según su
   presupuesto y zona de interés (matching por reglas, más una explicación en texto si hay
   IA configurada).
5. **Agenda una visita** en `/visitas` para ese lead. Si intentas agendar dos visitas al
   mismo agente a la misma hora, el sistema lo bloquea — pruébalo.
6. **Registra un cierre** en `/cierres` — al escribir el precio de venta, la comisión se
   calcula sola en tiempo real según el % pactado con el propietario.
7. **Vuelve al dashboard** y confirma que lo que creaste ya aparece reflejado en los KPIs.
8. **Recarga la página (F5)** en cualquier punto — los datos siguen ahí. Esa persistencia
   real es justo lo que costó más resolver técnicamente (ver
   [docs/diario-proyecto.md](docs/diario-proyecto.md), sección 7).

## Qué es y qué no es

- Los datos son ficticios (nombres, propiedades, importes) — es una demo, no una
  inmobiliaria real.
- Es de un solo usuario administrador (tú entrarás con la misma contraseña que yo).
- El código fuente no es público todavía — si quieres verlo, te lo enseño directamente.

Cualquier cosa rota o rara, dímelo — es información útil para el proyecto.
