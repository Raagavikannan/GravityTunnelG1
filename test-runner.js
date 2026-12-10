const output = document.createElement("pre");
document.body.append(output);
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const click = selector => document.querySelector(selector).click();
const key = code => window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true }));
const check = (condition, name) => {
  if (!condition) throw new Error(name);
  output.textContent += `\nPASS ${name}`;
};

async function run() {
  check(!document.querySelector("#menu-panel").hidden, "main menu opens");
  click("#instructions-button");
  check(!document.querySelector("#instructions-panel").hidden, "instructions open");
  click("#instructions-back");
  click("#levels-button");
  check(!document.querySelector("#levels-panel").hidden, "level selection opens");
  click('[data-level="2"]');
  check(!document.querySelector("#hud").hidden && document.querySelector("#timer-value").textContent === "70s", "challenge starts with timer and HUD");
  key("Space");
  check(document.querySelector("#gravity-value").textContent.startsWith("OUTER"), "gravity switches lanes");
  key("Escape");
  check(document.querySelector("#result-title").textContent === "PAUSED", "escape pauses");
  const pausedTime = document.querySelector("#timer-value").textContent;
  await wait(1200);
  check(document.querySelector("#timer-value").textContent === pausedTime, "timer freezes while paused");
  key("Escape");
  check(document.querySelector("#player-status").textContent === "RUNNING", "escape resumes");
  key("KeyR");
  check(document.querySelector("#timer-value").textContent === "70s" && document.querySelector("#gravity-value").textContent.startsWith("INNER"), "restart resets level and gravity");
  key("Space");
  await wait(1200);
  check(!document.querySelector("#timer-value").textContent.startsWith("70"), `challenge timer counts down (${document.querySelector("#timer-value").textContent}; ${document.querySelector("#player-status").textContent})`);
  key("KeyR");

  click("#brand-home");
  click("#play-button");
  for (const distance of [0.44, 1.34, 2.30, 3.19, 4.15, 5.10]) {
    setTimeout(() => key("Space"), distance / 0.78 * 1000);
  }
  await wait(8500);
  check(document.querySelector("#result-title").textContent === "SECTOR CLEAR", "training can be completed by dodging blockers");
  check(Number(document.querySelector("#result-score").textContent) >= 600, "training score increases for cleared blockers");
  click("#result-actions .button-primary");
  check(document.querySelector("#level-value").textContent.includes("FLUX RUN"), "training completion advances to challenge");
  await wait(1000);
  check(document.querySelector("#result-title").textContent === "TUNNEL BREACH", "blocker collision triggers game over");
  output.textContent += "\nALL CHECKS PASSED";
}

run().catch(error => { output.textContent += `\nFAIL ${error.message}`; });
