// Longest palindromic substring length, one answer per input line.
//
// The grader hands this program a single file in the input directory
// (<id>.in) and expects the answers in the output directory (<id>.out).
// Outside a container, grade-local passes those directories through the
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR environment variables instead.
//
// Input lines are printable ASCII ending in LF, so a character is one byte
// and the whole file can be worked on as bytes. Case, spaces and
// punctuation are all ordinary characters: nothing is trimmed or folded.
//
// Each line is solved with Manacher's algorithm in its two-radii form:
//   d1[i] = radius count of odd palindromes centred at i
//           (the longest spans [i - d1[i] + 1, i + d1[i] - 1],
//            length 2 * d1[i] - 1)
//   d2[i] = radius count of even palindromes centred between i - 1 and i
//           (the longest spans [i - d2[i], i + d2[i] - 1],
//            length 2 * d2[i])
// Keeping the rightmost-reaching palindrome found so far lets each centre
// start from its mirror image's radius, which makes the whole scan linear
// even on a line of 5,000 identical characters. This form needs no
// separator or sentinel characters, so lines containing characters like
// ^, # or $ are handled exactly like any others.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// Longest palindromic substring length within data[start, end).
// `radii` is scratch space of at least (end - start) entries, reused
// across lines so the many-short-lines case allocates nothing per line.
function longestPalindrome(data: Buffer, start: number, end: number, radii: Int32Array): number {
  const n = end - start;
  if (n <= 1) return n;
  let best = 1;

  // Odd lengths: centre on a character.
  let left = 0;
  let right = -1; // current rightmost palindrome spans [left, right]
  for (let i = 0; i < n; i++) {
    let k = i > right ? 1 : Math.min(radii[left + right - i], right - i + 1);
    while (
      i - k >= 0 &&
      i + k < n &&
      data[start + i - k] === data[start + i + k]
    ) {
      k++;
    }
    radii[i] = k;
    const length = 2 * k - 1;
    if (length > best) best = length;
    if (i + k - 1 > right) {
      left = i - k + 1;
      right = i + k - 1;
    }
    // The whole line is already known to be a palindrome; no centre in
    // either pass can beat length n, so stop scanning.
    if (best === n) return best;
  }

  // Even lengths: centre in the gap before character i.
  left = 0;
  right = -1;
  for (let i = 0; i < n; i++) {
    let k = i > right ? 0 : Math.min(radii[left + right - i + 1], right - i + 1);
    while (
      i - k - 1 >= 0 &&
      i + k < n &&
      data[start + i - k - 1] === data[start + i + k]
    ) {
      k++;
    }
    radii[i] = k;
    const length = 2 * k;
    if (length > best) best = length;
    if (i + k - 1 > right) {
      left = i - k;
      right = i + k - 1;
    }
  }

  return best;
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

  const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
  if (!inputName) {
    throw new Error(`no .in file in ${inputDir}`);
  }
  const data = readFileSync(join(inputDir, inputName));

  // Split into lines at LF bytes. Every line ends with LF, including the
  // last, so the empty piece after the final LF is not a line. Empty
  // lines inside the file are real lines and answer 0. A final piece
  // without an LF (outside the stated contract) is still taken as a line
  // rather than silently dropped.
  const answers: string[] = [];
  let radii = new Int32Array(1024);
  let lineStart = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] !== 0x0a) continue;
    const lineLength = i - lineStart;
    if (lineLength > radii.length) {
      radii = new Int32Array(lineLength);
    }
    answers.push(String(longestPalindrome(data, lineStart, i, radii)));
    lineStart = i + 1;
  }
  if (lineStart < data.length) {
    const lineLength = data.length - lineStart;
    if (lineLength > radii.length) {
      radii = new Int32Array(lineLength);
    }
    answers.push(String(longestPalindrome(data, lineStart, data.length, radii)));
  }

  mkdirSync(outputDir, { recursive: true });
  const outputName = inputName.slice(0, -".in".length) + ".out";
  writeFileSync(join(outputDir, outputName), answers.join("\n") + "\n");
}

main();
