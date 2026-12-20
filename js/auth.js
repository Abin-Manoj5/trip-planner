(function applyAuthCache() {
  const isLoggedIn = localStorage.getItem("tp_auth_state") === "loggedIn";
  document.querySelectorAll(".btn-signin").forEach((btn) => {
    btn.textContent = isLoggedIn ? "Sign Out" : "Sign In";
  });
})();
class AuthManager {
  constructor() {
    this.currentUser = null;
    this.initUI();
    this.listenToAuthChanges();
    this.bindEvents();
  }
  initUI() {
    if (!document.querySelector('link[href="css/auth.css"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "css/auth.css";
      document.head.appendChild(link);
    }
    const authHTML = `\n            <div id="authOverlay" class="auth-overlay" style="display: none;">\n\n                \x3c!-- Auth Modal --\x3e\n                <div id="authModal" class="auth-modal">\n                    <button class="auth-close" id="authCloseBtn" aria-label="Close">\n                        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none">\n                            <line x1="18" y1="6" x2="6" y2="18"></line>\n                            <line x1="6" y1="6" x2="18" y2="18"></line>\n                        </svg>\n                    </button>\n\n                    \x3c!-- Default view: Sign In / Sign Up --\x3e\n                    <div id="authMainView">\n                        <div class="auth-header">\n                            <img src="images/favicon.png" alt="Trip Planner" class="auth-logo-img">\n                            <p>Sign in to unlock the best experience &amp; plan your perfect trip.</p>\n                        </div>\n\n                        <form id="authForm" class="auth-form">\n                            <div class="auth-input-group">\n                                <label class="auth-label" for="authEmail">Email Address</label>\n                                <input type="email" id="authEmail" class="auth-input" placeholder="Enter your email address" required autocomplete="email">\n                            </div>\n                            <div class="auth-input-group">\n                                <label class="auth-label" for="authPassword">Password</label>\n                                <div class="auth-password-wrapper">\n                                    <input type="password" id="authPassword" class="auth-input" placeholder="Enter your password" required minlength="6" autocomplete="current-password">\n                                    <button type="button" id="togglePasswordBtn" class="auth-toggle-password" aria-label="Toggle password visibility">\n                                        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" class="eye-icon">\n                                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>\n                                            <circle cx="12" cy="12" r="3"></circle>\n                                        </svg>\n                                    </button>\n                                </div>\n                            </div>\n                            <div class="auth-remember-row">\n                                <label class="auth-remember">\n                                    <input type="checkbox" id="rememberMe">\n                                    <span>Remember me</span>\n                                </label>\n                                <a class="auth-forgot-link" id="forgotPasswordLink">Forgot password?</a>\n                            </div>\n                            <button type="submit" id="authSubmitBtn" class="auth-btn">Continue</button>\n                        </form>\n\n                        <div class="auth-divider"><span>or</span></div>\n\n                        <button type="button" id="googleBtn" class="auth-btn-google">\n                            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">\n                                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>\n                                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>\n                                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>\n                                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>\n                            </svg>\n                            Continue with Google\n                        </button>\n\n                        <p class="auth-footer-text">By continuing, you agree to our Terms &amp; Privacy Policy.</p>\n                    </div>\n\n                    \x3c!-- Forgot Password view --\x3e\n                    <div id="authForgotView" style="display: none;">\n                        <div class="auth-header">\n                            <h2>Reset Password</h2>\n                            <p>Enter your email and we'll send you a link to reset your password.</p>\n                        </div>\n                        <form id="forgotForm" class="auth-form">\n                            <div class="auth-input-group">\n                                <input type="email" id="forgotEmail" class="auth-input" placeholder="Email address" required autocomplete="email">\n                            </div>\n                            <button type="submit" id="forgotSubmitBtn" class="auth-btn">Send Reset Link</button>\n                        </form>\n                        <div style="text-align: center; margin-top: 1.5rem;">\n                            <a class="auth-back-link" id="backToLoginLink">← Back to Sign In</a>\n                        </div>\n                    </div>\n                </div>\n\n                \x3c!-- Sync Modal --\x3e\n                <div id="syncModal" class="sync-modal" style="display: none;">\n                    <div class="sync-icon">\n                        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2">\n                            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.92-10.26l5.08 5.08"></path>\n                        </svg>\n                    </div>\n                    <h3>Sync Your Trips</h3>\n                    <p>We found trips saved locally on this device. Sync them to your account to access them anywhere.</p>\n                    <div class="sync-actions">\n                        <button id="syncYesBtn" class="sync-btn-yes">Yes, Sync Now</button>\n                        <button id="syncNoBtn" class="sync-btn-no">No, Thanks</button>\n                    </div>\n                </div>\n\n                \x3c!-- Logout Modal --\x3e\n                <div id="logoutModal" class="sync-modal" style="display: none;">\n                    <div class="sync-icon">\n                        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2">\n                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>\n                            <polyline points="16 17 21 12 16 7"></polyline>\n                            <line x1="21" y1="12" x2="9" y2="12"></line>\n                        </svg>\n                    </div>\n                    <h3>Sign Out</h3>\n                    <p>Are you sure you want to sign out of your account?</p>\n                    <div class="sync-actions">\n                        <button id="logoutConfirmBtn" class="sync-btn-yes">Yes, Sign Out</button>\n                        <button id="logoutCancelBtn" class="sync-btn-no">Cancel</button>\n                    </div>\n                </div>\n            </div>\n        `;
    document.body.insertAdjacentHTML("beforeend", authHTML);
    this.overlay = document.getElementById("authOverlay");
    this.authModal = document.getElementById("authModal");
    this.syncModal = document.getElementById("syncModal");
    this.logoutModal = document.getElementById("logoutModal");
    this.mainView = document.getElementById("authMainView");
    this.forgotView = document.getElementById("authForgotView");
    this.form = document.getElementById("authForm");
    this.forgotForm = document.getElementById("forgotForm");
    this.submitBtn = document.getElementById("authSubmitBtn");
    this.googleBtn = document.getElementById("googleBtn");
  }
  bindEvents() {
    document
      .getElementById("authCloseBtn")
      .addEventListener("click", () => this.closeModal());
    const togglePwdBtn = document.getElementById("togglePasswordBtn");
    if (togglePwdBtn) {
      togglePwdBtn.addEventListener("click", () => {
        const pwdInput = document.getElementById("authPassword");
        const isPassword = pwdInput.type === "password";
        pwdInput.type = isPassword ? "text" : "password";
        if (isPassword) {
          togglePwdBtn.innerHTML = `\n                        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">\n                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>\n                            <line x1="1" y1="1" x2="23" y2="23"></line>\n                        </svg>\n                    `;
        } else {
          togglePwdBtn.innerHTML = `\n                        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" class="eye-icon">\n                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>\n                            <circle cx="12" cy="12" r="3"></circle>\n                        </svg>\n                    `;
        }
      });
    }
    document
      .getElementById("forgotPasswordLink")
      .addEventListener("click", () => {
        const emailVal = document.getElementById("authEmail").value;
        if (emailVal) document.getElementById("forgotEmail").value = emailVal;
        this.mainView.style.display = "none";
        this.forgotView.style.display = "block";
      });
    document.getElementById("backToLoginLink").addEventListener("click", () => {
      this.forgotView.style.display = "none";
      this.mainView.style.display = "block";
    });
    this.forgotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("forgotEmail").value;
      const btn = document.getElementById("forgotSubmitBtn");
      btn.innerHTML = '<span class="auth-spinner"></span>';
      btn.disabled = true;
      try {
        await window.firebaseAuth.sendPasswordResetEmail(email);
        Utils.showToast("Reset link sent! Check your inbox.", "success");
        this.forgotView.style.display = "none";
        this.mainView.style.display = "block";
      } catch (error) {
        const msg =
          error.code === "auth/user-not-found"
            ? "No account found with this email."
            : "Failed to send reset email. Try again.";
        Utils.showToast(msg, "error");
      } finally {
        btn.textContent = "Send Reset Link";
        btn.disabled = false;
      }
    });
    this.form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("authEmail").value.trim();
      const password = document.getElementById("authPassword").value;
      const rememberMe = document.getElementById("rememberMe").checked;
      if (rememberMe) {
        localStorage.setItem("tp_remembered_email", email);
        localStorage.setItem(
          "tp_remembered_password",
          btoa(encodeURIComponent(password)),
        );
      } else {
        localStorage.removeItem("tp_remembered_email");
        localStorage.removeItem("tp_remembered_password");
      }
      this.submitBtn.innerHTML = '<span class="auth-spinner"></span>';
      this.submitBtn.disabled = true;
      try {
        await window.firebaseAuth.createUserWithEmailAndPassword(
          email,
          password,
        );
        Utils.showToast("Account created! Welcome aboard 🎉", "success");
        this.authModal.style.display = "none";
        await this.checkLocalSync();
      } catch (createError) {
        if (createError.code === "auth/email-already-in-use") {
          try {
            await window.firebaseAuth.signInWithEmailAndPassword(
              email,
              password,
            );
            Utils.showToast("Welcome back!", "success");
            this.authModal.style.display = "none";
            await this.checkLocalSync();
          } catch (signInError) {
            let message = "Incorrect email or password. Please try again.";
            const pwdCodes = [
              "auth/wrong-password",
              "auth/invalid-credential",
              "auth/invalid-login-credentials",
            ];
            if (pwdCodes.includes(signInError.code)) {
              message = "Incorrect password. Try again or reset it below.";
              const forgotLink = document.getElementById("forgotPasswordLink");
              if (forgotLink) {
                forgotLink.classList.add("auth-forgot-highlight");
                setTimeout(
                  () => forgotLink.classList.remove("auth-forgot-highlight"),
                  3e3,
                );
              }
            } else if (signInError.code === "auth/too-many-requests") {
              message = "Too many failed attempts. Please reset your password.";
            } else if (signInError.code === "auth/user-disabled") {
              message = "This account has been disabled.";
            } else {
              console.error(
                "[Auth] Sign in error:",
                signInError.code,
                signInError.message,
              );
            }
            Utils.showToast(message, "error");
            this.submitBtn.textContent = "Continue";
            this.submitBtn.disabled = false;
          }
        } else {
          let message = "Could not create account. Please try again.";
          if (createError.code === "auth/weak-password") {
            message = "Password is too weak. Please use at least 6 characters.";
          } else if (createError.code === "auth/invalid-email") {
            message = "Please enter a valid email address.";
          } else {
            console.error(
              "[Auth] Create error:",
              createError.code,
              createError.message,
            );
          }
          Utils.showToast(message, "error");
          this.submitBtn.textContent = "Continue";
          this.submitBtn.disabled = false;
        }
      }
    });
    if (this.googleBtn) {
      this.googleBtn.addEventListener("click", async () => {
        try {
          const provider = new firebase.auth.GoogleAuthProvider();
          await window.firebaseAuth.signInWithPopup(provider);
          Utils.showToast("Signed in with Google!", "success");
          this.authModal.style.display = "none";
          await this.checkLocalSync();
        } catch (error) {
          if (error.code === "auth/account-exists-with-different-credential") {
            const pendingCred = error.credential;
            const email = error.email;
            const password = await this._promptPasswordForLinking(email);
            if (!password) return;
            try {
              const result =
                await window.firebaseAuth.signInWithEmailAndPassword(
                  email,
                  password,
                );
              await result.user.linkWithCredential(pendingCred);
              Utils.showToast(
                "Google account linked! You can now use both sign-in methods.",
                "success",
              );
              this.authModal.style.display = "none";
              await this.checkLocalSync();
            } catch (linkError) {
              const pwdCodes = [
                "auth/wrong-password",
                "auth/invalid-credential",
                "auth/invalid-login-credentials",
              ];
              if (pwdCodes.includes(linkError.code)) {
                Utils.showToast(
                  "Incorrect password. Could not link accounts.",
                  "error",
                );
              } else {
                Utils.showToast("Failed to link accounts. Try again.", "error");
                console.error("[Auth] Link error:", linkError);
              }
            }
          } else if (error.code !== "auth/popup-closed-by-user") {
            Utils.showToast("Google sign-in failed. Try again.", "error");
            console.error("[Auth] Google sign-in error:", error);
          }
        }
      });
    }
    document
      .getElementById("syncYesBtn")
      .addEventListener("click", async () => {
        const btn = document.getElementById("syncYesBtn");
        btn.innerHTML = '<span class="auth-spinner"></span>';
        try {
          await StorageService.syncLocalToCloud();
          this.closeModal();
          Utils.showToast("Trips synced successfully!", "success");
          if (window.location.pathname.includes("saved.html"))
            window.location.reload();
        } catch (err) {
          console.error("[Sync Error]", err);
          Utils.showToast("Failed to sync: " + err.message, "error", 5e3);
          btn.textContent = "Yes, sync them";
        }
      });
    document.getElementById("syncNoBtn").addEventListener("click", async () => {
      try {
        await StorageService.init();
        const tx = StorageService.db.transaction(
          StorageService.STORE_NAME,
          "readwrite",
        );
        tx.objectStore(StorageService.STORE_NAME).clear();
      } catch (e) {
        console.error("Failed to clear local trips", e);
      }
      this.closeModal();
      if (window.location.pathname.includes("saved.html"))
        window.location.reload();
    });
    document.addEventListener("click", (e) => {
      if (e.target.matches(".btn-signin")) {
        e.preventDefault();
        if (this.currentUser) {
          this.openLogoutModal();
        } else {
          this.openModal();
        }
      }
    });
    if (document.getElementById("logoutCancelBtn")) {
      document
        .getElementById("logoutCancelBtn")
        .addEventListener("click", () => this.closeModal());
      document
        .getElementById("logoutConfirmBtn")
        .addEventListener("click", () => {
          this.closeModal();
          window.firebaseAuth.signOut();
          Utils.showToast("Signed out.", "success");
        });
    }
  }
  listenToAuthChanges() {
    if (!window.firebaseAuth) return;
    window.firebaseAuth.onAuthStateChanged((user) => {
      this.currentUser = user;
      StorageService.currentUser = user;
      localStorage.setItem("tp_auth_state", user ? "loggedIn" : "loggedOut");
      document.querySelectorAll(".btn-signin").forEach((btn) => {
        btn.textContent = user ? "Sign Out" : "Sign In";
        btn.classList.toggle("logged-in", !!user);
      });
      if (window.location.pathname.includes("saved.html")) {
        if (
          typeof SavedTripsPage !== "undefined" &&
          typeof SavedTripsPage.loadSavedTrips === "function"
        ) {
          SavedTripsPage.loadSavedTrips();
        }
      }
    });
  }
  openModal() {
    this.mainView.style.display = "block";
    this.forgotView.style.display = "none";
    this.form.reset();
    if (document.getElementById("forgotForm"))
      document.getElementById("forgotForm").reset();
    this.submitBtn.textContent = "Continue";
    this.submitBtn.disabled = false;
    const rememberedEmail = localStorage.getItem("tp_remembered_email");
    const rememberedPassword = localStorage.getItem("tp_remembered_password");
    if (rememberedEmail && rememberedPassword) {
      document.getElementById("authEmail").value = rememberedEmail;
      try {
        document.getElementById("authPassword").value = decodeURIComponent(
          atob(rememberedPassword),
        );
        document.getElementById("rememberMe").checked = true;
      } catch (e) {
        console.warn("Failed to decode remembered password");
      }
    }
    const passInput = document.getElementById("authPassword");
    const passBtn = document.getElementById("togglePasswordBtn");
    if (passInput && passBtn) {
      passInput.type = "password";
      passBtn.innerHTML = `\n                <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" class="eye-icon">\n                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>\n                    <circle cx="12" cy="12" r="3"></circle>\n                </svg>\n            `;
    }
    this.authModal.style.display = "block";
    this.syncModal.style.display = "none";
    if (this.logoutModal) this.logoutModal.style.display = "none";
    this.overlay.style.display = "flex";
    requestAnimationFrame(() => this.overlay.classList.add("active"));
  }
  openLogoutModal() {
    this.authModal.style.display = "none";
    this.syncModal.style.display = "none";
    if (this.logoutModal) this.logoutModal.style.display = "block";
    this.overlay.style.display = "flex";
    requestAnimationFrame(() => this.overlay.classList.add("active"));
  }
  closeModal() {
    this.overlay.classList.remove("active");
    setTimeout(() => {
      this.overlay.style.display = "none";
      this.authModal.style.display = "block";
      this.syncModal.style.display = "none";
      if (this.logoutModal) this.logoutModal.style.display = "none";
    }, 350);
  }
  async checkLocalSync() {
    const localTrips = await StorageService.getLocalTrips();
    if (localTrips && localTrips.length > 0) {
      this.authModal.style.display = "none";
      this.syncModal.style.display = "block";
      this.overlay.style.display = "flex";
      requestAnimationFrame(() => this.overlay.classList.add("active"));
    } else {
      this.closeModal();
    }
  }
  _promptPasswordForLinking(email) {
    return new Promise((resolve) => {
      this.mainView.style.display = "none";
      this.forgotView.style.display = "none";
      const linkView = document.createElement("div");
      linkView.id = "authLinkView";
      linkView.innerHTML = `\n                <div class="auth-header">\n                    <h2>Link Your Accounts</h2>\n                    <p>An account with <strong>${email}</strong> already exists.<br>\n                    Enter your password to link Google sign-in to it.</p>\n                </div>\n                <form id="linkForm" class="auth-form">\n                    <div class="auth-input-group">\n                        <label class="auth-label" for="linkPassword">Password</label>\n                        <input type="password" id="linkPassword" class="auth-input"\n                               placeholder="Your existing password" required minlength="6"\n                               autocomplete="current-password">\n                    </div>\n                    <button type="submit" id="linkSubmitBtn" class="auth-btn">Link Accounts</button>\n                </form>\n                <div style="text-align:center;margin-top:1.2rem;">\n                    <a class="auth-back-link" id="linkCancelBtn">← Cancel</a>\n                </div>\n            `;
      this.authModal.appendChild(linkView);
      const cleanup = () => {
        linkView.remove();
        this.mainView.style.display = "block";
      };
      document.getElementById("linkCancelBtn").addEventListener("click", () => {
        cleanup();
        resolve(null);
      });
      document.getElementById("linkForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const pwd = document.getElementById("linkPassword").value;
        cleanup();
        resolve(pwd);
      });
    });
  }
}
document.addEventListener("DOMContentLoaded", () => {
  if (window.firebaseAuth) {
    window.Auth = new AuthManager();
  } else {
    console.warn("Firebase Auth not initialized.");
  }
});
