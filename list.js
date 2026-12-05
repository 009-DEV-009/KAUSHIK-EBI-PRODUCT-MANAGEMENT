if (sessionStorage.getItem("ebi-authenticated") !== "true") {
  window.location.replace("index.html");
}

window.addEventListener("pageshow", () => {
  if (sessionStorage.getItem("ebi-authenticated") !== "true") {
    window.location.replace("index.html");
  }
});

let dashboardLoaded = false;
let dashboardTimeout;

function showDashboardError(message) {
  if (dashboardLoaded) return;

  dashboardLoaded = true;
  window.clearTimeout(dashboardTimeout);
  const status = document.getElementById("dashboard-status");
  status.textContent = message || "Unable to load the product balance. Check your connection and refresh.";
  status.classList.add("error");
  status.hidden = false;
  if (document.getElementById("dashboard-table").hidden) {
    document.querySelector(".dashboard-frame-wrap").classList.remove("has-data");
  }
}

function ebiDashboard(response) {
  const status = document.getElementById("dashboard-status");
  const table = document.getElementById("dashboard-table");
  const head = document.getElementById("dashboard-head");
  const body = document.getElementById("dashboard-body");

  if (dashboardLoaded) return;
  if (!response || response.status === "error" || !response.table) {
    showDashboardError(response && response.message);
    return;
  }

  dashboardLoaded = true;
  window.clearTimeout(dashboardTimeout);
  head.replaceChildren();
  body.replaceChildren();

  response.table.cols.forEach((column) => {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = column.label || "";
    head.appendChild(cell);
  });

  response.table.rows.forEach((row) => {
    const tr = document.createElement("tr");
    row.c.forEach((value, index) => {
      const td = document.createElement("td");
      td.textContent = value ? (value.f || value.v) : "";
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });

  status.hidden = true;
  table.hidden = false;
  table.parentElement.classList.add("has-data");
}

const dashboardRequest = document.createElement("script");
dashboardRequest.src =
  "https://docs.google.com/spreadsheets/d/1hwJTPc_V3yEzY9lmxdw2xxUkpO14hxaCg2XtUi9Stzc/gviz/tq"
  + "?tqx=out:json;responseHandler:ebiDashboard"
  + "&gid=1440071419"
  + "&range=A1:D20";
dashboardRequest.onerror = showDashboardError;
dashboardRequest.onload = function () {
  if (!dashboardLoaded) showDashboardError();
};
dashboardTimeout = window.setTimeout(showDashboardError, 10000);
document.body.appendChild(dashboardRequest);
