/* Clinical reasoning and model controls. */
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
    renderQuestion();
    refresh();
  }
  function switchStage(next, focus) {
    stage = next;
    draft = null;
    retry = false;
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
