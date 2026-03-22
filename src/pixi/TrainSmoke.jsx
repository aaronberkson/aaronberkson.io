// ../pixi/TrainSmoke.jsx
import React, { useEffect, useRef } from "react";
import { Application, Container, Graphics } from "pixi.js";

// Constants for manually adjusting the smoke origin and behavior
const SMOKE_ORIGIN_X = 116; // Exact horizontal origin for the chimney
const SMOKE_ORIGIN_Y = 44;  // Exact vertical origin for the chimney
const INITIAL_PARTICLE_COUNT = 50; // High particle count during the burst
const NORMAL_PARTICLE_COUNT = 20;  // Particle count after the animation
const ANIMATION_DURATION_FRAMES = 45; // 0.75 seconds at 60 FPS

const START_WIDTH = 4;  // Initial width of particles
const START_HEIGHT = 6; // Initial height of particles
const MAX_WIDTH = 10;   // Maximum width as particles rise
const MAX_HEIGHT = 16;  // Maximum height as particles rise
const GROWTH_RATE = 0.02;  // Rate at which particles grow
const RISE_SPEED = 0.15;   // Controlled upward motion
const WIND_ANGLE = 0.3;    // Leftward drift (wind force)
const CURVE_TOP_FACTOR = 1.25; // Controls how rounded the top of the droplet is

const TrainSmoke = ({ paused = false }) => {
  // The container where we attach the PIXI canvas
  const pixiContainerRef = useRef(null);
  const appRef = useRef(null);
  // We use a local flag to track whether the ticker is running.
  const tickerRunningRef = useRef(true);
  
  useEffect(() => {
    let cancelled = false; // flag in case this effect is cleaned up early

    // Clear the container immediately in case some stale children remain.
    if (pixiContainerRef.current) {
      pixiContainerRef.current.innerHTML = "";
    }

    const app = new Application();
    // Use your original async initialization
    (async () => {
      try {
        // Wait for app.init to finish (if your version supports this).
        await app.init({
          width: 200,
          height: 200,
          backgroundAlpha: 0, // transparent background
        });
      } catch (err) {
        console.error("[TrainSmoke] Error during app initialization:", err);
        return;
      }
      
      if (cancelled) {
        // If the component unmounted while waiting, destroy the app.
        app.destroy(true, true);
        return;
      }
      
      appRef.current = app;
      
      // Remove any existing child (safety measure) and append the canvas.
      if (pixiContainerRef.current) {
        pixiContainerRef.current.innerHTML = "";
        // Use the previously working property: app.canvas.
        pixiContainerRef.current.appendChild(app.canvas);
      } else {
        console.error("[TrainSmoke] Container ref is null");
        return;
      }

      // Create a container for smoke particles.
      const smokeContainer = new Container();
      app.stage.addChild(smokeContainer);

      // Generate smoke particles.
      const smokeParticles = [];
      const createParticles = (count) => {
        for (let i = 0; i < count; i++) {
          const smokeParticle = new Graphics();
          const baseWidth = Math.random() * START_WIDTH + START_WIDTH / 2;
          const baseHeight = Math.random() * START_HEIGHT + START_HEIGHT / 2;
          smokeParticle
            .moveTo(0, baseHeight)
            .quadraticCurveTo(
              -baseWidth * CURVE_TOP_FACTOR, 
              baseHeight / 2, 
              0, 
              0
            )
            .quadraticCurveTo(
              baseWidth * CURVE_TOP_FACTOR, 
              baseHeight / 2, 
              0, 
              baseHeight
            )
            .closePath()
            .fill({ color: 0xd3d3d3, alpha: Math.random() * 0.5 + 0.5 });
          
          // Set a stable origin for the particle.
          smokeParticle.x = SMOKE_ORIGIN_X;
          smokeParticle.y = SMOKE_ORIGIN_Y;
          smokeParticle.alpha = Math.random() * 0.8 + 0.2;
  
          smokeParticles.push(smokeParticle);
          smokeContainer.addChild(smokeParticle);
        }
      };
      
      // Create an initial burst of particles.
      createParticles(INITIAL_PARTICLE_COUNT);
  
      let animationFrameCount = 0;
      // Add the ticker callback.
      app.ticker.add(() => {
        animationFrameCount++;
        smokeParticles.forEach((particle, index) => {
          if (particle.scale.x < MAX_WIDTH / START_WIDTH) {
            particle.scale.x += GROWTH_RATE;
            particle.scale.y += GROWTH_RATE;
          }
          particle.y -= RISE_SPEED + Math.random() * 0.1;
          particle.x -= WIND_ANGLE + Math.random() * 0.2;
          particle.alpha -= 0.01;
  
          // Reset once particle fades completely.
          if (particle.alpha <= 0) {
            particle.y = SMOKE_ORIGIN_Y;
            particle.x = SMOKE_ORIGIN_X;
            particle.scale.set(1, 1);
            particle.alpha = Math.random() * 0.8 + 0.2;
          }
          // Remove extra particles after a certain frame count.
          if (animationFrameCount > ANIMATION_DURATION_FRAMES && index >= NORMAL_PARTICLE_COUNT) {
            smokeContainer.removeChild(particle);
          }
        });
        if (animationFrameCount > ANIMATION_DURATION_FRAMES) {
          smokeParticles.length = NORMAL_PARTICLE_COUNT;
        }
      });
      
      // Initially, if paused is true, stop the ticker.
      if (paused) {
        app.ticker.stop();
        tickerRunningRef.current = false;
      }
    })(); // End of async IIFE

    return () => {
      // Mark as cancelled so the async IIFE does not attach new content.
      cancelled = true;
      if (appRef.current) {
        appRef.current.destroy(true, true);
        appRef.current = null;
      }
      if (pixiContainerRef.current) {
        // Clear the container explicitly—forces removal of any leftover canvas.
        pixiContainerRef.current.innerHTML = "";
      }
    };
  }, []); // Only run once after mount.

  // When the paused prop changes, start or stop the ticker.
  useEffect(() => {
    if (appRef.current) {
      if (paused && tickerRunningRef.current) {
        appRef.current.ticker.stop();
        tickerRunningRef.current = false;
      } else if (!paused && !tickerRunningRef.current) {
        appRef.current.ticker.start();
        tickerRunningRef.current = true;
      }
    }
  }, [paused]);

  return (
    <div
      ref={pixiContainerRef}
      style={{
        position: "relative",
        width: "200px",
        height: "200px",
        pointerEvents: "none"
      }}
    />
  );
};

export default TrainSmoke;
