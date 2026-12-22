# Step 3 Trainer

![A microscope, notebook and fruit on a study desk overlooking the Okinawan reef](assets/reef-study.webp)

An independent study tool for people preparing for USMLE Step 3. Practice a clinical decision, inspect its consequences in a simulated case, and revisit missed concepts through spaced review.

Created and maintained by [Kaisar Dauyey](https://kays3.github.io/) ([Kays3](https://github.com/Kays3)). [Credits, project history and acknowledgements](https://kays3.github.io/step3-trainer-public/credits/) are also available offline under **About & credits**.

## How it started

Step 3 Trainer grew out of personal exam preparation and a simple question. How can a learner revisit a missed decision with the clinical context still in view? The [first public edition](https://github.com/Kays3/step3-trainer-public/commit/94a4ecc) appeared on 4 December 2026. Bookmarkable sections and local progress followed on 9 December. The [1.x releases](https://github.com/Kays3/step3-trainer-public/releases) added offline study, exam-day navigation and one-click practice.

## Acknowledgements

Thanks to the educators and researchers behind the CDC Field Epidemiology Manual, the Cochrane Handbook, AHRQ PSNet, the AMA Code of Medical Ethics and Canadian Paediatric Society guidance. The trainer links to these resources for further study. Their inclusion does not imply endorsement. OpenAI Codex assisted with development, drafting and tests.

## Version 2.1

[Pathology and island life](https://kays3.github.io/step3-trainer-public/gallery/) pairs three microscope images with three Hawaiian photographs. Select any gallery image to see its full frame, caption and source. The photographs are available offline. [Image credits and reuse terms](PHOTOS.md) apply separately from the MIT license.

## Version 2.0

[Clinical drills](https://kays3.github.io/step3-trainer-public/clinical-drills/) · [Exam practice](https://kays3.github.io/step3-trainer-public/exam-practice/) · [High yield](https://kays3.github.io/step3-trainer-public/high-yield/) · [Research abstracts](https://kays3.github.io/step3-trainer-public/abstracts/) · [Drug ads](https://kays3.github.io/step3-trainer-public/drug-ads/) · [My mistakes](https://kays3.github.io/step3-trainer-public/error-log/)

Choose a drill by topic, run a 20-question timed block, or practice five high-yield decisions at a time. Each linked retry reopens its study, ad or ROC graph. The exam practice sets draw from the trainer's original question bank. They contain no official forms.

The header follows the device theme until you choose Day mode or Night mode. Pause waves freezes the scene. Reduced motion uses still art. Both scenes work offline.

## Long QT and review timing

Open **3D Lab → Long QT & torsades**. Try **Treat the patient**, then compare the four lessons on medications, electrolytes, heart rate and inherited susceptibility. Freeze or replay the simulated ECG to compare traces. Orders advance a scripted case. The waveform and timing are illustrative and cannot predict a patient's response. Clinical references appear under the model.

Review tracks the four most recent successful grades per item locally. Four successes within seven days defer review until the earliest of those four leaves the window, preserving any longer interval. A miss clears the streak. Existing schedules stay intact and the new counts begin with your next grade.

## Start studying

[Open the trainer](https://kays3.github.io/step3-trainer-public/) and start [10 Day 1 questions](https://kays3.github.io/step3-trainer-public/#day1), [10 Day 2 questions](https://kays3.github.io/step3-trainer-public/#day2) or a blind CCS case. Choose **Timed & custom sets** for additional settings. For offline use, [download the ZIP](https://github.com/Kays3/step3-trainer-public/releases/latest/download/Step3-Offline.zip), extract it, and open **Step3-Trainer.html** in your browser.

[Questions](https://kays3.github.io/step3-trainer-public/questions/) · [CCS cases](https://kays3.github.io/step3-trainer-public/ccs/) · [3D Lab](https://kays3.github.io/step3-trainer-public/visual-lab/) · [ROC & 2×2 lab](https://kays3.github.io/step3-trainer-public/roc/)

Each study section has a bookmarkable GitHub Pages address. Use the section menu on phones or the sidebar on larger screens. GitHub Pages builds the section addresses with Jekyll from the shared trainer. The standalone HTML file remains the offline entry point.

- **Questions and Review** offer mixed or topic-specific practice, timed blocks and spaced repetition.
- **CCS** lets you order tests, advance simulated time and review a case debrief. The acute cases record when you acted and show how the scripted patient responded.
- **3D Lab** pairs clinical decisions with rotatable models, including insulin, coronary flow and pulmonary physiology. **ROC & 2×2** lets you change the cutoff and prevalence and inspect the resulting patient counts.
- **Ethics & safety** and **Insurance** cover clinical decisions, patient safety, coverage and payment.
- **Today** gives you a daily checklist. Finish it to schedule remaining work for tomorrow or spread it over the next three days.

## What the results mean

Accuracy is the proportion of practice questions answered correctly. Case feedback uses this project's own rules for timing and order selection. Model sliders illustrate the direction of a physiological change. These measures can help you choose what to review. They have not been validated to estimate your official score, probability of passing or clinical competence. No exam outcome is guaranteed.

## Educational disclaimer

The project is independent of USMLE, NBME and FSMB and has no endorsement from them. The cases are educational simulations. Content may contain errors or become outdated. Use current professional guidance and clinical judgment for patient care. For the official interface, content outline and exam rules, consult the exam program. [Official USMLE Step 3 materials](https://www.usmle.org/exam-resources/step-3-materials)

## Your data

Progress and notes stay in your browser. Clearing browser storage can erase them. Open **Today → Manage saved progress** to download or restore a backup. Keep the file private because it contains your notes and results.

## Artwork

The daytime reef illustration with a sleeping cat is a variation of the Clinical Practice artwork. The night scene uses the original *Astra* twilight seascape, created with GPT Image for the *H. pylori* presentation *Genomic elements across borders and time*, with animated water. Both scenes are distributed under this project’s MIT license. [Original artwork and provenance](https://github.com/Kays3/Kays3.github.io/blob/master/docs/clinical-practice-art.md)

## License

The MIT license covers the project's software and original instructional content. You may use, modify and redistribute it under the terms in the license file. Third-party references and trademarks belong to their respective owners. [MIT license](LICENSE)

## Offline desktop downloads

Extract **Step3-Offline.zip** on Windows or macOS. Open **Step3-Trainer.html** directly or use **Step3-Trainer.jar** with desktop Java 17 or newer. Both open the complete trainer in a browser without a web server. Only external references require a connection. See [launch and backup instructions](scripts/desktop/START.txt).

To build the downloads, put a JDK 17+ and Python 3.9+ on PATH. Run `python3 scripts/build_desktop.py` (Windows: `py -3 scripts/build_desktop.py`). The build embeds the public assets, checks JAR extraction twice in a disposable profile, and writes the HTML, JAR, ZIP and SHA-256 checksums to dist/. Release downloads are separate from the Pages site.
