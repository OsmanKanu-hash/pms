// The picture on the sign-in page's green panel: a hen with her eggs and chicks
// on a hill at sunrise, the hen house behind. Decoration only, so screen
// readers skip it. The light comes from the sun on the right, so shade falls
// on the left and underneath. Colours are the .scene-* rules in shell.css.
const HEN = "M190 50C195 26 232 22 241 52C246 74 237 92 241 118C247 168 214 233 140 235C70 236 28 196 22 140C18 104 4 84 -8 56C18 58 34 70 45 88C47 70 41 52 35 36C62 48 79 76 89 104C105 122 130 122 150 108C176 92 184 74 190 50Z";
const EGG = "M0 -21C10 -21 17 -5 17 6C17 16 9 21 0 21C-9 21 -17 16 -17 6C-17 -5 -10 -21 0 -21Z";
const FENCE_POSTS = [20, 84, 148, 212, 276, 340];

function Chick({ x, y, flip = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path className="scene-leg" d="M-5 22V34M7 22V34" />
      <path className="scene-chick" d="M-30 -4C-22 2 -14 0 -6 -6C-4 -26 26 -28 28 -6C29 4 25 8 24 14C20 28 -14 30 -22 14C-25 8 -28 4 -30 -4Z" />
      <path className="scene-chick-wing" d="M-12 6C-4 2 6 4 9 8C5 18 -8 18 -12 6Z" />
      <path className="scene-beak" d="M27 -10L38 -5L27 -1Z" />
      <circle className="scene-eye" cx="17" cy="-9" r="2.6" />
    </g>
  );
}

// The same hills behind the sign-in card, in the colours .login-hills gives them.
export function Hills() {
  return (
    <svg className="login-hills" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 70C140 20 280 20 430 80C600 146 760 30 1000 60V300H0Z" />
      <path d="M0 130C180 170 330 170 520 126C700 86 850 120 1000 170V300H0Z" />
      <path d="M0 226C220 180 420 200 600 222C780 244 900 216 1000 206V300H0Z" />
    </svg>
  );
}

export default function FarmScene() {
  return (
    <svg className="login-scene" viewBox="0 0 800 700" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="scene-hen-shape"><path d={HEN} /></clipPath>
      </defs>

      <circle className="scene-glow" cx="590" cy="262" r="150" />
      <circle className="scene-glow" cx="590" cy="262" r="108" />
      <circle className="scene-sun" cx="590" cy="262" r="70" />

      <path className="scene-hill-far" d="M-400 330C-200 250 -60 262 80 300C220 338 330 246 470 268C600 288 690 330 820 286C960 240 1080 280 1200 300V700H-400Z" />
      <path className="scene-hill-mid" d="M-400 400C-180 330 40 330 210 372C380 414 520 336 680 344C860 354 1000 410 1200 370V700H-400Z" />

      {/* The hen house */}
      <g transform="translate(548 236)">
        <path className="scene-wall-shade" d="M0 62L46 14L92 62V122H0Z" />
        <path className="scene-wall" d="M92 62H206V122H92Z" />
        <path className="scene-roof" d="M46 4L-10 62L0 70L46 24L92 70H216L170 4Z" />
        <path className="scene-roof-light" d="M46 4H170L216 70H92Z" />
        <path className="scene-lit" d="M112 82H134V102H112ZM150 82H172V102H150Z" />
        <path className="scene-door" d="M30 122V88C30 72 62 72 62 88V122Z" />
      </g>

      {/* Fence */}
      <g className="scene-fence">
        <path d="M-400 408H356M-400 432H356" />
        {FENCE_POSTS.map((x) => <path key={x} d={`M${x} 392V456`} />)}
      </g>

      <path className="scene-hill-near" d="M-400 470C-160 420 120 414 330 452C540 490 680 440 860 432C1000 426 1100 450 1200 460V700H-400Z" />
      <path className="scene-ground" d="M-400 610C-100 560 180 556 420 580C640 602 820 572 1200 590V700H-400Z" />

      {/* The hen, her shadow falling away from the sun */}
      <ellipse className="scene-shadow" cx="256" cy="610" rx="170" ry="15" />
      <g transform="translate(140 292) scale(1.16)">
        <path className="scene-leg is-hen" d="M118 226V270M118 270L100 276M118 270L138 276M156 226V270M156 270L138 276M156 270L176 276" />
        <path className="scene-comb" d="M192 42C180 18 198 6 206 21C207 -2 226 0 224 19C233 4 249 14 238 42Z" />
        <path className="scene-hen" d={HEN} />
        <g clipPath="url(#scene-hen-shape)">
          <path className="scene-hen-shade" d="M-20 40C10 120 30 190 120 206C180 214 220 190 250 150V250H-20Z" />
        </g>
        <path className="scene-hen-wing" d="M72 136C102 120 160 126 190 148C182 172 160 186 136 188C142 182 145 177 146 172C126 184 104 180 92 170C100 169 106 166 110 162C92 162 78 152 72 136Z" />
        <path className="scene-beak" d="M240 50L268 62L240 72Z" />
        <path className="scene-comb" d="M236 72C248 74 250 98 241 101C231 100 229 82 236 72Z" />
        <circle className="scene-eye" cx="222" cy="53" r="4.6" />
      </g>

      {/* Nest */}
      <g transform="translate(580 582)">
        <ellipse className="scene-shadow" cx="-8" cy="30" rx="98" ry="12" />
        {[[-34, -6, -12], [2, -14, 4], [37, -5, 14]].map(([x, y, turn]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(1.25)`}>
            <path className="scene-egg" d={EGG} />
            <path className="scene-egg-shade" d="M-10 -14C-14 -6 -17 0 -17 6C-17 16 -9 21 0 21C6 21 11 19 14 15C2 18 -12 10 -10 -14Z" />
          </g>
        ))}
        <path className="scene-nest" d="M-84 2C-50 16 50 16 84 2C82 24 58 34 0 34C-58 34 -82 24 -84 2Z" />
        <path className="scene-straw" d="M-92 0L-52 18M-70 24L-20 14M-34 28L24 16M4 28L62 14M40 26L92 -2M-60 10L-8 26M16 12L56 24" />
      </g>

      <Chick x={432} y={572} />
      <Chick x={724} y={566} flip />
    </svg>
  );
}
