const $ = (id) => document.getElementById(id);
const key = "hireflow";
const host = /(^|\.)carlosrcardoza\.uk$/.test(location.hostname);
function preference() {
  return host
    ? document.cookie.split("; ").includes("cc_lang=es")
    : localStorage.getItem("cc_lang") === "es";
}
let es = preference();
const t = (en, sp) => (es ? sp : en);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const money = (n) =>
  new Intl.NumberFormat(es ? "es-US" : "en-US", {
    style: "currency",
    currency: "USD",
  }).format(n / 100);
const btn = (action, label, value = "", alt = false) =>
  `<button type="button" data-action="${action}" data-id="${esc(value)}" class="${alt ? "alt" : ""}">${label}</button>`;
const notice = (text) => ($("notice").textContent = text);
function show() {
  document.documentElement.lang = es ? "es" : "en";
  $("lang").textContent = t("Español", "English");
  $("tag").textContent = t("Recruiting", "Reclutamiento");
  $("intro").textContent = t(
    "Publish jobs, apply with a sample CV and review candidates.",
    "Publica vacantes, postúlate con un CV de prueba y revisa candidaturas.",
  );
  $("note").textContent = t(
    "Portfolio demo · Use fictional data only.",
    "Demo del portafolio · Usa solo datos ficticios.",
  );
  notice("");
  const files = [...document.querySelectorAll("input[type=file]")].map(
    (el) => el.files,
  );
  const drafts = [...document.querySelectorAll("input,select")]
    .filter((e) => e.id && e.type !== "file")
    .map((e) => [e.id, e.value]);
  render();
  document.querySelectorAll("input[type=file]").forEach((el, i) => {
    if (files[i]) el.files = files[i];
  });
  for (const [id, value] of drafts) if ($(id)) $(id).value = value;
}
$("lang").onclick = () => {
  es = !es;
  const lang = t("en", "es");
  if (host)
    document.cookie =
      "cc_lang=" +
      lang +
      "; Domain=carlosrcardoza.uk; Path=/; Max-Age=31536000; Secure; SameSite=Lax";
  else localStorage.setItem("cc_lang", lang);
  show();
};
window.addEventListener("focus", () => {
  if (es !== preference()) {
    es = preference();
    show();
  }
});
function failure() {
  notice(
    t(
      "Could not complete this action. Check inputs or try again later.",
      "No se pudo completar la acción. Revisa los datos o vuelve a intentarlo.",
    ),
  );
}
$("stage").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  notice("");
  try {
    await action(b.dataset.action, b.dataset.id);
  } catch {
    failure();
  }
});
$("stage").addEventListener("submit", async (e) => {
  e.preventDefault();
  notice("");
  const b = e.target.querySelector("button:not([type=button])");
  if (b) b.disabled = true;
  try {
    await action(e.target.dataset.form, new FormData(e.target));
  } catch {
    failure();
  } finally {
    if (b) b.disabled = false;
  }
});
let recruiter = false,
  query = "";
const jobs = [
  { title: "Java Developer", city: "Raleigh" },
  { title: "UX Designer", city: "Cary" },
];
function render() {
  $("stage").innerHTML =
    `<div class="tools">${btn("candidate", t("Candidate", "Candidato"), "", recruiter)}${btn("recruiter", t("Recruiter", "Reclutador"), "", !recruiter)}</div>${recruiter ? `<section><h2>${t("New opening", "Nueva vacante")}</h2><form data-form="post"><input id="title" name="title" placeholder="${t("Job title", "Puesto")}" required maxlength="72"><input id="city" name="city" placeholder="${t("City", "Ciudad")}" maxlength="40"><button>${t("Publish", "Publicar")}</button></form></section>` : `<section><form data-form="search"><input type="search" id="query" name="query" value="${esc(query)}" placeholder="${t("Job or city", "Puesto o ciudad")}"><button>${t("Filter", "Filtrar")}</button></form><p>${t("Sample applicant Alex · Optional local PDF, up to 2 MB. Stays in this tab.", "Candidato de ejemplo Alex · PDF opcional hasta 2 MB. Permanece en esta pestaña.")}</p></section>`}
 <div class="grid">${
   jobs
     .map(({ title, city, status, file }, i) =>
       !recruiter && !(title + " " + city).toLowerCase().includes(query)
         ? ""
         : `<article><small>${esc(city)}</small><h2>${esc(title)}</h2>
 ${status ? `<p>Alex · ${[null, t("Applied", "Postulación enviada"), t("Shortlisted", "Preseleccionado"), t("Declined", "Descartado")][status]}</p>${file ? `<p>${esc(file.name)} ${btn("cv", "PDF", i, true)}</p>` : ""}${recruiter ? `<div class="tools">${btn("short", t("Shortlist", "Preseleccionar"), i)}${btn("decline", t("Decline", "Descartar"), i, true)}</div>` : ""}` : recruiter ? t("No applicants", "Sin candidatos") : `<form data-form="apply"><input type="hidden" name="id" value="${i}"><input name="file" type="file" accept="application/pdf"><button>${t("Apply", "Postularme")}</button></form>`}</article>`,
     )
     .join("") || t("No matches", "Sin resultados")
 }</div>`;
}
async function action(a, d) {
  if (["recruiter", "candidate"].includes(a)) recruiter = a === "recruiter";
  if (a === "post") {
    const title = d.get("title").trim();
    if (!title) throw Error();
    jobs.unshift({
      title,
      city: d.get("city").trim() || t("Remote", "Remoto"),
    });
    query = "";
  }
  if (a === "search") query = d.get("query").toLowerCase().trim();
  if (a === "apply") {
    const job = jobs[d.get("id")],
      file = d.get("file");
    if (file.name) {
      if (file.size > 2e6 || (await file.slice(0, 5).text()) !== "%PDF-")
        throw Error();
      job.file = file;
    }
    job.status = 1;
  }
  if (a === "short" || a === "decline") jobs[d].status = a === "short" ? 2 : 3;
  if (a === "cv") {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(jobs[d].file);
    link.download = "Alex.pdf";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    return;
  }
  render();
}
show();
