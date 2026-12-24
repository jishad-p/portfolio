'use client';

import dynamic from 'next/dynamic';

// three.js is large and can only run in the browser. Loading the scene on its own keeps it out of
// the server render and lets the HTML page become interactive before the 3D code has arrived.
const SceneCanvas = dynamic(() => import('./SceneCanvas'), { ssr: false });

export function SceneLoader() {
  return <SceneCanvas />;
}
