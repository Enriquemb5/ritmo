# Ritmo

Tu semana en orden. Ritmo monta tu rutina a partir de tus clases de TeamUp, tu trabajo, tu deporte y tus ratos libres, y la reorganiza sola cuando una clase cambia.

**App:** https://enriquemb5.github.io/ritmo/

## Instalarla en el iPhone

1. Abre el enlace en **Safari**.
2. Toca **Compartir** → **Añadir a pantalla de inicio**.
3. Se abre a pantalla completa, con su icono, y funciona sin conexión.

## Cómo funciona

- `index.html`, `engine.js`, `app.js`: la app. `engine.js` genera cada día a partir de tus respuestas al cuestionario y de las clases reales.
- `data/calendars.json`: calendarios de TeamUp que conoce la app.
- `data/teamup/<id>.json`: las clases de cada calendario. La acción **Sincronizar TeamUp** (`.github/workflows/sync-teamup.yml`) las descarga cada mañana y guarda los cambios. También se puede lanzar a mano desde la pestaña **Actions**.
- Tu rutina y tus notas se guardan en tu dispositivo. Nada personal se sube al repositorio.

### Exámenes

La pestaña **Exámenes** (`estudio.js`) monta un plan de estudio sin IA. Pones cada asignatura con su examen, su recuperación, su dificultad y sus temas.
- Cada día te dice qué toca. Lo marcas hecho o «No lo hice».
- Lo que no haces pasa a otro día y el resto se reorganiza solo, a ritmo constante hasta cada examen.
- Hay repaso espaciado cada 3 temas, ejercicios tipo examen, y un simulacro con repaso general el día antes.
- Se guarda en el dispositivo (`ritmo-estudio`).
- El plan se puede pasar entre dispositivos con un código o con un enlace `#examenes=…`.

### Añadir otro calendario de TeamUp (otros grados)

TeamUp no deja que otras webs lean sus calendarios desde el navegador, así que cada calendario se descarga aquí, en el repositorio:

- **Automático:** en la app, al pegar un enlace que Ritmo no conoce, sale **Pedir que se añada**. Abre una *issue* con la plantilla «Añadir un calendario de TeamUp» y la acción **Añadir calendario** lo añade a `data/calendars.json`, descarga sus clases y cierra la issue en un par de minutos. Hace falta una cuenta de GitHub.
- **A mano:** añade una entrada a `data/calendars.json` y lanza la acción **Sincronizar TeamUp**.
- **Al momento, sin pasar por el repositorio (opcional):** publica `proxy/teamup-worker.js` en Cloudflare Workers (gratis) y pon su dirección en `config.js` → `teamupProxy`. Así cualquier enlace funciona en cuanto se pega.

## Festivos

`data/festivos.json` tiene los festivos nacionales y de cada comunidad de 2026 y 2027 (BOE-A-2025-21667 y BOE-A-2026-21254) y los locales de los municipios que se van añadiendo (`"local": {"AN|Málaga": {...}}`). En el cuestionario cada persona dice dónde vive y dónde estudia o trabaja, y si los festivos le libran del trabajo. Los festivos locales que falten se marcan en **Agenda → Festivo**.

## Avisos

Cada cosa de la agenda puede llevar aviso (los exámenes y entregas, un día antes por defecto) y cada reunión fija también. Ritmo los muestra mientras está abierta o en segundo plano, y **Ajustes → Añadir avisos a mi calendario** los exporta a un `.ics` con alarmas para que el calendario del móvil avise aunque Ritmo esté cerrada.

## Horarios en PDF y oposiciones

- **PDF:** en «Mi propio horario» se pueden subir uno o varios PDF del horario: tabla semanal, lista «Lunes 9:00–11:00 Asignatura» o calendarios semana a semana con fechas («Del 19/10/2026 al 23/10/2026»). Usa las líneas de la tabla para medir las clases que ocupan varias filas, reconoce grupos de prácticas (201, 301…) y une abreviaturas con su asignatura («Physio II» → «Physiology II»). Cada persona marca sus asignaturas de cada curso y su grupo de prácticas. Se lee en el propio móvil con pdf.js.
- **Oposiciones:** el perfil «Oposiciones» tiene tipos (bomberos, Policía Nacional, Policía Local, Guardia Civil, docentes, administración, sanidad, justicia) con sesiones de estudio y entrenos típicos que cada uno ajusta. Se estudia «a mi manera» (sesiones con hora y materia: temario, callejero, test…) o en bloques tipo Pomodoro, con cuenta de temas, día de repaso, simulacros, entrenamiento físico y academia. Las pruebas físicas que se muestran son orientativas: manda cada convocatoria.

## Sincronizar entre dispositivos (opcional)

Usa [Supabase](https://supabase.com) (plan gratuito):

1. Crea un proyecto.
2. En **SQL Editor**, ejecuta `supabase/schema.sql`.
3. En **Authentication → Sign In / Providers → Email**, deja activado *Email* y desactiva *Confirm email* (así la cuenta funciona al momento; si lo dejas activado, hay que pulsar el enlace del email una vez).
4. En **Authentication → URL Configuration**, pon como *Site URL* `https://enriquemb5.github.io/ritmo/`.
5. En **Project Settings → API**, copia la *Project URL* y la *anon public key* a `config.js`.

Luego, en la app: **Ajustes → Sincronizar entre dispositivos → Crear cuenta** con tu email y una contraseña. En el resto de dispositivos, **Ya tengo cuenta**.
