import { useCallback, useEffect, useMemo, useState } from "react";
import { Box, Check, Eye, Plus, RotateCw, Save } from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { Grid, OrbitControls, Text, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import ErrorBoundary from "../ErrorBoundary";
import { api, type SavedStand } from "../api";
import type { CartItem, EventDetails, Space, User } from "../types";
import { date, errorText, StatePanel } from "../components/common";
type EditorObject = {
    id: number;
    model_id: number;
    x: number;
    z: number;
    rotation: number;
    scale: number;
};
type ModelFootprint = {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
};
type EditorSpace = Pick<Space, "id" | "event_id" | "code" | "width" | "depth">;
function cartSpaces(cart: CartItem[]): EditorSpace[] {
    if (!cart.length)
        return [];
    const firstEvent = cart[0].event_id;
    return cart.filter(s => s.event_id === firstEvent).map(s => ({ id: s.id, event_id: s.event_id, code: s.code, width: Number(s.width), depth: Number(s.depth) }));
}
function readLayoutObjects(value: unknown): EditorObject[] {
    let parsed = value;
    if (typeof parsed === "string") {
        try {
            parsed = JSON.parse(parsed);
        }
        catch {
            return [];
        }
    }
    if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as {
        objects?: unknown;
    }).objects))
        return [];
    return (parsed as {
        objects: EditorObject[];
    }).objects.filter(o => o && Number.isFinite(Number(o.id)) && Number.isFinite(Number(o.model_id)));
}
function PrefabPreview({ modelId, url, position, rotation, scale, onBounds }: {
    modelId: number;
    url: string;
    position: [
        number,
        number,
        number
    ];
    rotation: number;
    scale: number;
    onBounds: (id: number, bounds: ModelFootprint) => void;
}) {
    const { scene } = useGLTF(url);
    const copy = useMemo(() => scene.clone(true), [scene]);
    const bounds = useMemo(() => {
        copy.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(copy);
        if (box.isEmpty())
            return null;
        return { minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z };
    }, [copy]);
    useEffect(() => { if (bounds)
        onBounds(modelId, bounds); }, [modelId, bounds, onBounds]);
    return <primitive object={copy} position={position} rotation={[0, rotation * Math.PI / 180, 0]} scale={scale}/>;
}

function StandEditorScene({ width, depth, objects, models, selected, onSelect, onBounds, onMove }: {
    width: number;
    depth: number;
    objects: EditorObject[];
    models: EventDetails["modeles"];
    selected: number | null;
    onSelect: (id: number) => void;
    onBounds: (id: number, bounds: ModelFootprint) => void;
    onMove: (id: number, x: number, z: number) => void;
}) {
    const [dragging, setDragging] = useState<{
        id: number;
        offsetX: number;
        offsetZ: number;
    } | null>(null);

    const floorPlane = useMemo(
        () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
        []
    );

    const startDrag = (e: any, object: EditorObject) => {
        e.stopPropagation();

        const point = e.ray.intersectPlane(
            floorPlane,
            new THREE.Vector3()
        );

        if (!point) return;

        onSelect(object.id);

        setDragging({
            id: object.id,
            offsetX: point.x - object.x,
            offsetZ: point.z - object.z
        });
    };

    const moveDrag = (e: any) => {
        if (!dragging) return;

        const point = e.ray.intersectPlane(
            floorPlane,
            new THREE.Vector3()
        );

        if (!point) return;

        onMove(
            dragging.id,
            point.x - dragging.offsetX,
            point.z - dragging.offsetZ
        );
    };

    return (
        <Canvas
            camera={{
                position: [width * .8, Math.max(width, depth) * 1.15, depth * 1.2],
                fov: 42
            }}
            shadows
        >
            <color attach="background" args={["#151f29"]} />
            <ambientLight intensity={1.1} />
            <directionalLight position={[5, 9, 5]} intensity={2} castShadow />

            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[width / 2, -.03, depth / 2]}
                receiveShadow
                onPointerMove={moveDrag}
                onPointerUp={() => setDragging(null)}
            >
                <planeGeometry args={[width, depth]} />
                <meshStandardMaterial color="#287d6d" side={THREE.DoubleSide} />
            </mesh>

            <Grid
                args={[Math.max(width, depth), Math.max(width, depth)]}
                position={[width / 2, -.01, depth / 2]}
                cellSize={.5}
                sectionSize={1}
                fadeDistance={30}
            />

            <Text
                position={[width / 2, .04, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={.22}
                color="white"
            >
                FRONT / AISLE
            </Text>

            {objects.map(o => {
                const model = models.find(m => m.id === o.model_id);
                if (!model) return null;

                const url = model.file_url.startsWith("http")
                    ? model.file_url
                    : `${window.location.origin}${model.file_url}`;

                return (
                    <group
                        key={o.id}
                        onPointerDown={e => startDrag(e, o)}
                        onPointerMove={moveDrag}
                        onPointerUp={() => setDragging(null)}
                        onClick={e => {
                            e.stopPropagation();
                            onSelect(o.id);
                        }}
                    >
                        <PrefabPreview
                            modelId={model.id}
                            url={url}
                            position={[o.x, 0, o.z]}
                            rotation={o.rotation}
                            scale={o.scale * Number(model.default_scale || 1)}
                            onBounds={onBounds}
                        />

                        {selected === o.id && (
                            <mesh
                                position={[o.x, .04, o.z]}
                                rotation={[-Math.PI / 2, 0, 0]}
                            >
                                <ringGeometry args={[.45, .55, 4]} />
                                <meshBasicMaterial color="#ffffff" />
                            </mesh>
                        )}
                    </group>
                );
            })}

            <OrbitControls
                makeDefault
                target={[width / 2, 0, depth / 2]}
                maxPolarAngle={Math.PI / 2.05}
                enabled={!dragging}
            />
        </Canvas>
    );
}

export default function EditorPage({ user, cart, go, setNotice, setError }: {
    user: User | null;
    cart: CartItem[];
    go: (p: string) => void;
    setNotice: (s: string) => void;
    setError: (s: string) => void;
}) {
    const [title, setTitle] = useState("My exhibition stand");
    const [objects, setObjects] = useState<EditorObject[]>([]);
    const [selected, setSelected] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    const [catalog, setCatalog] = useState<EventDetails | null>(null);
    const [catalogError, setCatalogError] = useState("");
    const [saves, setSaves] = useState<SavedStand[]>([]);
    const [savesLoading, setSavesLoading] = useState(false);
    const [savesError, setSavesError] = useState("");
    const [activeSaveId, setActiveSaveId] = useState<number | null>(null);
    const [activeSpaces, setActiveSpaces] = useState<EditorSpace[]>(() => cartSpaces(cart));
    const [modelBounds, setModelBounds] = useState<Record<number, ModelFootprint>>({});
    const eventId = activeSpaces[0]?.event_id;
    const refreshSaves = useCallback(async () => {
        if (!user) {
            setSaves([]);
            return;
        }
        setSavesLoading(true);
        setSavesError("");
        try {
            setSaves(await api.myStands());
        }
        catch (e) {
            setSavesError(errorText(e));
        }
        finally {
            setSavesLoading(false);
        }
    }, [user]);
    useEffect(() => { void refreshSaves(); }, [refreshSaves]);
    useEffect(() => { if (activeSaveId === null)
        setActiveSpaces(cartSpaces(cart)); }, [cart, activeSaveId]);
    useEffect(() => {
        if (!eventId) {
            setCatalog(null);
            setCatalogError("");
            return;
        }
        let alive = true;
        setCatalog(null);
        setCatalogError("");
        setModelBounds({});
        api.event(eventId).then(d => { if (alive)
            setCatalog(d); }).catch(e => { if (alive)
            setCatalogError(errorText(e)); });
        return () => { alive = false; };
    }, [eventId]);
    const models = catalog?.modeles.filter(m => m.category === "prefab") ?? [];
    const width = activeSpaces.reduce((sum, space) => sum + Number(space.width), 0);
    const depth = Math.max(0, ...activeSpaces.map(space => Number(space.depth)));
    const mixedEvents = activeSpaces.some(space => space.event_id !== eventId);
    const reportBounds = useCallback((modelId: number, bounds: ModelFootprint) => {
        setModelBounds(previous => {
            const old = previous[modelId];
            if (old && old.minX === bounds.minX && old.maxX === bounds.maxX && old.minZ === bounds.minZ && old.maxZ === bounds.maxZ)
                return previous;
            return { ...previous, [modelId]: bounds };
        });
    }, []);
    const validation = useMemo(() => {
        const errors: string[] = [];
        const pending: number[] = [];
        for (const object of objects) {
            const model = models.find(m => m.id === object.model_id);
            if (!model) {
                errors.push(`Model ${object.model_id} is not in this event's prefab list.`);
                continue;
            }
            const box = modelBounds[object.model_id];
            if (!box) {
                pending.push(object.model_id);
                continue;
            }
            const scale = object.scale * Number(model.default_scale || 1);
            const angle = object.rotation * Math.PI / 180;
            const cos = Math.cos(angle), sin = Math.sin(angle);
            const corners: Array<[
                number,
                number
            ]> = [
                [box.minX, box.minZ], [box.minX, box.maxZ],
                [box.maxX, box.minZ], [box.maxX, box.maxZ]
            ];
            const points = corners.map(([x, z]) => ({
                x: object.x + (x * scale * cos + z * scale * sin),
                z: object.z + (-x * scale * sin + z * scale * cos)
            }));
            const minX = Math.min(...points.map(p => p.x)), maxX = Math.max(...points.map(p => p.x));
            const minZ = Math.min(...points.map(p => p.z)), maxZ = Math.max(...points.map(p => p.z));
            const outside: string[] = [];
            if (minX < -.001)
                outside.push("left");
            if (maxX > width + .001)
                outside.push("right");
            if (minZ < -.001)
                outside.push("back");
            if (maxZ > depth + .001)
                outside.push("front");
            if (outside.length)
                errors.push(`${model.name} extends beyond the ${outside.join(" and ")} edge of the booth.`);
        }
        return { errors, pending: [...new Set(pending)], valid: errors.length === 0 && pending.length === 0 };
    }, [objects, models, modelBounds, width, depth]);
    const updateSelected = (patch: Partial<EditorObject>) => setObjects(a => a.map(o => o.id === selected ? { ...o, ...patch } : o));
    const moveObject = (id: number, x: number, z: number) => {
    setObjects(previous =>
        previous.map(o => o.id === id ? { ...o, x, z } : o)
    );};
    const loadSaved = (stand: SavedStand) => {
        const linked = stand.spaces.map(s => ({ id: s.id, event_id: s.event_id, code: s.code, width: Number(s.width), depth: Number(s.depth) }));
        setTitle(stand.title);
        setObjects(readLayoutObjects(stand.layout_json));
        setActiveSpaces(linked);
        setActiveSaveId(stand.id);
        setSelected(null);
        setError("");
        if (!linked.length)
            setError("This saved design no longer has any linked booth spaces.");
    };
    const newDraft = () => {
        const spaces = cartSpaces(cart);
        if (!spaces.length) {
            setError("Reserve a booth space before creating a new stand.");
            return;
        }
        setActiveSaveId(null);
        setActiveSpaces(spaces);
        setTitle("My exhibition stand");
        setObjects([]);
        setSelected(null);
        setError("");
    };
    const save = async () => {
        if (!activeSpaces.length) {
            setError("Choose booth spaces or load a saved stand before saving.");
            return;
        }
        if (mixedEvents) {
            setError("A stand can only use spaces from one event.");
            return;
        }
        setBusy(true);
        setError("");
        const payload = { title, space_ids: activeSpaces.map(s => s.id), layout_json: { objects }, validation_errors_json: validation.errors, is_valid: validation.valid, is_public: false };
        try {
            if (activeSaveId !== null) {
                await api.updateStand(activeSaveId, payload);
            }
            else {
                const result = await api.saveStand(payload);
                setActiveSaveId(result.id);
            }
            await refreshSaves();
            setNotice(validation.valid ? "Stand saved. All models are inside the booth area." : "Stand saved privately. Move the models back inside the booth area to clear validation.");
        }
        catch (e) {
            setError(errorText(e));
        }
        finally {
            setBusy(false);
        }
    };
    if (!user)
        return <main className="page"><StatePanel title="Sign in required" detail="The stand editor is available to authenticated exhibitors."><button className="primary" onClick={() => go("/connexion")}>Sign in</button></StatePanel></main>;
    return <main className="page editor-page"><div className="section-heading"><div><div className="eyebrow">EXHIBITOR WORKSPACE</div><h1>3D stand editor</h1><p>Load one of your saved designs or create a new private draft.</p></div><span className="private-badge"><Eye size={13}/> PRIVATE DRAFT</span></div>
  {mixedEvents && <div className="toast error">A stand can only use booth spaces from one event.</div>}
  <div className="editor-layout"><section className="builder-card"><label>Stand name<input className="title-input" value={title} onChange={e => setTitle(e.target.value)} maxLength={140}/></label>
   <div className="editor-3d-stage">{!activeSpaces.length ? <StatePanel title="No booth selected" detail="Load a saved stand or reserve booth spaces to create a new one."><button className="primary" onClick={() => go("/events")}>Browse events</button></StatePanel> : catalogError ? <StatePanel title="Prefab catalogue unavailable" detail={catalogError}/> : !catalog ? <StatePanel title="Loading event models…"/> : <ErrorBoundary fallback={<div className="viewer-asset-error">A registered prefab could not be loaded. Verify its GLB URL and frontend asset hosting.</div>}><StandEditorScene width={Math.max(width, 1)} depth={Math.max(depth, 1)} objects={objects} models={models} selected={selected} onSelect={setSelected} onBounds={reportBounds} onMove={moveObject}/></ErrorBoundary>}</div>
   <div className="validation-note"><Check size={15}/><span>{validation.pending.length ? "Checking model dimensions…" : validation.valid ? "Validation passed: every model is fully inside the booth area." : validation.errors.join(" ")}</span></div>
   {selected !== null && <div className="editor-object-controls"><b>Selected prefab</b><button className="outline" onClick={() => updateSelected({ x: (objects.find(o => o.id === selected)?.x ?? 0) - .25 })}>← Move</button><button className="outline" onClick={() => updateSelected({ x: (objects.find(o => o.id === selected)?.x ?? 0) + .25 })}>Move →</button><button className="outline" onClick={() => updateSelected({ z: (objects.find(o => o.id === selected)?.z ?? 0) + .25 })}>Move back</button><button className="outline" onClick={() => updateSelected({ rotation: ((objects.find(o => o.id === selected)?.rotation ?? 0) + 15) % 360 })}><RotateCw size={13}/> Rotate</button><button className="outline" onClick={() => { setObjects(a => a.filter(o => o.id !== selected)); setSelected(null); }}>Remove</button></div>}
   <div className="editor-actions"><span className="muted">{activeSaveId !== null ? `Editing saved stand #${activeSaveId}` : "New private draft"}</span><button className="primary" disabled={busy || !catalog || !activeSpaces.length || validation.pending.length > 0} onClick={() => void save()}><Save size={15}/>{busy ? "Saving…" : activeSaveId !== null ? "Update saved stand" : "Save private draft"}</button></div>
  </section>
  <aside className="builder-card"><div className="admin-card-title"><Save /><div><h3>Saved stands</h3><span>Your private designs</span></div></div>
   {savesLoading ? <p className="muted">Loading saved stands…</p> : savesError ? <><p className="field-error">{savesError}</p><button className="outline" onClick={() => void refreshSaves()}>Retry</button></> : saves.length === 0 ? <p className="muted">You have no saved stands yet.</p> : <div className="prefab-list">{saves.map(stand => <div className="prefab-row" key={stand.id}><div><b>{stand.title}</b><small>Stand #{stand.id} · {stand.spaces.map(s => s.code).join(", ") || "No booth spaces"}</small><small>{date(stand.updated_at)} · {stand.is_valid ? "Bounds OK" : "Needs validation"}</small></div><button className="outline" onClick={() => loadSaved(stand)}>Load</button></div>)}</div>}
   <button className="outline full" disabled={cart.length === 0} onClick={newDraft}>New draft from my held spaces</button>
   <div className="admin-card-title" style={{ marginTop: 22 }}><Box /><div><h3>Prefabs from database</h3><span>GLB models registered for this event</span></div></div>
   {catalogError ? <p className="field-error">{catalogError}</p> : !activeSpaces.length ? <p className="muted">Load a stand linked to booth spaces to see its prefab catalogue.</p> : !catalog ? <p className="muted">Loading prefabs…</p> : models.length === 0 ? <p className="muted">No prefab models are registered in the database.</p> : <div className="prefab-list">{models.map(m => <div className="prefab-row" key={m.id}><div><b>{m.name}</b><small>{m.file_url}</small></div><button className="outline" onClick={() => { const id = Date.now() + Math.floor(Math.random() * 1000); setObjects(a => [...a, { id, model_id: m.id, x: Math.min(Math.max(0, width - .5), .75 + (a.length % 3) * .8), z: Math.min(Math.max(0, depth - .5), .75 + (a.length % 2) * .8), rotation: 0, scale: 1 }]); setSelected(id); }}><Plus size={14}/> Add</button></div>)}</div>}
  </aside></div></main>;
}

