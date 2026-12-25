# HireFlow

Publish jobs, apply with a sample CV and review candidates.

[Live demo](https://carlosrcardoza.uk/labs/hireflow/) · [Portfolio](https://carlosrcardoza.uk/#labs) · English / Español

## Try it

Choose Recruiter to post a role, Candidate to apply, then Recruiter to shortlist Alex.

Role switcher, not authenticated accounts. A fictional applicant can attach a sample PDF up to 2 MB. The file stays in memory in this tab until reload.

## En español

Publica vacantes, postúlate con un CV de prueba y revisa candidaturas. Publica una vacante en Cary, filtra por ciudad, postúlate y cambia al rol de reclutador. Selecciona a Alex y vuelve para ver el estado.

## Run locally

Requires JDK 21. Run from the repository root.

```sh
javac --release 21 -encoding UTF-8 Labs.java
java Labs 8090
```

Open [127.0.0.1:8090](http://127.0.0.1:8090/). The server binds to loopback. The UI uses native browser JavaScript, HTML and CSS.

## Browser test

Keep the server running. In a second terminal with Node.js 20+ run

```sh
npm install --no-save playwright-core@1.60.0
npx playwright-core install chromium
node test.cjs
```

The test exercises the primary workflow and checks English, Spanish, persistence of the language preference and mobile layout. Set `CHROME` to use an installed Chromium executable.
