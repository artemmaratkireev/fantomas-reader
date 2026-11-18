# Specification for Dividing Chapters into Parts and Study Fragments

Date: November 16, 2026.
Status: Separate mandatory supplement to the main specification for the French–Russian HTML Navigator.

## 1. Main rule

Determine the number of parts separately for each chapter based on its length. It is not fixed and must not be carried over from the previous chapter. Each part must contain exactly 22 coherent study fragments. All fragments should be approximately equal in length, with a target of about 10 French words per fragment.

Hierarchy: chapter → variable number of parts → exactly 22 fragments per part → original text, pronunciation, translation, and explanation for each fragment.

One fragment is one data element, `D[i]`, not one line on the screen or one display mode. Showing the original, pronunciation, and translation in sequence does not turn one fragment into three.

## 2. What is fixed and what varies

Fixed:

- Exactly 22 study fragments per part, including the last part.
- A target of about 10 words of French source text per fragment.
- Approximately equal fragment lengths and comparable part lengths.
- The original order and completeness of the text.

Variable:

- The number of parts in the chapter.
- The actual number of words in a fragment, within reasonable limits.
- The specific semantic boundaries of fragments and parts.

Calculate Chapters 15, 16, 20, and all other chapters independently. Longer chapters generally need more parts and shorter chapters fewer. Different chapters may happen to have the same number of parts. What is prohibited is assigning a fixed number without calculation, not arriving at the same result independently.

## 3. Fragment length

The target is about 10 words of French source text. The usual working range is 8–12 words. This does not mean that every fragment must have exactly ten words. Choose boundaries based on syntax and meaning:

- Prefer the end of a sentence, a line of dialogue, a subordinate clause, or a natural unit of meaning.
- Do not split a word or a token containing an apostrophe or hyphen.
- Where possible, keep names, forms of address, fixed expressions, articles with their nouns, and closely connected grammatical groups intact.
- Do not end a frame with a lone article or preposition, a form of address separated from its name, or the start of a phrase if the boundary can be moved naturally.
- Do not combine several independent lines of dialogue or sentences just to meet the word count.
- Do not routinely make 20–40-word fragments out of long sentences or paragraphs.

Short, complete lines of dialogue and other justified deviations are allowed. Do not use exceptions as the main way to fit the chapter into a poorly chosen number of parts.

Review every fragment longer than 12 words. If a fragment longer than 15 words is retained, explain separately why it cannot be divided naturally. Look for a better split before justifying excessive length.

## 4. Word counting

Count only the French narrative and dialogue. Exclude the chapter heading, part numbers, interface text, translation, pronunciation, and notes.

Use the same tokenization as for clickable words:

```js
const tokens = original.match(/[\p{L}\p{M}\p{N}]+(?:[’'-][\p{L}\p{M}\p{N}]+)*/gu) || [];
const wordCount = tokens.length;
```

Forms with apostrophes or hyphens, such as `c’est`, `qu’elle`, `grand-peur`, and `préparons-nous`, count as one token. Elements of a name separated by spaces count separately. Punctuation and the `***` scene separator do not count as words.

Preserve a scene separator between the relevant fragments or within its original passage. It does not occupy one of the 22 study slots and does not require an artificial translation or pronunciation.

## 5. Choosing the number of parts

1. Obtain the full chapter text and count `N`, the number of French words under the rule above.
2. Use 220 words per part only as an initial estimate: 22 fragments × about 10 words.
3. Estimate the number of parts `P` as approximately `N / 220`. For an initial candidate, round to the nearest positive integer, rounding halves up. This is a starting estimate, not the final decision.
4. Compare suitable neighboring values of `P` if the initial choice produces unnatural boundaries or noticeably uneven fragments.
5. For each candidate, plan exactly `22 × P` study fragments across the chapter. Check the average length `N / (22 × P)`, whether natural splits are possible, and how evenly the text is distributed across parts.
6. Choose the number of parts that produces fragments close to ten words, mostly in the 8–12-word range, with the most natural boundaries.
7. After editorial review, finalize the partition of the whole chapter before creating the Navigators.

If every fragment contains 8–12 words, a part contains 176–264 words. This is an arithmetic compatibility check, not permission to mechanically fill the first part at the lower limit and the last at the upper limit. Aim for comparable lengths across parts and fragments.

Do not choose the part count solely from the number of paragraphs, scenes, or existing files. Do not pick an arbitrary count and then lengthen fragments to make the chapter fit.

## 6. The last part and leftover text

The same rule applies to the last part: exactly 22 fragments of approximately the same length as those in the other parts.

Do not add a short leftover part after the regular parts. If too little or too much text remains, redistribute boundaries across the chapter and recalculate the number of parts if necessary.

Do not fill missing slots with empty frames, repetition, headings, scene separators, or invented text. Do not remove or add French words or punctuation to reach the required count.

If an unusually short or structured chapter makes it impossible both to keep exactly 22 fragments per part and to stay near ten words per fragment, explicitly describe the conflict and obtain the user's approval for an exception. Do not change the rules silently.

## 7. Editorial workflow

1. Preserve the source chapter text as the reference original.
2. Count the words and choose a provisional number of parts.
3. Mark up the whole chapter into the required multiple of 22 short fragments.
4. Review semantic boundaries manually. Treat automated splitting only as a draft.
5. Move awkward boundaries, especially those that split names, forms of address, articles from nouns, fixed expressions, or short lines of dialogue. Redistribute words between adjacent fragments without changing the total fragment count.
6. Group fragments into parts of exactly 22. Check the transitions between parts and the overall balance of lengths.
7. If natural boundaries cannot be achieved, reconsider the number of parts rather than keeping obviously awkward splits.
8. Label the parts “Part 1 of P,” “Part 2 of P,” and so on. Number the fragments in each part from 1 to 22.
9. When creating the HTML, provide each fragment with its own pronunciation, translation, and contextual explanation. Glossary hints must cover all its words.

A part boundary may fall inside a long sentence if necessary and if it coincides with a natural semantic boundary. Explain the continuation in a note. Do not present an unfinished phrase as a complete statement or add words to complete it in the source text.

## 8. Acceptance checks

Before delivering the result, verify that:

- [ ] The number of parts was calculated for this chapter, not automatically copied from another.
- [ ] Every part, including the last, contains exactly 22 nonempty study fragments.
- [ ] The total number of fragments is `22 × P`.
- [ ] The average fragment length is close to 10 words; most fragments contain 8–12 words.
- [ ] Parts have comparable lengths, with no drastically shorter final part.
- [ ] No boundary mechanically splits a word, name, or closely connected construction where it could be moved.
- [ ] All length deviations have been reviewed, and retained exceptions longer than 15 words are explained.
- [ ] Joining fragments in sequence reproduces the original without omissions, repetitions, reordering, or additions. Only differences in spacing between fragments are allowed.
- [ ] Punctuation, capitalization, ellipses, and scene separators are preserved.
- [ ] Headings and `***` have not been used as study fragments to fill the count.

In the partition report, state the chapter word count, number of parts, total number of fragments, average and minimum/maximum fragment lengths, range of part lengths, and significant exceptions.

## 9. Application to Chapter 15

The following was previously agreed for the supplied text of Chapter 15:

- 4,512 French words, excluding the heading.
- 21 parts.
- Exactly 22 fragments per part.
- 462 fragments in total.
- An average length of about 9.77 words.

The number 21 applies only to this partition of Chapter 15. It is not a requirement for Chapter 16, Chapter 20, or any other chapter.

The Navigators for Parts 1 and 2 were already created as versions 8.143 and 8.144. This document does not automatically modify them or renumber their versions. Correcting previously delivered fragment boundaries and regenerating the files require a separate request.

For new chapters, apply the editorial review in Section 7. Previously approved boundaries are not a model for reproducing mechanical splits.

## 10. Precedence and scope

For subsequent work, this specification establishes a variable number of parts per chapter and exactly 22 short, approximately equal fragments per part.

If earlier instructions allow an arbitrary number of study fragments in a new part, this document takes precedence on the fragment count. The target of about ten words, semantic coherence, source integrity, and tokenization rules still apply.

Other requirements in the main specification remain unchanged: interface, 20 pt text, colors, modes, timer, keyboard controls, stress marks, glossary coverage, and self-contained HTML operation.

Do not automatically repartition previously approved chapters or delivered files. A separate instruction from the user is required.
