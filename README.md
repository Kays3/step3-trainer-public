# Step 3 Trainer

![A microscope, notebook and fruit on a study desk overlooking the Okinawan reef](assets/reef-study.webp)

An independent study tool for people preparing for USMLE Step 3. Practice a clinical decision, inspect its consequences in a simulated case, and revisit missed concepts through spaced review.

## Make your own study copy

Please fork the trainer on GitHub and work independently in your own copy. You can tailor the lessons to your study plan. Keep personal notes and scores in your browser or a separate private repository. [Fork the trainer](https://github.com/Kays3/step3-trainer-public/fork)

We welcome suggestions and collaborators. Open an issue to discuss an idea, or send a pull request from your fork when you have a lesson or correction to share. [Suggest an improvement](https://github.com/Kays3/step3-trainer-public/issues/new) · [Contribution guide](CONTRIBUTING.md)

## Start studying

[Open the trainer in your browser](https://kays3.github.io/step3-trainer-public/). For offline use, open your fork, choose **Code → Download ZIP**, extract the folder, and open **index.html** in a browser. Keep the assets folder beside it. Questions, cases, animations and review work offline. No account or API key is required.

[Questions](https://kays3.github.io/step3-trainer-public/questions/) · [CCS cases](https://kays3.github.io/step3-trainer-public/ccs/) · [3D Lab](https://kays3.github.io/step3-trainer-public/visual-lab/) · [ROC & 2×2 lab](https://kays3.github.io/step3-trainer-public/roc/)

Each study section has a bookmarkable GitHub Pages address. Use the section menu on phones or the sidebar on larger screens. GitHub Pages builds the section addresses with Jekyll from the shared trainer. The downloadable index remains the offline entry point.

- **Questions and Review** offer mixed or topic-specific practice, timed blocks and spaced repetition.
- **CCS** lets you order tests, advance simulated time and review a case debrief. The acute cases record when you acted and show how the scripted patient responded.
- **3D Lab** pairs clinical decisions with rotatable models, including insulin, coronary flow and pulmonary physiology. **ROC & 2×2** lets you change the cutoff and prevalence and inspect the resulting patient counts.
- **Ethics & safety** and **Insurance** cover clinical decisions, patient safety, coverage and payment.
- **Today** gives you a daily checklist. Finish it to schedule remaining work for tomorrow or spread it over the next three days.

## What the results mean

Accuracy is the proportion of practice questions answered correctly. Case feedback uses this project's own rules for timing and order selection. Model sliders illustrate the direction of a physiological change. These measures can help you choose what to review. They have not been validated to estimate your official score, probability of passing or clinical competence. No exam outcome is guaranteed.

## Educational disclaimer

The project is independent of USMLE, NBME and FSMB and has no endorsement from them. The cases are educational simulations. Content and optional AI responses may contain errors or become outdated. Use current professional guidance and clinical judgment for patient care. For the official interface, content outline and exam rules, consult the exam program. [Official USMLE Step 3 materials](https://www.usmle.org/exam-resources/step-3-materials)

## Your data

Progress and notes stay in this browser by default. Clearing browser storage can erase them. Use **Today → GitHub sync and backup → Download progress backup** to keep a local copy. Backups contain your notes and results. Keep them private.

For optional cross-device sync, create your own **private GitHub repository** with an initial commit. Create a fine-grained token restricted to that repository with Contents read/write permission. Connect under **Today → GitHub sync and backup** on each device. The trainer checks repository visibility on connection and before each write. Progress is stored in the private repository's Git history. On the public website, the token stays in memory for the current page session. In the downloaded version, the browser saves the token until you disconnect. Only connect on a device you trust. Use the same repository and branch on each device, and finish syncing before switching devices.

## Optional GPT tutor

To use GPT inside the 3D Lab, set your own OPENAI_API_KEY in your environment and run the following from the extracted folder.

```sh
python3 scripts/visual_tutor.py --open-browser
```

The server binds to loopback on port 8780. **Ask GPT** sends the simulated vignette, the selected answer, model settings and your typed question to OpenAI using your API account. Keep identifying or real patient information out of questions and notes. Opening a file and opening the local server use separate browser storage.

## Artwork

The reef-window illustration comes from the Clinical Practice page and was made with OpenAI image generation. The copy bundled here is available under this project’s MIT license. [Original artwork and provenance](https://github.com/Kays3/Kays3.github.io/blob/master/docs/clinical-practice-art.md)

## License

The MIT license covers the project's software and original instructional content. You may use, modify and redistribute it under the terms in the license file. Third-party references and trademarks belong to their respective owners. [MIT license](LICENSE)
