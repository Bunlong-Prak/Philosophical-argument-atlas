# Philosophy Argument Atlas (Dialectica Engine)

[![CI](https://github.com/Bunlong-Prak/Philosophical-argument-atlas/actions/workflows/ci.yml/badge.svg)](https://github.com/Bunlong-Prak/Philosophical-argument-atlas/actions/workflows/ci.yml)
[![Rust](https://img.shields.io/badge/Rust-2021-orange?logo=rust)](crates/atlas-core/Cargo.toml)
[![WebAssembly](https://img.shields.io/badge/WebAssembly-browser_solver-654FF0?logo=webassembly)](crates/atlas-wasm/Cargo.toml)
[![Python](https://img.shields.io/badge/Python-3.13-blue?logo=python)](backend/pyproject.toml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Argument Atlas turns dense philosophical passages into formal argument hypergraphs, audits unspoken assumptions with local Natural Language Inference (NLI), and solves which claims survive attack in about 44 microseconds. The Rust solver (`atlas-core`) compiles straight to WebAssembly (`atlas-wasm`), so you can drag credence sliders, compare three gradual math models (`DF-QuAD`, `Quadratic Energy`, `Euler-based`), plot live tipping curves, export edited `.argdown` files, and share counterfactual URLs in your browser with zero backend required.

Want the short visual tour first? Read [the ADHD-friendly guide](docs/GUIDE.md).

![Argument Atlas Dialectical Workbench solving Dostoevsky's Rebellion in WebAssembly with live tipping curve and export controls](docs/assets/workbench-hero.png)

## See it work in 30 seconds

Take Fyodor Dostoevsky's *The Brothers Karamazov* (Book V, Ch. 4, Constance Garnett 1912 translation), stored in [03_dostoevsky_ivan_rebellion.argdown](datasets/phil-args/03_dostoevsky_ivan_rebellion.argdown):

> "Too high a price is asked for harmony; it is beyond our means to pay so much to enter on it. And so I hasten to give back my entrance ticket."

Ivan Karamazov's explicit sentences need two unspoken bridge assumptions (*enthymemes*) to reach his refusal:
- `[E1]` No future good justifies using an innocent child's uncompensated suffering as an instrument (credence `0.88`).
- `[E2]` If accepting cosmic harmony requires consenting to an immoral price, a moral agent must refuse participation (credence `0.75`).

Run the Rust CLI on that passage (or switch math models with `--semantics quadratic_energy` or `--semantics euler_based`):

```bash
cargo run --release -p atlas-cli -- inspect datasets/phil-args/03_dostoevsky_ivan_rebellion.argdown --strict-spans
```

In under 50 microseconds, `atlas-cli` verifies every quote character-for-character against the source text, computes gradual belief scores (`C = 0.7125`), compiles discrete Dung extensions (`Grounded`, `Preferred`, `Stable`), and ranks the weakest assumptions whose rejection collapses Ivan's thesis (`C -> 0.0000`):

```text
 #1  Remove ["E2"] | epistemic_cost=0.75 | [C]: 0.7125 -> 0.0000 (drop=0.7125)
 #2  Remove ["E1"] | epistemic_cost=0.88 | [C]: 0.7125 -> 0.0000 (drop=0.7125)
```

## Measured benchmark results (`PhilArgs-16`)

Reproduce every number below on your own machine with `make benchmark` ([eval_full_benchmark.py](backend/scripts/eval_full_benchmark.py)):

| Experiment | Metric | Observed result | Why it matters |
| :--- | :--- | :--- | :--- |
| **Hypergraph vs. flat-graph ablation** | False thesis survivals on #1 premise knockout | **`13 / 13` (`100.0%`)** flat-graph failures vs. **`0 / 13`** in `atlas-core` | Standard node-to-node graphs leave defeated theses above `0.86` because linked premises leak support independently; conjunctive hyperedges collapse to `0.0000`. |
| **Multi-semantics convergence** | Fixed-point convergence across 3 gradual models | **`48 / 48` (`100.0%`)** across `DF-QuAD`, `Quadratic Energy`, and `Euler-based` | Reveals multi-hop attenuation in zero-prior chains: Dostoevsky's 3-hop chain scores `0.7125` in `DF-QuAD`, `0.3202` in `Euler-based`, and `0.0140` in `Quadratic Energy`. |
| **Symbolic solver speed** | Median native CLI / browser Wasm latency | **`44 us`** CLI (`34` to `66 us`) / **`~63 us`** Wasm | Fast enough to sweep 11-point sensitivity tipping curves in under 1 millisecond while dragging sliders. |
| **Enthymeme anti-cheating audit** | `DeBERTa-v3` + `BGE-small` Top-1 accuracy | **`5 / 5` (`100.0%`)** across 20 candidates | Ranks real philosophical bridge premises #1 ahead of circular conclusion paraphrases and lazy `"If P, then C"` tautologies. |
| **Hermeneutic Prism alignment** | Explicit F1 vs. Enthymeme F1 (`tau = 0.72`, `8` lenses) | **`0.896`** Explicit F1 vs. **`0.600`** Enthymeme F1 | Competing readings agree on text-grounded quotes while diverging on unspoken background commitments. |

![Hermeneutic Prism comparing Ivan Karamazov's Rebellion against a Teleological Theodicy lens](docs/assets/hermeneutic-prism.png)

## The `PhilArgs` global philosophy corpus (`17` passages, `8` lenses)

Every file in [datasets/phil-args](datasets/phil-args) uses public-domain texts or CC0 scholarly formulations and passes `atlas-cli validate --strict-spans` character-offset verification (`0` quote drift allowed). Paired rival readings live in [datasets/hermeneutic-lenses](datasets/hermeneutic-lenses).

| # | Passage | Tradition & work | Dialectical structure tested | Baseline (`DF-QuAD` / `Euler` / `QEM`) |
| :--- | :--- | :--- | :--- | :--- |
| `01` | [Descartes: Cogito](datasets/phil-args/01_descartes_cogito.argdown) | Early Modern Rationalism (*Discourse* IV) | Conjunctive hyperedge + Lichtenberg undercutter lens | `0.74` / `0.43` / `0.15` (`in`) |
| `02` | [Hume: Problem of Induction](datasets/phil-args/02_hume_problem_of_induction.argdown) | Scottish Empiricism (*Enquiry* IV) | Forked elimination (demonstrative vs. probable circularity) | `0.82` / `0.56` / `0.40` (`in`) |
| `03` | [Dostoevsky: Ivan's Rebellion](datasets/phil-args/03_dostoevsky_ivan_rebellion.argdown) | Existential Ethics (*Brothers Karamazov* V.4) | 3-hop deontological chain + Theodicy rival lens | `0.71` / `0.32` / `0.01` (`in`) |
| `04` | [Plato: Euthyphro Dilemma](datasets/phil-args/04_plato_euthyphro_dilemma.argdown) | Classical Greek (*Euthyphro*) | Socratic Pollock undercutter (`_>`) + direct rebuttal (`->`) | `0.00` / `0.00` / `0.00` (`out`) |
| `05` | [Kant: Third Antinomy](datasets/phil-args/05_kant_third_antinomy.argdown) | Transcendental Idealism (*Critique of Pure Reason*) | Symmetric mutual rebuttal cycle (`Thesis <-> Antithesis` tie) | `0.40` / `0.36` / `0.24` (`undecided`) |
| `06` | [Mill: Infallibility Argument](datasets/phil-args/06_mill_on_liberty_infallibility.argdown) | Classical Liberalism (*On Liberty* Ch. II) | Counterfactual censorship supposition defeated by fallibilism | `0.91` / `0.60` / `0.45` (`in`) |
| `07` | [Anselm vs. Gaunilo](datasets/phil-args/07_anselm_ontological_argument.argdown) | Medieval Scholasticism (*Proslogion* II & *Lost Island*) | Two-step *reductio* undercut by Gaunilo's parody objection | `0.21` / `0.31` / `0.19` (`out`) |
| `08` | [Spinoza: Substance Monism](datasets/phil-args/08_spinoza_substance_monism.argdown) | Geometric Rationalism (*Ethics* I, Prop. 14) | *More geometrico* multi-axiom synthesis | `0.77` / `0.41` / `0.13` (`in`) |
| `09` | [Pascal: The Wager](datasets/phil-args/09_pascal_wager.argdown) | Decision Theory (*Pensees* §233) | Infinite expected utility + Diderot's Many-Gods rival lens | `0.68` / `0.50` / `0.32` (`in`) |
| `10` | [Aristotle: Function (*Ergon*)](datasets/phil-args/10_aristotle_function_ergon.argdown) | Virtue Ethics (*Nicomachean Ethics* I.7) | Exclusionary division of nutritive, sensitive, and rational life | `0.76` / `0.41` / `0.12` (`in`) |
| `11` | [Epicurus via Hume: Problem of Evil](datasets/phil-args/11_epicurus_hume_problem_of_evil.argdown) | Philosophy of Religion (*Dialogues* Part X) | Joint trilemma + Free-Will Defense rival lens | `0.79` / `0.54` / `0.38` (`in`) |
| `12` | [Zhuangzi: Joy of Fish](datasets/phil-args/12_zhuangzi_joy_of_fish.argdown) | Classical Daoism (*Zhuangzi* Ch. 17, Qiushui) | Undercutter defeated by `tu quoque` & situated-knowing reinstatement | `0.75` / `0.48` / `0.26` (`in`) |
| `13` | [Nagarjuna: Emptiness & Causation](datasets/phil-args/13_nagarjuna_emptiness_causation.argdown) | Indian Madhyamaka Buddhism (*MMK* Ch. 1) | Four-horn tetralemma (*catuskoti*) eliminating intrinsic *svabhava* | `0.76` / `0.53` / `0.37` (`in`) |
| `14` | [Ibn Sina: The Floating Man](datasets/phil-args/14_ibn_sina_floating_man.argdown) | Classical Islamic Philosophy (*Kitab al-Shifa*) | Sensory-deprivation thought experiment for mind-body dualism | `0.70` / `0.50` / `0.33` (`in`) |
| `15` | [Locke: Personal Identity](datasets/phil-args/15_locke_personal_identity.argdown) | British Empiricism (*Essay* II.XXVII.9) | Consciousness continuity + Reid's Brave Officer transitivity lens | `0.71` / `0.51` / `0.34` (`in`) |
| `16` | [Mencius: Child at the Well](datasets/phil-args/16_mencius_four_sprouts.argdown) | Classical Confucianism (*Mengzi* 2A6) | Innate moral compassion (*ren*) + Xunzi's acquired-artifice lens | `0.73` / `0.52` / `0.35` (`in`) |
| `17` | [Sextus Empiricus: Agrippa's Trilemma](datasets/phil-args/17_sextus_agrippa_trilemma.argdown) | Pyrrhonian Skepticism (*Outlines* I.15) | Three-horn epistemic trilemma (assumption, regress, circularity) | `0.74` / `0.52` / `0.35` (`in`) |

![Zhuangzi and Huizi's Joy of Fish debate rendered as a Bipolar Argumentation Hypergraph](docs/assets/zhuangzi-joy-of-fish.png)

## How the pieces fit

```mermaid
flowchart LR
    Text["Philosophy Text (.argdown or raw prose)"] --> LLM["Optional LLM Extractor (Groq / OpenAI / Anthropic / Ollama)"]
    LLM --> Ground["Span Grounder (exact char offsets)"]
    Ground --> NLI["DeBERTa-v3 NLI + BGE-small (audits hidden assumptions)"]
    NLI --> Rust["atlas-core (DF-QuAD, QEM, Euler, Dung, knockouts)"]
    Text --> Rust
    Rust --> Wasm["atlas-wasm (browser WebAssembly solver)"]
    Rust --> API["FastAPI & atlas-cli"]
    Wasm --> UI["Next.js Workbench (React Flow + ELK + Tipping Curve + Export)"]
    API --> UI
```

Standard argument mapping tools draw plain node-to-node arrows and stop there. That fails on philosophical texts in three ways:

1. **Linked premises (`SupportHyperedge`).** In Descartes' *Cogito* or Ibn Sina's *Floating Man*, stated premises only reach the conclusion when paired with an unspoken bridge (`E1`). Modeling them as one conjunctive hyperedge `[P1] & [E1] +> [C]` guarantees that knocking out `E1` collapses the inference even when `P1` stays at `1.0`.
2. **Attacking a claim vs. attacking an inference (`UndercuttingAttack`).** Following John Pollock (1987), a rebuttal (`->`) denies a proposition directly, while an undercutter (`_>`) severs a support hyperedge without claiming its conclusion is false. In [12_zhuangzi_joy_of_fish.argdown](datasets/phil-args/12_zhuangzi_joy_of_fish.argdown), Huizi undercuts Zhuangzi's inference (`O_hui _> <H1>`), and Zhuangzi reinstates `<H1>` by defeating `O_hui` on its own bridge rules.
3. **NLI anti-cheating filters (`AbductiveNLIScorer`).** Language models asked for missing premises often emit `"If P, then C"` tautologies or restate `C` in new words. Our local `DeBERTa-v3` and `bge-small` scorer measures genuine entailment gain (`delta_nli`) while penalizing circular paraphrases and trivial conditionals.

## Quick start

### Option A: Zero-backend browser mode (Node.js `18+` only)

Because `web/public/` ships the compiled Rust WebAssembly solver (`atlas_wasm.wasm`) and pre-computed `PhilArgs-16` + `BGE-small` corpus bundle (`corpus-bundle.json`), you can run the interactive Workbench, live Tipping Curve, multi-semantics switcher, Hermeneutic Prism, `.argdown` parser, offline file export, and shareable URLs without starting Python at all:

```bash
git clone https://github.com/Bunlong-Prak/Philosophical-argument-atlas.git
cd Philosophical-argument-atlas/web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), or jump straight to a counterfactual deep link such as `http://localhost:3000/?passage=dostoevsky-ivan-rebellion&sem=euler_based&c=E2:0.00`. This static build deploys directly to Vercel, Netlify, or Cloudflare Pages.

### Option B: Full Rust + Python ML research stack

Requires Rust `1.75+`, [uv](https://docs.astral.sh/uv/) with Python `3.11` to `3.13`, and Node.js `18+`. Local transformer models (`MoritzLaurer/DeBERTa-v3-base-mnli-fever-anli` and `BAAI/bge-small-en-v1.5`) fit comfortably in 8 GB of RAM on Apple Silicon or CPU.

```bash
# Run all Rust (11 tests), Python (10 tests), and Next.js checks
make test

# Batch-validate every passage and lens file in ~5 milliseconds
make validate

# Inspect Sextus Empiricus's Agrippa's Trilemma under Quadratic Energy semantics
cargo run --release -p atlas-cli -- inspect datasets/phil-args/17_sextus_agrippa_trilemma.argdown --strict-spans --semantics quadratic_energy

# Run the full 4-part ablation, lens alignment, NLI, and multi-semantics benchmark
make benchmark

# Start FastAPI (port 8000) for live DeBERTa-v3 NLI scoring and LLM raw-text extraction
make dev-api
```

## What is inside

| Path | Role |
| :--- | :--- |
| [crates/atlas-core](crates/atlas-core/src/lib.rs) | Rust Bipolar Hypergraph model, span verifier, 3 gradual semantics (`DF-QuAD`, `QuadraticEnergy`, `EulerBased`), Dung compiler, knockout search, and `.argdown` bridge. |
| [crates/atlas-wasm](crates/atlas-wasm/src/lib.rs) | Zero-dependency Rust -> `wasm32-unknown-unknown` C-ABI module powering 60fps in-browser multi-semantics solving, sensitivity curves, and `.argdown` parsing. |
| [crates/atlas-cli](crates/atlas-cli/src/main.rs) | Terminal CLI supporting `inspect`, `solve --stdin`, `--semantics`, `--t-norm`, and `convert`. |
| [datasets/phil-args](datasets/phil-args) | `PhilArgs-16` strict-span global philosophy benchmark spanning Greek, Indian Buddhist, Islamic, Classical Chinese, Medieval, and Modern traditions. |
| [datasets/hermeneutic-lenses](datasets/hermeneutic-lenses) | Eight rival philosophical lenses (Lichtenberg, Theodicy, Voluntarist paraphrase, Humean compatibilism, Diderot Many-Gods, Free-Will Defense, Reid Brave Officer, Xunzi Artifice). |
| [backend/src/atlas_ml](backend/src/atlas_ml) | Span grounder, Rust IPC bridge, `DeBERTa-v3` NLI enthymeme scorer, Hungarian graph aligner, LLM extractor, and FastAPI app. |
| [backend/scripts](backend/scripts) | Reproducible ablation scripts (`eval_full_benchmark.py`, `eval_enthymeme_ablation.py`, `eval_hermeneutic_prism.py`, `export_static_bundle.py`). |
| [web/src](web/src) | Next.js 16 + React Flow + ELK Workbench UI, Wasm bridge (`wasmSolver.ts`), Tipping Curve (`SensitivityCurve.tsx`), offline export (`exportGraph.ts`), and Kuhn-Munkres matcher (`staticBundle.ts`). |
| [DESIGN.md](DESIGN.md) | Tokenized Critical-Edition Apparatus visual specification paired with `.impeccable/design.json`. |
| [docs/GUIDE.md](docs/GUIDE.md) | ADHD-friendly visual walkthrough of the concepts, files, UI tabs, and API endpoints. |
| [docs/RESEARCH_LOG.md](docs/RESEARCH_LOG.md) | Engineering lab notebook recording mathematical findings, bug postmortems, and benchmark tables. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Five-minute recipe for adding new public-domain `.argdown` passages or rival interpretive lenses. |

## Roadmap

- [x] **Milestone 1 (Core Rust Engine):** Bipolar hypergraph model, 3 gradual semantics (`DF-QuAD`, `Quadratic Energy`, `Euler-based`), Dung (`Grounded`, `Preferred`, `Stable`) compiler, Minimal Premise Knockout search, and `atlas-cli`.
- [x] **Milestone 2 (`PhilArgs-16` Global Philosophy Corpus):** Bidirectional `.argdown` bridge, 16 strict-span passages across Western, Indian Buddhist, Islamic, and Classical Chinese traditions, and 8 rival interpretive lenses (ongoing community expansion toward `PhilArgs-50`).
- [x] **Milestone 3 (Neuro-Symbolic Pipeline):** Deterministic span grounder, `DeBERTa-v3` NLI enthymeme scorer, multi-provider LLM JSON extractor (`Groq`, `OpenAI`, `Anthropic`, `Ollama`), and FastAPI service.
- [x] **Milestone 4 (Hermeneutic Prism):** Hungarian bipartite graph aligner over `BGE` embeddings, curated rival lenses, dual-provider `POST /compare-text` endpoint, and interactive **Hermeneutic Prism** comparator.
- [x] **Milestone 5 (60fps Wasm Workbench & v0.3.0 Release):** Split primary-text reader, ELK layered React Flow hypergraph canvas, `atlas-wasm` zero-backend multi-semantics solver, live SVG Tipping Curve, offline `.argdown`/JSON export, shareable URLs, GitHub Actions CI, and 4-part ablation suite.

## Contributing and citation

Want to add Berkeley's *Master Argument*, Leibniz's *Principle of Sufficient Reason*, or Nyaya five-member syllogisms? Follow the five-minute `.argdown` guide in [CONTRIBUTING.md](CONTRIBUTING.md).

If you use Argument Atlas or `PhilArgs-16` in academic work, see [CITATION.cff](CITATION.cff) (GitHub renders a **Cite this repository** button automatically).

## Author and license

Created by **Bunlong Prak (Nate)** ([@Bunlong-Prak](https://github.com/Bunlong-Prak)). Released under the [MIT License](LICENSE).
