import { useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import Scarf from './Scarf'

// soft studio reflections (generated locally, no download) so the needles shine
function Env() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = tex
    scene.environmentIntensity = 0.35
    return () => {
      scene.environment = null
      tex.dispose()
      pm.dispose()
    }
  }, [gl, scene])
  return null
}

export default function Scene() {
  return (
    <Canvas flat
      className="scene"
      dpr={[1, 2]}
      camera={{ fov: 40, position: [0, 0, 14], near: 0.1, far: 100 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#fff6ea', '#d9c3a8', 0.3]} />
      <directionalLight position={[4, 6, 8]} intensity={1.5} />
      <directionalLight position={[-6, -2, 4]} intensity={0.4} color="#ffd9c0" />
      <Env />
      <Scarf />
    </Canvas>
  )
}
