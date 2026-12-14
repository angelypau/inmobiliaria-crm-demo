# CONTEXTO — Cómo y por qué trabajamos así

> **Este archivo debe copiarse en la raíz de CADA proyecto** (o su contenido incluirse en el CLAUDE.md del proyecto). Sirve para que cualquier sesión de Claude entienda el porqué de cómo trabajamos, sin tener que reconstruirlo.

## Quién es el usuario y su objetivo
Usuario casi principiante en Claude Code, no programador puro, con **catalán y español como lenguas nativas**. Trabaja construyendo productos con IA (Claude Code, Cursor, Antigravity) más que picando código a mano. **Objetivo de fondo: pasar de 0 a nivel experto ("dios") como developer / AI Engineer**, ganando dinero por el camino con productos reales (CRMs, dashboards, 3D inmobiliaria, lead-gen local).

Plan completo en `Ruta-Aprendizaje-0-a-Dios.md` (104 trabajos reales clasificados por dificultad + ruta de clases niveles 0–8 + ruta personal recomendada: Full-Stack → AI Engineer/Product Engineer AI-native).

## Cómo trabajamos (reglas permanentes)
1. **Antes de construir**: entrevista (SPEC / `/plan`), recomendación de **modelo** para el proyecto, y `skill-scout` para el mejor **bundle de skills**.
2. **Curar, no acumular**: pocos componentes bien entendidos > cientos que no sabe manejar. Cada recomendación se explica en simple y con el porqué.
3. **Aprender construyendo**: explicarle el *porqué* del código que genera el agente. Los fundamentos (niveles 0–3 de la ruta) son los que le dejan depurar lo que el agente escribe.
4. **Desbloqueo progresivo**: en cuanto sube de nivel, se le van habilitando skills/apoyos nuevos (de aitmpl, skills.sh, NVIDIA) que le sirvan para el trabajo de ese nivel.
5. **Por cada trabajo/proyecto**: además de skills, recomendar **qué contenido ver** para desarrollarlo. Idiomas por prioridad: **catalán > español** (nativos) > inglés (más variedad y profundidad; usarlo cuando lo nativo no baste) > francés/italiano.
6. **Auditorías**: cuando pasa un proyecto suyo (o hay un localhost en sus archivos — tiene permiso para buscarlo), auditarlo con **valoración + plan de mejora** (qué aprender, qué contenido ver, y volver a aplicar).
7. **Entre bloques/clases**: proponer construir un **producto/servicio** bien prompteado y bien pensado, apoyándose en las skills de prompt (`prompt-master`, `prompt-engineer`, `spec-developer`) para dar instrucciones perfectas.
8. **Herramientas ya montadas**: router `claude-code-router` con 7 modelos NVIDIA (falta pegar la nvapi-key nueva en su config); skills NVIDIA (`rag-blueprint`, `aiq-research`, `accelerated-computing-cudf`, `cuopt-developer`); skill propia `skill-scout`.

## Seguridad
Nunca pegar claves en el chat; van en `.env` local. Las nvapi-keys que se pegaron antes están quemadas.
