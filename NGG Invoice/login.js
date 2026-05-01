document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const errorMessage = document.getElementById("errorMessage");
  const hintMessage = document.getElementById("hintMessage");
  const togglePassword = document.getElementById("togglePassword");

  let failedAttempts = 0;

  // Toggle password visibility
  if (togglePassword) {
    togglePassword.addEventListener("click", () => {
      const isPassword = passwordInput.type === "password";
      passwordInput.type = isPassword ? "text" : "password";
      togglePassword.textContent = isPassword ? "🙈" : "👁";
    });
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Clean inputs: trim whitespace and lowercase the username
    const inputUser = usernameInput.value.trim().toLowerCase();
    const inputPass = passwordInput.value.trim();

    // Target credentials
    const correctUser = "nimagoosgoosadmin";
    const correctPass = "ngg#2024";
    const correctHash = "e39688755b41094033100236a048a609d0124610850024479178222a01d67451";

    let isAuthenticated = false;
    const canHash = window.isSecureContext && window.crypto?.subtle;

    if (canHash) {
      // Use SHA-256 Hashing for secure contexts (HTTPS/Localhost)
      const msgBuffer = new TextEncoder().encode(inputPass);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashHex = Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      isAuthenticated = (inputUser === correctUser && hashHex === correctHash);
    } else {
      // Fallback for non-secure environments (HTTP)
      isAuthenticated = (inputUser === correctUser && inputPass === correctPass);
    }

    if (isAuthenticated) {
      sessionStorage.setItem("isLoggedIn", "true");
      window.location.href = "index.html";
    } else {
      failedAttempts++;
      errorMessage.textContent = "Invalid username or password.";

      if (failedAttempts >= 3) {
        hintMessage.textContent = "Hint: The password starts with 'ngg' and contains a '#' followed by 2024.";
        hintMessage.style.display = "block";
      }
    }
  });
});