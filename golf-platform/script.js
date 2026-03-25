/**
 * Golf Charity Subscription Platform
 * Main JavaScript file — handles scores, admin, subscriptions
 * Author: MCA Internship Project
 */

// ============================================================
// 1. UTILITY: Detect which page we're on
// ============================================================
const PAGE = {
  HOME:      document.body.id === 'page-home',
  DASHBOARD: document.body.id === 'page-dashboard',
  ADMIN:     document.body.id === 'page-admin',
};

// ============================================================
// 2. DATA STORE: localStorage wrappers
//    All data persists across page reloads via localStorage
// ============================================================
const Store = {
  /** Get parsed JSON from localStorage, or a default value */
  get(key, def = []) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : def;
    } catch { return def; }
  },

  /** Save any value as JSON string in localStorage */
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
};

// Key names for localStorage
const KEYS = {
  SCORES:       'gcsp_scores',       // array of score objects
  CURRENT_USER: 'gcsp_user',         // current logged-in username
  SUBSCRIBER:   'gcsp_subscriber',   // subscription info
};

// ============================================================
// 3. DUMMY DATA: Fake users for Admin Panel
//    In a real app, this would come from a database
// ============================================================
const DUMMY_USERS = [
  { id: 1, name: 'Arjun Sharma',  email: 'arjun.sharma@email.com',   plan: 'Pro',   joined: 'Jan 2025', scores: 12 },
  { id: 2, name: 'Priya Mehta',   email: 'priya.mehta@email.com',    plan: 'Basic', joined: 'Feb 2025', scores: 8  },
  { id: 3, name: 'Rohan Verma',   email: 'rohan.verma@email.com',    plan: 'Elite', joined: 'Dec 2024', scores: 21 },
  { id: 4, name: 'Sneha Patel',   email: 'sneha.patel@email.com',    plan: 'Pro',   joined: 'Mar 2025', scores: 5  },
  { id: 5, name: 'Vikram Singh',  email: 'vikram.singh@email.com',   plan: 'Basic', joined: 'Jan 2025', scores: 17 },
  { id: 6, name: 'Anjali Nair',   email: 'anjali.nair@email.com',    plan: 'Elite', joined: 'Nov 2024', scores: 30 },
];

// Dummy submitted scores for admin view
const DUMMY_SCORES = [
  { user: 'Arjun Sharma',  score: 72, course: 'Royal Golf Club',   date: '2025-03-10' },
  { user: 'Priya Mehta',   score: 85, course: 'Emerald Greens',    date: '2025-03-12' },
  { user: 'Rohan Verma',   score: 68, course: 'Hillside Links',    date: '2025-03-08' },
  { user: 'Sneha Patel',   score: 90, course: 'Royal Golf Club',   date: '2025-03-15' },
  { user: 'Vikram Singh',  score: 75, course: 'Coastal Course',    date: '2025-03-11' },
  { user: 'Anjali Nair',   score: 66, course: 'Championship GC',   date: '2025-03-14' },
];

// ============================================================
// 4. HOME PAGE LOGIC
// ============================================================
if (PAGE.HOME) {

  // "Subscribe Now" button opens a subscription modal
  const subscribeBtn = document.getElementById('subscribe-btn');
  const subscribeModal = document.getElementById('subscribe-modal');
  const closeModalBtn = document.getElementById('close-modal');
  const subForm = document.getElementById('sub-form');

  subscribeBtn?.addEventListener('click', () => {
    subscribeModal.classList.add('show');
  });

  closeModalBtn?.addEventListener('click', () => {
    subscribeModal.classList.remove('show');
  });

  // Close modal when clicking outside the box
  subscribeModal?.addEventListener('click', (e) => {
    if (e.target === subscribeModal) subscribeModal.classList.remove('show');
  });

  // Handle subscription form submit
  subForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name  = document.getElementById('sub-name').value.trim();
    const email = document.getElementById('sub-email').value.trim();
    const plan  = document.getElementById('sub-plan').value;

    if (!name || !email) return;

    // Save subscription info
    Store.set(KEYS.SUBSCRIBER, { name, email, plan, since: new Date().toLocaleDateString() });
    Store.set(KEYS.CURRENT_USER, name);

    subscribeModal.classList.remove('show');
    showToast(`Welcome, ${name}! You're subscribed to the ${plan} plan.`);

    // Redirect to dashboard after a short delay
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 1600);
  });

  // Animate stats counter on scroll
  animateCounters();
}

// ============================================================
// 5. DASHBOARD PAGE LOGIC
// ============================================================
if (PAGE.DASHBOARD) {

  // Grab current user from localStorage (or use a default name)
  const subscriber = Store.get(KEYS.CURRENT_USER, 'Golfer');
  const scores     = Store.get(KEYS.SCORES, []);

  // Set welcome message
  const nameEl = document.getElementById('user-name');
  if (nameEl) nameEl.textContent = subscriber;

  // Render scores list on load
  renderScores();
  updateSummary();

  // --- Save Score button ---
  const saveBtn    = document.getElementById('save-score-btn');
  const scoreInput = document.getElementById('score-input');
  const courseInput= document.getElementById('course-input');

  saveBtn?.addEventListener('click', () => {
    const val    = parseInt(scoreInput.value);
    const course = courseInput.value.trim() || 'Local Course';

    // Basic validation
    if (isNaN(val) || val < 1 || val > 200) {
      showToast('Please enter a valid score (1–200)', 'error');
      return;
    }

    // Build a score object with timestamp
    const newScore = {
      id:     Date.now(),
      score:  val,
      course: course,
      user:   subscriber,
      date:   new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }),
    };

    // Add to front of array and persist
    const updated = [newScore, ...Store.get(KEYS.SCORES, [])];
    Store.set(KEYS.SCORES, updated);

    // Clear inputs
    scoreInput.value  = '';
    courseInput.value = '';

    renderScores();
    updateSummary();
    showToast(`Score ${val} saved for ${course}!`);
  });

  // Allow pressing Enter in score input
  scoreInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveBtn.click();
  });

  /** Renders all scores from localStorage into the list */
  function renderScores() {
    const list = document.getElementById('scores-list');
    if (!list) return;

    const scores = Store.get(KEYS.SCORES, []);

    if (scores.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">⛳</div>
          <p>No scores yet. Enter your first golf score!</p>
        </div>`;
      return;
    }

    list.innerHTML = scores.map((s, i) => `
      <li class="score-item" style="animation-delay:${i * 0.06}s">
        <div class="score-left">
          <div class="score-num">${s.score}</div>
          <div class="score-meta">
            <strong>${s.course}</strong>
            <span>${s.date}</span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="badge ${getRatingBadge(s.score).cls}">${getRatingBadge(s.score).label}</span>
          <button class="score-del-btn" onclick="deleteScore(${s.id})" title="Delete">✕</button>
        </div>
      </li>
    `).join('');
  }

  /** Compute and show summary stats */
  function updateSummary() {
    const scores = Store.get(KEYS.SCORES, []);
    const total  = scores.length;
    const best   = total ? Math.min(...scores.map(s => s.score)) : '-';
    const avg    = total ? Math.round(scores.reduce((a,s) => a + s.score, 0) / total) : '-';

    document.getElementById('stat-total')?.setAttribute('data-val', total);
    document.getElementById('stat-best')?.setAttribute('data-val',  best);
    document.getElementById('stat-avg')?.setAttribute('data-val',   avg);

    // Re-animate summary numbers
    document.querySelectorAll('.summary-chip .val').forEach(el => {
      el.textContent = el.closest('.summary-chip').querySelector('[data-val]')?.getAttribute('data-val') || el.textContent;
    });

    if (document.getElementById('stat-total')) {
      document.getElementById('stat-total').textContent = total;
      document.getElementById('stat-best').textContent  = best;
      document.getElementById('stat-avg').textContent   = avg;
    }
  }
}

/** Delete a score by ID (called from inline onclick) */
function deleteScore(id) {
  const scores  = Store.get(KEYS.SCORES, []);
  const updated = scores.filter(s => s.id !== id);
  Store.set(KEYS.SCORES, updated);

  // Re-render
  if (typeof renderScores === 'function') {
    // This won't work due to scope — so we trigger via event
  }
  // Reload is the simplest approach for a student project
  location.reload();
}

// ============================================================
// 6. ADMIN PAGE LOGIC
// ============================================================
if (PAGE.ADMIN) {

  renderUsersTable();
  renderScoresTable();
  updateAdminStats();

  // --- Tabs ---
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // --- Pick Winner button ---
  document.getElementById('pick-winner-btn')?.addEventListener('click', pickWinner);
  document.getElementById('close-winner-modal')?.addEventListener('click', () => {
    document.getElementById('winner-modal').classList.remove('show');
  });

  /** Renders dummy users into the admin table */
  function renderUsersTable() {
    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;

    tbody.innerHTML = DUMMY_USERS.map(u => `
      <tr>
        <td>
          <div class="user-cell">
            <div class="user-avatar">${u.name.charAt(0)}</div>
            <div>
              <div class="user-name">${u.name}</div>
              <div class="user-email">${u.email}</div>
            </div>
          </div>
        </td>
        <td><span class="badge ${getPlanBadge(u.plan)}">${u.plan}</span></td>
        <td style="color:var(--text-muted)">${u.joined}</td>
        <td><strong>${u.scores}</strong></td>
        <td><span class="badge badge-green">Active</span></td>
      </tr>
    `).join('');
  }

  /** Renders dummy+real scores in admin table */
  function renderScoresTable() {
    const tbody = document.getElementById('scores-tbody');
    if (!tbody) return;

    // Combine dummy scores with any real ones from localStorage
    const realScores = Store.get(KEYS.SCORES, []).map(s => ({
      user:   s.user || 'You',
      score:  s.score,
      course: s.course,
      date:   s.date,
    }));

    const all = [...DUMMY_SCORES, ...realScores];

    tbody.innerHTML = all.map(s => `
      <tr>
        <td>
          <div class="user-cell">
            <div class="user-avatar">${s.user.charAt(0)}</div>
            <div class="user-name">${s.user}</div>
          </div>
        </td>
        <td>
          <strong style="color:var(--green-main);font-size:1.1rem">${s.score}</strong>
        </td>
        <td style="color:var(--text-muted)">${s.course}</td>
        <td style="color:var(--text-muted)">${s.date}</td>
        <td><span class="badge ${getRatingBadge(s.score).cls}">${getRatingBadge(s.score).label}</span></td>
      </tr>
    `).join('');
  }

  /** Updates the admin stat cards */
  function updateAdminStats() {
    const realScores = Store.get(KEYS.SCORES, []);
    const totalScores= DUMMY_SCORES.length + realScores.length;
    const allVals    = [...DUMMY_SCORES.map(s=>s.score), ...realScores.map(s=>s.score)];
    const bestScore  = allVals.length ? Math.min(...allVals) : '-';

    document.getElementById('admin-stat-users')?.textContent  && (document.getElementById('admin-stat-users').textContent  = DUMMY_USERS.length);
    document.getElementById('admin-stat-scores')?.textContent && (document.getElementById('admin-stat-scores').textContent = totalScores);
    document.getElementById('admin-stat-best')?.textContent   && (document.getElementById('admin-stat-best').textContent   = bestScore);

    if(document.getElementById('admin-stat-users'))  document.getElementById('admin-stat-users').textContent  = DUMMY_USERS.length;
    if(document.getElementById('admin-stat-scores')) document.getElementById('admin-stat-scores').textContent = totalScores;
    if(document.getElementById('admin-stat-best'))   document.getElementById('admin-stat-best').textContent   = bestScore;
  }

  /** Randomly picks a winner from all scores */
  function pickWinner() {
    const realScores = Store.get(KEYS.SCORES, []).map(s => ({
      user: s.user || 'You', score: s.score
    }));
    const allEntrants = [...DUMMY_SCORES, ...realScores];

    if (allEntrants.length === 0) {
      showToast('No scores to pick a winner from!', 'error');
      return;
    }

    // Random pick
    const idx    = Math.floor(Math.random() * allEntrants.length);
    const winner = allEntrants[idx];

    // Populate and show winner modal
    document.getElementById('winner-name-display').textContent  = winner.user;
    document.getElementById('winner-score-display').textContent = `Score: ${winner.score}`;

    const modal = document.getElementById('winner-modal');
    modal.classList.add('show');

    showToast(`🏆 Winner picked: ${winner.user}!`);
  }
}

// ============================================================
// 7. HELPERS
// ============================================================

/** Returns badge class + label based on score (lower = better in golf) */
function getRatingBadge(score) {
  if (score < 70) return { cls: 'badge-gold',  label: '⭐ Elite'   };
  if (score < 80) return { cls: 'badge-green', label: 'Pro'        };
  if (score < 90) return { cls: 'badge-muted', label: 'Amateur'    };
  return               { cls: 'badge-muted',   label: 'Beginner'  };
}

/** Returns badge class for subscription plan */
function getPlanBadge(plan) {
  if (plan === 'Elite') return 'badge-gold';
  if (plan === 'Pro')   return 'badge-green';
  return 'badge-muted';
}

/** Shows a simple animated toast notification */
function showToast(msg, type = 'success') {
  // Remove any existing toast
  document.querySelectorAll('.toast').forEach(t => t.remove());

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;

  Object.assign(toast.style, {
    position:        'fixed',
    bottom:          '28px',
    right:           '28px',
    background:      type === 'error' ? '#3d1a1a' : 'var(--bg-card2)',
    color:           type === 'error' ? '#e74c3c' : 'var(--text-primary)',
    border:          `1px solid ${type === 'error' ? '#e74c3c44' : 'var(--green-dim)'}`,
    padding:         '14px 22px',
    borderRadius:    '10px',
    fontSize:        '0.875rem',
    fontFamily:      "'DM Sans', sans-serif",
    boxShadow:       '0 8px 32px rgba(0,0,0,0.5)',
    zIndex:          '9999',
    animation:       'slideIn 0.3s ease',
    maxWidth:        '320px',
    lineHeight:      '1.5',
  });

  document.body.appendChild(toast);

  // Auto remove after 3.5 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.4s';
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

/** Animate number counters (used on home page stats) */
function animateCounters() {
  const counters = document.querySelectorAll('[data-count]');
  counters.forEach(el => {
    const target = parseInt(el.dataset.count);
    const step   = Math.ceil(target / 60);
    let   current = 0;
    const interval = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = current.toLocaleString();
      if (current >= target) clearInterval(interval);
    }, 20);
  });
}

// Run counter animation when section scrolls into view
if (PAGE.HOME) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        animateCounters();
        observer.disconnect();
      }
    });
  }, { threshold: 0.3 });

  const statsEl = document.querySelector('.stats-row');
  if (statsEl) observer.observe(statsEl);
}
