import React, { useEffect, useState } from "react";

import Breeze from "./breeze";

import "./scene.css";

const Pet = ({ copy }) => {
  const [pets, setPets] = useState(0);
  useEffect(() => {
    if (!pets) {
      return;
    }
    const timer = setTimeout(() => setPets(0), 1600);
    return () => clearTimeout(timer);
  }, [pets]);
  return (
    <>
      <button
        type="button"
        className="pet"
        aria-label={copy.pet}
        onClick={() => setPets((count) => count + 1)}
      >
        <svg viewBox="0 0 50 50" shapeRendering="crispEdges" aria-hidden="true">
          <path
            className="tail"
            stroke="#ffba65"
            fill="#101117"
            d="M24 44h11v-2h-2v-5h2v-2h7v2h2v9h-2v2H24"
          />
          <path
            fill="#101117"
            stroke="#e69d58"
            d="M6 47V23h3v-5h12v4h3v4h3v5h2v16"
          />
          <path fill="#1d1e26" d="M12 29h7v2h3v4h2v10H12z" />
          <g className="head">
            <path
              stroke="#ffbd6a"
              fill="#101117"
              d="M4 18V5H3V1h2v1h2v2h2v1h2V4h6v1h2V3h2V1h2v8h1v8h-2v2H6v-1z"
            />
            <g className="eyes" fill="#ffca7a">
              <path d="M8 11h2v3H8zm9 0h2v3h-2z" />
              <path fill="#ef9578" d="M13 14h2v1h-2z" />
            </g>
            <path
              className="scarf"
              fill="#ffad45"
              d="M19 19h8v1h4v1h5v-1h4v-1h4v3h-5v2h-9v-1h-5v-1h-6z"
            />
            <path fill="#ffad45" d="M5 19h9v-1h8v4h-8v1H6z" />
          </g>
          {pets > 0 && (
            <path
              key={pets}
              className="heart"
              fill="#ffb152"
              d="M9 -4v-4h2v-1h2v2h2v-2h2v1h2v4h-2v2h-2v2h-2v-2h-2v-2z"
            />
          )}
        </svg>
      </button>
      <output className="pet-status" aria-live="polite">
        {pets > 0 && <span key={pets}>{copy.purr}</span>}
      </output>
    </>
  );
};

const stars = [
  [388, 143, 1.2],
  [1106, 154, 1.2],
  [885, 133, 0.55],
  [1040, 117, 0.45],
  [328, 111, 0.65],
  [733, 162, 0.52],
  [478, 181, 0.65],
  [1010, 193, 0.55],
  [233, 162, 0.4],
  [616, 124, 0.45],
  [801, 112, 0.35],
  [1190, 180, 0.4],
  [287, 209, 0.4],
  [674, 192, 0.4],
  [933, 167, 0.36],
];

const Star = ({ x, y, size, index }) => {
  const [offset, setOffset] = useState([0, 0]);
  const relocate = () => {
    // Each star stays in its own patch of sky and moves only between glints.
    setOffset([
      Math.round(Math.random() * 86 - 43),
      Math.round(Math.random() * 36 - 18),
    ]);
  };
  return (
    <g
      transform={`translate(${x + offset[0]} ${y + offset[1]}) scale(${size})`}
    >
      <g
        className="star"
        onAnimationIteration={relocate}
        style={{
          animationDuration: `${4.4 + ((index * 1.37) % 3.1)}s`,
          animationDelay: `${-index * 0.87}s`,
        }}
      >
        <circle r="15" fill="url(#glow)" />
        <path d="M-6 0h12M0 -7V7" stroke="#ffcd7b" strokeWidth="2" />
        <rect x="-1.5" y="-1.5" width="3" height="3" fill="#fff9dc" />
      </g>
    </g>
  );
};

const Sky = () => (
  <>
    <defs>
      <radialGradient id="glow">
        <stop stopColor="#ffb451" stopOpacity=".68" />
        <stop offset="1" stopColor="#ffad42" stopOpacity="0" />
      </radialGradient>
    </defs>
    {stars.map(([x, y, size], i) => (
      <Star key={x} x={x} y={y} size={size} index={i} />
    ))}

    {/* Cover the still plume so each new puff can fade into clear sky. */}
    <path fill="#08090c" d="M1203 213v-73l94-28h23v27l-38 41-45 33z" />
    <g transform="translate(1224 212)">
      {Array.from({ length: 19 }, (_, i) => (
        <path
          key={i}
          className="smoke"
          style={{
            "--drift": `${((i * 17) % 37) - 18}px`,
            "--size": 0.8 + (i % 5) * 0.23,
            animationDuration: `${5.8 + (i % 4) * 0.52}s`,
            animationDelay: `${-i * 0.39}s`,
          }}
          d="M-9 4V-4h3v-3h4v-2h7v3h3v4h2v6H6v3H2v2h-7V5z"
        />
      ))}
    </g>
  </>
);

const grass = [
  [654, 515],
  [700, 499],
  [681, 504],
  [729, 488],
  [758, 481],
  [903, 469],
  [948, 501],
  [980, 452],
  [1031, 446],
  [1062, 445],
  [1260, 415],
  [1307, 420],
  [1356, 407],
  [1392, 400],
];

const Wind = () => (
  <g shapeRendering="crispEdges">
    {grass.map(([x, y], i) => (
      <g
        key={x}
        transform={`translate(${x} ${y}) scale(${0.65 + (i % 4) * 0.14})`}
      >
        <g className="grass" style={{ animationDelay: `${-x / 195}s` }}>
          <path
            fill="#ad6e36"
            d="M-2 0v-9h-3v-4h-3v-3h4v3h2v4h2v9zM4 0v-8h3v-6h3v6H7v8z"
          />
          <path fill="#f5aa4b" d="M0 0v-14h-2v-5h3v5h1V0zM8 -12v-4h3v4z" />
        </g>
      </g>
    ))}
  </g>
);

const Dusk = () => (
  <>
    <circle cx="616" cy="274" r="142" fill="url(#glow)" opacity=".26" />
    <g className="lamplight" fill="url(#glow)">
      <circle cx="1112" cy="353" r="38" />
      <circle cx="1170" cy="366" r="62" />
      <circle cx="1286" cy="365" r="65" />
    </g>
    {[
      [346, 385],
      [453, 410],
      [573, 444],
      [713, 450],
      [900, 421],
      [978, 400],
      [1090, 426],
      [1240, 399],
      [1340, 365],
    ].map(([x, y], i) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <g
          className="firefly"
          style={{
            animationDelay: `${-i * 1.73}s`,
            animationDuration: `${5 + (i % 4)}s`,
          }}
        >
          <circle r="11" fill="url(#glow)" />
          <rect width="3" height="3" x="-1.5" y="-1.5" fill="#ffdc89" />
        </g>
      </g>
    ))}
  </>
);

const Scene = ({ copy }) => {
  const [paused, setPaused] = useState(false);
  const label = paused ? copy.resume : copy.pause;
  return (
    <div className="landscape" data-paused={paused}>
      <div className="scene">
        <Breeze paused={paused} />
        <svg className="sky" viewBox="130 82 1326 452" aria-hidden="true">
          <Sky />
          <Wind />
          <Dusk />
        </svg>
        <Pet copy={copy} />
      </div>
      <button
        type="button"
        className="scene-control"
        aria-label={label}
        title={label}
        onClick={() => setPaused((value) => !value)}
      >
        <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
          <circle cx="15" cy="15" r="14" fill="#08090c" stroke="currentColor" />
          <path
            fill="currentColor"
            d={paused ? "M11 8v14l11-7z" : "M10 9h3v12h-3zM17 9h3v12h-3z"}
          />
        </svg>
      </button>
    </div>
  );
};

export default Scene;
