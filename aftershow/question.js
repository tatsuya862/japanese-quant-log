const choices = document.querySelector("#choices");
const buttons = choices.querySelectorAll("button");
const answer = document.querySelector("#answer");

document.querySelector("#hint").hidden = false;
choices.hidden = false;

for (const button of buttons) {
  button.addEventListener("click", () => {
    for (const option of buttons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    if (!answer.hidden) return;

    answer.hidden = false;
    answer.focus();
    window.gtag?.("event", "aftershow_answer_view", {
      question_id: "weekly-report",
    });
  });
}
