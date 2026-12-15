"use strict";

/* ---------- Elements ---------- */
const $ = id => document.getElementById(id);
const authScreen = $("authScreen");
const appScreen = $("appScreen");
const connectionStatus = $("connectionStatus");
const offlineBar = $("offlineBar");
const installBtn = $("installBtn");
const installModal = $("installModal");
const installNote = $("installNote");
const notifPanel = $("notifPanel");
const notifList = $("notifList");
const notifBadge = $("notifBadge");
const toast = $("toast");
const userChip = $("userChip");
const userName = $("userName");
const userRole = $("userRole");
const userAvatar = $("userAvatar");
const adminPanel = $("adminPanel");
const studentForm = $("studentForm");
const studentName = $("studentName");
const studentEmail = $("studentEmail");
const studentEmailError = $("studentEmailError");
const studentPassword = $("studentPassword");
const studentError = $("studentError");
const studentSaveBtn = $("studentSaveBtn");
const studentCancelBtn = $("studentCancelBtn");
const studentPasswordHint = $("studentPasswordHint");
const studentList = $("studentList");
const studentCount = $("studentCount");

const signinForm = $("signinForm");
const signupForm = $("signupForm");
const signinRole = $("signinRole");
const signinId = $("signinId");
const signinIdLabel = $("signinIdLabel");
const signinPassword = $("signinPassword");
const signinError = $("signinError");
const signupRole = $("signupRole");
const signupName = $("signupName");
const signupEmail = $("signupEmail");
const signupEmailError = $("signupEmailError");
const signupPassword = $("signupPassword");
const signupConfirm = $("signupConfirm");
const signupError = $("signupError");
const signupNote = $("signupNote");
const passwordHint = $("passwordHint");

/* ---------- Fixed administrator credentials ---------- */
const ADMIN = { username: "Srujana", password: "Srujana@2026" };

/* ---------- Storage ---------- */
const KEYS = {
  users: "cc_users",
  session: "cc_session",
  notifications: "cc_notifications",
  installed: "cc_installed"
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* storage full or blocked */ }
}

let users = read(KEYS.users, []);
let notifications = read(KEYS.notifications, []);
let session = read(KEYS.session, null);

/* ---------- Helpers ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const isValidEmail = value => EMAIL_RE.test(String(value).trim());

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3200);
}

async function hashPassword(password) {
  if (window.crypto && crypto.subtle) {
    const data = new TextEncoder().encode("campusconnect:" + password);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  return "plain:" + password;
}

function newId() {
  return window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
}

function setFieldError(input, errorEl, message) {
  if (input) {
    input.classList.toggle("invalid", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }
  if (errorEl) errorEl.textContent = message || "";
}

function clearAuthErrors() {
  signinError.textContent = "";
  signupError.textContent = "";
  signupEmailError.textContent = "";
  signinId.classList.remove("invalid");
  signupEmail.classList.remove("invalid");
  signupPassword.classList.remove("invalid");
  signupConfirm.classList.remove("invalid");
  signupName.classList.remove("invalid");
}

/* ---------- Session / screens ---------- */
function registeredEmail() {
  return (session && session.email) || "guest@campusconnect.app";
}

function showAuth() {
  authScreen.hidden = false;
  appScreen.hidden = true;
  userChip.hidden = true;
  notifPanel.hidden = true;
  adminPanel.hidden = true;
  resetStudentForm();
}

function showApp() {
  authScreen.hidden = true;
  appScreen.hidden = false;
  userChip.hidden = false;
  userName.textContent = session.name;
  userRole.textContent = session.role === "administrator" ? "Administrator" : "Student";
  userAvatar.textContent = (session.name || "S").charAt(0).toUpperCase();
  adminPanel.hidden = session.role !== "administrator";
  if (session.role === "administrator") renderStudents();
  renderNotifications();
}

function saveSession(next) {
  session = next;
  write(KEYS.session, session);
}

function signOut() {
  session = null;
  try { localStorage.removeItem(KEYS.session); } catch (error) { /* ignore */ }
  signinForm.reset();
  signupForm.reset();
  clearAuthErrors();
  updateSigninLabels();
  switchAuthTab("signin");
  showAuth();
  notifPanel.hidden = true;
  adminPanel.hidden = true;
  resetStudentForm();
  renderNotifications();
  showToast("You signed out.");
}

/* ---------- Update notifications ---------- */
function saveNotifications() {
  if (notifications.length > 40) notifications.length = 40;
  write(KEYS.notifications, notifications);
}

function deliverUpdate(item) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    new Notification(item.title, {
      body: item.body,
      icon: "icons/icon-192.png",
      tag: item.id
    });
  } catch (error) { /* some browsers need a service worker */ }
}

function renderNotifications() {
  const email = registeredEmail();
  const items = notifications.filter(item => item.email === email);

  notifList.innerHTML = "";
  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "notif-empty";
    empty.textContent = "No updates yet. Sign in and ask a question to start.";
    notifList.appendChild(empty);
  }

  items.slice(0, 20).forEach(item => {
    const li = document.createElement("li");
    li.className = "notif-item " + item.status;

    const title = document.createElement("strong");
    title.textContent = item.title;
    const body = document.createElement("p");
    body.textContent = item.body;
    const meta = document.createElement("small");
    const time = new Date(item.at).toLocaleString([], { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" });
    meta.textContent = "To: " + item.email + " · " + time + " · " +
      (item.status === "pending" ? "Waiting for network" : "Delivered");

    li.appendChild(title);
    li.appendChild(body);
    li.appendChild(meta);
    notifList.appendChild(li);
  });

  const pending = items.filter(item => item.status === "pending").length;
  notifBadge.textContent = String(pending);
  notifBadge.hidden = pending === 0;

  const btn = $("enableNotificationsBtn");
  if ("Notification" in window && Notification.permission === "granted") {
    btn.textContent = "Browser notifications enabled";
    btn.disabled = true;
  } else {
    btn.textContent = "Enable browser notifications";
    btn.disabled = false;
  }
}

function processUpdate(title, body) {
  const item = {
    id: newId(),
    email: registeredEmail(),
    title: title,
    body: body,
    status: navigator.onLine ? "delivered" : "pending",
    at: Date.now()
  };
  notifications.unshift(item);

  if (item.status === "delivered") {
    deliverUpdate(item);
    showToast(title + " · update for " + item.email);
  } else {
    showToast(title + " saved for " + item.email + ". It sends when online.");
  }

  saveNotifications();
  renderNotifications();
}

function flushPendingUpdates() {
  const email = registeredEmail();
  const pending = notifications.filter(item => item.status === "pending" && item.email === email);
  if (!pending.length) return;

  pending.forEach(item => {
    item.status = "delivered";
    item.deliveredAt = Date.now();
    deliverUpdate(item);
  });
  saveNotifications();
  renderNotifications();
  showToast(pending.length + " update" + (pending.length === 1 ? "" : "s") + " sent to " + email + ".");
}

/* ---------- Connection status ---------- */
function updateConnection() {
  const online = navigator.onLine;
  connectionStatus.classList.toggle("online", online);
  connectionStatus.classList.toggle("offline", !online);
  connectionStatus.innerHTML = "<i></i> " + (online ? "Online" : "Offline");
  offlineBar.hidden = online;
}

window.addEventListener("online", () => {
  updateConnection();
  showToast("You are back online.");
  flushPendingUpdates();
});
window.addEventListener("offline", () => {
  updateConnection();
  showToast("You are offline. Chat and updates still work.");
});

/* ---------- Chatbot ---------- */
const chatMessages = $("chatMessages");
const chatForm = $("chatForm");
const messageInput = $("messageInput");

const answers = [
  { keys: ["course", "program", "degree", "study", "mca", "bca", "mba", "engineering"], answer: "We offer undergraduate and postgraduate programmes in selected streams. Popular programmes may include BCA, B.Com, BBA, MCA and MBA. Please contact the admissions office for the current course list and eligibility." },
  { keys: ["admission", "apply", "application", "join", "enroll", "enrol"], answer: "To apply, follow these steps:\n1. Check the course eligibility.\n2. Fill in the college application form.\n3. Submit the required documents.\n4. Complete the admission process after confirmation.\n\nContact the college office for application dates and the official form." },
  { keys: ["fee", "fees", "scholarship", "payment", "cost"], answer: "Fees depend on the selected course and admission category. Scholarships or fee concessions may be available for eligible students. Please contact the accounts or admissions office for the latest fee structure. This demo does not contain official fee amounts." },
  { keys: ["facility", "facilities", "library", "lab", "hostel", "canteen", "wifi", "transport"], answer: "Campus facilities may include a library, computer laboratories, Wi-Fi, sports areas, cafeteria and transport support. Hostel availability and facility timings should be confirmed with the college office." },
  { keys: ["document", "certificate", "marks card", "marksheet"], answer: "Commonly requested documents include previous qualifying exam marks cards, transfer certificate, identity proof, passport-size photographs and category certificate (if applicable). Confirm the exact checklist with the admissions office." },
  { keys: ["contact", "phone", "email", "address", "location", "office"], answer: "You can contact the college office for verified information. Replace the demo email admissions@example.edu in index.html with your college's official email address and add its phone number and address." },
  { keys: ["timing", "time", "working hours", "office hours"], answer: "Office hours vary by college and department. Please check the official college website or contact the office before visiting." },
  { keys: ["placement", "job", "company", "internship"], answer: "Placement support may include career guidance, aptitude training, resume preparation, mock interviews and campus recruitment drives. Contact the placement cell for current placement statistics and company details." },
  { keys: ["hello", "hi", "hey", "good morning", "good afternoon"], answer: "Hello! 😊 Welcome to CampusConnect. You can ask me about courses, admissions, fees, facilities, documents, placements or contact details." },
  { keys: ["thank", "thanks"], answer: "You're welcome! 😊 Is there anything else about the college that I can help you with?" }
];

function addMessage(text, sender) {
  const row = document.createElement("div");
  row.className = "message-row " + (sender === "user" ? "user-row" : "bot-row");
  if (sender === "bot") {
    const avatar = document.createElement("div");
    avatar.className = "mini-avatar";
    avatar.textContent = "CC";
    row.appendChild(avatar);
  }
  const wrap = document.createElement("div");
  wrap.className = "bubble-wrap";
  if (sender === "bot") {
    const name = document.createElement("div");
    name.className = "sender";
    name.textContent = "College Assistant";
    wrap.appendChild(name);
  }
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  wrap.appendChild(bubble);
  const time = document.createElement("time");
  time.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  wrap.appendChild(time);
  row.appendChild(wrap);
  chatMessages.appendChild(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getAnswer(question) {
  const q = question.toLowerCase();
  const found = answers.find(item => item.keys.some(key => q.includes(key)));
  return found ? found.answer : "Thanks for your question! I can currently help with courses, admissions, fees, facilities, documents, placements and contact details. For a question outside these topics, please contact the college office.";
}

function sendQuestion(question) {
  const clean = question.trim();
  if (!clean) return;
  addMessage(clean, "user");
  messageInput.value = "";
  setTimeout(() => addMessage(getAnswer(clean), "bot"), 350);

  if (session) {
    processUpdate("Enquiry received", "Your question was received: \"" + clean.slice(0, 90) + (clean.length > 90 ? "..." : "") + "\"");
  }
}

chatForm.addEventListener("submit", event => {
  event.preventDefault();
  sendQuestion(messageInput.value);
});
document.querySelectorAll("[data-question]").forEach(button => {
  button.addEventListener("click", () => sendQuestion(button.dataset.question));
});

/* ---------- Auth tabs ---------- */
function switchAuthTab(tab) {
  document.querySelectorAll("[data-auth-tab]").forEach(button => {
    button.classList.toggle("active", button.dataset.authTab === tab);
  });
  signinForm.hidden = tab !== "signin";
  signupForm.hidden = tab !== "signup";
  clearAuthErrors();
}

document.querySelectorAll("[data-auth-tab]").forEach(button => {
  button.addEventListener("click", () => switchAuthTab(button.dataset.authTab));
});

function updateSigninLabels() {
  const admin = signinRole.value === "administrator";
  signinIdLabel.textContent = admin ? "Administrator username" : "Email";
  signinId.placeholder = admin ? "Srujana" : "you@college.edu";
  signinId.type = admin ? "text" : "email";
}
signinRole.addEventListener("change", updateSigninLabels);
updateSigninLabels();

function updateSignupNote() {
  const admin = signupRole.value === "administrator";
  signupNote.textContent = admin
    ? "Administrator signup uses the office password. The username is Srujana."
    : "Students create their own account. Administrator signup needs the office password.";
  passwordHint.textContent = admin
    ? "Administrator signup needs the office password."
    : "At least 8 characters, with a letter and a number.";
}
signupRole.addEventListener("change", updateSignupNote);

/* ---------- Show / hide password ---------- */
document.querySelectorAll("[data-toggle-password]").forEach(button => {
  button.addEventListener("click", () => {
    const input = $(button.dataset.togglePassword);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.textContent = show ? "🙈" : "👁";
    button.classList.toggle("on", show);
    button.setAttribute("aria-pressed", show ? "true" : "false");
    button.setAttribute("aria-label", show ? "Hide password" : "Show password");
    button.title = show ? "Hide password" : "Show password";
  });
});

/* ---------- Administrator: student accounts ---------- */
let editingStudentId = null;

function studentUsers() {
  return users.filter(user => user.role === "student");
}

function resetStudentForm() {
  editingStudentId = null;
  studentForm.reset();
  studentPassword.type = "password";
  studentError.textContent = "";
  studentEmailError.textContent = "";
  studentName.classList.remove("invalid");
  studentEmail.classList.remove("invalid");
  studentPassword.classList.remove("invalid");
  studentSaveBtn.textContent = "Add student";
  studentCancelBtn.hidden = true;
  studentPasswordHint.textContent = "At least 8 characters, with a letter and a number.";
}

function renderStudents() {
  const list = studentUsers();
  studentCount.textContent = list.length + (list.length === 1 ? " student" : " students");
  studentList.innerHTML = "";

  if (!list.length) {
    const empty = document.createElement("li");
    empty.className = "student-empty";
    empty.textContent = "No student accounts yet. Add the first one above.";
    studentList.appendChild(empty);
    return;
  }

  list.forEach(student => {
    const li = document.createElement("li");
    li.className = "student-item";

    const info = document.createElement("div");
    info.className = "student-info";
    const name = document.createElement("strong");
    name.textContent = student.name;
    const email = document.createElement("small");
    email.textContent = student.email;
    info.appendChild(name);
    info.appendChild(email);

    const actions = document.createElement("div");
    actions.className = "student-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "ghost-btn small";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => startStudentEdit(student.id));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "ghost-btn small danger";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteStudent(student.id));
    actions.appendChild(edit);
    actions.appendChild(remove);

    li.appendChild(info);
    li.appendChild(actions);
    studentList.appendChild(li);
  });
}

function startStudentEdit(id) {
  const student = users.find(user => user.id === id && user.role === "student");
  if (!student) return;
  editingStudentId = id;
  studentName.value = student.name;
  studentEmail.value = student.email;
  studentPassword.value = "";
  studentPassword.type = "password";
  studentError.textContent = "";
  studentEmailError.textContent = "";
  studentName.classList.remove("invalid");
  studentEmail.classList.remove("invalid");
  studentPassword.classList.remove("invalid");
  studentSaveBtn.textContent = "Save changes";
  studentCancelBtn.hidden = false;
  studentPasswordHint.textContent = "Leave empty to keep the current password.";
  studentForm.scrollIntoView({ behavior: "smooth", block: "center" });
  studentName.focus();
}

function deleteStudent(id) {
  const student = users.find(user => user.id === id && user.role === "student");
  if (!student) return;
  if (!window.confirm("Delete the student account for " + student.email + "?")) return;

  users = users.filter(user => user.id !== id);
  write(KEYS.users, users);
  if (editingStudentId === id) resetStudentForm();
  renderStudents();
  processUpdate("Student account deleted", "The administrator deleted the account for " + student.email + ".");
  showToast("Student account deleted.");
}

studentForm.addEventListener("submit", async event => {
  event.preventDefault();
  studentError.textContent = "";
  studentEmailError.textContent = "";
  studentName.classList.remove("invalid");
  studentEmail.classList.remove("invalid");
  studentPassword.classList.remove("invalid");

  if (!session || session.role !== "administrator") {
    studentError.textContent = "Only an administrator can manage student accounts.";
    return;
  }

  const name = studentName.value.trim();
  const email = studentEmail.value.trim();
  const password = studentPassword.value;
  const editing = editingStudentId
    ? users.find(user => user.id === editingStudentId && user.role === "student")
    : null;
  let problem = "";

  if (name.length < 2) {
    problem = "Enter the student's full name.";
    studentName.classList.add("invalid");
  } else if (!email) {
    problem = "Enter the student's email address.";
    setFieldError(studentEmail, studentEmailError, problem);
  } else if (!isValidEmail(email)) {
    problem = "Enter a valid email address, for example name@college.edu.";
    setFieldError(studentEmail, studentEmailError, problem);
  } else if (users.some(user => user.email.toLowerCase() === email.toLowerCase() && user.id !== editingStudentId)) {
    problem = "An account with this email already exists.";
    setFieldError(studentEmail, studentEmailError, problem);
  } else if (!editing && !password) {
    problem = "Set a password for the student.";
    setFieldError(studentPassword, null, problem);
  } else if (password && (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password))) {
    problem = "Use at least 8 characters with a letter and a number.";
    setFieldError(studentPassword, null, problem);
  }

  if (problem) {
    studentError.textContent = problem;
    showToast(problem);
    return;
  }

  if (editing) {
    editing.name = name;
    editing.email = email;
    if (password) editing.passwordHash = await hashPassword(password);
    write(KEYS.users, users);
    renderStudents();
    resetStudentForm();
    processUpdate("Student account updated", "The administrator updated the account for " + email + ".");
    showToast("Student account updated.");
    return;
  }

  users.push({
    id: newId(),
    name: name,
    email: email,
    role: "student",
    passwordHash: await hashPassword(password)
  });
  write(KEYS.users, users);
  renderStudents();
  resetStudentForm();
  processUpdate("Student account created", "The administrator created an account for " + email + ".");
  showToast("Student account created.");
});

studentCancelBtn.addEventListener("click", resetStudentForm);

/* ---------- Sign in ---------- */
signinForm.addEventListener("submit", async event => {
  event.preventDefault();
  clearAuthErrors();

  const role = signinRole.value;
  const id = signinId.value.trim();
  const password = signinPassword.value;
  let problem = "";

  if (!id) {
    problem = role === "administrator" ? "Enter the administrator username." : "Enter your email address.";
  } else if (role === "student" && !isValidEmail(id)) {
    problem = "Enter a valid email address, for example name@college.edu.";
    setFieldError(signinId, null, problem);
    showToast("That email address is not valid.");
  } else if (!password) {
    problem = "Enter your password.";
  } else if (role === "administrator") {
    if (id !== ADMIN.username || password !== ADMIN.password) {
      problem = "Incorrect administrator username or password.";
      showToast("Incorrect administrator username or password.");
    } else {
      const adminProfile = users.find(user => user.role === "administrator");
      saveSession({
        name: ADMIN.username,
        email: (adminProfile && adminProfile.email) || "srujana@campusconnect.app",
        role: "administrator"
      });
      showApp();
      renderNotifications();
      processUpdate("Administrator signed in", "An administrator signed in to CampusConnect.");
      return;
    }
  } else {
    const user = users.find(item => item.email.toLowerCase() === id.toLowerCase());
    if (!user) {
      problem = "No student account found for this email. Please sign up.";
    } else {
      const passwordHash = await hashPassword(password);
      if (passwordHash !== user.passwordHash) {
        problem = "Incorrect password. Please try again.";
      } else {
        saveSession({ name: user.name, email: user.email, role: "student" });
        showApp();
        renderNotifications();
        processUpdate("Student signed in", "Welcome back, " + user.name + ".");
        return;
      }
    }
  }

  signinError.textContent = problem;
});

/* ---------- Sign up ---------- */
signupForm.addEventListener("submit", async event => {
  event.preventDefault();
  clearAuthErrors();

  const role = signupRole.value;
  const name = signupName.value.trim();
  const email = signupEmail.value.trim();
  const password = signupPassword.value;
  const confirm = signupConfirm.value;
  let problem = "";

  if (role === "student" && name.length < 2) {
    problem = "Enter your full name.";
    signupName.classList.add("invalid");
  } else if (!email) {
    problem = "Enter your email address.";
    setFieldError(signupEmail, signupEmailError, problem);
  } else if (!isValidEmail(email)) {
    problem = "Enter a valid email address, for example name@college.edu.";
    setFieldError(signupEmail, signupEmailError, problem);
    showToast("That email address is not valid.");
  } else if (users.some(user => user.email.toLowerCase() === email.toLowerCase())) {
    problem = "An account with this email already exists. Please sign in.";
    setFieldError(signupEmail, signupEmailError, problem);
    showToast("This email is already registered.");
  } else if (!password) {
    problem = "Create a password.";
    setFieldError(signupPassword, null, problem);
  } else if (role === "student" && (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password))) {
    problem = "Use at least 8 characters with a letter and a number.";
    setFieldError(signupPassword, null, problem);
  } else if (role === "administrator" && password !== ADMIN.password) {
    problem = "Administrator signup needs the office password.";
    setFieldError(signupPassword, null, problem);
    showToast("Incorrect administrator password.");
  } else if (confirm !== password) {
    problem = "The passwords do not match.";
    setFieldError(signupConfirm, null, problem);
  }

  if (problem) {
    signupError.textContent = problem;
    return;
  }

  if (role === "administrator") {
    const adminProfile = users.find(user => user.role === "administrator");
    if (adminProfile) {
      adminProfile.email = email;
    } else {
      users.push({
        id: newId(),
        name: ADMIN.username,
        email: email,
        role: "administrator",
        passwordHash: await hashPassword(ADMIN.password)
      });
    }
    write(KEYS.users, users);
    saveSession({ name: ADMIN.username, email: email, role: "administrator" });
    showApp();
    renderNotifications();
    processUpdate("Administrator account ready", "Updates for the administrator go to " + email + ".");
    return;
  }

  const user = {
    id: newId(),
    name: name,
    email: email,
    role: "student",
    passwordHash: await hashPassword(password)
  };
  users.push(user);
  write(KEYS.users, users);
  saveSession({ name: user.name, email: user.email, role: "student" });
  showApp();
  renderNotifications();
  processUpdate("Account created", "Welcome " + name + ". Your updates go to " + email + ".");
});

$("signOutBtn").addEventListener("click", signOut);

/* ---------- Notification panel ---------- */
$("notificationBtn").addEventListener("click", () => {
  notifPanel.hidden = !notifPanel.hidden;
  renderNotifications();
});
$("notifClose").addEventListener("click", () => { notifPanel.hidden = true; });
document.addEventListener("click", event => {
  if (notifPanel.hidden) return;
  if (notifPanel.contains(event.target) || $("notificationBtn").contains(event.target)) return;
  notifPanel.hidden = true;
});
$("enableNotificationsBtn").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    showToast("This browser does not support notifications.");
    return;
  }
  if (Notification.permission === "denied") {
    showToast("Notifications are blocked in your browser settings.");
    return;
  }
  if (Notification.permission === "default") {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      showToast("Notification permission was not granted.");
      renderNotifications();
      return;
    }
  }
  showToast("Browser notifications are enabled.");
  if (session) processUpdate("Notifications on", "You will get an update for each process.");
  renderNotifications();
});

/* ---------- PWA install / download ---------- */
let deferredPrompt = null;

function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true ||
    localStorage.getItem(KEYS.installed) === "1";
}

function updateInstallNote() {
  installNote.textContent = deferredPrompt
    ? 'Tap "Download app" to add CampusConnect to this device.'
    : 'Open the browser menu and choose "Install app" or "Add to Home screen".';
}

function showInstallModal(force) {
  if (isInstalled()) return;
  if (!force && sessionStorage.getItem("cc_install_asked") === "1") return;
  updateInstallNote();
  installModal.hidden = false;
  sessionStorage.setItem("cc_install_asked", "1");
}

function hideInstallModal() {
  installModal.hidden = true;
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredPrompt = event;
  installBtn.hidden = false;
  updateInstallNote();
});

window.addEventListener("appinstalled", () => {
  localStorage.setItem(KEYS.installed, "1");
  installBtn.hidden = true;
  hideInstallModal();
  showToast("CampusConnect is installed. It works offline.");
  if (session) processUpdate("App installed", "CampusConnect is ready to work without a network.");
});

$("modalInstallBtn").addEventListener("click", async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      localStorage.setItem(KEYS.installed, "1");
      installBtn.hidden = true;
      hideInstallModal();
    }
    deferredPrompt = null;
    updateInstallNote();
    return;
  }
  showInstallModal(true);
  updateInstallNote();
  showToast('Use the browser menu and choose "Install app" or "Add to Home screen".');
});

$("modalLaterBtn").addEventListener("click", hideInstallModal);

installBtn.addEventListener("click", async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.hidden = true;
    return;
  }
  showInstallModal(true);
});

/* ---------- Start ---------- */
updateConnection();
updateSignupNote();

resetStudentForm();
if (session) {
  showApp();
  if (navigator.onLine) setTimeout(flushPendingUpdates, 900);
} else {
  showAuth();
}
renderNotifications();

if (isInstalled()) {
  installBtn.hidden = true;
} else {
  setTimeout(() => showInstallModal(false), 1200);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .then(registration => registration.update())
      .catch(error => console.error("Service worker registration failed:", error));
  });
}
