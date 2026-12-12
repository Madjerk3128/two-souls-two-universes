import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface CameraFocusOverride {
  position: [number, number, number];
  lookAt: [number, number, number];
}

interface ScrollCameraRigProps {
  scrollProgressRef: React.MutableRefObject<number>;
  camWaypoints: [number, number, number][];
  lookWaypoints: [number, number, number][];
  focusOverride: CameraFocusOverride | null;
  reducedMotion: boolean;
}

/**
 * Scroll-driven CatmullRomCurve3 camera rig.
 * Interpolates both camera position and look-at target continuously
 * in both forward and backward scroll directions, with optional focus swoop.
 */
export const ScrollCameraRig: React.FC<ScrollCameraRigProps> = ({
  scrollProgressRef,
  camWaypoints,
  lookWaypoints,
  focusOverride,
  reducedMotion,
}) => {
  const { camera, size, pointer } = useThree();
  const smoothedProgress = useRef(0);
  const currentLookAt = useRef(new THREE.Vector3(...lookWaypoints[0]));
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());

  const { camCurve, lookCurve } = useMemo(() => {
    return {
      camCurve: new THREE.CatmullRomCurve3(
        camWaypoints.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.45,
      ),
      lookCurve: new THREE.CatmullRomCurve3(
        lookWaypoints.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.45,
      ),
    };
  }, [camWaypoints, lookWaypoints]);

  // Adjust FOV on portrait mobile so wide islands/architecture fit naturally
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;
    const isPortrait = size.width < size.height;
    persp.fov = isPortrait ? 58 : 46;
    persp.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const lerpRate = reducedMotion ? 1 : 1 - Math.exp(-5.5 * dt);

    if (focusOverride) {
      targetPos.current.set(...focusOverride.position);
      targetLook.current.set(...focusOverride.lookAt);
    } else {
      const clampedTarget = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
      smoothedProgress.current = THREE.MathUtils.lerp(
        smoothedProgress.current,
        clampedTarget,
        lerpRate,
      );
      const t = THREE.MathUtils.clamp(smoothedProgress.current, 0, 1);
      camCurve.getPointAt(t, targetPos.current);
      lookCurve.getPointAt(t, targetLook.current);

      if (!reducedMotion) {
        const elapsed = clock.getElapsedTime();
        targetPos.current.x += pointer.x * 0.35 + Math.sin(elapsed * 0.45) * 0.12;
        targetPos.current.y += pointer.y * 0.22 + Math.cos(elapsed * 0.38) * 0.09;
      }
    }

    camera.position.lerp(targetPos.current, lerpRate);
    currentLookAt.current.lerp(targetLook.current, lerpRate);
    camera.lookAt(currentLookAt.current);
  });

  return null;
};
