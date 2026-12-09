
const BELTS = [
  { name: "Cinza", color: "#999999" },
  { name: "Amarela", color: "#e5c52d" },
  { name: "Laranja", color: "#ed842b" },
  { name: "Verde", color: "#32965b" },
  { name: "Azul", color: "#2777dc" },
  { name: "Roxa", color: "#874bc2" }
];

const ADMIN_PASSWORD = "bjj";

const KEYS = {
  questions: "jbs_questions",
  students: "jbs_students",
  session: "jbs_session"
};

function loadData(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let questions = loadData(KEYS.questions);
let students = loadData(KEYS.students);
let currentBelt = null;

// ELEMENTOS
const loginScreen = document.getElementById("loginScreen");
const appScreen = document.getElementById("appScreen");
const adminModal = document.getElementById("adminModal");
const adminLogin = document.getElementById("adminLogin");
const adminDashboard = document.getElementById("adminDashboard");

const beltGrid = document.getElementById("beltGrid");
const questionsArea = document.getElementById("questionsArea");
const questionsList = document.getElementById("questionsList");

// SEGURANÇA CONTRA HTML INJETADO
function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// LOGIN DO ALUNO
document.getElementById("loginForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("studentName").value.trim();
  const belt = document.getElementById("studentBelt").value;
  const age = Number(document.getElementById("studentAge").value);

  if (!name || !BELTS.some(item => item.name === belt) ||
      !Number.isInteger(age) || age < 1 || age > 100) {
    alert("Confira os dados informados.");
    return;
  }

  const student = {
    id: Date.now().toString(),
    name,
    belt,
    age,
    date: new Date().toLocaleString("pt-BR")
  };

  students = loadData(KEYS.students);
  students.push(student);
  saveData(KEYS.students, students);

  sessionStorage.setItem(KEYS.session, JSON.stringify(student));

  showApp(student);
});

function showApp(student) {
  loginScreen.classList.add("hidden");
  appScreen.classList.remove("hidden");

  document.getElementById("welcomeName").textContent = student.name;
  document.getElementById("welcomeBelt").textContent = student.belt;

  document.getElementById("logoutButton").classList.remove("hidden");

  renderBelts();

  window.scrollTo(0, 0);
}

// MANTER SESSÃO NESTA ABA
try {
  const savedSession = JSON.parse(sessionStorage.getItem(KEYS.session));

  if (savedSession && savedSession.name) {
    showApp(savedSession);
  }
} catch {
  sessionStorage.removeItem(KEYS.session);
}

// SAIR
document.getElementById("logoutButton").addEventListener("click", () => {
  sessionStorage.removeItem(KEYS.session);
  location.reload();
});

// MOSTRAR AS FAIXAS
function renderBelts() {
  beltGrid.innerHTML = "";

  BELTS.forEach(belt => {
    const count = questions.filter(q => q.belt === belt.name).length;

    const button = document.createElement("button");
    button.className = "belt-card";

    button.innerHTML = `
      <span class="belt-strip" style="background:${belt.color}"></span>
      <span>
        <strong>${belt.name}</strong>
        <small>${count} perguntas cadastradas</small>
      </span>
    `;

    button.addEventListener("click", () => openBelt(belt.name));

    beltGrid.appendChild(button);
  });
}

// ABRIR UMA FAIXA
function openBelt(beltName) {
  currentBelt = beltName;

  document.getElementById("selectedBeltTitle").textContent =
    "FAIXA " + beltName.toUpperCase();

  beltGrid.classList.add("hidden");
  questionsArea.classList.remove("hidden");

  renderQuestions();

  questionsArea.scrollIntoView({ behavior: "smooth", block: "start" });
}

// VOLTAR
document.getElementById("backButton").addEventListener("click", () => {
  questionsArea.classList.add("hidden");
  beltGrid.classList.remove("hidden");
  currentBelt = null;
});

// PERGUNTAS E RESPOSTAS
function renderQuestions() {
  questions = loadData(KEYS.questions);

  const filtered = questions.filter(q => q.belt === currentBelt);

  questionsList.innerHTML = "";

  document.getElementById("emptyMessage").classList.toggle(
    "hidden",
    filtered.length > 0
  );

  filtered.forEach((question, index) => {
    const item = document.createElement("div");
    item.className = "question-item";

    const toggle = document.createElement("button");
    toggle.className = "question-toggle";
    toggle.setAttribute("aria-expanded", "false");

    toggle.innerHTML = `
      <span class="question-number">${String(index + 1).padStart(2, "0")}.</span>
      <span class="question-text">${safeText(question.question)}</span>
      <span class="question-arrow">+</span>
    `;

    const answer = document.createElement("div");
    answer.className = "question-answer hidden";
    answer.textContent = question.answer;

    toggle.addEventListener("click", () => {
      const isClosed = answer.classList.contains("hidden");

      answer.classList.toggle("hidden");
      toggle.setAttribute("aria-expanded", String(isClosed));

      toggle.querySelector(".question-arrow").textContent =
        isClosed ? "−" : "+";
    });

    item.appendChild(toggle);
    item.appendChild(answer);

    questionsList.appendChild(item);
  });
}

// ABRIR PAINEL ADM
document.getElementById("adminButton").addEventListener("click", () => {
  adminModal.classList.remove("hidden");
  adminLogin.classList.remove("hidden");
  adminDashboard.classList.add("hidden");
  document.getElementById("adminPassword").value = "";
  document.getElementById("adminError").textContent = "";
  document.getElementById("menu").classList.remove("open");
});

// FECHAR PAINEL
document.getElementById("closeAdmin").addEventListener("click", () => {
  adminModal.classList.add("hidden");
});

// SENHA ADM
document.getElementById("adminLoginForm").addEventListener("submit", event => {
  event.preventDefault();

  const password = document.getElementById("adminPassword").value;

  if (password === ADMIN_PASSWORD) {
    adminLogin.classList.add("hidden");
    adminDashboard.classList.remove("hidden");

    renderAdminQuestions();
    renderStudents();
  } else {
    document.getElementById("adminError").textContent =
      "Senha incorreta. Tente novamente.";
  }
});

// ABAS DO ADM
document.querySelectorAll(".tab-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab-button").forEach(tab => {
      tab.classList.remove("active");
    });

    document.querySelectorAll(".admin-tab").forEach(tab => {
      tab.classList.add("hidden");
    });

    button.classList.add("active");

    document.getElementById(button.dataset.tab).classList.remove("hidden");
  });
});

// CADASTRAR PERGUNTAS
document.getElementById("questionForm").addEventListener("submit", event => {
  event.preventDefault();

  const belt = document.getElementById("questionBelt").value;
  const question = document.getElementById("questionText").value.trim();
  const answer = document.getElementById("answerText").value.trim();

  if (!BELTS.some(item => item.name === belt) ||
      !question || !answer) {
    alert("Preencha todos os campos corretamente.");
    return;
  }

  questions = loadData(KEYS.questions);

  questions.push({
    id: Date.now().toString() + Math.random().toString(36).slice(2),
    belt,
    question,
    answer,
    createdAt: new Date().toISOString()
  });

  saveData(KEYS.questions, questions);

  event.target.reset();

  document.getElementById("saveMessage").textContent =
    "✓ Pergunta adicionada com sucesso!";

  renderAdminQuestions();
  renderBelts();

  if (currentBelt === belt) {
    renderQuestions();
  }

  setTimeout(() => {
    document.getElementById("saveMessage").textContent = "";
  }, 3500);
});

// LISTA DE PERGUNTAS NO ADM
function renderAdminQuestions() {
  questions = loadData(KEYS.questions);

  const container = document.getElementById("adminQuestions");
  container.innerHTML = "";

  if (questions.length === 0) {
    container.textContent = "Nenhuma pergunta cadastrada ainda.";
    return;
  }

  BELTS.forEach(belt => {
    const filtered = questions.filter(q => q.belt === belt.name);

    if (filtered.length === 0) return;

    const heading = document.createElement("h3");
    heading.textContent = "Faixa " + belt.name;
    container.appendChild(heading);

    filtered.forEach((q, index) => {
      const item = document.createElement("div");
      item.className = "admin-question";

      const title = document.createElement("strong");
      title.textContent = `${index + 1}. ${q.question}`;

      const answer = document.createElement("p");
      answer.textContent = q.answer;

      const remove = document.createElement("button");
      remove.className = "delete-button";
      remove.textContent = "Excluir pergunta";

      remove.addEventListener("click", () => {
        if (!confirm("Deseja realmente excluir esta pergunta?")) return;

        questions = loadData(KEYS.questions).filter(
          question => question.id !== q.id
        );

        saveData(KEYS.questions, questions);

        renderAdminQuestions();
        renderBelts();

        if (currentBelt === belt.name) {
          renderQuestions();
        }
      });

      item.append(title, answer, remove);
      container.appendChild(item);
    });
  });
}

// LISTA DE ALUNOS NO ADM
function renderStudents() {
  students = loadData(KEYS.students);

  const container = document.getElementById("studentsList");
  container.innerHTML = "";

  if (students.length === 0) {
    container.textContent = "Nenhum aluno cadastrado neste dispositivo.";
    return;
  }

  students.slice().reverse().forEach(student => {
    const item = document.createElement("div");
    item.className = "student-row";

    item.textContent =
      `${student.name} | ${student.age} anos | ` +
      `Faixa ${student.belt} | ${student.date}`;

    container.appendChild(item);
  });
}

// MENU MOBILE
document.getElementById("menuButton").addEventListener("click", () => {
  document.getElementById("menu").classList.toggle("open");
});

// NAVEGAÇÃO
document.getElementById("scheduleButton").addEventListener("click", () => {
  document.getElementById("menu").classList.remove("open");
  document.getElementById("schedule").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("aboutButton").addEventListener("click", () => {
  document.getElementById("menu").classList.remove("open");
  document.getElementById("about").scrollIntoView({ behavior: "smooth" });
});
