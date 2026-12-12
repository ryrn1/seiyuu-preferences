import { memo } from "react";

export default memo(function VoiceWave() {
  return (
    <svg className="voice-wave" viewBox="0 0 640 340" aria-hidden="true">
      <defs>
        <linearGradient id="waveInk">
          <stop stopColor="#69adff" stopOpacity="0" />
          <stop offset=".22" stopColor="#36c8fa" />
          <stop offset=".54" stopColor="#0067ff" />
          <stop offset=".78" stopColor="#40a9ff" />
          <stop offset="1" stopColor="#20dace" stopOpacity=".15" />
        </linearGradient>
      </defs>
      {Array.from({ length: 64 }, (_, i) => {
        const t = i / 63;
        return (
          <path
            key={i}
            fill="none"
            stroke="url(#waveInk)"
            strokeWidth="1.55"
            opacity={0.48 + 0.32 * t}
            d={`M0 182 C100 ${180 - 64 * t} 132 ${45 + 280 * t} 224 ${173 + 28 * t} S342 ${-143 + 400 * t} 422 ${150 + 50 * t} S538 ${360 - 355 * t} 660 146`}
          />
        );
      })}
    </svg>
  );
});
