/**
 * LifeFlow Authentication & Password Reset Client Script
 */

// Tab Switching (Sign In vs Create Account)
function switchAuthTab(tab) {
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');
  const cardTitle = document.getElementById('auth-card-title');
  const cardSubtitle = document.getElementById('auth-card-subtitle');

  if (tab === 'register') {
    tabLogin.classList.remove('active');
    tabRegister.classList.add('active');
    formLogin.style.display = 'none';
    formRegister.style.display = 'block';
    cardTitle.textContent = 'Join LifeFlow';
    cardSubtitle.textContent = 'Create an account to save lives and access emergency requests.';
  } else {
    tabRegister.classList.remove('active');
    tabLogin.classList.add('active');
    formRegister.style.display = 'none';
    formLogin.style.display = 'block';
    cardTitle.textContent = 'Welcome Back';
    cardSubtitle.textContent = 'Log in using your registered phone number and password.';
  }
}

// Forgot Password View Toggle
function showForgotPasswordView() {
  const mainCard = document.getElementById('main-auth-card');
  const forgotCard = document.getElementById('forgot-password-card');
  const loginPhone = document.getElementById('login-phone').value.trim();

  mainCard.style.display = 'none';
  forgotCard.style.display = 'block';

  // Reset forgot form steps
  document.getElementById('form-forgot-step1').style.display = 'block';
  document.getElementById('form-forgot-step2').style.display = 'none';
  document.getElementById('otp-alert-banner').style.display = 'none';

  if (loginPhone) {
    document.getElementById('forgot-phone').value = loginPhone;
  }
}

function hideForgotPasswordView() {
  const mainCard = document.getElementById('main-auth-card');
  const forgotCard = document.getElementById('forgot-password-card');
  forgotCard.style.display = 'none';
  mainCard.style.display = 'block';
}

// Password Visibility Toggle
function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;

  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁️';
  }
}



// Toast Notifications
function showToast(message, type = 'info') {
  const toast = document.getElementById('auth-toast');
  if (!toast) {
    alert(message);
    return;
  }

  toast.className = `auth-toast toast-${type}`;
  toast.textContent = message;
  toast.style.display = 'block';

  setTimeout(() => {
    toast.style.display = 'none';
  }, 4000);
}

// Helper: Button Spinner State
function setButtonLoading(buttonId, isLoading) {
  const btn = document.getElementById(buttonId);
  if (!btn) return;
  const label = btn.querySelector('span:first-child');
  const spinner = btn.querySelector('.btn-spinner');

  if (isLoading) {
    btn.disabled = true;
    if (label) label.style.opacity = '0.5';
    if (spinner) spinner.style.display = 'inline-block';
  } else {
    btn.disabled = false;
    if (label) label.style.opacity = '1';
    if (spinner) spinner.style.display = 'none';
  }
}

// 1. LOGIN HANDLER
async function handleLoginSubmit(event) {
  event.preventDefault();
  const phone = document.getElementById('login-phone').value.trim();
  const password = document.getElementById('login-password').value.trim();

  if (!phone || !password) {
    showToast('Please enter both phone number and password.', 'error');
    return;
  }

  setButtonLoading('btn-login-submit', true);

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, password })
    });
    const data = await response.json();

    if (response.ok && data.status === 'success') {
      showToast('Login successful! Redirecting...', 'success');
      localStorage.setItem('lifeflow_user', JSON.stringify(data.user));
      setTimeout(() => {
        window.location.href = '/';
      }, 1000);
    } else {
      showToast(data.error || 'Login failed. Please check your credentials.', 'error');
    }
  } catch (err) {
    console.error('Login error:', err);
    showToast('Connection error. Please try again.', 'error');
  } finally {
    setButtonLoading('btn-login-submit', false);
  }
}

// 2. REGISTER HANDLER
async function handleRegisterSubmit(event) {
  event.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const phone = document.getElementById('reg-phone').value.trim();
  const bloodGroup = document.getElementById('reg-blood-group').value.trim();
  const password = document.getElementById('reg-password').value.trim();

  if (!name || !phone || !password) {
    showToast('Please fill in all required fields.', 'error');
    return;
  }

  if (password.length < 6) {
    showToast('Password must be at least 6 characters.', 'error');
    return;
  }

  setButtonLoading('btn-reg-submit', true);

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, blood_group: bloodGroup, password })
    });
    const data = await response.json();

    if (response.ok && data.status === 'success') {
      showToast('Account created successfully! Welcome to LifeFlow.', 'success');
      localStorage.setItem('lifeflow_user', JSON.stringify(data.user));
      setTimeout(() => {
        window.location.href = '/';
      }, 1200);
    } else {
      showToast(data.error || 'Registration failed.', 'error');
    }
  } catch (err) {
    console.error('Register error:', err);
    showToast('Connection error. Please try again.', 'error');
  } finally {
    setButtonLoading('btn-reg-submit', false);
  }
}

// 3. FORGOT PASSWORD STEP 1: REQUEST OTP CODE
async function handleForgotStep1Submit(event) {
  event.preventDefault();
  const phone = document.getElementById('forgot-phone').value.trim();

  if (!phone) {
    showToast('Please enter your registered phone number.', 'error');
    return;
  }

  setButtonLoading('btn-forgot-send-code', true);

  try {
    const response = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    const data = await response.json();

    if (response.ok && data.status === 'success') {
      showToast('Verification code sent!', 'success');

      // Switch to Step 2 form
      document.getElementById('form-forgot-step1').style.display = 'none';
      document.getElementById('form-forgot-step2').style.display = 'block';

      // Display simulated SMS banner
      if (data.reset_code) {
        document.getElementById('otp-code-display').textContent = data.reset_code;
        document.getElementById('otp-alert-banner').style.display = 'flex';
        // Auto fill for user testing convenience
        document.getElementById('forgot-code').value = data.reset_code;
      }
    } else {
      showToast(data.error || 'Phone number not found.', 'error');
    }
  } catch (err) {
    console.error('Forgot password error:', err);
    showToast('Connection error. Please try again.', 'error');
  } finally {
    setButtonLoading('btn-forgot-send-code', false);
  }
}

// 4. FORGOT PASSWORD STEP 2: VERIFY CODE & RESET PASSWORD
async function handleForgotStep2Submit(event) {
  event.preventDefault();
  const phone = document.getElementById('forgot-phone').value.trim();
  const code = document.getElementById('forgot-code').value.trim();
  const newPassword = document.getElementById('forgot-new-password').value.trim();

  if (!phone || !code || !newPassword) {
    showToast('Please enter the verification code and new password.', 'error');
    return;
  }

  if (newPassword.length < 6) {
    showToast('New password must be at least 6 characters long.', 'error');
    return;
  }

  setButtonLoading('btn-reset-password-submit', true);

  try {
    const response = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code, new_password: newPassword })
    });
    const data = await response.json();

    if (response.ok && data.status === 'success') {
      showToast('Password reset successfully! You can now log in.', 'success');
      setTimeout(() => {
        hideForgotPasswordView();
        switchAuthTab('login');
        document.getElementById('login-phone').value = phone;
        document.getElementById('login-password').value = newPassword;
      }, 1500);
    } else {
      showToast(data.error || 'Password reset failed.', 'error');
    }
  } catch (err) {
    console.error('Reset password error:', err);
    showToast('Connection error. Please try again.', 'error');
  } finally {
    setButtonLoading('btn-reset-password-submit', false);
  }
}

// 5. NAVBAR AUTH MANAGER (Runs on main index page & navbar)
async function checkAuthSession() {
  try {
    const response = await fetch('/api/auth/me');
    const data = await response.json();
    const navActions = document.querySelector('.nav-actions');

    if (!navActions) return;

    // Check if login link already exists or needs updating
    let userPill = document.getElementById('nav-user-pill');

    if (data.user) {
      localStorage.setItem('lifeflow_user', JSON.stringify(data.user));
      
      if (!userPill) {
        userPill = document.createElement('div');
        userPill.id = 'nav-user-pill';
        userPill.className = 'nav-user-pill';
        navActions.appendChild(userPill);
      }

      userPill.innerHTML = `
        <span class="user-avatar">👤</span>
        <span class="user-name">${data.user.name}</span>
        <button type="button" class="btn-logout" onclick="handleLogout()" title="Log Out">🚪</button>
      `;

      // Hide login button if present
      const loginBtn = document.getElementById('nav-btn-login');
      if (loginBtn) loginBtn.style.display = 'none';

    } else {
      localStorage.removeItem('lifeflow_user');
      if (userPill) userPill.remove();

      // Show or add Login button
      let loginBtn = document.getElementById('nav-btn-login');
      if (!loginBtn) {
        loginBtn = document.createElement('a');
        loginBtn.id = 'nav-btn-login';
        loginBtn.href = '/login';
        loginBtn.className = 'btn btn-secondary';
        loginBtn.innerHTML = '🔑 <span class="btn-text-responsive">Sign In</span>';
        navActions.appendChild(loginBtn);
      } else {
        loginBtn.style.display = 'inline-flex';
      }
    }
  } catch (e) {
    console.warn('Session check failed:', e);
  }
}

async function handleLogout() {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('lifeflow_user');
    window.location.reload();
  } catch (e) {
    console.error('Logout error:', e);
  }
}

// Auto initialize navbar auth status if element exists
document.addEventListener('DOMContentLoaded', () => {
  checkAuthSession();
});
