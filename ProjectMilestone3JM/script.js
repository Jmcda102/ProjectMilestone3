/*
  File: script.js
  Purpose: The one JavaScript file for the whole site.
  Part 1: mobile menu button (all pages)
  Part 2: HTTP quiz (runs only on quiz.html)
  - 10 minute countdown timer
  - Grades answers and shows score, pass/fail, and time spent
  - Shows result and correct answer for each question
  - Retake button clears everything and restarts the timer
*/

// ===== PART 1: Mobile menu (all pages) =====
const menuButton = document.getElementById("menu-toggle");
const menu = document.getElementById("main-menu");
if (menuButton && menu) {
  // Show or hide the menu when the button is tapped
  menuButton.addEventListener("click", function () {
    const open = menu.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", open);
    menuButton.textContent = open ? "Close" : "Menu";
  });
}

// ===== PART 2: Quiz (only on quiz.html) =====
if (document.getElementById("quiz-form")) {


// ----- Answer key -----
// type "text" = fill in the blank, "radio" = one answer, "checkbox" = select all
const answers = {
  q1: { type: "text", correct: ["protocol"], show: "Protocol" },
  q2: { type: "text", correct: ["443"], show: "443" },
  q3: { type: "radio", correct: "b", show: "Tim Berners-Lee" },
  q4: { type: "radio", correct: "a", show: "GET" },
  q5: { type: "radio", correct: "c", show: "Not Found" },
  q6: { type: "radio", correct: "d", show: "HTTP/3" },
  q7: { type: "radio", correct: "a", show: "Multiplexing many requests on one connection" },
  q8: { type: "radio", correct: "b", show: "TLS" },
  q9: { type: "radio", correct: "c", show: "Each request is handled on its own" },
  q10: { type: "checkbox", correct: ["GET", "POST", "PUT"], show: "GET, POST, PUT" }
};

const passPercent = 70;       // score needed to pass
const quizDuration = 10 * 60; // 10 minutes in seconds

// ----- Page elements -----
const form = document.getElementById("quiz-form");
const timerDisplay = document.getElementById("time-left");
const timerMessage = document.getElementById("timer-message");
const results = document.getElementById("results");
const submitBtn = document.getElementById("submit-btn");

let quizStartTime;
let quizEndTime;
let countdown;
let finished = false;

// ----- Timer -----
// Works from an end time so the countdown stays accurate.
function updateTimer() {
  const secondsLeft = Math.max(0, Math.ceil((quizEndTime - Date.now()) / 1000));
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, "0");
  timerDisplay.textContent = minutes + ":" + seconds;

  // Time is up: stop and grade whatever was answered
  if (secondsLeft === 0) {
    timerMessage.textContent = "Time is up! Your quiz was submitted.";
    gradeQuiz();
  }
}

// Starts a fresh 10 minute countdown
function resetTimer() {
  clearInterval(countdown);
  quizStartTime = Date.now();
  quizEndTime = quizStartTime + quizDuration * 1000;
  timerMessage.textContent = "";
  updateTimer();
  countdown = setInterval(updateTimer, 1000);
}

// ----- Grading -----
function gradeQuiz() {
  if (finished) return; // do not grade twice
  finished = true;
  clearInterval(countdown);

  // Time spent, capped at 10 minutes
  const spent = Math.min(quizDuration, Math.round((Date.now() - quizStartTime) / 1000));
  const spentText = Math.floor(spent / 60) + " min " + (spent % 60) + " sec";

  let score = 0;
  let rows = "";
  const total = Object.keys(answers).length;

  for (const id in answers) {
    const key = answers[id];
    let userAnswer = "";
    let isCorrect = false;

    if (key.type === "text") {
      // Ignore capital letters and extra spaces
      userAnswer = form.querySelector('input[name="' + id + '"]').value.trim();
      isCorrect = key.correct.includes(userAnswer.toLowerCase());
    } else if (key.type === "radio") {
      const picked = form.querySelector('input[name="' + id + '"]:checked');
      if (picked) {
        userAnswer = picked.parentElement.textContent.trim();
        isCorrect = picked.value === key.correct;
      }
    } else {
      // Checkbox: must pick every correct choice and no wrong ones
      const picked = [...form.querySelectorAll('input[name="' + id + '"]:checked')].map(b => b.value);
      userAnswer = picked.join(", ");
      isCorrect = picked.length === key.correct.length &&
                  key.correct.every(v => picked.includes(v));
    }

    if (isCorrect) score++;

    // Feedback under each question
    const box = document.getElementById(id);
    box.classList.add(isCorrect ? "correct" : "incorrect");
    box.querySelector(".feedback").textContent =
      (isCorrect ? "Correct (1/1)" : "Incorrect (0/1). Correct answer: " + key.show);

    // Row for the results table
    rows += "<tr class='" + (isCorrect ? "correct" : "incorrect") + "'>" +
            "<td>" + id.slice(1) + "</td>" +
            "<td>" + (userAnswer || "No answer") + "</td>" +
            "<td>" + key.show + "</td>" +
            "<td>" + (isCorrect ? "Correct" : "Incorrect") + "</td>" +
            "<td>" + (isCorrect ? 1 : 0) + "/1</td></tr>";
  }

  const percent = Math.round((score / total) * 100);
  const passed = percent >= passPercent;

  // Summary at the top of the page
  results.innerHTML =
    "<h2 class='" + (passed ? "pass" : "fail") + "'>" + (passed ? "PASS" : "FAIL") + "</h2>" +
    "<p><strong>Total score:</strong> " + score + " / " + total + " (" + percent + "%)</p>" +
    "<p><strong>Time spent:</strong> " + spentText + "</p>" +
    "<div class='table-wrap'><table class='results-table'>" +
    "<thead><tr><th>#</th><th>Your answer</th><th>Correct answer</th><th>Result</th><th>Score</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table></div>";
  results.hidden = false;

  // Lock answers until the user clicks Retake
  form.querySelectorAll("input").forEach(i => i.disabled = true);
  submitBtn.disabled = true;
  results.scrollIntoView({ behavior: "smooth" });
}

// ----- Events -----
// Submit: keep page from reloading, then grade
form.addEventListener("submit", function (event) {
  event.preventDefault();
  gradeQuiz();
});

// Retake: the form clears inputs itself, this clears results and timer
form.addEventListener("reset", function () {
  form.querySelectorAll("input").forEach(i => i.disabled = false);
  submitBtn.disabled = false;
  form.querySelectorAll(".question").forEach(q => {
    q.classList.remove("correct", "incorrect");
    q.querySelector(".feedback").textContent = "";
  });
  results.innerHTML = "";
  results.hidden = true;
  finished = false;
  resetTimer();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Start the timer when the page opens
resetTimer();

}
