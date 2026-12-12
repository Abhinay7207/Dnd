const FLAG_COLORS = ['#f6a6b8', '#fde7a6', '#d9c8ee', '#f9c9a8', '#ffa0b5'];

export function BuntingStrip() {
  const flags = Array.from({ length: 24 }, (_, idx) => {
    const x = idx * 50;
    const color = FLAG_COLORS[idx % FLAG_COLORS.length];
    return { x, color, idx };
  });

  return (
    <div
      aria-hidden="true"
      style={{
        width: '100%',
        overflow: 'hidden',
        lineHeight: 0,
        pointerEvents: 'none',
      }}
    >
      <svg
        viewBox="0 0 1200 32"
        preserveAspectRatio="none"
        style={{ width: '100%', height: '24px', display: 'block' }}
      >
        <path
          d="M0 3 Q600 10 1200 3"
          stroke="var(--stitch-color)"
          strokeWidth="2"
          fill="none"
        />
        {flags.map(({ x, color, idx }) => (
          <g key={idx}>
            <polygon
              points={`${x + 4},4 ${x + 46},4 ${x + 25},29`}
              fill={color}
              stroke="rgba(91, 58, 52, 0.14)"
              strokeWidth="1"
            />
            <line
              x1={x + 12}
              y1={8}
              x2={x + 25}
              y2={24}
              stroke="rgba(255, 255, 255, 0.5)"
              strokeWidth="1.2"
              strokeDasharray="2 2"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
