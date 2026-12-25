import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Grid, OrbitControls, PerspectiveCamera, Text, useGLTF, PointerLockControls, KeyboardControls, useKeyboardControls } from "@react-three/drei";
import { Suspense, useMemo, useState } from "react";
import * as THREE from "three";
import type { EventDetails, Space } from "./types";
import ErrorBoundary from "./ErrorBoundary";
function VenueModel({ url }: {
    url: string;
}) { const { scene } = useGLTF(url); const clone = useMemo(() => scene.clone(true), [scene]); return <primitive object={clone}/>; }
function Stand({ space, selected, inCart, onSelect }: {
    space: Space;
    selected: boolean;
    inCart: boolean;
    onSelect: () => void;
}) {
    const color = space.status === "booked" ? "#68717e" : inCart ? "#62d8bd" : space.status === "held" ? "#d49b48" : selected ? "#62d8bd" : "#398b82";
    return <group position={[space.pos_x + space.width / 2, space.pos_y + .045, space.pos_z + space.depth / 2]}>
  <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={e => { e.stopPropagation(); onSelect(); }}><planeGeometry args={[space.width - (inCart ? 0 : .08), space.depth - (inCart ? 0 : .08)]}/><meshStandardMaterial color={color} transparent opacity={space.status === "booked" ? .55 : .88} side={THREE.DoubleSide}/></mesh>
  <Text position={[0, .035, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={Math.min(.34, space.width * .12)} color="#10211f" anchorX="center" anchorY="middle">{space.code}</Text>
  {selected && <mesh position={[0, .02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[space.width, space.depth]}/><meshBasicMaterial color="#b5fff0" transparent opacity={.16} depthWrite={false}/></mesh>}
 </group>;
}
function WalkRig({ speed, height }: {
    speed: number;
    height: number;
}) {
    const { camera } = useThree();
    const [, get] = useKeyboardControls();
    useFrame((_, delta) => { const k = get(); const f = Number(k.forward) - Number(k.backward); const side = Number(k.right) - Number(k.left); if (f || side) {
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        dir.y = 0;
        dir.normalize();
        const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
        camera.position.addScaledVector(dir, f * speed * delta);
        camera.position.addScaledVector(right, side * speed * delta);
    } camera.position.y = height; });
    return <PointerLockControls selector="#lock-pov"/>;
}
export default function Viewer({ details, selected, onSelect, pov, speed, height, heldSpaceIds = [], onPovExit }: {
    details: EventDetails;
    selected: number | null;
    onSelect: (s: Space) => void;
    pov: boolean;
    speed: number;
    height: number;
    heldSpaceIds?: number[];
    onPovExit: () => void;
}) {
    const [showLabels, setShowLabels] = useState(true);
    const maxX = Math.max(12, ...details.espaces.map(s => s.pos_x + s.width + 3));
    const maxZ = Math.max(12, ...details.espaces.map(s => s.pos_z + s.depth + 3));
    const venue = details.evenement.venue_file_url;
    const keyMap = [{ name: "forward", keys: ["ArrowUp", "KeyW"] }, { name: "backward", keys: ["ArrowDown", "KeyS"] }, { name: "left", keys: ["ArrowLeft", "KeyA"] }, { name: "right", keys: ["ArrowRight", "KeyD"] }];
    return <div className="viewer-wrap"><ErrorBoundary fallback={<div className="viewer-asset-error">The venue 3D model could not be loaded. Check its database file URL and make sure the GLB is served by the frontend.</div>}><KeyboardControls map={keyMap}><Canvas shadows dpr={[1, 1.7]}>
  <PerspectiveCamera makeDefault position={[maxX * .55, Math.max(12, maxX * .7), maxZ * .9]} fov={43}/><color attach="background" args={["#111923"]}/><ambientLight intensity={1.15}/><directionalLight position={[8, 14, 9]} intensity={2.2} castShadow/>
  <Suspense fallback={null}><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.04, 0]} receiveShadow><planeGeometry args={[Math.max(45, maxX * 2.5), Math.max(45, maxZ * 2.5)]}/><meshStandardMaterial color="#202a35" roughness={.9}/></mesh><Grid args={[Math.max(45, maxX * 2.5), Math.max(45, maxZ * 2.5)]} position={[0, -.025, 0]} cellSize={1} cellThickness={.45} cellColor="#465563" sectionSize={5} sectionThickness={.8} sectionColor="#637382" fadeDistance={60}/>{venue && <VenueModel url={venue.startsWith("http") ? venue : `${window.location.origin}${venue}`}/>}{details.espaces.map(s => <Stand key={s.id} space={s} selected={selected === s.id} inCart={heldSpaceIds.includes(s.id)} onSelect={() => onSelect(s)}/>)}{details.marqueurs.map(m => <group key={m.id} position={[m.pos_x, m.pos_y + .3, m.pos_z]}><mesh><cylinderGeometry args={[.09, .09, .6, 12]}/><meshStandardMaterial color={m.kind === "start_point" ? "#61d7bc" : "#e8b66b"}/></mesh>{showLabels && <Text position={[0, .55, 0]} fontSize={.32} color="white" outlineWidth={.025} outlineColor="#111923">{m.label}</Text>}</group>)}</Suspense>
  {pov ? <WalkRig speed={speed} height={height}/> : <OrbitControls makeDefault target={[maxX / 2, 0, maxZ / 2]} minDistance={5} maxDistance={55} maxPolarAngle={Math.PI / 2.05} enableDamping/>}
 </Canvas></KeyboardControls></ErrorBoundary><div className="viewer-toolbar"><span className="viewer-hint"><span className="dot available"/> Available <span className="dot held"/> Held <span className="dot booked"/> Booked</span>{!venue && <span className="viewer-missing">No venue model is assigned to this event.</span>}{details.espaces.length === 0 && <span className="viewer-missing">No spaces are registered for this event.</span>}<button className="tool-btn" onClick={() => setShowLabels(v => !v)}>{showLabels ? "Hide labels" : "Show labels"}</button>{pov && <button className="tool-btn" onClick={onPovExit}>Exit POV · Esc</button>}</div></div>;
}

