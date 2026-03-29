import React from 'react';

const FloatingMoney = ({ 
  icon, 
  size = 24, 
  left = "0%", 
  delay = "0s", 
  duration = "10s", 
  opacity = 0.08,
  scale = 1,
  glow = "10px"
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: left,
        bottom: '-10vh',
        width: size,
        height: size,
        opacity: opacity,
        transform: `scale(${scale})`,
        filter: `blur(1px) drop-shadow(0 0 ${glow} rgba(16,185,129,0.3))`,
        '--duration': duration,
        '--delay': delay,
        '--opacity': opacity,
      }}
      className="animate-float-up pointer-events-none select-none"
    >
      {icon}
    </div>
  );
};

export default FloatingMoney;
