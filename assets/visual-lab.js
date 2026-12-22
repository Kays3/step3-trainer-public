// Single-lead teaching trace, time in milliseconds. Each segment starts at a
// clinical decision, so elapsed display time never advances the case itself.
function qtSignal(segment, ms) {
  const {phase,rate,qt}=segment;
  const burst=phase==="runs";
  if(phase==="sustained" || (burst && ms>=0 && ms<2400)){
    // Vary activation axis over successive wide complexes, including inversion.
    const angle=ms*Math.PI/1280+.4;
    const cycle=ms*2*Math.PI/260+.22*Math.sin(ms/245);
    return Math.sin(angle)*(.96*Math.sin(cycle)+.21*Math.sin(2*cycle+.34))
      +.17*Math.cos(angle)*Math.cos(cycle);
  }
  const paced=phase==="paced";
  const rr=60000/rate;
  const offset=burst?(ms<0?-540:2690):225;
  const t=((ms-offset)%rr+rr)%rr;
  const bell=(center,width)=>Math.exp(-.5*((t-center)/width)**2);
  if(paced)return .8*bell(rr-18,3)-.16*bell(13,7)+.95*bell(53,20)-.48*bell(108,23)-.29*bell(305,47);
  // Q onset at t=0, T returns to baseline at the displayed QT.
  const tc=qt-112;
  const recovery=Math.abs(t-tc)<112 ? .17*(1+Math.cos(Math.PI*(t-tc)/112)) : 0;
  return .14*bell(rr-143,27)-.14*bell(14,6)+1.09*bell(37,9)-.31*bell(64,9)+recovery;
}

function createQtMonitor(el,motion){
  const screen=el("ecg"),ctx=screen.getContext("2d");
  const pause=el("freeze"),caption=el("measure"),status=el("ecg-state");
  let current=null,previous=null,elapsed=0,last=0,frame=0,active=false;
  let frozen=motion.matches,span=6000,marks=[];
  function draw(){
    if(!current)return;
    const width=screen.clientWidth,height=screen.clientHeight;
    if(!width||!height)return;
    const scale=Math.min(2,window.devicePixelRatio||1);
    const w=Math.round(width*scale),h=Math.round(height*scale);
    if(screen.width!==w||screen.height!==h){screen.width=w;screen.height=h;}
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.fillStyle="#08262d";ctx.fillRect(0,0,width,height);
    const left=elapsed-span, x=t=>(t-left)*width/span;
    const base=height*.54,amp=height*.32;
    for(const [step,color] of [[40,"#13383d"],[200,"#215056"]]){
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=.75;
      for(let t=Math.ceil(left/step)*step;t<=elapsed;t+=step){
        ctx.moveTo(x(t),0);ctx.lineTo(x(t),height);
      }
      for(let y=base%((step/200)*amp*.5);y<height;y+=(step/200)*amp*.5){
        ctx.moveTo(0,y);ctx.lineTo(width,y);
      }
      ctx.stroke();
    }
    function plot(seg,start,end,offset){
      if(!seg||end<=start)return;
      ctx.beginPath();ctx.strokeStyle=seg.phase==="sustained"?"#ff9681":"#77f2c7";
      ctx.lineWidth=1.85;ctx.lineJoin="round";
      for(let t=start;t<=end;t+=2)ctx.lineTo(x(t),base-amp*qtSignal(seg,t+offset));
      ctx.stroke();
    }
    if(left<0&&previous){
      plot(previous,left,0,previous.end);
      ctx.fillStyle="#ffd18a";ctx.fillRect(x(0),0,1.5,height);
      ctx.font="bold 11px system-ui";ctx.fillText("Order",x(0)+4,15);
    }
    plot(current,previous?Math.max(left,0):left,elapsed,0);
    ctx.fillStyle="#c1e5df";ctx.font="11px system-ui";
    ctx.fillText((span/1000)+" s   /   200 ms per large box",10,height-8);
    if(marks.length===2){
      ctx.fillStyle="#ffdf7825";ctx.fillRect(marks[0]*width,0,(marks[1]-marks[0])*width,height);
    }
    ctx.fillStyle="#ffe16c";
    for(const u of marks)ctx.fillRect(u*width-1,0,2,height);
  }
  function tick(now){
    frame=0;
    if(!last)last=now;
    if(now-last>=30){
      elapsed+=now-last;last=now;
      draw();
    }
    schedule();
  }
  function schedule(){
    const live=active&&!frozen&&!document.hidden;
    if(live&&!frame)frame=requestAnimationFrame(tick);
    if(!live){cancelAnimationFrame(frame);frame=0;last=0;}
  }
  function controls(){
    pause.textContent=frozen?"Resume ECG":"Freeze ECG";
    status.textContent=frozen?"FROZEN":"LIVE";
    caption.textContent=marks.length===2?Math.round(Math.abs(marks[1]-marks[0])*span)+" ms between markers":
      marks.length?"Select the second point.":"Tap two points to measure an interval.";
    draw();schedule();
  }
  pause.onclick=()=>{frozen=!frozen;marks=[];controls();};
  screen.onclick=e=>{
    frozen=true;
    if(marks.length===2)marks=[];
    const box=screen.getBoundingClientRect();
    marks.push((e.clientX-box.left)/box.width);controls();
  };
  el("ecg-scale").onchange=e=>{span=Number(e.target.value);marks=[];controls();};
  function reset(){
    previous=null;elapsed=current.phase==="runs"?(frozen?2800:0):span;last=0;marks=[];controls();
  }
  el("ecg-replay").onclick=reset;
  motion.addEventListener("change",()=>{frozen=motion.matches;marks=[];controls();});
  document.addEventListener("visibilitychange",schedule);
  new ResizeObserver(draw).observe(screen);
  return {
    enable(on){active=on;last=0;schedule();},
    update(next,restart){
      const old=current;current=next;
      if(!old||restart){reset();return;}
      if(old.phase===next.phase&&old.qt===next.qt&&old.rate===next.rate){draw();return;}
      // Retain a short before/after view, with a clear break at the order.
      previous={...old,end:elapsed};
      elapsed=frozen?(next.phase==="runs"?2800:Math.round(span*.60)):0;
      last=0;marks=[];controls();
    }
  };
}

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
    if(item.qt && item.id!=="qt")continue;
    const button = make("button", "");
    button.type = "button";
    button.append(make("span", item.qt?"Cardiac simulation":item.system), make("strong", item.qt?"Long QT & torsades":item.title));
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
  el("jump-question").onclick = () => { const target=el(treating?"qt-start":"question");target.focus();target.scrollIntoView({block:"center"}); };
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
  let simulation=window.qtCase.start(), treating=false;
  const qtLessons=lessons.filter(l=>l.qt);
  const qtTabs=[["case","Treat the patient"],...qtLessons.map(l=>[l.id,l.title])];
  for(const [id,label] of qtTabs){
    const b=make("button",label);
    b.type="button";b.dataset.branch=id;
    b.onclick=()=>selectLesson(qtLessons.find(l=>l.id===id)||qtLessons[0],id==="case");
    el("qt-branches").append(b);
  }
  const monitor=createQtMonitor(el,motion);
  function renderCase(restart=false){
    const s=simulation, {rate,qt,model,rhythm}=window.qtCase.read(s);
    const dangerous=s.phase==="sustained", done=s.phase==="recovered";
    el("qt-history").textContent=s.refractory?
      "Acquired long QT with recurrent pause-triggered runs despite IV magnesium, corrected potassium and withdrawal of QT drugs. Cardiology is present.":
      "Adult on methadone after a dose increase. Vomiting, syncope and sinus pauses. Telemetry, IV access and defibrillator pads are in place.";
    el("qt-summary").textContent=rhythm;
    el("qt-summary").classList.toggle("qt-danger",dangerous);
    el("qt-labs").textContent="K⁺ "+(s.k?"4.3":"2.9")+" mmol/L · Mg²⁺ "+(s.mag?"repleted":"1.4 mg/dL")+" · "+(done?"Drug cleared":s.held?"QT drugs held":s.extra?"Methadone + ondansetron":"Methadone active");
    monitor.update({phase:s.phase,rate,qt},restart);
    el("qt-values").textContent=qt?rate+" bpm · QT "+qt+" ms · QTcF "+Math.round(qt/Math.cbrt(60/rate))+" ms"+(s.phase==="runs"?" (sinus beat)":""):
      dangerous?"Ongoing VT · QT cannot be measured":rate+" bpm · paced rhythm";
    el("qt-outcome").replaceChildren(make("strong",rhythm),make("div",
      s.log.at(-1)?.note||"Choose your first order. Advance only when ready to reassess."));
    el("qt-outcome").classList.toggle("qt-danger",dangerous);
    el("qt-log").replaceChildren(...s.log.map(row=>make("li",row.label+" — "+row.note)));
    el("qt-count").textContent="Decision history · "+s.log.length+" actions · "+s.shocks+" shocks";
    for(const b of el("qt-orders").children){
      const a=b.dataset.order;
      b.hidden=s.refractory&&a==="extra";
      b.disabled=done||({hold:s.held,mag:s.mag,k:s.k,pace:s.paced,extra:s.extra&&!s.held})[a]===true;
      b.classList.toggle("urgent",dangerous&&a==="shock");
    }
    el("qt-observe").textContent=done?"Case complete":"Advance & reassess";
    el("observation").textContent=done?"Repolarizing current recovers as the drug clears.":model==="stack"?"Reduced IKr and a slow rate leave less reserve.":"Drug block can persist after a dose is held. Magnesium and pacing do not directly unblock hERG.";
    el("level").value=rhythm;
    canvas.setAttribute("aria-label",rhythm+". "+el("observation").textContent);
    view.setQT(model);
  }
  el("qt-orders").onclick=e=>{
    const action=e.target.dataset.order;
    if(!action)return;
    simulation=window.qtCase.act(simulation,action);
    renderCase();
  };
  el("qt-restart").onclick=()=>{simulation=window.qtCase.start(el("qt-start").value==="refractory");renderCase(true);};
  el("qt-start").onchange=el("qt-restart").onclick;
  let qtKey;
  function showQT(key) {
    qtKey=key;
    const [name,rate,qt,effect,note]=window.qtExamples[key];
    const rr=60/rate, corrected=Math.round(qt/Math.cbrt(rr));
    const text=name+" · "+effect;
    el("level").value=name;
    el("observation").textContent=note;
    el("qt-summary").textContent=text;
    el("qt-values").textContent=rate+" bpm   ·   RR "+rr.toFixed(2)+" s   ·   QT "+qt+" ms   ·   QTcF "+corrected+" ms";
    canvas.setAttribute("aria-label","Ventricular membrane. "+text+". "+note);
    for(const b of el("qt-modes").children)b.setAttribute("aria-pressed",String(key===b.dataset.example));
    // Both beats use the same time scale. QT runs from Q onset through T end.
    const x=t=>42+t*.24;
    function wave(duration,cycle){
      let path="M0 70";
      for(const start of [0,cycle]){
        const p=t=>x(start+t);
        const end=p(duration),width=key==="ca"?38:44;
        path+=" H"+p(-130)+" q8 -13 16 0 H"+p(0)+" l3 5 5 -54 5 66 5 -17 H"+(end-width)
          +" c15 0 12 -23 "+width/2+" -23 S"+(end-12)+" 70 "+end+" 70";
      }
      return path+" H575";
    }
    const end=x(qt);
    el("qt-strip").innerHTML='<path d="'+wave(400,1000)+'" stroke="#899294" stroke-dasharray="4 4"/>'+
      '<path d="'+wave(qt,rr*1000)+'" stroke="#14635f" stroke-width="2.7"/>'+
      '<path d="M42 93v10 M42 98H'+end+' M'+end+' 93v10" stroke="#963d24" stroke-width="2"/>'+
      '<text x="'+((42+end)/2)+'" y="118" text-anchor="middle" fill="#963d24" stroke="none" font-size="15">QT '+qt+' ms</text>';
    view.setQT(key);
  }
  function configureQT(){
    el("qt-panel").hidden=!lesson.qt;
    el("qt-branches").hidden=!lesson.qt;
    for(const b of el("qt-branches").children)b.setAttribute("aria-pressed",String(b.dataset.branch===(treating?"case":lesson.id)));
    el("qt-strip").toggleAttribute("hidden",treating);
    el("monitor").hidden=!treating;
    monitor.enable(treating&&visible);
    el("qt-case").hidden=!treating;
    el("questions").hidden=el("qt-key").hidden=el("qt-modes").hidden=treating;
    el("qt-disclaimer").hidden=!treating;
    el("jump-question").textContent=treating?"Jump to orders ↓":"Jump to question ↓";
    el("standard-setting").hidden=!!lesson.qt;
    if(!lesson.qt)return;
    if(treating){renderCase();return;}
    el("qt-modes").replaceChildren(...lesson.qt.map(key=>{
      const b=make("button",window.qtExamples[key][0]);
      b.type="button";b.dataset.example=key;
      b.onclick=()=>{showQT(key);};
      return b;
    }));
    showQT(lesson.qt[0]);
  }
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
    if(!lesson.qt)describeSetting();
  };

  function selectLesson(item,simulate=item.id==="qt") {
    treating=simulate;
    lesson = item;
    stage = "decision";
    retry = false;
    draft = null;
    severity = lesson.qt ? 0 : 52;
    el("severity").value = severity;
    for (const [id, button] of modelButtons) button.setAttribute("aria-pressed", String(id === (lesson.qt?"qt":lesson.id)));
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
    configureQT();
    if(!lesson.qt)view.setModel(lesson.id);
    rotate(0, 0);
    if(!lesson.qt)describeSetting();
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
      el(treating?"qt-start":"question").focus({preventScroll:true});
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
      if (!initialized || requested) selectLesson(requested || lesson, (requested || lesson).id==="qt" && !questionStage);
      if (questionStage === "mechanism" || questionStage === "decision") switchStage(questionStage, false);
      initialized = true;
      updatePlaying();
      monitor.enable(treating);
      view.setVisible(!document.hidden);
      refresh();
    },
    close() { visible = false; monitor.enable(false); view.setVisible(false); },
    refresh
  };
};
