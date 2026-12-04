# Improve Step 3 Trainer

Learners, educators and developers are welcome to contribute. You can use, adapt, translate and redistribute your own version under the [MIT license](LICENSE).

**Report a problem or suggest a lesson.** Name the tab and question or case, describe what you expected, and explain the change you propose. For a clinical correction, include a current primary guideline or official source. [Open an issue](https://github.com/Kays3/step3-trainer-public/issues/new)

**Send an improvement.** Fork the repository, edit your copy, then open a pull request against this repository’s main branch. Small edits can be made in GitHub’s web editor. In your pull request, explain what a learner can now do and how you checked it.

- Write original questions and fictional cases. Leave out recalled exam items, proprietary question-bank text, patient identifiers and personal progress backups.
- For a question, give the rationale for the correct answer. For a case, explain which decision or timing changes the simulated outcome. Cite sources when medical guidance informs the answer.
- Describe model assumptions. Keep practice scores separate from claims about passing the exam.
- Open index.html and try the affected activity. For code changes, run the relevant checks from the project folder.

```sh
node --test scripts/test*.cjs
python3 -B -m unittest discover -s scripts -p 'test_*.py'
```

Submit work you can share under the project’s MIT license. Include the source and reuse terms for any new artwork.
