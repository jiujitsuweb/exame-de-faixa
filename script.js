
const BELTS = [
  { name: "Cinza", color: "#999999" },
  { name: "Amarela", color: "#e5c52d" },
  { name: "Laranja", color: "#ed842b" },
  { name: "Verde", color: "#32965b" },
  { name: "Azul", color: "#2777dc" },
  { name: "Roxa", color: "#874bc2" }
];

const db = window.supabaseClient;

if (!db) {
  alert("Erro ao conectar ao Supabase. Confira o arquivo supabase.js.");
  throw new Error("Supabase não inicializado.");
}

const KEYS = {
  session: "jbs_session"
};

let questions = [];
let currentBelt = null;
let adminAuthenticated = false;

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

// MENSAGENS DE ERRO
function showError(message) {
  alert(message);
}

// CARREGAR PERGUNTAS DO SUPABASE
async function loadQuestions() {
  const { data, error } = await db
    .from("perguntas")
    .select("*")
    .order("criado_em", { ascending: true });

  if (error) {
    console.error("Erro ao carregar perguntas:", error);
    showError("Não foi possível carregar as perguntas: " + error.message);
    return;
  }

  questions = data || [];
  renderBelts();

  if (currentBelt) {
    renderQuestions();
  }
}

// CADASTRO DO ALUNO
document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.target.querySelector('button[type="submit"]');
  button.disabled = true;

  const name = document.getElementById("studentName").value.trim();
  const belt = document.getElementById("studentBelt").value;
  const age = Number(document.getElementById("studentAge").value);

  if (
    !name ||
    !BELTS.some(item => item.name === belt) ||
    !Number.isInteger(age) ||
    age < 3 ||
    age > 100
  ) {
    showError("Confira os dados informados.");
    button.disabled = false;
    return;
  }

  // INSERIR SEM CONSULTAR O REGISTRO
  const { error } = await db
    .from("alunos")
    .insert({
      nome: name,
      faixa: belt,
      idade: age
    });

  button.disabled = false;

  if (error) {
    console.error("Erro no cadastro:", error);
    showError("Erro ao cadastrar: " + error.message);
    return;
  }

  const student = {
    name: name,
    belt: belt,
    age: age
  };

  sessionStorage.setItem(KEYS.session, JSON.stringify(student));

  showApp(student);
});

// MOSTRAR PLATAFORMA
function showApp(student) {
  loginScreen.classList.add("hidden");
  appScreen.classList.remove("hidden");

  document.getElementById("welcomeName").textContent = student.name;
  document.getElementById("welcomeBelt").textContent = student.belt;

  document.getElementById("logoutButton").classList.remove("hidden");

  renderBelts();
  window.scrollTo(0, 0);
}

// RESTAURAR SESSÃO DO ALUNO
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

// MOSTRAR FAIXAS
function renderBelts() {
  beltGrid.innerHTML = "";

  BELTS.forEach(belt => {
    const count = questions.filter(q => q.faixa === belt.name).length;

    const button = document.createElement("button");
    button.className = "belt-card";

    button.innerHTML = `
      <span class="belt-strip" style="background:${belt.color}"></span>
      <span>
        <strong>${safeText(belt.name)}</strong>
        <small>${count} perguntas cadastradas</small>
      </span>
    `;

    button.addEventListener("click", () => openBelt(belt.name));

    beltGrid.appendChild(button);
  });
}

// ABRIR FAIXA
function openBelt(beltName) {
  currentBelt = beltName;

  document.getElementById("selectedBeltTitle").textContent =
    "FAIXA " + beltName.toUpperCase();

  beltGrid.classList.add("hidden");
  questionsArea.classList.remove("hidden");

  renderQuestions();

  questionsArea.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// VOLTAR
document.getElementById("backButton").addEventListener("click", () => {
  questionsArea.classList.add("hidden");
  beltGrid.classList.remove("hidden");
  currentBelt = null;
});

// MOSTRAR PERGUNTAS
function renderQuestions() {
  const filtered = questions.filter(q => q.faixa === currentBelt);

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
      <span class="question-text">${safeText(question.pergunta)}</span>
      <span class="question-arrow">+</span>
    `;

    const answer = document.createElement("div");
    answer.className = "question-answer hidden";
    answer.textContent = question.resposta;

    toggle.addEventListener("click", () => {
      const isClosed = answer.classList.contains("hidden");

      answer.classList.toggle("hidden");
      toggle.setAttribute("aria-expanded", String(isClosed));

      toggle.querySelector(".question-arrow").textContent =
        isClosed ? "−" : "+";
    });

    item.append(toggle, answer);
    questionsList.appendChild(item);
  });
}

// ABRIR PAINEL ADMINISTRATIVO
document.getElementById("adminButton").addEventListener("click", async () => {
  adminModal.classList.remove("hidden");
  document.getElementById("menu").classList.remove("open");

  adminLogin.classList.remove("hidden");
  adminDashboard.classList.add("hidden");

  document.getElementById("adminError").textContent = "";

  await checkAdminSession();
});

// ADICIONAR CAMPO DE E-MAIL AO LOGIN ADMINISTRATIVO
const adminLoginForm = document.getElementById("adminLoginForm");

const emailInput = document.createElement("input");
emailInput.type = "email";
emailInput.id = "adminEmail";
emailInput.placeholder = "E-mail administrativo";
emailInput.autocomplete = "username";
emailInput.required = true;

document.getElementById("adminPassword").autocomplete = "current-password";

adminLoginForm.insertBefore(
  emailInput,
  document.getElementById("adminPassword")
);

// VERIFICAR SE A CONTA É ADMINISTRADORA
async function checkAdminSession() {
  const { data: sessionData } = await db.auth.getSession();

  if (!sessionData.session) return;

  const { data, error } = await db
    .from("administradores")
    .select("user_id")
    .eq("user_id", sessionData.session.user.id)
    .maybeSingle();

  if (error || !data) return;

  adminAuthenticated = true;
  await openAdminDashboard();
}

// LOGIN ADMINISTRATIVO
adminLoginForm.addEventListener("submit", async event => {
  event.preventDefault();

  const errorMessage = document.getElementById("adminError");
  const button = adminLoginForm.querySelector('button[type="submit"]');

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;

  button.disabled = true;
  errorMessage.textContent = "Verificando acesso...";

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  button.disabled = false;

  if (error) {
    console.error("Erro no login:", error);
    errorMessage.textContent = "E-mail ou senha incorretos.";
    return;
  }

  const { data: admin, error: adminError } = await db
    .from("administradores")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (adminError || !admin) {
    await db.auth.signOut();
    errorMessage.textContent = "Esta conta não tem permissão de administrador.";
    return;
  }

  adminAuthenticated = true;
  await openAdminDashboard();
});

// ABRIR PAINEL
async function openAdminDashboard() {
  adminLogin.classList.add("hidden");
  adminDashboard.classList.remove("hidden");

  await loadQuestions();
  await renderAdminQuestions();
  await renderStudents();
}

// FECHAR PAINEL
document.getElementById("closeAdmin").addEventListener("click", () => {
  adminModal.classList.add("hidden");
});

// ABAS ADMINISTRATIVAS
document.querySelectorAll(".tab-button").forEach(button => {
  button.addEventListener("click", async () => {
    document.querySelectorAll(".tab-button").forEach(tab => {
      tab.classList.remove("active");
    });

    document.querySelectorAll(".admin-tab").forEach(tab => {
      tab.classList.add("hidden");
    });

    button.classList.add("active");

    document.getElementById(button.dataset.tab).classList.remove("hidden");

    if (button.dataset.tab === "studentsTab") {
      await renderStudents();
    }
  });
});

// CADASTRAR PERGUNTA
document.getElementById("questionForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!adminAuthenticated) {
    showError("Entre como administrador primeiro.");
    return;
  }

  const button = event.target.querySelector('button[type="submit"]');
  button.disabled = true;

  const belt = document.getElementById("questionBelt").value;
  const question = document.getElementById("questionText").value.trim();
  const answer = document.getElementById("answerText").value.trim();

  if (
    !BELTS.some(item => item.name === belt) ||
    !question ||
    !answer
  ) {
    showError("Preencha todos os campos corretamente.");
    button.disabled = false;
    return;
  }

  const { error } = await db
    .from("perguntas")
    .insert({
      faixa: belt,
      pergunta: question,
      resposta: answer
    });

  button.disabled = false;

  if (error) {
    console.error("Erro ao salvar pergunta:", error);
    showError("Não foi possível salvar a pergunta: " + error.message);
    return;
  }

  event.target.reset();

  document.getElementById("saveMessage").textContent =
    "✓ Pergunta adicionada com sucesso!";

  await loadQuestions();
  await renderAdminQuestions();

  setTimeout(() => {
    document.getElementById("saveMessage").textContent = "";
  }, 3500);
});

// LISTA DE PERGUNTAS NO PAINEL
async function renderAdminQuestions() {
  const container = document.getElementById("adminQuestions");
  container.innerHTML = "";

  if (!adminAuthenticated) return;

  if (questions.length === 0) {
    container.textContent = "Nenhuma pergunta cadastrada ainda.";
    return;
  }

  BELTS.forEach(belt => {
    const filtered = questions.filter(q => q.faixa === belt.name);

    if (filtered.length === 0) return;

    const heading = document.createElement("h3");
    heading.textContent = "Faixa " + belt.name;
    container.appendChild(heading);

    filtered.forEach((q, index) => {
      const item = document.createElement("div");
      item.className = "admin-question";

      const title = document.createElement("strong");
      title.textContent = `${index + 1}. ${q.pergunta}`;

      const answer = document.createElement("p");
      answer.textContent = q.resposta;

      const remove = document.createElement("button");
      remove.className = "delete-button";
      remove.textContent = "Excluir pergunta";

      remove.addEventListener("click", async () => {
        if (!confirm("Deseja realmente excluir esta pergunta?")) return;

        const { error } = await db
          .from("perguntas")
          .delete()
          .eq("id", q.id);

        if (error) {
          console.error("Erro ao excluir pergunta:", error);
          showError("Não foi possível excluir a pergunta: " + error.message);
          return;
        }

        await loadQuestions();
        await renderAdminQuestions();
      });

      item.append(title, answer, remove);
      container.appendChild(item);
    });
  });
}

// LISTA DE ALUNOS NO PAINEL
async function renderStudents() {
  const container = document.getElementById("studentsList");
  container.innerHTML = "";

  if (!adminAuthenticated) {
    container.textContent = "Acesso restrito ao administrador.";
    return;
  }

  const { data: students, error } = await db
    .from("alunos")
    .select("*")
    .order("criado_em", { ascending: false });

  if (error) {
    console.error("Erro ao carregar alunos:", error);
    container.textContent = "Não foi possível carregar os alunos.";
    return;
  }

  if (!students || students.length === 0) {
    container.textContent = "Nenhum aluno cadastrado ainda.";
    return;
  }

  students.forEach(student => {
    const item = document.createElement("div");
    item.className = "student-row";

    const date = student.criado_em
      ? new Date(student.criado_em).toLocaleString("pt-BR")
      : "";

    item.textContent =
      `${student.nome} | ${student.idade} anos | ` +
      `Faixa ${student.faixa} | ${date}`;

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
  document.getElementById("schedule").scrollIntoView({
    behavior: "smooth"
  });
});

document.getElementById("aboutButton").addEventListener("click", () => {
  document.getElementById("menu").classList.remove("open");
  document.getElementById("about").scrollIntoView({
    behavior: "smooth"
  });
});

// INICIALIZAÇÃO
loadQuestions();
                   
