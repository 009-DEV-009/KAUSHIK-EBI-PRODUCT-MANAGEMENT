const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxVMLy54NPohRjQdZ2mHSS0GnL5hkwsXHXgY8o_SGANHyrJzu9HFsokMJZBjB5SulQy/exec";

const form = document.getElementById("login-form");
const note = document.getElementById("form-note");
const password = document.getElementById("password");
const reveal = document.getElementById("reveal-password");

const clearLoginState = () => {
  sessionStorage.removeItem("ebi-authenticated");
  form.reset();
  password.type = "password";
  reveal.textContent = "Show";
  reveal.setAttribute("aria-label", "Show password");
};

clearLoginState();
window.addEventListener("pageshow", clearLoginState);

reveal.addEventListener("click", () => {
  const showing = password.type === "password";
  password.type = showing ? "text" : "password";
  reveal.textContent = showing ? "Hide" : "Show";
  reveal.setAttribute("aria-label", showing ? "Hide password" : "Show password");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const submitBtn = form.querySelector('button[type="submit"]');
  const formData = new FormData(form);
  const username = String(formData.get("username") || "").trim();
  const enteredPassword = String(formData.get("password") || "");

  note.dataset.state = "";
  note.textContent = "Verifying...";
  if (submitBtn) submitBtn.disabled = true;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);

  try {
    const url = `${SCRIPT_URL}?action=login&username=${encodeURIComponent(username)}&password=${encodeURIComponent(enteredPassword)}&_=${Date.now()}`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Login service returned HTTP ${response.status}.`);
    }
    const result = await response.json();

    if (!result || result.status !== "success") {
      note.dataset.state = "error";
      note.textContent = (result && result.message) || "Username or password is incorrect.";
      return;
    }

    sessionStorage.setItem("ebi-authenticated", "true");
    window.location.assign("List.html");
  } catch (error) {
    note.dataset.state = "error";
    note.textContent = error.name === "AbortError"
      ? "Login request timed out. Check your connection and try again."
      : "Connection failed. Check your connection and Apps Script deployment.";
  } finally {
    window.clearTimeout(timeoutId);
    if (submitBtn) submitBtn.disabled = false;
  }
});
