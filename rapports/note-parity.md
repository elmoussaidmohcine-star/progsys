# Parity of π(x) in O(x^(4/9+ε)): a claim to be checked

> **Notice (4 December 2026).** The headline exponent 4/9 is superseded by 3/7, implemented and measured: see the update paragraph below, `rapport-07.md` and `rapport-09.md`. This note has not yet been rewritten around 3/7.

Date: 4 December 2026. Status: unreviewed working note. Source material: `rapports/rapport-05.md`, `rapports/rapport-06.md` (in French), program `rapports/c/parite.c`, short version `rapports/scripts/parite.py`.

## 1. Statement

**Claim.** Assume the divisor summatory function D(y) = Σ_{n ≤ y} τ(n) can be computed in O_ε(y^(1/3+ε)) operations and negligible space. Then π(x) mod 2 can be computed in O_ε(x^(4/9+ε)) operations and O(x^(4/9)) words of memory, deterministically and without any list of primes as input.

Operations are arithmetic operations on integers of O(log x) bits. The exponent to compare with is 7/15 (Lelechenko 2013). 4/9 ≈ 0.444, 7/15 ≈ 0.467.

All ingredients are known. The only thing claimed is the combination and the resulting exponent. Our literature search was short (section 9), so novelty is unconfirmed. If new, this is a minor improvement of a 2013 result.

**Update, same day.** The 3/7 setting discussed in sections 5 and 6 has since been implemented in `rapports/c/parite.c` (D₀ = 0.6·x^(2/7), table up to 2·x^(2/5), τ sieved in blocks). On 4 cores, idle machine, single runs: 10^17 0.74 s, 10^18 1.94 s, 10^19 5.30 s, 10^20 14.7 s, 10^21 40.2 s. Successive ratios 2.6, 2.7, 2.8, 2.7; 10^(3/7) ≈ 2.68. This supersedes the wall-clock remark in point 2 of section 6, which was made with an untuned experimental copy. See `rapports/rapport-07.md`.

**Warning.** Re-deriving the cost for this note showed that the balance argument of the original appendix is wrong, in the direction that 4/9 is true but not the optimum of this scheme: the same algorithm with other parameters appears to give 3/7. See sections 5 and 6. We have kept 4/9 as the headline because it is the only exponent backed by the program's default parameters and by the timing tables.

## 2. Ingredients and sources

1. **Identity mod 4.** D.H.J. Polymath, *Deterministic methods to find primes*, Math. Comp. 81 (2012), arXiv:1009.3956, section 2, eq. (2.1): 2^ω(n) = Σ_{d²|n} μ(d) τ(n/d²). Since 2^ω(n) is 1 for n = 1, 2 for prime powers and a multiple of 4 otherwise,

       F(x) := Σ_{n ≤ x} 2^ω(n) ≡ 1 + 2 Σ_{j ≥ 1} π(x^(1/j))  (mod 4),
       F(x) = Σ_{d ≤ √x} μ(d) D(⌊x/d²⌋).

   Polymath states this for intervals and obtains time O(N^(1/2−c+o(1))) for an unspecified c > 0 (their Theorem 1.2).
2. **D(y) in y^(1/3+o(1)).** Sketched in Polymath, section 2.1 ("We sketch the details"). A detailed algorithm is attributed to R. Sladkey, arXiv:1206.3369, by both Lelechenko and Li (Li: "O(N^(1/3))-time, O(log n)-space"). We have not read Sladkey's paper ourselves in full; we rely on these two citations.
3. **Splitting the d-sum and regrouping large d by m.** Polymath section 2, eq. (2.3); A. Lelechenko, arXiv:1305.1639, Theorem 5 and Example 13, which give exponent 7/15 for Σ 2^ω(n) by computing each Mertens value independently in y^(2/3) (Deléglise–Rivat).
4. **One sieve table of μ and M shared by all Mertens evaluations.** J. Pawlewicz, *Counting square-free numbers*, arXiv:1107.4890 (the x^(2/5) algorithm), as described in Hirsch–Kessler–Mendlovic, arXiv:2212.09857, section 5.5. We know Pawlewicz's paper only through that description.

## 3. Algorithm

Parameters D₀ = x^(1/3), U = x^(4/9).

- **Step 1 (tables).** Sieve μ(n) and M(n) = Σ_{k ≤ n} μ(k) for n ≤ U. Sieve τ(m) for m ≤ x/D₀².
- **Step 2 (small d).** S₁ = Σ_{d ≤ D₀} μ(d) D(⌊x/d²⌋), one hyperbola count per squarefree d.
- **Step 3 (large d).** S₂ = Σ_{m ≤ x/(D₀+1)²} τ(m) · [M(⌊√(x/m)⌋) − M(D₀)].
- **Step 4 (each M(y)).** If y ≤ U, read the table. Otherwise use M(v) = 1 − Σ_{i ≥ 2} M(⌊v/i⌋) for v = ⌊y/k⌋, k = ⌊y/U⌋ down to 1, grouping equal quotients; values ≤ U come from the table, the others are ⌊y/(ki)⌋ with ki ≤ y/U and are already known.
- **Step 5 (finish).** F = S₁ + S₂. Then π(x) ≡ (F − 1)/2 − Σ_{j ≥ 2} π(⌊x^(1/j)⌋) (mod 2), the sum running over all j with x^(1/j) ≥ 2. Each π(⌊x^(1/j)⌋) is computed by a standard x^(3/4)-type table method.

The program does all arithmetic modulo 2^64 and uses only F mod 4. Its routine for D is a walk along the convex hull of the lattice points above uv = y, by descent in the Stern–Brocot tree.

## 4. Cost analysis

**Correctness of step 3.** D(⌊x/d²⌋) = Σ_{m ≤ x/d²} τ(m), so

    Σ_{d > D₀} μ(d) D(⌊x/d²⌋) = Σ_m τ(m) Σ_{D₀ < d ≤ √(x/m)} μ(d) = Σ_m τ(m) [M(⌊√(x/m)⌋) − M(D₀)].

The inner sum is empty unless ⌊√(x/m)⌋ ≥ D₀ + 1, i.e. m ≤ x/(D₀+1)² < x^(1/3).

**Step 1.** Linear sieve to U: O(U) time and words. τ up to x^(1/3): O(x^(1/3) log x). Total O(x^(4/9)). D₀ ≤ U, so μ(d) and M(D₀) are available.

**Step 2.** With cost C_ε y^(1/3+ε) per D(y):

    Σ_{d ≤ D₀} (x/d²)^(1/3+ε) ≤ x^(1/3+ε) Σ_{d ≤ D₀} d^(−2/3) ≤ 3 x^(1/3+ε) D₀^(1/3) = 3 x^(4/9+ε).

**Step 4, one value M(y), y > U.** Evaluating the recurrence at v costs O(√v) (at most 2√v distinct quotients). Hence

    cost(M(y)) ≤ c Σ_{k ≤ y/U} √(y/k) ≤ 2c √y · √(y/U) = 2c · y/√U.

The buffer has y/U ≤ √x/U = x^(1/18) entries.

**Step 3, all values.** Each m costs O(1) plus, only if √(x/m) > U, the recurrence. The appendix of report 5 bounds this by summing y/√U over all m:

    Σ_{m ≤ x^(1/3)} √(x/m)/√U ≤ 2 √x · x^(1/6) / x^(2/9) = 2 x^(4/9).

This is a valid upper bound (for y ≥ √U the quantity y/√U is at least 1). It is not tight: the recurrence is needed only for m < x/U² = x^(1/9), which gives

    x^(1/3) + Σ_{m < x^(1/9)} √(x/m)/√U ≤ x^(1/3) + 2 √x · x^(1/18) / x^(2/9) = 3 x^(1/3).

**Step 5.** π(⌊x^(1/2)⌋) costs O(x^(3/8)) time and O(x^(1/4)) space; there are O(log x) smaller terms.

**Total.** O(x^(4/9+ε)) time, dominated by steps 1 and 2; O(x^(4/9)) words, the table of step 1. Under the stated hypothesis on D we find no error in the claim as an upper bound.

## 5. The balance argument, and why it does not hold as written

Report 5 argues: with D₀ = x^a, step 2 costs x^((1+a)/3); steps 1 and 3, for the best U, cost x^(2(1−a)/3) (from U = x^(1−a)/√U, the loose bound above); equality gives a = 1/3, U = x^(4/9).

With the tight count of section 4 the cost exponents, for D₀ = x^a and U = x^u (u ≥ a), are

| part | exponent |
|---|---|
| sieve table | u |
| hyperbolas, d ≤ D₀ | (1+a)/3 |
| one table look-up per m ≤ x/D₀² | 1 − 2a |
| Mertens recurrences, m < x/U² | 1 − 3u/2 |

So at a = 1/3 any U between x^(10/27) and x^(4/9) gives time x^(4/9+ε); U = x^(4/9) is not forced, and memory could be O(x^(10/27)). More importantly, the minimum over (a, u) is at a = 2/7, with any u in [8/21, 3/7]: all four exponents are then ≤ 3/7. The binding terms are the number of hyperbolas and the number of m, not the Mertens recurrences.

## 6. Points to check

1. **Gap in the original appendix (found while writing this note).** The bound for step 3 is loose and the balance argument built on it is wrong. Consequence: the algorithm of section 3, unchanged except for D₀ = x^(2/7) and U = x^(3/7), appears to run in O(x^(3/7+ε)) time and O(x^(3/7)) space, with no batch Mertens computation. This is a paper count made on the day of writing; it needs an independent check. If correct, the right claim is 3/7, and 4/9 is merely what the default parameters achieve.
2. **Quick test of point 1** (our own runs on an experimental copy of the program with adjustable exponents, 4 cores, single runs; not from the reports and not comparable with their tables). Default parameters, time of step 1 / step 2 / step 3 in seconds: 10^15: 0.03 / 0.18 / 0.02; 10^16: 0.08 / 0.50 / 0.04; 10^17: 0.29 / 1.40 / 0.08; 10^18: 0.67 / 3.91 / 0.16; 10^19: 2.30 / 11.36 / 0.35. Step 3 grows by about 2.1 per decade, consistent with x^(1/3) and not with x^(4/9). With a = 2/7, u = 3/7, total times were 0.51, 1.50, 4.24, 12.09, 36.05 s for 10^15 … 10^19, against 0.23, 0.63, 1.78, 4.77, 14.07 s with the defaults; parities agreed. So the 3/7 setting is slower in practice at these sizes (the per-m work, a 128-bit division and square root plus the τ sieve, has a large constant), and its measured growth, about 2.9 to 3.0 per decade, does not show the exponent 3/7. The operation count supports 3/7; the wall-clock does not confirm it.
3. **Hypothesis on D versus the program.** The proof assumes a published y^(1/3+ε) algorithm. The program uses a Stern–Brocot convex-hull walk; the reports give no proof that this particular routine takes O(y^(1/3+ε)) steps, and do not establish that it is Sladkey's algorithm. The timings of step 2 (factor about 2.8 per decade) are consistent with it.
4. **Comparison with Lelechenko.** His Theorem 2 concerns intervals [a, b] ⊂ [x, 2x] of length ≤ x^(1/2+c), with bound x^(max(c, 7/15)+ε). The directly comparable statement is his Example 13 (Σ 2^ω(n) in x^(7/15+ε)). Our arithmetic: feeding his Theorem 5 with a Mertens exponent 3/5 (Helfgott–Thompson) or 1/2 (Hirsch–Kessler–Mendlovic) gives 6/13 and 5/11, both still above 4/9.
5. **Memory unit.** O(x^(4/9)) is in words; the program stores M in 32-bit entries.

## 7. Variants (not implemented, not verified)

The following figures are paper counts from report 6. None has been programmed.

| Mertens tool | D in N^(1/3) | D in N^(9/28) |
|---|---|---|
| shared table (implemented for the left column only) | 4/9 ≈ 0.444 | 19/43 ≈ 0.442 |
| batch Mertens of Hirsch–Kessler–Mendlovic, section 5.5 | 3/7 ≈ 0.429 | 14/33 ≈ 0.424 |

- Second row: the large-d side is costed at one operation per m, x^(1−2a), balanced against x^((1+a)/3) (a = 2/7) or against x^(9/28 + 5a/14) (a = 19/66). HKM give only a sketch of the batch computation.
- By point 1 of section 6, the first row is probably an artefact of the loose bound: with the tight count the shared table alone would give the second row's exponents. Unverified.
- Right column: D. Li, arXiv:2609.29949v1 (September 2026). That algorithm is randomized (expected time), uses N^(9/28+o(1)) space, and the paper carries the disclosure "The core contribution is due to LLMs". We have not checked it.
- Report 6 argues that 3/7 is a barrier for this scheme: each small d costs at least one hyperbola count and each m at least one operation.

## 8. Experimental evidence

Machine: 4 cores, 15 GB. No primes are given as input.

Report 5 (program before parallelisation):

| x | π(x) mod 2 | time |
|---|---|---|
| 10^13 | 1 | 0.05 s |
| 10^15 | 1 | 0.40 s |
| 10^16 | 1 | 1.2 s |
| 10^17 | 1 | 3.2 s |
| 10^18 | 0 | 9.0 s |
| 10^19 | 1 | 26 s |

Measured exponent of the time between 10^15 and 10^19: 0.45.

Report 6 (128-bit input, 4 cores, table capped at 1.2 × 10^9 entries, 7 GB):

| x | computed π(x) mod 2 | published π(x) | time (4 cores) |
|---|---|---|---|
| 10^19 | 1 | 234 057 667 276 344 607 | 8 s |
| 2^64 | 1 | 425 656 284 035 217 743 | 11 s |
| 10^20 | 0 | 2 220 819 602 560 918 840 | 24 s |
| 10^21 | 0 | 21 127 269 486 018 731 928 | 69 s |
| 10^22 | 0 | 201 467 286 689 315 906 290 | 275 s |
| 10^23 | 1 | 1 925 320 391 606 803 968 923 | 944 s |

Successive time ratios from 10^20: 2.9, 4.0, 3.4; the expected ratio at 4/9 is 10^(4/9) ≈ 2.8. From 10^21 on the memory cap prevents the ideal table size, so the program no longer follows 4/9.

Verified parities: π(10^n) for n = 1, …, 23; π(2^64), π(2^66), π(2^67), π(2^68). Other checks (report 5): D(n) against the direct sum for 3 500 values of n; parity against a sieve for 34 420 computations (x ≤ 300 000, four threshold settings); D beyond 2^64 against exact arithmetic on seven values (report 6).

**The published values of π(10^n) and π(2^n) used for these checks were quoted from memory of the standard tables and were not re-read at source.**

One bug was found and fixed (report 6): the loop over j in step 5 stopped at j = 63, so results for x ≥ 2^64 were wrong whenever an odd number of terms π(2) = 1 was missing. Results for x ≤ 10^19 were unaffected.

## 9. Limitations

- **Literature search.** About thirteen web queries, three arXiv searches, and partial reading of four papers. Not finding 4/9 (or 3/7) proves nothing; such a result could sit in a thesis, a talk or a forum. A web page (hexagonmath.org) announcing parity of π(x) in time x^(o(1)) could not be read and is not relied upon.
- **Proof.** Conditional on the cost of D; the ε is inherited from it. No lower bound and no optimality claim.
- **Experiments.** Timings are single runs on one machine. They are consistent with 4/9 up to 10^21 but cannot separate 4/9 from 7/15 or 3/7 with confidence.
- **One bit only.** The method gives π(x) mod 2. Our count for π(x) mod 3 by the analogous route (τ₃ in place of τ) is x^(5/9), above √x, and is itself unverified.
- **Intervals.** Parity of the number of primes in [a, b] follows from two evaluations; this was not programmed.

## 10. Questions to the reader

1. Is the cost analysis of section 4 correct, and is the corrected balance of section 5 (exponent 3/7 with the shared table alone) correct?
2. Is the exponent 4/9, or 3/7, for the parity of π(x) already known, published or folklore?
3. Is T. Oliveira e Silva's unpublished "Efficient Computation of the Parity of the Prime Counting Function" relevant? It is cited as "in preparation" in Sladkey (2012) according to our reports; we found no published version or preprint and do not know its content.
4. Is the Stern–Brocot hull walk used in the program covered by a published O(y^(1/3+ε)) bound?
