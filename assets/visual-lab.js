/* Clinical reasoning, model controls and the optional, learner-initiated tutor. */
window.createVisualLab = function createVisualLab(host) {
  "use strict";
  const el = suffix => document.getElementById("vl-" + suffix);
  const lessons = window.physiologyLessons;
  const canvas = el("canvas");
  const view = window.createPhysiologyView(canvas);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const modelButtons = new Map();
  const stageButtons = Array.from(document.querySelectorAll(".vl-stages button"));
  let lesson = lessons[0], stage = "decision", visible = false;
  let severity = 52, yaw = 0, pitch = 0, playing = !motion.matches, pointer = null;
  let draft = null, retry = false, lastRendered, initialized = false;
  let tutorRequest = null, tutorAvailable = false, capabilityChecked = false;
  const section = () => stage === "decision" ? lesson.decision : lesson;
  const key = () => lesson.id + "_" + stage;
  const answer = () => {
    const saved = host.readProgress()[key()]?.last;
    return Number.isInteger(saved) && section().choices[saved] ? saved : null;
  };
  const make = (tag, value) => {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  };

  for (const item of lessons) {
    const button = make("button", "");
    button.type = "button";
    button.append(make("span", item.system), make("strong", item.title));
    button.onclick = () => selectLesson(item);
    modelButtons.set(item.id, button);
    el("models").append(button);
  }
  function rotate(horizontal, vertical) {
    yaw = (horizontal % 360 + 360) % 360;
    pitch = Math.max(-65, Math.min(65, vertical));
    view.setOrientation(yaw, pitch);
  }
  function updatePlaying() {
    el("play").textContent = playing ? "Ⅱ  Pause motion" : "▶  Play motion";
    view.setPlaying(playing);
  }
  el("jump-question").onclick = () => { el("question").focus(); el("question").scrollIntoView({block:"start"}); };
  el("jump-model").onclick = () => { canvas.focus(); canvas.scrollIntoView({block:"center"}); };
  el("left").onclick = () => rotate(yaw - 18, pitch);
  el("right").onclick = () => rotate(yaw + 18, pitch);
  el("reset").onclick = () => rotate(0, 0);
  el("play").onclick = () => { playing = !playing; updatePlaying(); };
  motion.addEventListener("change", () => { playing = !motion.matches; updatePlaying(); });
  document.addEventListener("visibilitychange", () => view.setVisible(visible && !document.hidden));

  canvas.addEventListener("pointerdown", event => {
    if (pointer || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch };
    canvas.setPointerCapture(pointer.id);
  });
  canvas.addEventListener("pointermove", event => {
    if (pointer?.id !== event.pointerId) return;
    rotate(pointer.yaw + (event.clientX - pointer.x) * .48, pointer.pitch - (event.clientY - pointer.y) * .38);
  });
  canvas.addEventListener("lostpointercapture", () => { pointer = null; });
  canvas.addEventListener("keydown", event => {
    const moves = {ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 10], ArrowDown: [0, -10]};
    if (event.key === "Home") rotate(0, 0);
    else if (moves[event.key]) rotate(yaw + moves[event.key][0], pitch + moves[event.key][1]);
    else return;
    event.preventDefault();
  });
  function describeSetting() {
    const band = severity < 30 ? 0 : severity < 72 ? 1 : 2;
    const level = severity === 0 ? lesson.lowLabel : ["Low", "Moderate", "High"][band];
    el("level").value = level;
    el("severity").setAttribute("aria-valuetext", level + " · " + lesson.controlLabel);
    el("observation").textContent = lesson.observations[band];
    canvas.setAttribute("aria-label", lesson.focusLabel + ". " + lesson.observations[band]);
    view.setSeverity(severity / 100);
  }
  el("severity").oninput = () => {
    severity = Number(el("severity").value);
    describeSetting();
  };

  function clearTutor() {
    tutorRequest?.abort();
    tutorRequest = null;
    el("send").disabled = false;
    el("ask").value = "";
    el("tutor-answer").textContent = "";
    el("prompt-text").value = "";
    el("prompt-text").hidden = true;
  }
  function selectLesson(item) {
    lesson = item;
    stage = "decision";
    retry = false;
    draft = null;
    severity = 52;
    el("severity").value = severity;
    for (const [id, button] of modelButtons) button.setAttribute("aria-pressed", String(id === lesson.id));
    el("focus").textContent = lesson.focusLabel;
    el("subtitle").textContent = lesson.subtitle;
    el("control-label").textContent = lesson.controlLabel;
    el("low").textContent = lesson.lowLabel;
    el("high").textContent = lesson.highLabel;
    el("legend").replaceChildren(...lesson.structures.map(structure => {
      const li = document.createElement("li"), dot = document.createElement("i");
      dot.style.backgroundColor = structure.color;
      li.append(dot, structure.name);
      return li;
    }));
    el("sources").replaceChildren(...lesson.sources.map(source => {
      const li = document.createElement("li"), link = make("a", source.title);
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      li.append(link);
      return li;
    }));
    view.setModel(lesson.id);
    rotate(0, 0);
    describeSetting();
    clearTutor();
    renderQuestion();
    refresh();
  }
  function switchStage(next, focus) {
    stage = next;
    draft = null;
    retry = false;
    clearTutor();
    renderQuestion();
    if (focus) el("question").focus({preventScroll:true});
  }
  for (const button of stageButtons) button.onclick = () => switchStage(button.dataset.stageKey, false);
  function renderQuestion() {
    const item = section();
    const saved = answer();
    lastRendered = saved;
    const graded = saved !== null && !retry;
    const chosen = graded ? saved : draft;
    const right = item.choices.findIndex(choice => choice.correct);
    for (const button of stageButtons) button.setAttribute("aria-pressed", String(button.dataset.stageKey === stage));
    el("question").textContent = item.question;
    el("choices").replaceChildren(...item.choices.map((choice, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "vl-choice";
      button.setAttribute("aria-pressed", String(index === chosen));
      const letter = make("span", String.fromCharCode(65 + index));
      button.append(letter, make("span", choice.label));
      if (graded) {
        button.disabled = true;
        if (index === right) button.classList.add("vl-correct");
        if (index === chosen && index !== right) button.classList.add("vl-incorrect");
      } else button.onclick = () => {
        draft = index;
        for (const [position, element] of Array.from(el("choices").children).entries())
          element.setAttribute("aria-pressed", String(position === draft));
        el("check").disabled = false;
      };
      return button;
    }));
    el("check").hidden = graded;
    el("check").disabled = draft === null;
    el("feedback").replaceChildren();
    el("followup").hidden = !graded;
    if (graded) {
      const feedback = el("feedback"), correct = saved === right;
      feedback.append(make("strong", correct ? "Correct" : "Correct answer · " + String.fromCharCode(65 + right)),
        make("p", item.choices[saved].feedback));
      if (!correct) feedback.append(make("p", item.choices[right].feedback),
        make("small", "Missed concept added to Review and the error log."));
      el("next").textContent = stage === "decision" ? "Test the mechanism →" : "Practice the clinical decision →";
    }
    const showPearl = host.readProgress()[lesson.id + "_decision"] && host.readProgress()[lesson.id + "_mechanism"] && graded;
    el("pearl").hidden = !showPearl;
    el("pearl").textContent = showPearl ? lesson.takeaway : "";
    if (showPearl) el("next").textContent = "Next model →";
    updateSessionSummary();
  }
  function updateSessionSummary() {
    let attempted = 0, correct = 0;
    const progress = host.readProgress();
    for (const item of lessons) {
      for (const name of ["decision", "mechanism"]) {
        const saved = progress[item.id + "_" + name]?.first;
        const choice = (name === "decision" ? item.decision : item).choices[saved];
        if (choice) { attempted++; if (choice.correct) correct++; }
      }
    }
    el("score").textContent = attempted ? correct + "/" + attempted + " correct on first attempt · " + attempted + "/" + lessons.length * 2 + " completed" : lessons.length * 2 + " practice questions";
  }
  el("check").onclick = () => {
    if (draft === null || (answer() !== null && !retry)) return;
    host.recordPrediction(lesson, stage, draft);
    retry = false;
    draft = null;
    renderQuestion();
    el("next").focus({preventScroll:true});
  };
  el("retry").onclick = () => {
    retry = true;
    draft = null;
    clearTutor();
    renderQuestion();
    el("choices").firstElementChild.focus({preventScroll:true});
  };
  el("next").onclick = () => {
    if (!el("pearl").hidden) {
      selectLesson(lessons[(lessons.indexOf(lesson) + 1) % lessons.length]);
      el("question").focus({preventScroll:true});
    } else switchStage(stage === "decision" ? "mechanism" : "decision", true);
  };
  el("case-button").onclick = () => host.enterCase(lesson);
  function refresh() {
    if (lastRendered !== answer()) { retry = false; draft = null; renderQuestion(); }
    else updateSessionSummary();
    const {running, minutes} = host.caseInfo(lesson);
    el("case-button").hidden = !running && !lesson.ccsTitles.length;
    el("case-note").hidden = el("case-button").hidden;
    el("case-button").disabled = !running && !minutes;
    el("case-button").textContent = running ? "Resume active CCS case →" : "Start linked CCS case →";
    el("case-note").textContent = running ? "Your case clock is running." : minutes ? minutes + " min · orders, reassessment and disposition" : "This case is unavailable.";
  }

  async function checkTutor() {
    if (capabilityChecked) return;
    capabilityChecked = true;
    el("tutor-mode").textContent = "Copy a prompt for ChatGPT, or start the optional local tutor to ask here.";
    if (location.protocol !== "http:" || !["127.0.0.1","localhost"].includes(location.hostname)) return;
    try {
      const response = await fetch("/api/visual-tutor", {cache:"no-store"});
      if (!response.ok) return;
      tutorAvailable = (await response.json()).available === true;
      el("send").hidden = !tutorAvailable;
      el("tutor-mode").textContent = tutorAvailable
        ? "Ask GPT sends this vignette, model setting, selected answer and your question to OpenAI."
        : "Copy a prompt for ChatGPT, or enable OPENAI_API_KEY in the local launcher to ask here.";
    } catch { /* The offline prompt works on a static server as well. */ }
  }
  el("tutor").addEventListener("toggle", () => { if (el("tutor").open) checkTutor(); });
  function tutorContext() {
    const i = retry || answer() === null ? draft : answer();
    return {modelId:lesson.id, severity, stage, vignette:section().question,
      selection:section().choices[i]?.label || "",
      question:el("ask").value.trim() || "Ask me one Step 3 follow-up that tests which finding would change my next step. Let me answer before explaining."};
  }
  el("copy").onclick = async () => {
    const context = tutorContext();
    const prompt = ["Tutor me for USMLE Step 3 using this simulated case.", context.vignette,
      "Model: " + lesson.title + ". " + lesson.controlLabel + " is set to " + el("level").value.toLowerCase() + " on a qualitative scale.",
      context.selection ? "My choice: " + context.selection : "", context.question].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(prompt);
      el("tutor-answer").textContent = "Study prompt copied.";
    } catch {
      el("prompt-text").value = prompt;
      el("prompt-text").hidden = false;
      el("prompt-text").select();
      el("tutor-answer").textContent = "Select and copy the study prompt below.";
    }
  };
  el("send").onclick = async () => {
    if (!tutorAvailable || tutorRequest) return;
    const request = new AbortController();
    tutorRequest = request;
    el("send").disabled = true;
    el("tutor-answer").textContent = "Asking GPT…";
    try {
      const response = await fetch("/api/visual-tutor", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(tutorContext()),signal:request.signal});
      const result = await response.json();
      if (!response.ok || typeof result.answer !== "string") throw new Error(result.error || "The local tutor could not answer.");
      if (tutorRequest === request) el("tutor-answer").textContent = result.answer;
    } catch (error) {
      if (tutorRequest === request) el("tutor-answer").textContent = error.message + " You can also copy the study prompt.";
    } finally {
      if (tutorRequest === request) { tutorRequest = null; el("send").disabled = false; }
    }
  };

  return {
    open(id, questionStage) {
      visible = true;
      const requested = lessons.find(item => item.id === id);
      if (!initialized || requested) selectLesson(requested || lesson);
      if (questionStage === "mechanism" || questionStage === "decision") switchStage(questionStage, false);
      initialized = true;
      updatePlaying();
      view.setVisible(!document.hidden);
      refresh();
    },
    close() { visible = false; view.setVisible(false); },
    refresh
  };
};
