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
| B5 | No undo in the tree editor; no way to add a node into a branch | 1 | 🟡 | Undo exists (Ctrl+Z). New: "Vložiť uzol nad" in the selected node's toolbar, in both views |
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
| C1 | Error messages unclear, don't say what is wrong — add a hint what to fix | 3 | 🟡 | Hints (English, like the messages) for wrong argument type, applying a non-function, mismatched branches, if-condition not Bool, self-application, variable not in scope, and the common parser errors; shown in the errors panel and appended in lab messages |
| C2 | Error messages in Slovak | 5 | 🚫 | Decided not to localize errors |
| C3 | Some tasks report an error, but the solution doesn't explain how it should be | 1 | 🟡 partly | "Not a term" solutions say why no rule applies and where the parser stopped (was empty in evaluate tasks). Other solutions not reviewed |
| C4 | Error in a `case` branch: mark the specific branch | 1 | 🟡 | Both `case` kinds: "…both/all branches of a case must have the same type", pointing at the offending branch |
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
| U1 | UI generally unintuitive, too many features at once, inconsistent buttons, doesn't follow common UI conventions; "go through all editors again" | 6 | 🟡 partly: one action-bar convention across lab/lecture widgets; same names for check/reset in all editors ("Skontrolovať", "Obnoviť"); AST toolbar trimmed, node actions appear on selection |
| U2 | AST editor: too many controls, `if` branches sideways while others go top/bottom, doesn't look like a tree | 1 | 🟡 Box select and minimap removed. All cards now have their child slots in one row at the bottom (15 cards had side connectors: `if`, `case`, `λ`, declarations, records, tuples, variants…); the layout puts children under them in the same order, so edges don't cross |
| U3 | Two different tree editors (lab vs. "Učenie"), different behaviour | 1 | 🟡 Main editor's tree view is now the same editable tree as labs (was a read-only preview); cards stay for the full, detailed AST |
| U4 | Creating nodes in the tree builder is slow — faster adding | 2 | 🟡 Every empty slot has a `+` (dashed box in the tree, small `+` by the dot on cards): click → menu → node attached and placed automatically. Drag still works |
| U5 | Typing derivation: Γ retyped by hand in every node; long terms make a very wide tree | 1 | 🚫 Decided not to change the derivation editor this semester |
| U6 | NBL proof tree only tests picking the rule, not the judgement — "tests only reading the first word" | 1 | ⬜ |
| U7 | STLC typing in this editor is very hard to use | 2 | 🚫 Same decision as U5 |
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

## New labs 7–10 (from kurzy.kpi.fei.tuke.sk/tt/labs/07–10)

| Lab | Tasks | Widgets |
|---|---|---|
| 07 Rekurzia a zoznamy | 1.1–1.6 `plus` `minus` `times` `fib` `power` `sum` with `fix` (must use `fix`; `+`/`-`/`*` forbidden in plus/minus/times); 2.1 derivation of the list `t`; 2.2 `isnil`/`head`/`tail` on `t` step by step; 2.3 `length`, 2.4 list `sum` | ProgramTask (`require`/`forbid`), TypingTask `calculus="lists"` (new: lists in the lab typing model) |
| 08 Rekurzívne typy | 1 `NatR` as μ-variant with `zeroR` `succR` `predR` `iszeroR` (+ `predR (succR zeroR)` step by step); 2 `ListNat` with `nilN` `consN` `headN` `tailN` `isnilN`; 3 BST `Tree` with `emptyT` `insert` `search` `inorder` `preorder` `postorder` `height` (starter gives `ListNat`, `append`, `toNum` for testing traversals) | ProgramTask `theories={["isoRecursiveTypes"]}` |
| 09 Odvodenie typu | 1.1–1.5 most general type of five terms (two have no type), 1.6 with Γ = {add} | new InferTask |
| 10 Let polymorfizmus a Systém F | 1.1–1.3 most general type under let-polymorphism; 2.1 `id`; 2.2–2.4 `CBool` (`tru` `fls` `neg` `andF`, step by step `neg tru`, `andF tru fls`); 2.5–2.7 `CNat` (`c0`–`c2` `csucc` `cplus`, step by step) | InferTask `letPolymorphism`, ProgramTask `theories={["systemF"]}` |

Names differ from the course where the language reserves them (`succ`, `pred`, `iszero`, `nil`, `cons`, `head`, `tail`, `isnil`, `true`, `false`, `not`, `and`, `plus`): suffixed `…R`/`…N`, `tru`/`fls`/`neg`/`andF`, `c0`/`csucc`/`cplus` — each lab's callout says so. The course page text could only be read paraphrased (the site blocks verbatim fetching), so task wording is the app's, not the course's exact sentences — compare with the course pages.

Checked in scripts: every solution passes its tests through the student's check path; every step-by-step evaluation is accepted by the practice; the list derivation passes the manual tree checker; the inference checks accept renamed answers, flag too-specific ones and recognise all three untypable terms; the activity catalog counts each lab's items correctly.

---

## Deep test (labs 7–10 and UI)

**Fixed (uncommitted)**
- Derivation trees printed `cons`, `isnil`, `head`, `tail`, `fold`, `unfold`, `fix` without parentheses around their arguments, and an application didn't bracket its argument either — `succ (head l)` showed as `succ head l`, `cons 5 (cons 8 nil)` as `cons 5 cons 8 nil` (core `TexMapper`, both printers).
- Rule labels on the right of derivation trees were clipped at the canvas edge — content padding added (`ProofTreeCanvas`, `PanZoomCanvas`); trees wider than the canvas still start clipped (see decisions).
- AST add menu: the search field didn't get keyboard focus (the menu is invisible while it's measured); Enter now picks the first match.
- AST editor: switching cards ↔ tree fitted the view to the old view's node sizes (tree ended up tiny in a corner).
- AST tree: the dashed edge to a `+` box was never drawn (React Flow dropped its handle positions every render); the same bug also kept the automatic fit from running while a tree had `+` boxes.
- AST tree: variable nodes showed a stray connector dot (the viewer's "unfold definition" slot).
- InferTask: an answer with a trailing `;` was "unreadable"; the solution's type had redundant outer parentheses and odd variable names (`γ → γ` → `α → α`).
- New labs' summaries just repeated their titles.

**Needs your decision**
- Mouse wheel over any tree canvas (derivations, solutions, AST) zooms the canvas instead of scrolling the page — students scrolling through a lab get stuck. Usual fix: Ctrl+wheel to zoom.
- Trees wider than their canvas open at 100 % and are clipped on both sides (e.g. lab 7 2.1 solution). Option: open zoomed to fit when wider than the canvas — but that also makes the editor's big trees start small.
- Derivation trees print `case t of inl x ⇒ … | inr y ⇒ …` (LaTeX notation), not the editor's `case t || inl x => … || inr y => …` (N1 asked for the editor's syntax everywhere).
- Mutation testing: every wrong solution tried fails ≥1 test, but some only one (lab 8 tree, lab 10 `cplus`) — more test cases would make the feedback sharper.

**Not tested in the browser**
- After a clipboard-permission prompt my test triggered, Chrome stopped painting the tab (screenshots and clicks timed out; JavaScript kept running). The rest of the AST editor (tree view `+` boxes after the edge fix, Ctrl+click insert, lab 1 tree builder) was checked by script and code review only. If Chrome shows a pending prompt, dismiss it.
- The production build compiles; its prerender step needs Chrome 153 installed (environment, not code).

Checked in the browser: all program tasks of labs 7, 8, 10 pass with their shown solutions; lab 7 `fix`/forbidden-operator messages; lab 7 list derivation and solution tree; lab 8 fold/unfold evaluation view; lab 9 InferTask (correct, too specific, wrong, unreadable, no type, solution trees); lab 10 inference and System F tasks; main editor AST viewer with nested elseif, cards layout (no crossings), `+` on empty slots, node toolbar, "Vložiť uzol nad" with `succ`, menu flipping at the edge.
Checked in scripts: every task of all 10 labs (ids, 21 program tasks with their tests/extensions/rules, evaluations, derivation terms, inference terms); 17 mutated solutions all rejected; viewer-printed terms parse back to the same term; translation keys and interpolation variables complete in sk/en/uk.

---

## Still left

**Before release**
- Nothing since `5175219` is committed or tried in the browser: the AST editor rework (slot rows on 15 cards, `+` boxes, node toolbar, "Vložiť uzol nad", tree layout, editable tree in the main editor, nested `elseif`), button renames, error hints, the `case` error position, and the declared-variable fix in core. Go through "To test before release" below; the AST editor carries the most risk.
- Production build check: `npm run build` + `npm run preview` (MathJax files, the rebuilt core).

**Open bugs / needs a repro**
- B7 — "trees/rules/steps not shown in lectures": not reproduced; MathJax fix may cover it.
- B15 — long pasted declaration gives only "no viable alternative": needs the student's input (a parse hint now shows, but the cause is unknown).
- N5 — `plus` in "Definície": it is there; ask which list was meant.
- U9 — "why is Výstup the first option": unclear which control is meant.

**Partly done**
- Errors (B12, C1, C3): hints cover the common type and parser errors only, in English; other errors have no hint, and errors outside type inference / `case` may still point at 1:1. Lab solutions other than "not a term" don't explain the mistake.
- AST editor (U1–U4): cards are still a free canvas you can drag on (kept on purpose); the palette is always visible; the tree view can't edit types or declarations (use cards); `AstEditor.tsx` is still ~1,600 lines.
- Button consistency (U1): check/reset names and order are unified; undo exists only in the AST editor; the evaluation practice keeps its own step toolbar.

**Not started**
- N2 keep parentheses around arguments in printed terms; N3 one notation across lectures, editor and labs.
- U6 NBL proof tree only tests picking the rule name.
- C5 / F4 more step-by-step worked examples; F1 hover tooltips on bold terms; F2 clearer task descriptions; F3 text that reads as AI-generated.

**Decided not to do**
- C2 Slovak error messages.
- U5 / U7 derivation editor (premises and Γ by hand, wide trees).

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
- [ ] AST `+` (tree) — Lab 1 tree task: add `if` from "Termy" → dashed `+ cond` `+ then` `+ else` boxes appear under it; click one → menu lists only allowed types with symbol + name; pick → node attached, tree re-laid out, box gone. Build a whole term this way and "Skontrolovať" accepts it.
- [ ] AST `+` (cards) — Main editor AST panel, cards: every empty connector has a small `+` beside its dot (not shown once connected, not shown in the read-only viewer tab); the program card's "Declarations" keeps its `+` for adding more. Click → same menu → the parent's tree is re-laid out top-down (children in slot order, parent centred), its root stays put, other trees don't move; works for type/kind slots too.
- [ ] AST `+` — Dragging from a dot onto a node still connects; dropping on empty canvas opens the same menu and puts the node where it was dropped. Escape / "Zrušiť" / clicking the canvas closes the menu. Ctrl+Z undoes an add.
- [ ] AST `+` — Placeholder boxes can't be selected, dragged or deleted and never count in "Skontrolovať".
- [ ] AST tree — Selecting a node that has a name/value shows a small "Upraviť" toolbar above it (instead of the round pencil); same size at any zoom; double-click still works; literal → `0`/`true`/`false`.
- [ ] AST toolbar — Canvas toolbar no longer has box select or minimap (Shift+drag still box-selects). Labs: undo, redo, center, delete; main editor also "Vymazať všetko" and the view switch.
- [ ] AST — Editor tour "Editor AST" still completes (cards: "Upravte uzol" via the literal field); "Stavanie od nuly" text mentions the `+`.
- [ ] AST — Saved lab trees from before still load and check the same.
- [ ] AST menu — Open the `+` menu near the right and bottom edges of the canvas (lab task box, docked editor panel, fullscreen): it is never cut off or covered, flips up/left when there's no room; a click anywhere else or Escape closes it.
- [ ] AST layout — "Usporiadať" and loading a tree ("Načítať z prehliadača", JSON upload) give the same top-down layout: declarations left of the main term, no overlapping cards.
- [ ] AST cards — Every card with children shows them as a row of labelled boxes at the bottom, each with its dot (and `+` when empty): `if` (`if` `then` [`elseif` `then`…] `else`, × on elseif/else), `case` (`of`, `inl x ⇒`, `inr y ⇒` with name inputs), variant `case`, `λ`/`λ_` (`type`, `body`), declarations (`type`, `value`), `cons`, record/tuple/variant and their types (fields with inputs and ×, "add field" above). No connector on a card's side any more.
- [ ] AST cards — "Usporiadať" / `+` add: children sit under the card in the same left-to-right order as its slot row; no edges cross. Load a program with `if … elseif …`, a record and a `case` from the viewer and check.
- [ ] AST cards — Read-only viewer tab still shows the same cards with types as text (λ parameter type, declaration types), and existing saved trees / lab answers load unchanged (connector ids didn't change).
- [ ] AST viewer — "Prehliadač" tab, card view of `(if false then 100 elseif true then 200 else 300) : Nat`: branches left to right in order, no crossing edges.
- [ ] AST lecture tree — the same term in the tree views (viewer and editor) draws as `if false / 100 / (if true / 200 / 300)`, no edge labels; in the editable tree a `+` under the nested `if` fills the real elseif slot; the nested `if` can't be selected or deleted.
- [ ] AST main editor — Editor tab, switch to the tree: it is editable (same as labs): `+` boxes, "Upraviť", palette; "Načítať z prehliadača" and "Nahrať JSON" work in both views.
- [ ] AST node toolbar — select a term node in the tree or a card: toolbar "Upraviť" (tree, named nodes), "Vložiť uzol nad", "Odstrániť". "Vložiť uzol nad" → pick `succ` above `0` → `succ` sits between parent and `0`, tree re-laid out; Ctrl+Z undoes. The canvas delete button only appears for edge or multi-node selections.
- [ ] Buttons — derivation builders (editor build mode, syntax builder, lab trees) say "Skontrolovať" (was "Skontrolovať dôkaz") and list "Vymazať označenia" before it; evaluation practice start-over is "Obnoviť" (was "Znova", same name as redo); node reset is "Obnoviť uzol". sk/en/uk.
- [ ] Errors — `case (inl 0 as Nat + Bool) || inl n => n || inr b => b` underlines `b` with "…both branches of a case must have the same type" and a hint; `(λ x : Bool . x) 0`, `true false`, `λ x : Nat . y`, `if 0 then true else false` each show a hint line in the errors panel.
- [ ] Errors — parse errors show a hint: `λ x : Bool x` (missing `.`), `(λ x : Bool . x true` (missing `)`), `∧` (unknown character), lab 4 t5 (left over after a term); the same hints appear in lab "Nedá sa prečítať" messages.
- [ ] Labs 7–10 — open each lab: "Ako pracovať v cvičeniach" box, every task's "Začať riešiť", "?" guide (program guide shows the new fix / lists / recursive types / System F step; InferTask has its own guide), "Hotovo, keď…" line, "Zobraziť riešenie" (inference solutions show the constraint derivation tree).
- [ ] Lab 7 — 1.1 `plus` with `+` → "Zostavte to sami — + sa v tejto úlohe nedá použiť."; without `fix` → "Úloha je o fix…"; 2.1 list derivation with T-Cons/T-Nil/T-Nat accepted; 2.2 evaluations finish.
- [ ] Lab 8 — solutions pass (recursive types on only here); `predR (succR zeroR)` evaluates step by step through fold/unfold.
- [ ] Lab 9 — `λ x . x`: `A -> A` correct, `Nat -> Nat` "not the most general", `'a -> 'a` correct; `λ x . x x` and 1.5 → "Nemá typ" correct.
- [ ] Lab 10 — let tasks; System F tasks pass and their evaluations finish; `/activity` shows progress for the four new labs.
- [ ] Derivation trees: lab 7 2.1 solution shows `cons[Nat] 5 (cons[Nat] 8 (…))` with parentheses; lab 4 trees with `f (succ 0)`-style arguments show their parentheses.
- [ ] AST editor: "Vložiť uzol nad" / `+` menu — type immediately (focus in search), Enter picks the first match; switch cards ↔ tree: the tree fills the view; delete a branch in the tree view → `+ else` box with its dashed edge, click it → node added.
- [ ] Lab 9: answer `A -> A;` accepted; solution shows `α → α`.
- [ ] /docs overview lists the labs under "Cvičenia" after the lectures; open labs link to their page, unopenable ones show "Coming soon"
- [ ] Lab 9: each term has the tree builder with a C field; build `λ f . f 3` (CT-AbsInf, CT-App with `{α = Nat → β}`, CT-Var + side condition, CT-Lit) → accepted and shows the most general type; `λ x . x x` → correct tree says the constraints can't be unified, "Nemá typ" accepted; solution shows the unsolved tree like the editor; then open a typing lab (1–6) and check a tree with `Γ_1 = {x : A}` still works.
- [ ] Tree builder fields (labs and editor manual mode): typing `\alpha` / `\beta` turns into α / β; typing `\` offers them in the completion list.
- [ ] Typing lab, a task that isn't a term (e.g. t₅ with two `else`): the builder opens like for any term; "Skontrolovať" marks the root's term field "Couldn't read the term: …"; "Nie je správne typovaný" is accepted.
- [ ] Clicking Γ_n / C_n in any proof tree (lab and lecture solutions, editor tree) expands it in place and no longer opens a `/…/0` page; semi-automatic builder: clicking the type / Γ / constraint slots and a hidden premise still opens its editor.
- [ ] Tree builder fields: α, β₁ … are colored like `'a` type variables (blue, italic); λ isn't. Semi-automatic builder: an unrevealed premise's sub-term has a dotted underline.
- [ ] Lab 10 (let): the tasks now use the tree builder (new ids `let-tree`, `let-tree-context`); `generalize(∅, Γ, id : α → α) = id : ∀α.α → α` and `instantiate(id : ∀α. α → α ∈ Γ)` with a bare Γ are accepted; rule suggestions include CT-Let, CT-VarLet, CT-If.
- [ ] A Γ field may start with ∅: `∅, id : ∀α. α → α` is accepted; a CT-Let body without `id` in its Γ: the body (and the nodes above it) are marked on Γ with "Γ is missing id … add id : S", while a correct generalize stays green; elsewhere a missing binding is named ("Γ is missing x.").

