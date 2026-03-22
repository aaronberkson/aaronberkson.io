// src/components/SkillsStaticContent.jsx

import React, { useLayoutEffect, useEffect } from "react";
import * as THREE                             from "three";
import { useThree }                           from "@react-three/fiber";
import { Environment, OrthographicCamera }    from "@react-three/drei";
import { EffectComposer, Bloom }              from "@react-three/postprocessing";
import { KernelSize }                         from "postprocessing";
import SkillsHex            from "./SkillsHex";
import SkillsHexMultiGlow   from "./SkillsHexMultiGlow";

// ADD: read device tier to lighten post-processing on phones
import { CanvasQualityTier } from "../three/CanvasQuality";

const HEX_SIZE = 59;

function SkillsStaticContent({ width, height }) {
  const { size, camera, gl } = useThree();

  // 1) log mount
  useEffect(() => {
    // console.log("[IO][SkillsStaticContent] mounted", { width, height });
  }, [width, height]);

  // Determine phone vs not
  const isPhone = CanvasQualityTier === "phone";

  // Phone-friendlier post FX: less MSAA in composer, gentler bloom, slightly lower IBL intensity
  const composerMSAA   = isPhone ? 0   : 4;
  const bloomIntensity = isPhone ? 0.9 : 1.2;
  const envIntensity   = isPhone ? 1.1 : 1.5;

  // 2) log and update camera/projection
  useLayoutEffect(() => {
    // console.log(
    //   "[IO][SkillsStaticContent] useLayoutEffect → sizing camera",
    //   { sizeWidth: size.width, height }
    // );

    camera.left   = -size.width  / 2;
    camera.right  =  size.width  / 2;
    camera.top    =  height      / 2;
    camera.bottom = -height      / 2;
    camera.near   = -1000;
    camera.far    =  1000;
    camera.updateProjectionMatrix();

    gl.toneMapping         = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.2;
  }, [size.width, height, camera, gl]);

  return (
    <>
      <Environment
        preset="night"
        background={false}
        environmentIntensity={envIntensity}           
        environmentRotation={[0, Math.PI / 4, 0]}
      />

      <OrthographicCamera
        makeDefault
        left={-size.width / 2}
        right={ size.width / 2}
        top={  height     / 2}
        bottom={-height    / 2}
        near={-1000}
        far={1000}
        position={[0, 0, 500]}
        zoom={1}
      />

      <ambientLight    intensity={0.3}/>
      <hemisphereLight skyColor={0xffffff} groundColor={0x444444} intensity={0.3}/>
      <directionalLight color={0xffffff} intensity={0.6} position={[50,50,100]}/>

      <SkillsHexMultiGlow width={width} height={height} hexSize={HEX_SIZE} />
      <SkillsHex          width={width} height={height} hexSize={HEX_SIZE} />

      <EffectComposer multisampling={composerMSAA}>                 
        <Bloom
          kernelSize={KernelSize.SMALL}
          luminanceThreshold={0.1}
          luminanceSmoothing={0.1}
          intensity={bloomIntensity}                               
        />
      </EffectComposer>
    </>
  );
}

export default React.memo(SkillsStaticContent);
