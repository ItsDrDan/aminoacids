# Peptide Party: Amino Acids & Proteins (CHEM 3B)

Interactive study game by Dr. Dan (ItsDrDan) for the CHEM 3B amino acids and proteins unit.

- **Amino Acids & R Groups**: names, 3- and 1-letter codes, side-chain classes, zwitterions and charge (pH 7.4, pH = pI, below/above pI)
- **Condense & Hydrolyze**: build peptides by removing H₂O; cut peptide bonds by adding H₂O. Lab embed (CHEM 3B Exp 12 Part A, the class peptide): `?embed=1&mode=build&seq=Gly-Ala-Ser&task=join|cut` (join: the chain is on the bench, add the last amino acid; cut: break the bond to the last one; posts done id `join-gly-ala-ser` / `cut-gly-ala-ser`; Show Answer after 3 tries; checks in `tools/check-pepembed.js`)
- **Codon Decoder**: translate mRNA with the codon chart, anticodons, mutations
- **Name That Peptide**: N- to C-terminus naming, -yl names, one-letter sequences
- **Protein Structure**: primary, secondary (α-helix, β-sheet), tertiary, quaternary
- **R-Group Interactions**: salt bridges, hydrogen bonds, disulfide bonds, hydrophobic interactions, denaturation
- **Zwitterion & pH**: in a 3-D model kit (black C, white H, red O, blue N, pink R for a generic side chain), starting with a general amino acid (R group) and then real ones, move H⁺ from –COOH to –NH₂, or add or remove H⁺ for low and high pH; set the formal charges and give the net charge (CHEM 3B Exp 11 Part A). Lab embed: `?embed=1&mode=zw&aa=r|gly|…&form=zw|base|acid` (`aa=r` is the generic amino acid with a pink R ball) (kit engine in `assets/kit3d.js`; checks in `tools/check-zwitterion.js`)
- **Nucleic Acid Bench**: line up two bases and draw each hydrogen bond (A–T 2, G–C 3; A–C clash: no H bonds), and join 2–8 nucleotides into a strand (one water out per phosphodiester bond), label the 5′ and 3′ ends, and build the partner strand (choose each complementary base, turn it antiparallel, label its ends) (CHEM 3B Exp 15 A.3 and A.4). Lab embed: `?embed=1&mode=na&task=pair&bases=AT|GC|AC` or `task=strand&seq=<2–8 of ACGT>` (the CHEM 3B lab sends each student's own 8-base strand; posts done id `pair-at` / `strand-<seq>`; Show Answer after 3 tries; checks in `tools/check-naembed.js`)
- **Exam Practice**: final-exam style questions from Final Boss

Side chains follow the CHEM 3B Exam #3 Reference Sheet. Single self-contained `index.html`; works on GitHub Pages and embedded in Canvas.

Current version: **11.5** (2026-12-30).
- 11.3 (2026-12-15): Desktop layout (1100 px and wider). The mode list runs down the left and the question card sits beside it, so a question and Check show on the first screen (the card starts at about 350 px instead of 736). Phones and tablets are unchanged.
- 11.1 (2026-12-08): OpenStax-style equations. "Why it's right" text and reasons put peptide counts (4 × 3 × 2 × 1 = 24), formal charges and molar masses on their own centered lines, also in Exam Practice (shared `games/brand/mathfmt.v1.js`, display only; codon changes like GCU → GCC stay in the sentence). Test: `node tools/check-mathfmt.js` (every mode + all Exam Practice items; also run by `run-checks.js`).
- v11.4.0 (2026-12-30): 🎬 **Watch It Happen** button (shared `games/brand/watch.v1.js`): amino acids and pH, disulfide bonds, and protein denaturation or hydrolysis. The animations live in the textbook repos; edit them there.
- v11.5.0 (2026-12-30): **Watch It Happen** adds making an amide bond (condensation), and DNA to mRNA to protein.
- v11.5.1 (2026-12-31): Cysteine is **nonpolar**, to match the CHEM 3B textbook and lab manual (Appendix E): its S–H bond is only slightly polar and barely hydrogen bonds. The feedback and the Reference table say that some other books list it as polar. Cys + Cys is still only ever a disulfide bond.
