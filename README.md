# HireFlow

Filter job openings by work arrangement and schedule interviews with the localized PrimeNG calendar. Times use your browser’s time zone.

[Try HireFlow · Probar HireFlow](https://carlosrcardoza.uk/labs/hireflow/) · [Portfolio](https://carlosrcardoza.uk/#projects)

A bilingual recruiting sandbox built with Angular 21, TypeScript, Java 21, Spring Boot 4 and SQL. Walk through the same hiring decision from both sides, with a separate workspace for each browser session.

## Try it in two minutes

1. As **Recruiter**, choose **New job** and publish a fictional role.
2. Switch to **Candidate**, filter by city or work mode, and apply as Alex Rivera. A sample PDF is optional.
3. Return to **Recruiter → Pipeline**. Shortlist Alex and schedule a future interview in your local time.
4. Check **Candidate → My applications**. Change the language to see the translated status. Your job text stays as written.
5. As the recruiter, record a hiring decision, reject another applicant, or close and reopen a job.

## Prueba en español

Selecciona **Español**. En **Reclutador → Nueva vacante**, publica un puesto de prueba. Cambia a **Candidato**, filtra por ciudad y postúlate como Alex Rivera. En **Reclutador → Selección**, preselecciona a Alex y programa una entrevista futura. Consulta el resultado en **Candidato → Mis postulaciones**.

Cada sesión tiene un espacio de prueba de 30 minutos. Los roles son simulados y las vacantes no se comparten con otros visitantes. Usa solo datos ficticios. Un PDF opcional de hasta 2 MB permanece en la pestaña y se pierde al recargar. La demo no envía correos.

## Architecture and boundaries

- Angular uses relative assets and API requests so the same JAR runs at the root or behind a path-prefix proxy. The portal shares the language preference through `cc_lang`.
- Spring MVC accepts JSON. The server derives the workspace from `HIRESESSION` and checks the current persona, job availability and stage changes on every write. Personas are switchable within the session, without identity verification.
- SQL transactions lock a single workspace. Composite keys scope jobs and applications. A unique constraint and a duplicate check protect repeated applications. Closed jobs retain prior applications.
- Each demo starts with four sample positions and four sample applicants. A workspace holds up to 40 jobs and expires after 30 minutes. Scheduled cleanup removes expired rows. In-memory HTTP sessions do not survive a restart.
- The optional sample PDF stays in tab memory. Only the filename extension, size and first bytes are checked locally. No file is uploaded or emailed. Use fictional data only.
- The demo has no real accounts, notifications or external calendar. Real recruiting would need authenticated identities, organizational permissions, audit history and an approved policy for personal data.

## Run locally

Use JDK 21, Maven 3.9+, Node.js 22.12+ in the 22.x line or Node.js 24, npm and a current browser.

```sh
cd frontend
npm ci
npm run build
cd ../backend
mvn clean verify
java -jar target/hireflow-1.0.0.jar
```

Open [http://127.0.0.1:18412/](http://127.0.0.1:18412/). Build the frontend before packaging so Maven includes it. For live UI changes, run `npm start` from `frontend` with the backend running. The Angular development server proxies `/api` to port 18412.

By default H2 runs in memory. To use a dedicated PostgreSQL 16 database, configure `SPRING_DATASOURCE_URL` (JDBC URL), `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` externally. The application initializes its tables at startup. Keep credentials out of the repository.

## Verification

`mvn clean verify` covers the stage matrix, time boundaries, HTTP permissions, isolation, validation, closed jobs and concurrent duplicate submissions. The GitHub Actions workflow also runs browser tests against the packaged JAR backed by PostgreSQL.

For the browser test, run these commands from the repository root with the application running. Set `CHROME` to your Chrome or Chromium executable. `URL_TEST` optionally points at another deployment and should include a trailing slash.

```sh
npm install --no-save playwright-core@1.60.0
node test.cjs
```

The acceptance test exercises both languages at 1320 and 360 pixels, including the optional local attachment and the transition from application to interview.
