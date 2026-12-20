// Paths follow the same Aries-to-Pisces order as signs.
const symbols = [
  [
    "#ef6654",
    "M12 21V11C12 1 2 1 3 8Q3 12 6 12M12 11C12 1 22 1 21 8Q21 12 18 12",
  ],
  ["#20a475", "M4 3Q12 14 20 3M19 14A7 7 0 1 1 5 14A7 7 0 1 1 19 14"],
  ["#f49a12", "M5 3Q12 6 19 3M5 21Q12 18 19 21M9 5V19M15 5V19"],
  [
    "#4487ec",
    "M21 7C17 2 4 3 4 9a3.3 3.3 0 1 0 6.6 0Q10 4 5 7M3 17C7 22 20 21 20 15a3.3 3.3 0 1 0-6.6 0Q14 20 19 17",
  ],
  [
    "#ff823e",
    "M10 16A4 4 0 1 1 2 16A4 4 0 1 1 10 16C10 11 4 3 13 3C23 3 12 18 17 20Q20 21 22 17",
  ],
  [
    "#17a499",
    "M2 4Q5 4 5 8V18M5 9C5 2 10 2 10 7V18M10 9C10 2 15 2 15 7V15Q15 20 21 21M12 21C22 18 24 7 16 10",
  ],
  ["#ce68b2", "M3 20H21M3 15H9A6 6 0 1 1 15 15H21"],
  [
    "#8455d5",
    "M2 5Q4 5 4 8V18M4 9C4 2 9 2 9 7V18M9 9C9 2 14 2 14 7V15Q14 20 21 18L19 16M21 18L19 21",
  ],
  ["#ed6179", "M4 20L20 4M11 4H20V13M4 10L14 20"],
  [
    "#5086ce",
    "M2 4Q6 3 6 8V17L11 5Q13 1 14 6L15 15C17 24 24 15 20 13Q17 11 15 15L10 21",
  ],
  [
    "#7755ef",
    "M2 10L7 6 10 10 15 6 18 10 22 7M2 18L7 14 10 18 15 14 18 18 22 15",
  ],
  ["#288fdb", "M5 3Q13 12 5 21M19 3Q11 12 19 21M4 12H20"],
];

export function glyph(index) {
  const [color, path] = symbols[index];
  return `<svg aria-hidden="true" class="glyph" style="--color:${color}" viewBox="-5 -5 34 34">
    <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}
