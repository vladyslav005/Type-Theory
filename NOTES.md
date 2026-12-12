# Student feedback — semester evaluation

Two rounds of answers from the questionnaire: **problems** ("what didn't work / what was unclear") and
**suggestions** ("what would you change / add / remove").

Labs: 1 = nbl, 2 = lambda-church, 3 = recursion-untyped, 4 = typed-nbl-stlc, 5 = let-products,
6 = sum-types.

Status legend: ✅ fixed (`957318d`, `0ca459e`) · 🟡 fixed, uncommitted · ⬜ open · 🚫 won't do · ❓ unclear / needs repro.
"Mentions" = how many students raised it (roughly).

---

## 1. Bugs — tasks that couldn't be finished

| # | Report | Mentions | Status | Notes |
|---|---|---|---|---|
| A1 | Lab 2, Krok 3, t5–t7: correct normal form (`y y`, `x x z`, `z y`) rejected, app wants to unfold free `x`/`y` as definitions — loop | 4 | ✅ | All reduction orders of all 9 terms replayed in a script: accepted |
| A2 | Lab 2, Krok 3: an extra step after normal form can't be removed, task stuck | 1 | ✅ | "Zmazať krok" button |
| A3 | Lab 3, Úloha 1.3 `times`: official solution fails `f 3 0 = 0` | 1 | ✅ | All 14 define tests in lab 3 pass with the official solutions |
| A4 | Lab 4, Úloha 1.1, t5: term doesn't parse (doubled `else`), can't answer, counted as wrong | 3 | ✅ | "Nie je správne typovaný" under the parse error; the term matches the course page, left as is |
| A5 | Lab 6, Úloha 1.1: no step could be made in the two evaluations | 2 | ✅ | Steps compared with names unfolded; viewer now prints `case … \|\| inl … \|\| inr …` (was `of … \|`, which didn't parse when copied) |
| A6 | Lab 4, Úloha 2.5: can't be done even with the shown solution | 1 | ✅ | `succ 0` = `1` when comparing steps; Apply + all steps replayed: accepted |
| A7 | "Preskakovať kroky" accepts a non-reduct (`(λ q . q) false` for `and true false`); `<1, true>.3` called normal form though stuck | 1 | ✅ | Reachability search; evaluator reports stuck projections |
| A8 | Evaluation stops with "term too large" on bigger terms | 1 | ✅ | Lab limits 5000 steps / 5000 nodes / 1 s (`labLimits.ts`). Not reproduced — ask which term |

## 2. Bugs — editors and UI

| # | Report | Mentions | Status | Notes |
|---|---|---|---|---|
| B1 | AST tree builder (lab 1): literal can't be changed 0 → true/false, double-click on the label does nothing / is undiscoverable | 4 | ✅ | Pencil button on the selected node + quick `0`/`true`/`false` choices; hint text updated |
| B2 | Lecture-style tree mode: no way to rename, not clear it's possible only in the card mode — add a hint | 1 | ✅ | Same pencil; hint mentions it |
| B3 | Lab tree editor: `else` connected on screen but not in the result, then errors | 1 | ✅ | `graphToAst` reads a connected `else` |
| B4 | "Nepripojený uzol" error for an unused node outside the visible canvas | 1 | ✅ | View zooms out to show the loose nodes on check |
| B5 | No undo in the tree editor; no way to add a node into a branch | 1 | ✅ / ⬜ | Typing into a field is now one undo step; adding into a branch not looked at |
| B6 | Lab 4 derivation editor: canvas relayouts and the first keystrokes are lost | 1 | ✅ | Plain input takes the keys until Monaco is ready |
| B7 | Formulas shown as raw LaTeX (lectures, derivations); trees/rules/steps not shown in lectures | 3 | ✅ / ❓ | MathJax served by the app instead of a CDN. "Nothing shown in lectures" not reproduced |
| B8 | Language menu doesn't close after choosing, page inactive until Esc | 1 | ✅ | |
| B9 | `Bool` offered ~1000 times in autocomplete | 1 | ✅ | Language set up once, duplicates filtered |
| B10 | Right part of the editor not responsive — buttons out of view, overlapping text | 1 | ✅ | Toolbars wrap |
| B11 | On a laptop the answer field is too low, constant scrolling between task and input | 2 | ✅ | Task term pinned at the top, practice capped to 75% of the screen height in labs |
| B12 | Errors point only at 1:1 | 1 | ✅ partly | Inference errors now point at the argument / subject; other errors not checked |
| B13 | `\times` / `\cross` / `\x` don't work — can't write a tuple type | 1 | 🟡 | `\times`, `\cross` → `×` in code editors (suggestion) and derivation fields (typed). Not `\x`: `\x. x` is a λ |
| B14 | Declared-only variables (`g : A -> Nat -> B;`) reach the practice as empty `{}` definitions — `g a` and `a g` compare equal | found in review | 🟡 | `Evaluator`/`helperCollapse` skip value-less `VarDecl`s; core rebuilt. All lab solutions and replays still pass |
| B15 | A long declaration pasted into the program editor splits over lines, only "no viable alternative" | 1 | ❓ | Needs repro |
| B16 | "Often deleted my worked-out task" | 1 | 🟡 | Every reset that clears an answer asks first: 1st click → "Naozaj vymazať? Kliknite znova", 2nd click within 3 s clears |

## 3. Error messages and explanations

| # | Report / suggestion | Mentions | Status | Notes |
|---|---|---|---|---|
| C1 | Error messages unclear, don't say what is wrong — add a hint what to fix | 3 | ⬜ | |
| C2 | Error messages in Slovak | 5 | 🚫 | Decided not to localize errors |
| C3 | Some tasks report an error, but the solution doesn't explain how it should be | 1 | 🟡 partly | "Not a term" solutions say why no rule applies and where the parser stopped (was empty in evaluate tasks). Other solutions not reviewed |
| C4 | Error in a `case` branch: mark the specific branch | 1 | ⬜ | |
| C5 | Check intermediate steps; more worked examples step by step | 1 | ⬜ | Practice already has "Skontrolovať krok"; more worked examples = content |

## 4. Notation and consistency

| # | Suggestion | Mentions | Status | Notes |
|---|---|---|---|---|
| N1 | Print terms in the same syntax the editor accepts (`\|\|` instead of `of … \|`) | 2 | ✅ | Sum `case` fixed; variant `case … of [l=x] ⇒ … \|\| …` still uses `of`, matching the printer |
| N2 | Keep parentheses around arguments in printed terms | 1 | ⬜ | |
| N3 | One notation across lectures, editor and labs | 1 | ⬜ | |
| N4 | How to type λ isn't explained | 1 | 🟡 | In the new "Ako pracovať v cvičeniach" box on every lab: λ, →, × |
| N5 | Add `plus` to the "Definície" list | 1 | ❓ | `plus` is in the list; hidden only in lab 3, Úloha 1.1, where `plus` is the task. Ask which list was meant |

## 5. UX — editors and overall

| # | Report / suggestion | Mentions | Status |
|---|---|---|---|
| U1 | UI generally unintuitive, too many features at once, inconsistent buttons, doesn't follow common UI conventions; "go through all editors again" | 6 | 🟡 partly: one action-bar convention across lab/lecture widgets (see tests). Editor workspace and AST/derivation redesigns still open |
| U2 | AST editor: too many controls, `if` branches sideways while others go top/bottom, doesn't look like a tree | 1 | ⬜ |
| U3 | Two different tree editors (lab vs. "Učenie"), different behaviour | 1 | ⬜ |
| U4 | Creating nodes in the tree builder is slow — faster adding | 2 | ⬜ |
| U5 | Typing derivation: Γ retyped by hand in every node; long terms make a very wide tree | 1 | ⬜ |
| U6 | NBL proof tree only tests picking the rule, not the judgement — "tests only reading the first word" | 1 | ⬜ |
| U7 | STLC typing in this editor is very hard to use | 2 | ⬜ |
| U8 | Alt+I to insert is unintuitive — use Ctrl+click (like JetBrains) | 1 | 🟡 Ctrl/⌘+click added, Alt+I kept; guides updated |
| U9 | Why is "Výstup" the first option in the editor if it's for checking, not the user | 1 | ❓ |
| U10 | Not clear what finishes a task | 2 | 🟡 Flag line "Hotovo, keď …" in every lab task type |
| U11 | Hard to orient the first time — add a usage tutorial / guide | 4 | 🟡 "Ako pracovať v cvičeniach" box on every lab (open until closed once) |

## 6. Content and new features

| # | Suggestion | Mentions | Status |
|---|---|---|---|
| F1 | Hover tooltip on bold terms: short definition or link to where it was explained (shows topic dependencies, helps students who missed a lecture) | 1 | ⬜ |
| F2 | Clearer task descriptions | 1 | ⬜ |
| F3 | Text sometimes reads as AI-generated | 1 | ⬜ |
| F4 | More worked examples step by step | 1 | ⬜ |

## 7. Positive

- Good idea, materials and interactive editor are appreciated; learning by trying examples rather than
  reading notes. One student plans to use it before the exam.
- Some parts give good feedback and help learning — "once oriented, it went fine".
- "Nothing to remove."

---

## To test before release

Checked so far only in scripts (lab solutions, step replays) — click through in the browser.

**Already committed (`957318d`, `0ca459e`)**
- [ ] Lab 2, Krok 3, t5–t7: reduce to `y y` / `x x z` / `z y` → "Dokončiť: je to normálna forma" accepted, no α-rename needed.
- [ ] Lab 2, Krok 3: save an extra step after the normal form → "Zmazať krok" removes it → finish works.
- [ ] Lab 3, Úloha 1.3: official `times` solution → 2/2 tests.
- [ ] Lab 4, Úloha 1.1, t5: "Nie je správne typovaný" → correct, counts as solved.
- [ ] Lab 4, Úloha 2.5: Apply the example, evaluate, last step written as `g a 1` accepted.
- [ ] Lab 6, Úloha 1.1: both evaluations finish; `getnat (inr true as Nat + Bool)` accepted as first step; a copied `case … || …` step parses.
- [ ] Lab 1 tree builder: select node → pencil → rename; literal → `0`/`true`/`false`; connected `else` counts; loose node off-screen → view zooms out on check.
- [ ] Lab 4 derivation: click a field and type immediately → no lost keys.
- [ ] Lectures with formulas: no raw LaTeX; also in `npm run build` + `npm run preview` (MathJax files in the build).
- [ ] Language menu closes after choosing, page stays clickable.
- [ ] Autocomplete: `Bool` offered once.
- [ ] Narrow editor panel: toolbars wrap, nothing out of view.
- [ ] Laptop height: lab evaluation keeps the task term and answer field in view.

**New (uncommitted)**
- [ ] B14 — Lab 4, Úloha 2.5: a wrong last step `a g (succ 0)` is rejected; `g a (succ 0)` and `g a 1` accepted. The Γ / definitions panel no longer lists `g =`, `a =` with an empty value.
- [ ] B14 — Lab 4, Úloha 2.1 and 2.7 (declared `g`, `a`, `p`, `v`) still evaluate and finish.
- [ ] B14 — Main editor: a program with `x : Nat;` declarations evaluates as before.
- [ ] B16 — Reset in each place: one click only shows "Naozaj vymazať? Kliknite znova" (red), second click clears; waiting 3 s or clicking elsewhere cancels.
  Places: typing derivation (lab 4–6), typing evaluate (lab 4), NBL tree (lab 1), free/bound marks (lab 2), syntax derivation builder, AST builder (lab 1), "Znova" in the evaluation practice (disabled when empty).
- [ ] B13 — Program / main editor: type `\times` → suggestion inserts `×`; `λ p : <Nat × Bool> . p.1` parses and type-checks. Also `\cross`.
- [ ] B13 — Typing `\x. x` in a lab 2 answer (Enter submits) still gives a λ, not `×`.
- [ ] B13 — Derivation field: typing `<Nat \times Bool>` becomes `<Nat × Bool>`; `\xi` is not touched.
- [ ] C3 — Lab 4, Úloha 1.1, t5 "Zobraziť riešenie": the not-a-term text with the parser's message.
- [ ] U10 — Every lab task, after "Začať riešiť", shows the flag line "Hotovo, keď …" above the editor (lab 1: derivation, size/depth, constants, tree, evaluation; lab 2: parentheses, free/bound, normal form, Church; lab 3: define; labs 4–6: derivation, evaluate, program). The button names in it match the buttons (sk, en, uk).
- [ ] U11 — Each lab page has the "Ako pracovať v cvičeniach" box open at the top; closing it keeps it closed on other labs and after reload. Texts in sk/en/uk.
- [ ] U8 — Evaluation practice: hold Ctrl (⌘ on Mac), click a part of the term above the answer → it's inserted, the editor keeps focus, no definition popup opens. Plain click on an underlined name still shows its definition. Alt+I still works.
- [ ] U1 conventions — In every lab task the action bar reads, left to right: `?` guide · (gap) · claims (`Nie je to term` / `Nie je správne typovaný`) · `Vymazať označenia` · `Obnoviť` · main button (`Skontrolovať` / `Spustiť testy` / `Aplikovať` / `Vyhodnotiť`) last. Check: lab 1 (syntax tree, size/depth, constants, AST tree, evaluation), lab 2 (scope), labs 4–6 (typing tree, evaluate, program).
- [ ] U1 — The `?` is no longer in the top-right corner of the NBL syntax tree and the typing tree; only the fullscreen button stays there. In fullscreen the `?` is in the bar at the bottom.
- [ ] U1 — Lab 1 NBL tree and evaluation: `Nie je to term` appears only after "Začať riešiť", in the action bar; a not-a-term evaluation row can still be answered that way.
- [ ] U1 — AST builder (lab 1 and lectures): new `?` guide (6 steps, sk/en/uk) replaces the ⓘ tooltip; in labs the instruction text is shown above the canvas.
- [ ] U1 — Lab 4 evaluate: the `Nie je správne typovaný` verdict shows right under the buttons, above the step practice.
- [ ] U1 — Editor proof-tree panel (syntax builder): `Vymazať označenia` · `Obnoviť` · `Skontrolovať dôkaz`. Lecture MiniWorkspace and reduction-strategy explorer: `Obnoviť` before the main button.

