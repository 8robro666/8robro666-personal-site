const loginCard = document.querySelector("#login-card");
const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const hostPanel = document.querySelector("#host-panel");
const questionForm = document.querySelector("#question-form");
const hostMessage = document.querySelector("#host-message");
const questionHeading = document.querySelector("#current-question");
const roundStatus = document.querySelector("#round-status");
const closeButton = document.querySelector("#close-round");
const answerList = document.querySelector("#answer-list");
const answerCount = document.querySelector("#answer-count");
let token = "";
let refreshTimer;

function setSignedIn(value) {
  loginCard.hidden = value;
  hostPanel.hidden = !value;
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
  });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && token) signOut();
    throw new Error(data.error || "Something went wrong.");
  }
  return data;
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "";
  const button = loginForm.querySelector("button");
  button.disabled = true;
  try {
    const data = await api("/api/admin/login", { method: "POST", body: JSON.stringify({ password: document.querySelector("#password").value }) });
    token = data.token;
    setSignedIn(true);
    await refresh();
    refreshTimer = setInterval(refresh, 2000);
  } catch (error) {
    loginMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

questionForm.addEventListener("submit", async event => {
  event.preventDefault();
  hostMessage.textContent = "";
  const button = questionForm.querySelector("button");
  button.disabled = true;
  try {
    await api("/api/admin/question", { method: "POST", body: JSON.stringify({ question: document.querySelector("#question-input").value }) });
    document.querySelector("#question-input").value = "";
    await refresh();
  } catch (error) {
    hostMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

closeButton.addEventListener("click", async () => {
  try {
    await api("/api/admin/close", { method: "POST", body: "{}" });
    await refresh();
  } catch (error) {
    hostMessage.textContent = error.message;
  }
});

document.querySelector("#sign-out").addEventListener("click", signOut);
function signOut() {
  token = "";
  clearInterval(refreshTimer);
  setSignedIn(false);
}

async function refresh() {
  try {
    const data = await api("/api/admin/state", { cache: "no-store" });
    const question = data.question;
    if (!question) {
      questionHeading.textContent = "No question yet";
      roundStatus.textContent = "Ask a question to start a round.";
      closeButton.hidden = true;
      renderAnswers([]);
      return;
    }
    questionHeading.textContent = question.text;
    roundStatus.textContent = question.active ? "Players can answer now." : "This question is closed.";
    closeButton.hidden = !question.active;
    renderAnswers(question.answers || []);
  } catch (error) {
    hostMessage.textContent = error.message;
  }
}

function renderAnswers(answers) {
  answerCount.textContent = String(answers.length);
  answerList.replaceChildren();
  if (!answers.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No answers yet.";
    answerList.append(empty);
    return;
  }
  for (const item of answers) {
    const li = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = item.name;
    const answer = document.createElement("p");
    answer.textContent = item.answer;
    li.append(name, answer);
    answerList.append(li);
  }
}
