const form = document.getElementById("login-form");
const note = document.getElementById("form-note");
const password = document.getElementById("password");
const reveal = document.getElementById("reveal-password");

const users = [
  // Add accounts like this: { username: "name", password: "your-password" },
  {username: "EBI.IN", password: "EBI"},
  {username: "KAUSHIK.EBI", password: "EBI111"},
];

reveal.addEventListener("click", () => {
  const showing = password.type === "password";
  password.type = showing ? "text" : "password";
  reveal.textContent = showing ? "Hide" : "Show";
  reveal.setAttribute("aria-label", showing ? "Hide password" : "Show password");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const username = String(formData.get("username") || "").trim().toLowerCase();
  const enteredPassword = String(formData.get("password") || "");
  const isValidUser = users.some((user) =>
    user.username.toLowerCase() === username && user.password === enteredPassword
  );

  if (!isValidUser) {
    note.dataset.state = "error";
    note.textContent = "Username or password is incorrect.";
    return;
  }

  window.location.href = "List.html";
});
