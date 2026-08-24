// ==========================================================================
// app.js - Shared configuration, auth helpers, API wrapper, navbar & modal
// Loaded on every page BEFORE the page-specific script (posts.js/profile.js)
// ==========================================================================

// ====== Configuration ======
const API_BASE = 'http://localhost:5000/api';

// ====== Auth / Storage helpers ======
function getToken() {
  return localStorage.getItem('token');
}

function setToken(token) {
  localStorage.setItem('token', token);
}

function clearToken() {
  localStorage.removeItem('token');
  localStorage.removeItem('currentUser');
}

function getCurrentUser() {
  const raw = localStorage.getItem('currentUser');
  return raw ? JSON.parse(raw) : null;
}

function setCurrentUser(user) {
  localStorage.setItem('currentUser', JSON.stringify(user));
}

function isLoggedIn() {
  return !!getToken();
}

// ====== Fetch wrapper ======
async function apiRequest(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  } catch (networkErr) {
    throw new Error('Could not reach the server. Is the backend running on port 5000?');
  }

  let data = null;
  try {
    data = await response.json();
  } catch (e) {
    data = null;
  }

  if (!response.ok) {
    throw new Error((data && data.message) || 'Something went wrong');
  }

  return data;
}

// ====== Utility helpers ======
function timeAgo(dateString) {
  const date = new Date(dateString);
  const seconds = Math.floor((new Date() - date) / 1000);

  const intervals = [
    { label: 'y', seconds: 31536000 },
    { label: 'mo', seconds: 2592000 },
    { label: 'd', seconds: 86400 },
    { label: 'h', seconds: 3600 },
    { label: 'm', seconds: 60 },
  ];

  for (const interval of intervals) {
    const count = Math.floor(seconds / interval.seconds);
    if (count >= 1) return `${count}${interval.label} ago`;
  }
  return 'just now';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

function initial(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

function showToast(message, isError = false) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = isError ? 'toast toast-error show' : 'toast show';
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// ====== Navbar ======
function renderNavbar() {
  const navRight = document.getElementById('nav-right');
  if (!navRight) return;

  const user = getCurrentUser();

  if (user) {
    navRight.innerHTML = `
      <a href="index.html" class="nav-link">Feed</a>
      <a href="profile.html?id=${user._id}" class="nav-link">My Profile</a>
      <button id="logout-btn" class="btn btn-outline">Logout</button>
    `;
    document.getElementById('logout-btn').addEventListener('click', () => {
      clearToken();
      showToast('Logged out');
      window.location.href = 'index.html';
    });
  } else {
    navRight.innerHTML = `
      <button id="login-nav-btn" class="btn btn-outline">Log In</button>
      <button id="register-nav-btn" class="btn btn-primary">Sign Up</button>
    `;
    document.getElementById('login-nav-btn').addEventListener('click', () => openAuthModal('login'));
    document.getElementById('register-nav-btn').addEventListener('click', () => openAuthModal('register'));
  }
}

// ====== Auth Modal ======
function openAuthModal(mode) {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.classList.add('show');
  switchAuthMode(mode);
}

function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (modal) modal.classList.remove('show');
}

function switchAuthMode(mode) {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const title = document.getElementById('auth-modal-title');
  if (!loginForm || !registerForm || !title) return;

  if (mode === 'login') {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    title.textContent = 'Log In';
  } else {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    title.textContent = 'Sign Up';
  }
}

function setupAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;

  document.getElementById('auth-modal-close').addEventListener('click', closeAuthModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeAuthModal();
  });

  document.getElementById('show-register-link').addEventListener('click', (e) => {
    e.preventDefault();
    switchAuthMode('register');
  });
  document.getElementById('show-login-link').addEventListener('click', (e) => {
    e.preventDefault();
    switchAuthMode('login');
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const data = await apiRequest('/users/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      setCurrentUser(data);
      closeAuthModal();
      showToast(`Welcome back, ${data.name}!`);
      renderNavbar();
      if (typeof onAuthSuccess === 'function') onAuthSuccess();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('register-username').value.trim();
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;

    try {
      const data = await apiRequest('/users/register', {
        method: 'POST',
        body: JSON.stringify({ username, name, email, password }),
      });
      setToken(data.token);
      setCurrentUser(data);
      closeAuthModal();
      showToast(`Welcome, ${data.name}!`);
      renderNavbar();
      if (typeof onAuthSuccess === 'function') onAuthSuccess();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// ====== Init shared UI on every page ======
document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  setupAuthModal();
});
