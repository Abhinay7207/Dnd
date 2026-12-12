interface ScallopedDividerProps {
  fill?: string;
  flip?: boolean;
}

export function ScallopedDivider({ fill = 'var(--bg-alt)', flip = false }: ScallopedDividerProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: '100%',
        overflow: 'hidden',
        lineHeight: 0,
        transform: flip ? 'rotate(180deg)' : undefined,
        marginTop: '-1px',
        marginBottom: '-1px',
      }}
    >
      <svg
        viewBox="0 0 1200 44"
        preserveAspectRatio="none"
        style={{ width: '100%', height: '28px', display: 'block' }}
      >
        <path
          d="
            M0,44 L0,20
            Q30,0 60,20 Q90,40 120,20
            Q150,0 180,20 Q210,40 240,20
            Q270,0 300,20 Q330,40 360,20
            Q390,0 420,20 Q450,40 480,20
            Q510,0 540,20 Q570,40 600,20
            Q630,0 660,20 Q690,40 720,20
            Q750,0 780,20 Q810,40 840,20
            Q870,0 900,20 Q930,40 960,20
            Q990,0 1020,20 Q1050,40 1080,20
            Q1110,0 1140,20 Q1170,40 1200,20
            L1200,44 Z
          "
          fill={fill}
        />
      </svg>
    </div>
  );
}
