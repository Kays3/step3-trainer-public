window.physiologyLessons = [
  {
    id: "coronary",
    title: "Coronary thrombosis",
    system: "Cardiovascular",
    subtitle: "Follow a coronary artery across the surface of the heart.",
    focusLabel: "Myocardial perfusion",
    controlLabel: "Coronary obstruction",
    lowLabel: "Open artery",
    highLabel: "Severe obstruction",
    structures: [
      { name: "Coronary artery", color: "#d97865" },
      { name: "Thrombus", color: "#913c55" },
      { name: "Downstream myocardium", color: "#b9696c" }
    ],
    observations: [
      "Blood passes through the open lumen to supply the downstream heart muscle.",
      "The thrombus occupies part of the lumen. Follow the blood that still passes its edge.",
      "Little blood passes the obstruction. The downstream muscle can become ischemic even with normal arterial oxygen saturation."
    ],
    question: "A patient with an inferior STEMI has an oxygen saturation of 98%. PCI reopens the culprit artery. If the downstream microcirculation is intact, which change is most immediate?",
    choices: [
      { label: "Arterial oxygen saturation rises", feedback: "Pulse oximetry measures systemic arterial saturation. It can already be normal while a region of heart muscle lacks blood.", correct: false },
      { label: "Oxygen delivery to the affected myocardium rises", feedback: "Restoring coronary flow carries oxygenated blood to the threatened muscle, even if the pulse oximeter reading stays the same.", correct: true },
      { label: "Serum troponin returns to baseline", feedback: "Injured cells can continue to release troponin after reperfusion. Its concentration takes time to fall.", correct: false }
    ],
    reviewPrompt: "How can a patient with a normal SpO₂ still have myocardial ischemia?",
    reviewAnswer: "An obstructed coronary artery limits blood flow to one region of heart muscle. The blood reaching the finger can still be fully oxygenated.",
    decision: {
      question: "A 54-year-old arrives at a rural ED after 70 minutes of crushing chest pain. The ECG shows an anterior STEMI. PCI is projected 3 hours after first medical contact. Aspirin has been given and the team finds no contraindication to fibrinolysis. Which reperfusion plan is best?",
      choices: [
        { label: "Transfer for primary PCI without local reperfusion", feedback: "The projected delay exceeds 120 minutes from first medical contact. This early presenter is eligible for fibrinolysis while transfer is arranged.", correct: false },
        { label: "Give fibrinolysis now and arrange immediate transfer to a PCI center", feedback: "Symptoms began within 12 hours, expected time to PCI exceeds 120 minutes, and bleeding risk has been assessed. Start reperfusion locally and transfer for invasive care.", correct: true },
        { label: "Wait for a rising troponin before choosing reperfusion", feedback: "Ongoing ischemic symptoms and the diagnostic ECG establish the need for immediate reperfusion.", correct: false }
      ],
      reviewPrompt: "STEMI began 70 minutes ago. Time from first medical contact to PCI will be 3 hours. The patient is eligible for fibrinolysis. What is the reperfusion plan?",
      reviewAnswer: "Give fibrinolysis promptly and arrange immediate transfer to a PCI center. The transfer threshold for primary PCI is 120 minutes from first medical contact to device activation."
    },
    takeaway: "With ongoing ischemic pain and a diagnostic STEMI ECG, activate the cath lab for primary PCI when it is promptly available. Waiting for troponin delays reperfusion.",
    ccsTitles: ["Chest pain, ED — inferior STEMI"],
    sources: [
      { title: "ACC/AHA · Acute coronary syndromes guideline", url: "https://professional.heart.org/en/science-news/2025-guideline-for-the-management-of-patients-with-acute-coronary-syndromes" }
    ]
  },
  {
    id: "embolism",
    title: "Pulmonary embolism",
    system: "Pulmonary circulation",
    subtitle: "Trace blood from the pulmonary trunk into two branches.",
    focusLabel: "Regional lung perfusion",
    controlLabel: "Branch obstruction",
    lowLabel: "Open branch",
    highLabel: "Severe obstruction",
    structures: [
      { name: "Pulmonary trunk", color: "#5799ad" },
      { name: "Embolus", color: "#913c55" },
      { name: "Distal branch", color: "#5799ad" }
    ],
    observations: [
      "Blood reaches both branches. Each supplies a different region of lung.",
      "The embolus narrows one branch. Compare the flow beyond it with the flow in the open branch.",
      "The affected branch carries little blood. If its alveoli still receive air, some of each breath is wasted."
    ],
    question: "A clot cuts blood flow to one lung segment. Air still reaches its alveoli. What happens to the ventilation–perfusion ratio (V/Q) in that segment?",
    choices: [
      { label: "It rises as perfusion falls", feedback: "Air still enters the segment while less blood arrives to exchange gas. The segment moves toward alveolar dead space.", correct: true },
      { label: "It falls toward a shunt", feedback: "A shunt occurs when blood reaches alveoli that receive no ventilation. The embolus limits the blood supply to ventilated alveoli.", correct: false },
      { label: "It stays constant because the other branch is open", feedback: "An open neighboring branch can carry blood, but the ratio here depends on flow to the affected segment.", correct: false }
    ],
    reviewPrompt: "Air still enters a lung segment, but an embolus reduces its perfusion. What happens to local V/Q?",
    reviewAnswer: "The ratio rises. Ventilation exceeds the available perfusion, so some ventilation is wasted.",
    decision: {
      question: "A 48-year-old man has bilateral segmental emboli on CT after three weeks in a leg cast. BP is 124/76, SpO₂ is 96% on room air, and lactate, troponin and right ventricular function are normal. He has no active bleeding or contraindication to anticoagulation. What treatment should start now?",
      choices: [
        { label: "Give systemic thrombolysis for the bilateral clot burden", feedback: "Bilateral emboli can occur with preserved circulation. Thrombolysis adds bleeding risk in this stable presentation.", correct: false },
        { label: "Insert an inferior vena cava filter as sole treatment", feedback: "A filter can intercept future emboli. This patient can receive anticoagulation for the current event.", correct: false },
        { label: "Start therapeutic anticoagulation", feedback: "The diagnosis is established and the patient is stable. Anticoagulation limits clot growth and reduces recurrent embolism.", correct: true }
      ],
      reviewPrompt: "A symptomatic patient has confirmed bilateral segmental PE, preserved blood pressure, normal right ventricular function and no bleeding contraindication. What initial treatment is indicated?",
      reviewAnswer: "Start therapeutic anticoagulation. Clots in both lungs alone do not justify systemic thrombolysis."
    },
    takeaway: "In the linked case, blood pressure and right ventricular function are preserved. Anticoagulation limits clot growth and recurrence. Reassess blood pressure, oxygen needs and right ventricular function for deterioration.",
    ccsTitles: ["Sudden dyspnea after a long flight, ED — pulmonary embolism"],
    sources: [
      { title: "Meignan et al. · Regional V/Q in acute embolism", url: "https://pubmed.ncbi.nlm.nih.gov/6715675/" },
      { title: "AHA/ACC · Acute pulmonary embolism guideline", url: "https://professional.heart.org/en/science-news/2026-guideline-for-the-evaluation-and-management-of-acute-pulmonary-embolism-in-adults/top-things-to-know" },
      { title: "NHLBI · How anticoagulants work", url: "https://www.nhlbi.nih.gov/health/venous-thromboembolism/treatment" }
    ]
  },
  {
    id: "airway",
    title: "Bronchospasm",
    system: "Respiratory",
    subtitle: "Look into a bronchus as the surrounding smooth muscle contracts.",
    focusLabel: "Airway caliber",
    controlLabel: "Bronchial muscle tone",
    lowLabel: "Relaxed",
    highLabel: "Tightly contracted",
    structures: [
      { name: "Bronchial wall", color: "#e5a378" },
      { name: "Smooth muscle", color: "#ae644f" },
      { name: "Lumen", color: "#b0e1df" }
    ],
    observations: [
      "Relaxed muscle leaves a wide opening for airflow.",
      "The muscle contracts around the bronchus. Air encounters greater resistance as the lumen narrows.",
      "The remaining lumen is small. More pressure is needed to move the same amount of air."
    ],
    question: "A patient receives IM epinephrine for anaphylaxis after eating shrimp. Wheeze persists. Which effect would you expect from adding inhaled albuterol?",
    choices: [
      { label: "Systemic vasoconstriction raises blood pressure", feedback: "Epinephrine acts on alpha receptors to support blood pressure. Inhaled albuterol targets beta-2 receptors in the lower airways.", correct: false },
      { label: "Mucosal vasoconstriction reduces laryngeal edema", feedback: "Vasoconstriction is an alpha-adrenergic effect of epinephrine. Albuterol acts on the muscle around the bronchi.", correct: false },
      { label: "Bronchial smooth muscle relaxes and airway resistance falls", feedback: "Beta-2 stimulation opens the bronchial lumen. Wheezing may improve even while hypotension or upper-airway swelling persists.", correct: true }
    ],
    reviewPrompt: "In anaphylaxis, what can inhaled albuterol improve after IM epinephrine, and what still needs reassessment?",
    reviewAnswer: "Albuterol relaxes bronchial smooth muscle and improves lower-airway flow. Reassess upper-airway swelling, oxygenation and circulation because systemic anaphylaxis can persist.",
    decision: {
      question: "A 29-year-old with asthma receives oxygen, repeated albuterol plus ipratropium, and systemic corticosteroids in the ED. Twenty minutes later she is drowsy, takes shallow breaths, and has almost no audible air entry. Her wheeze is quieter. What should the team do immediately?",
      choices: [
        { label: "Call critical care and the airway team for urgent ventilatory support", feedback: "Drowsiness, shallow breathing and minimal air entry indicate impending respiratory failure. Continue acute treatment while preparing to assist ventilation.", correct: true },
        { label: "Space out bronchodilators because the wheeze is resolving", feedback: "Severely reduced airflow may produce very little wheeze. Her mental status and air entry have worsened.", correct: false },
        { label: "Wait for a peak-flow measurement before escalating care", feedback: "Drowsiness makes forced expiration unreliable. The examination already warrants airway and critical care support.", correct: false }
      ],
      reviewPrompt: "During treatment for acute asthma, wheeze fades as the patient becomes drowsy and air entry declines. What does this mean, and what is the next step?",
      reviewAnswer: "Very little air is moving. Suspect impending respiratory failure and summon critical care and airway support immediately while continuing treatment."
    },
    takeaway: "Wheeze plus hypotension after allergen exposure calls for immediate intramuscular epinephrine. An inhaled bronchodilator can help persistent bronchospasm after epinephrine. Reassess breathing and circulation.",
    ccsTitles: ["Lip swelling and wheeze after shrimp, ED — anaphylaxis"],
    sources: [
      { title: "NHLBI · Airway narrowing", url: "https://www.nhlbi.nih.gov/health/asthma/attacks" },
      { title: "Resuscitation Council UK · Emergency treatment of anaphylaxis", url: "https://www.resus.org.uk/library/additional-guidance/guidance-anaphylaxis/emergency-treatment-anaphylactic-reactions" },
      { title: "GINA · Acute asthma management (Box 9-6)", url: "https://ginasthma.org/wp-content/uploads/2026/05/GINA-2026-Strategy-Report-WMS.pdf" }
    ]
  }
];
const insulinBlueprint = { title: "USMLE · Endocrine pancreas, diabetes and acute complications (p. 32)", url: "https://www.usmle.org/sites/default/files/2022-01/USMLE_Content_Outline_0.pdf#page=32" };
const insulinExamTasks = { title: "USMLE · Step 3 physician tasks and clinical settings", url: "https://www.usmle.org/exam-resources/step-3-materials/step-3-exam-content" };
window.physiologyLessons.push(
  {
    id: "insulin-dka", title: "Insulin in DKA", system: "Endocrine · Emergency", topic: "emerg",
    focusLabel: "Potassium shift into muscle", subtitle: "Original Step 3 practice · Stabilize a patient and monitor the response to insulin.",
    controlLabel: "Insulin action", lowLabel: "Low action", highLabel: "High action",
    structures: [{name:"Extracellular fluid",color:"#94bfcc"},{name:"Muscle cell",color:"#c28472"},{name:"Potassium",color:"#7661aa"}],
    observations: [
      "With little insulin action, less potassium moves into muscle. Serum potassium can look normal or high despite urinary potassium losses.",
      "Insulin stimulates sodium–potassium pumps. Follow potassium from extracellular fluid into the muscle cell.",
      "More potassium enters cells. Serum potassium can fall rapidly during DKA treatment while the total-body deficit persists."
    ],
    decision: {
      question: "An adult with type 1 diabetes has vomiting, glucose 510 mg/dL, venous pH 7.15 and β-hydroxybutyrate 6.2 mmol/L. Isotonic fluid is running. Serum potassium is 3.2 mmol/L, kidney function is preserved and urine output is adequate. What should happen next?",
      choices: [
        {label:"Begin IV insulin now and recheck potassium when glucose reaches 250 mg/dL",feedback:"Insulin can worsen this already low serum potassium. Delaying the potassium check risks an arrhythmia.",correct:false},
        {label:"Replace potassium with monitoring and delay insulin until repeat potassium exceeds 3.5 mmol/L",feedback:"At 3.2 mmol/L, replace potassium first while continuing fluids. Check the response and start insulin when potassium is above 3.5 mmol/L.",correct:true},
        {label:"Give IV bicarbonate first to normalize pH",feedback:"At pH 7.15, routine bicarbonate is unnecessary and can aggravate hypokalemia.",correct:false}
      ],
      reviewPrompt:"Adult DKA, fluids started, K⁺ 3.2 mmol/L with adequate urine output. Which treatment comes before insulin?",
      reviewAnswer:"Replace potassium, monitor and recheck it. With this low starting value, wait until potassium exceeds 3.5 mmol/L before starting insulin."
    },
    question:"Later, potassium is 4.1 mmol/L and IV insulin has lowered glucose to 218 mg/dL. β-hydroxybutyrate is still 3.4 mmol/L and pH is 7.24. Why add dextrose and continue an adjusted insulin infusion?",
    choices:[
      {label:"Insulin must continue suppressing ketone production while dextrose prevents hypoglycemia",feedback:"Glucose can improve before ketoacidosis resolves. Add dextrose below 250 mg/dL and reduce the infusion per protocol while following ketones, acid–base status and potassium.",correct:true},
      {label:"Dextrose replaces urinary potassium losses",feedback:"Dextrose supplies glucose. Potassium replacement and monitoring are separate decisions.",correct:false},
      {label:"A glucose below 250 mg/dL establishes resolution, so insulin is optional",feedback:"Persistent ketonemia and acidemia show ongoing DKA despite the improved glucose.",correct:false}
    ],
    reviewPrompt:"In treated DKA, glucose is 218 mg/dL but ketones and acidosis persist. How should fluids and insulin change?",
    reviewAnswer:"Add dextrose and continue insulin at an adjusted rate. Reassess blood ketones, venous pH or bicarbonate, glucose and potassium.",
    takeaway:"Early in DKA, potassium can determine when insulin is safe. Later, blood ketones and acid–base recovery determine when IV treatment can end.",
    ccsTitles:["Vomiting, deep breathing, ED — DKA"],
    sources:[insulinBlueprint,insulinExamTasks,{title:"ADA/EASD and partner societies · Adult hyperglycemic crises consensus",url:"https://link.springer.com/article/10.1007/s00125-024-06183-8"}]
  },
  {
    id:"insulin-basal", title:"Basal insulin while fasting", system:"Endocrine · Inpatient", topic:"acm",
    focusLabel:"Hepatic ketone release", subtitle:"Original Step 3 practice · Adapt an inpatient regimen when an adult with type 1 diabetes stops eating.",
    controlLabel:"Basal insulin action", lowLabel:"Little basal coverage", highLabel:"Greater basal coverage",
    structures:[{name:"Liver cell",color:"#ba8270"},{name:"Circulation",color:"#94bfcc"},{name:"Ketone bodies",color:"#bc792a"}],
    observations:[
      "With little basal insulin, adipose lipolysis supplies fatty acids to the liver. More ketone bodies leave the hepatocyte.",
      "Increasing basal insulin suppresses lipolysis and reduces the fatty acids available for hepatic ketone production.",
      "With effective basal coverage, ketone output is suppressed even between meals. The particle count illustrates direction of change."
    ],
    decision:{
      question:"A stable adult with type 1 diabetes uses glargine nightly and lispro with meals. She will fast for a procedure tomorrow. Glucose is 128 mg/dL, with no ketosis. Which inpatient plan best covers the fasting period?",
      choices:[
        {label:"Hold basal and meal insulin and give correction insulin only if glucose rises",feedback:"In type 1 diabetes, removing basal coverage permits ketogenesis even while fasting.",correct:false},
        {label:"Continue usual fixed mealtime lispro despite skipped meals",feedback:"Scheduled nutritional insulin without carbohydrate intake increases hypoglycemia risk.",correct:false},
        {label:"Continue individualized basal insulin, hold meal doses while fasting, monitor glucose and use correction as needed",feedback:"Type 1 diabetes requires basal insulin even when NPO. Adjust basal dosing for perioperative needs and hypoglycemia risk, and monitor during fasting.",correct:true}
      ],
      reviewPrompt:"Which components of a basal–bolus regimen does a patient with type 1 diabetes need when fasting for a procedure?",
      reviewAnswer:"Continue individualized basal insulin, withhold scheduled nutritional doses during fasting, monitor glucose and give correction insulin when indicated."
    },
    question:"Several hours after all insulin is accidentally withheld during fasting, β-hydroxybutyrate rises. Which process best explains the ketones?",
    choices:[
      {label:"Reduced insulin permits adipose lipolysis and hepatic conversion of fatty acids to ketones",feedback:"Basal insulin restrains fat breakdown. Loss of that signal increases hepatic fatty acid supply and ketogenesis.",correct:true},
      {label:"Insulin withdrawal blocks renal ketone clearance as the primary event",feedback:"Renal clearance can affect ketone levels, but abrupt insulin deficiency increases hepatic ketone production.",correct:false},
      {label:"Falling glucagon suppresses fatty acid release from adipose tissue",feedback:"The low insulin-to-glucagon state favors lipolysis and ketogenesis. Suppressing fatty acid release would reduce substrate delivery to the liver.",correct:false}
    ],
    reviewPrompt:"Why can withholding all insulin during fasting trigger ketosis in type 1 diabetes?",
    reviewAnswer:"Loss of basal insulin permits lipolysis and hepatic ketogenesis. Fasting removes the meal bolus requirement but does not replace basal insulin.",
    takeaway:"Separate basal coverage, nutrition coverage and correction when writing fasting orders.",
    ccsTitles:[], sources:[insulinBlueprint,insulinExamTasks,{title:"ADA · Diabetes Care in the Hospital, 2026",url:"https://diabetesjournals.org/care/article/49/Supplement_1/S339/163925/16-Diabetes-Care-in-the-Hospital-Standards-of-Care"}]
  },
  {
    id:"insulin-meal", title:"Insulin and a missed meal", system:"Endocrine · Ambulatory", topic:"acm",
    focusLabel:"Glucose uptake into muscle", subtitle:"Original Step 3 practice · Treat hypoglycemia and identify the change that could prevent recurrence.",
    controlLabel:"Mealtime insulin action", lowLabel:"Low action", highLabel:"High action",
    structures:[{name:"Extracellular fluid",color:"#94bfcc"},{name:"Muscle cell",color:"#c28472"},{name:"Glucose",color:"#357e70"}],
    observations:[
      "At low insulin action, baseline glucose uptake continues. Fewer glucose particles enter muscle through insulin-responsive transport.",
      "Insulin recruits GLUT4 to the muscle-cell surface. Follow glucose into the cell.",
      "Uptake is greater. If a meal is missed after rapid-acting insulin, incoming carbohydrate may not match the insulin effect and glucose can fall."
    ],
    decision:{
      question:"An adult using injected basal–bolus insulin takes lispro before lunch but the meal is delayed. He becomes shaky and sweaty. Fingerstick glucose is 52 mg/dL. He is awake, oriented and swallowing safely. What is the best immediate action?",
      choices:[
        {label:"Give 15 g of fast-acting oral glucose and recheck in 15 minutes",feedback:"Treat immediately. Repeat fast-acting glucose if still below 70 mg/dL. Once recovered, address the delayed meal and risk of another low while lispro remains active.",correct:true},
        {label:"Wait for lunch and recheck in one hour",feedback:"Symptomatic hypoglycemia needs prompt treatment and an early repeat measurement.",correct:false},
        {label:"Give a correction dose of lispro",feedback:"More rapid-acting insulin would increase the mismatch and worsen hypoglycemia.",correct:false}
      ],
      reviewPrompt:"An alert adult can swallow and has glucose 52 mg/dL after a missed meal and lispro. What treatment and reassessment?",
      reviewAnswer:"Give 15 g of fast-acting glucose, recheck in 15 minutes and repeat if still low. If consciousness or swallowing is impaired, use parenteral rescue."
    },
    question:"The patient’s glucose log shows lows only after lispro when lunch is delayed. Overnight and fasting readings are stable. Which change most directly addresses the recurring mechanism?",
    choices:[
      {label:"Increase bedtime basal insulin",feedback:"Additional basal insulin can cause overnight lows. The documented episodes follow rapid-acting insulin and a delayed meal.",correct:false},
      {label:"Coordinate the rapid-acting dose with meal availability and carbohydrate intake",feedback:"Insulin-stimulated muscle uptake continues when the meal is delayed. Review meal-dose timing, carbohydrate matching and rescue supplies.",correct:true},
      {label:"Treat each episode with a high-fat snack as the initial rescue",feedback:"Fat slows absorption. Fast-acting glucose treats the immediate low, and matching the meal dose to intake addresses recurrence.",correct:false}
    ],
    reviewPrompt:"Fasting glucose is stable, but recurrent lows follow lispro when meals are delayed. Which part of the regimen needs review?",
    reviewAnswer:"Review mealtime insulin timing and carbohydrate matching. If a person with severe hypoglycemia cannot swallow, a bystander can administer glucagon and call emergency services; IV dextrose is appropriate when IV access is available.",
    takeaway:"Swallowing safety guides rescue. The relation between a low, a meal and a specific insulin dose guides prevention.",
    ccsTitles:[],sources:[insulinBlueprint,insulinExamTasks,{title:"ADA · Glycemic Goals, Hypoglycemia, and Hyperglycemic Crises, 2026",url:"https://diabetesjournals.org/care/article/49/Supplement_1/S132/163927/6-Glycemic-Goals-Hypoglycemia-and-Hyperglycemic"}]
  }
);
