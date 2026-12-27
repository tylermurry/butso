export function Logo() {
  return (
    <svg
      className="logo"
      role="img"
      aria-label="Story Dice"
      viewBox="0 0 800 240"
      style={{ height: "auto", overflow: "visible" }}
    >
      <defs>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#fff9cd" />
          <stop offset=".42" stopColor="#ffdb58" />
          <stop offset="1" stopColor="#f89514" />
        </linearGradient>
        <path id="arch" d="M35 185 Q400 82 765 185" />
      </defs>
      {["#50230f", "#89401b", "#50230f", "#fff1a4", "url(#sun)"].map(
        (color, i) => (
          <text
            key={color + i}
            transform={"translate(0 " + [17, 10, 0, 0, 0][i] + ")"}
            textAnchor="middle"
            fontFamily="Lilita One"
            fontWeight="400"
            fontSize="151"
            strokeLinejoin="round"
            strokeWidth={[21, 16, 19, 5, 0][i]}
            stroke={color}
            fill={color}
          >
            <textPath href="#arch" startOffset="50%">
              Story Dice
            </textPath>
          </text>
        ),
      )}
    </svg>
  );
}
