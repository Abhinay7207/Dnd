interface TeddyMascotProps {
  className?: string;
  size?: number;
  withBalloon?: boolean;
  label?: string;
}

export function TeddyMascot({
  className = '',
  size = 156,
  withBalloon = true,
  label = "Carl's D&D friendly teddy bear mascot holding a pastel balloon",
}: TeddyMascotProps) {
  return (
    <svg
      width={size}
      height={size * 1.18}
      viewBox="0 0 220 260"
      className={className}
      role="img"
      aria-label={label}
    >
      {withBalloon && (
        <g>
          {/* Balloon string */}
          <path
            d="M174 88 Q166 122 158 148"
            stroke="#8c6b63"
            strokeWidth="2.5"
            strokeDasharray="4 3"
            fill="none"
            strokeLinecap="round"
          />
          {/* Pastel Balloon */}
          <ellipse cx="176" cy="54" rx="28" ry="34" fill="#ffa0b5" />
          <ellipse cx="166" cy="40" rx="8" ry="12" transform="rotate(-20 166 40)" fill="#fff4ef" opacity="0.7" />
          <polygon points="172,87 180,87 176,93" fill="#f6a6b8" />
        </g>
      )}

      {/* Soft ground shadow */}
      <ellipse cx="102" cy="242" rx="64" ry="12" fill="rgba(91, 58, 52, 0.12)" />

      {/* Ears */}
      <circle cx="58" cy="72" r="22" fill="#e5be9e" stroke="#5b3a34" strokeWidth="3" />
      <circle cx="58" cy="72" r="11" fill="#f6a6b8" />
      <circle cx="146" cy="72" r="22" fill="#e5be9e" stroke="#5b3a34" strokeWidth="3" />
      <circle cx="146" cy="72" r="11" fill="#f6a6b8" />

      {/* Body */}
      <ellipse cx="102" cy="182" rx="52" ry="56" fill="#e5be9e" stroke="#5b3a34" strokeWidth="3" />
      {/* Stitched tummy patch */}
      <ellipse cx="102" cy="186" rx="34" ry="38" fill="#fff4ef" />
      <ellipse
        cx="102"
        cy="186"
        rx="29"
        ry="33"
        fill="none"
        stroke="#f6a6b8"
        strokeWidth="2.2"
        strokeDasharray="5 4"
      />
      {/* Tiny heart on tummy */}
      <path
        d="M102 199 C102 199 90 190 90 182 C90 177 94 174 98 174 C100 174 102 176 102 178 C102 176 104 174 106 174 C110 174 114 177 114 182 C114 190 102 199 102 199 Z"
        fill="#ffa0b5"
      />

      {/* Arms */}
      <ellipse
        cx="52"
        cy="166"
        rx="18"
        ry="27"
        transform="rotate(28 52 166)"
        fill="#e5be9e"
        stroke="#5b3a34"
        strokeWidth="3"
      />
      <ellipse
        cx="150"
        cy="158"
        rx="18"
        ry="27"
        transform="rotate(-36 150 158)"
        fill="#e5be9e"
        stroke="#5b3a34"
        strokeWidth="3"
      />

      {/* Feet */}
      <ellipse cx="72" cy="228" rx="22" ry="17" fill="#e5be9e" stroke="#5b3a34" strokeWidth="3" />
      <ellipse cx="72" cy="229" rx="12" ry="9" fill="#f6a6b8" />
      <ellipse cx="132" cy="228" rx="22" ry="17" fill="#e5be9e" stroke="#5b3a34" strokeWidth="3" />
      <ellipse cx="132" cy="229" rx="12" ry="9" fill="#f6a6b8" />

      {/* Head */}
      <circle cx="102" cy="108" r="46" fill="#e5be9e" stroke="#5b3a34" strokeWidth="3" />
      {/* Snout */}
      <ellipse cx="102" cy="120" rx="22" ry="17" fill="#fff4ef" />
      {/* Eyes */}
      <circle cx="85" cy="102" r="4.8" fill="#5b3a34" />
      <circle cx="87" cy="100" r="1.7" fill="#ffffff" />
      <circle cx="119" cy="102" r="4.8" fill="#5b3a34" />
      <circle cx="121" cy="100" r="1.7" fill="#ffffff" />
      {/* Nose & smile */}
      <ellipse cx="102" cy="115" rx="7" ry="5" fill="#5b3a34" />
      <path
        d="M95 123 Q102 129 109 123"
        stroke="#5b3a34"
        strokeWidth="2.8"
        fill="none"
        strokeLinecap="round"
      />
      {/* Rosy cheeks */}
      <ellipse cx="74" cy="114" rx="8" ry="4.8" fill="#f6a6b8" opacity="0.75" />
      <ellipse cx="130" cy="114" rx="8" ry="4.8" fill="#f6a6b8" opacity="0.75" />

      {/* Pastel bow tie */}
      <path d="M88 145 L102 152 L88 159 Z" fill="#d9c8ee" stroke="#5b3a34" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M116 145 L102 152 L116 159 Z" fill="#d9c8ee" stroke="#5b3a34" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="102" cy="152" r="4.5" fill="#fde7a6" stroke="#5b3a34" strokeWidth="2" />
    </svg>
  );
}
