import React from 'react';
import Particles from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import './ParticlesBackground.css';

const ParticlesBackground = () => {
  const particlesInit = async (engine) => {
    // Load slim version of tsParticles
    await loadSlim(engine);
  };

  const particlesLoaded = (container) => {
    // Particles loaded callback
  };

  return (
    <div className="particles-container">
      {/* Static prominent lights */}
      <div className="static-light-upper-left"></div>
      <div className="static-light-lower-right"></div>
      <div className="static-light-top-center"></div>
      <div className="static-light-right-middle"></div>
      <div className="static-light-lower-left"></div>
      <div className="static-light-upper-right"></div>
      <div className="static-light-center"></div>
      <div className="static-light-lower-right-small"></div>
      <div className="static-light-left-middle"></div>
      <div className="static-light-bottom-center"></div>
      <div className="static-light-upper-left-small"></div>
      <div className="static-light-lower-left-small"></div>
      
      <Particles
        id="tsparticles"
        init={particlesInit}
        loaded={particlesLoaded}
        options={
          {
            background: {
              color: {
                value: "transparent",
              },
            },
            fpsLimit: 120,
            interactivity: {
              events: {
                onClick: {
                  enable: true,
                  mode: "push",
                },
                onHover: {
                  enable: true,
                  mode: "grab",
                },
                resize: true,
              },
              modes: {
                push: {
                  quantity: 2,
                },
                repulse: {
                  distance: 100,
                  duration: 0.4,
                },
                grab: {
                  distance: 150,
                  links: {
                    opacity: 0.8,
                    color: "#00f0ff",
                  },
                },
                connect: {
                  distance: 100,
                  links: {
                    opacity: 0.5,
                  },
                  radius: 120,
                },
              },
            },
            particles: {
              color: {
                value: ["#00f0ff", "#6a00ff", "#ff00c8", "#ffd700"],
              },
              links: {
                color: "#00f0ff",
                distance: 120,
                enable: true,
                opacity: 0.3,
                width: 1,
              },
              move: {
                direction: "none",
                enable: true,
                outModes: {
                  default: "bounce",
                },
                random: true,
                speed: 1,
                straight: false,
                attract: {
                  enable: true,
                  rotateX: 600,
                  rotateY: 1200,
                },
              },
              number: {
                density: {
                  enable: true,
                  area: 150,
                },
                value: 600,
              },
              opacity: {
                value: { min: 0.05, max: 0.6 },
                animation: {
                  enable: true,
                  speed: 0.5,
                  minimumValue: 0.05,
                  sync: false,
                },
              },
              shape: {
                type: ["circle", "star", "polygon", "triangle", "square"],
                polygon: {
                  sides: 5,
                },
              },
              size: {
                value: { min: 1, max: 25 },
                animation: {
                  enable: true,
                  speed: 1,
                  minimumValue: 0.5,
                  sync: false,
                },
              },
            },
            emitters: [
              {
                position: {
                  x: 15,
                  y: 25,
                },
                rate: {
                  delay: 0.1,
                  quantity: 4,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#ffd700",
                  },
                  opacity: {
                    value: { min: 0.2, max: 0.7 },
                  },
                  size: {
                    value: { min: 8, max: 20 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 75,
                  y: 75,
                },
                rate: {
                  delay: 0.12,
                  quantity: 4,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#ff00c8",
                  },
                  opacity: {
                    value: { min: 0.25, max: 0.8 },
                  },
                  size: {
                    value: { min: 6, max: 18 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 50,
                  y: 15,
                },
                rate: {
                  delay: 0.14,
                  quantity: 3,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#00f0ff",
                  },
                  opacity: {
                    value: { min: 0.2, max: 0.65 },
                  },
                  size: {
                    value: { min: 5, max: 16 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 85,
                  y: 40,
                },
                rate: {
                  delay: 0.16,
                  quantity: 3,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#6a00ff",
                  },
                  opacity: {
                    value: { min: 0.2, max: 0.7 },
                  },
                  size: {
                    value: { min: 4, max: 14 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 25,
                  y: 60,
                },
                rate: {
                  delay: 0.18,
                  quantity: 3,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#ff6b35",
                  },
                  opacity: {
                    value: { min: 0.18, max: 0.55 },
                  },
                  size: {
                    value: { min: 3, max: 12 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 65,
                  y: 20,
                },
                rate: {
                  delay: 0.2,
                  quantity: 3,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#00ff88",
                  },
                  opacity: {
                    value: { min: 0.15, max: 0.5 },
                  },
                  size: {
                    value: { min: 3, max: 11 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 45,
                  y: 50,
                },
                rate: {
                  delay: 0.22,
                  quantity: 2,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#ffff00",
                  },
                  opacity: {
                    value: { min: 0.2, max: 0.6 },
                  },
                  size: {
                    value: { min: 4, max: 13 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 70,
                  y: 65,
                },
                rate: {
                  delay: 0.24,
                  quantity: 2,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#9d4edd",
                  },
                  opacity: {
                    value: { min: 0.18, max: 0.55 },
                  },
                  size: {
                    value: { min: 3, max: 10 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 30,
                  y: 35,
                },
                rate: {
                  delay: 0.26,
                  quantity: 2,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#ff1493",
                  },
                  opacity: {
                    value: { min: 0.16, max: 0.45 },
                  },
                  size: {
                    value: { min: 2, max: 9 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 55,
                  y: 75,
                },
                rate: {
                  delay: 0.28,
                  quantity: 2,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#00ffff",
                  },
                  opacity: {
                    value: { min: 0.14, max: 0.4 },
                  },
                  size: {
                    value: { min: 2, max: 8 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 80,
                  y: 25,
                },
                rate: {
                  delay: 0.3,
                  quantity: 1,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#ff4500",
                  },
                  opacity: {
                    value: { min: 0.12, max: 0.35 },
                  },
                  size: {
                    value: { min: 2, max: 7 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
              {
                position: {
                  x: 20,
                  y: 80,
                },
                rate: {
                  delay: 0.32,
                  quantity: 1,
                },
                size: {
                  width: 0,
                  height: 0,
                },
                particles: {
                  color: {
                    value: "#32cd32",
                  },
                  opacity: {
                    value: { min: 0.1, max: 0.3 },
                  },
                  size: {
                    value: { min: 1, max: 6 },
                  },
                  move: {
                    direction: "none",
                    enable: false,
                    random: false,
                    speed: 0,
                    straight: false,
                  },
                },
              },
            ],
            detectRetina: true,
          }
        }
      />
    </div>
  );
};

export default ParticlesBackground;
