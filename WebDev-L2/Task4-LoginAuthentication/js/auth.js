(() => {
  "use strict";
  const USERS_KEY = "access.demo.users.v1";
  const SESSION_KEY = "access.demo.session.v1";
  const page = document.body.dataset.page;

  const readUsers = () => {
    try {
      const value = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  };
  const writeUsers = users => localStorage.setItem(USERS_KEY, JSON.stringify(users));
  const normalise = value => value.trim().toLowerCase();
  const message = (text, type = "error") => {
    const node = document.querySelector("#form-message");
    if (!node) return;
    node.textContent = text;
    node.classList.toggle("success", type === "success");
  };
  const bytesToHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  const randomSalt = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return bytesToHex(bytes);
  };
  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(salt + password);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return bytesToHex(new Uint8Array(digest));
  }

  document.querySelectorAll("[data-toggle]").forEach(button => {
    button.addEventListener("click", () => {
      const field = document.getElementById(button.dataset.toggle);
      const reveal = field.type === "password";
      field.type = reveal ? "text" : "password";
      button.textContent = reveal ? "Hide" : "Show";
      button.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    });
  });

  if (page === "register") {
    const password = document.querySelector("#register-password");
    const lengthRule = document.querySelector("#length-rule");
    const numberRule = document.querySelector("#number-rule");
    const updateRules = () => {
      const longEnough = password.value.length >= 8;
      const hasNumber = /\d/.test(password.value);
      lengthRule.classList.toggle("valid", longEnough);
      numberRule.classList.toggle("valid", hasNumber);
      lengthRule.textContent = (longEnough ? "✓" : "○") + " At least 8 characters";
      numberRule.textContent = (hasNumber ? "✓" : "○") + " At least 1 number";
    };
    password.addEventListener("input", updateRules);
    document.querySelector("#register-form").addEventListener("submit", async event => {
      event.preventDefault();
      const username = document.querySelector("#register-username").value.trim();
      const secret = password.value;
      if (!username) return message("Please enter a username or email.");
      if (secret.length < 8 || !/\d/.test(secret)) {
        updateRules();
        return message("Your password must be at least 8 characters and contain at least 1 number.");
      }
      const users = readUsers();
      if (users.some(user => user.username.toLowerCase() === normalise(username))) {
        return message("That username or email is already registered. Please log in instead.");
      }
      try {
        const salt = randomSalt();
        const passwordHash = await hashPassword(secret, salt);
        users.push({ username, salt, passwordHash, createdAt: new Date().toISOString() });
        writeUsers(users);
        message("Registration successful. Redirecting you to login…", "success");
        window.setTimeout(() => { window.location.href = "login.html?registered=1"; }, 850);
      } catch {
        message("Registration couldn't be completed in this browser. Please use localhost or HTTPS and try again.");
      }
    });
  }

  if (page === "login") {
    const params = new URLSearchParams(window.location.search);
    if (params.get("registered") === "1") message("Account created successfully. You can now log in.", "success");
    document.querySelector("#login-form").addEventListener("submit", async event => {
      event.preventDefault();
      const username = normalise(document.querySelector("#login-username").value);
      const password = document.querySelector("#login-password").value;
      if (!username || !password) return message("Enter your username/email and password to continue.");
      try {
        const user = readUsers().find(item => item.username.toLowerCase() === username);
        const candidateHash = await hashPassword(password, user?.salt || "access-demo-fixed-salt");
        if (!user || candidateHash !== user.passwordHash) {
          return message("We couldn't sign you in with those details. Check them and try again.");
        }
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({
          username: user.username,
          signedInAt: new Date().toISOString()
        }));
        window.location.href = "protected.html";
      } catch {
        message("Login isn't available in this browser context. Open the project through localhost or HTTPS.");
      }
    });
  }

  if (page === "protected") {
    let session = null;
    try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch {}
    if (!session?.username) {
      window.location.replace("login.html");
      return;
    }
    document.querySelector("#current-user").textContent = session.username;
    document.querySelector("#logout-button").addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_KEY);
      window.location.replace("login.html");
    });
  }
})();