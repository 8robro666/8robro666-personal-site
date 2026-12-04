const form = document.querySelector("#answer-form");
const questionTitle = document.querySelector("#question-title");
const questionNote = document.querySelector("#question-note");
const message = document.querySelector("#message");
const playerName = document.querySelector("#player-name");
const answerInput = document.querySelector("#player-answer");
let currentId = null;
let answeredId = null;
let refreshTimer;

try {
  playerName.value = localStorage.getItem("quiz-player-name") || "";
  answeredId = localStorage.getItem("quiz-answered-id");
} catch {}

async function refresh() {
  try {
    const response = await fetch("/api/state", { cache: "no-store" });
    const data = await response.json();
    const question = data.question;
    if (!question) {
      currentId = null;
      form.hidden = true;
      questionTitle.textContent = "The game is about to start";
      questionNote.textContent = "Waiting for the host to start a question.";
      message.textContent = "";
      return;
    }
    if (question.id !== currentId) {
      currentId = question.id;
      answerInput.value = "";
      message.textContent = "";
    }
    questionTitle.textContent = question.text;
    form.hidden = !question.active || answeredId === question.id;
    if (answeredId === question.id) questionNote.textContent = "Your answer is in. Nice one!";
    else if (question.active) questionNote.textContent = "Send your answer before the host closes the question.";
    else questionNote.textContent = "This question is closed. Hang tight for the next one.";
  } catch {
    questionTitle.textContent = "Can't reach the game right now";
    questionNote.textContent = "Check your connection and try again.";
    form.hidden = true;
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  message.textContent = "";
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    let participantId = localStorage.getItem("quiz-participant-id");
    if (!participantId) {
      participantId = crypto.randomUUID();
      localStorage.setItem("quiz-participant-id", participantId);
    }
    const response = await fetch("/api/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: playerName.value, answer: answerInput.value, participantId })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Couldn't send your answer.");
    localStorage.setItem("quiz-player-name", playerName.value.trim());
    localStorage.setItem("quiz-answered-id", currentId);
    answeredId = currentId;
    message.textContent = "Answer sent!";
    await refresh();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

refresh();
refreshTimer = setInterval(refresh, 2000);
window.addEventListener("beforeunload", () => clearInterval(refreshTimer));
