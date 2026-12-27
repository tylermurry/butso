import { Canvas, useFrame } from "@react-three/fiber";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import R from "@dimforge/rapier3d-compat";
import { useEffect, useRef, useState } from "react";
import { picture, loadSheet } from "./art";
import { knock } from "./sound";
import { orientation, top } from "./physics";
import type { Throw } from "./input";
const ready = R.init();
const geometry = new RoundedBoxGeometry(1, 1, 1, 3, 0.13);
type Props = {
  ids: number[];
  control: Throw;
  finish: (v: number[]) => void;
  targets: number[][];
  w: number;
  h: number;
};
async function material(id: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#ffe9b9";
  c.fillRect(0, 0, 192, 192);
  if (id >= 0) {
    const { src, col, row } = picture(id);
    const img = await loadSheet(src);
    const cell = img.naturalWidth / 6;
    c.globalCompositeOperation = "multiply";
    c.drawImage(img, col * cell, row * cell, cell, cell, 19, 19, 154, 154);
    c.globalCompositeOperation = "source-over";
  } else {
    const and = id % 2 === 0;
    c.fillStyle = and ? "#147771" : "#a43548";
    c.fillRect(0, 0, 192, 192);
    c.fillStyle = "#fff2c6";
    c.font = '74px "Lilita One"';
    c.textAlign = "center";
    c.fillText(and ? "AND" : "BUT", 96, 121, 156);
    c.fillRect(56, 42, 80, 5);
    if (and) c.fillRect(56, 147, 80, 5);
    else for (let i = 0; i < 5; i++) c.fillRect(52 + i * 20, 144, 8, 8);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, roughness: 0.52 });
}
async function create({ ids, w, h, control, targets, finish }: Props) {
  await ready;
  const mats = await Promise.all(
    ids.map((id) =>
      Promise.all(Array.from({ length: 6 }, (_, i) => material(id * 6 + i))),
    ),
  );
  const world = new R.World({ x: 0, y: 0, z: -43 });
  const group = new T.Group();
  // World units are die widths. Shrinking the mesh and collider together
  // gives each throw a longer path before it meets the tray walls.
  const isLink = ids[0] === -1;
  const size =
    (isLink ? 0.47 : 0.42) *
    Math.min(
      ...targets.map((t) => t[2]),
      w / 2.15,
      h / 2.15,
      Math.sqrt((w * h) / (ids.length * 2.55)),
    );
  const rail = Math.min(w, h) < 350 ? 7 : 14;
  const X = (w / 2 - rail) / size,
    Y = (h / 2 - rail) / size;
  function wall(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    rail = false,
  ) {
    world.createCollider(
      R.ColliderDesc.cuboid(dx, dy, dz)
        .setTranslation(x, y, z)
        .setFriction(rail ? 0.06 : 0.32)
        .setRestitution(rail ? 0.9 : 0.06),
    );
  }
  for (const side of [-1, 1]) {
    wall((X + 0.5) * side, 0, 2, 0.5, Y, 5, true);
    wall(0, (Y + 0.5) * side, 2, X, 0.5, 5, true);
  }
  wall(0, 0, -0.5, X, Y, 0.5);
  wall(0, 0, 5.5, X, Y, 0.5);
  const rand = () => Math.random() * 2 - 1;
  const cubes = ids.map((_, i) => {
    const [x, y] = targets[i];
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        // Picture throws start in a loose cluster around the Roll button.
        .setTranslation(
          (isLink ? x : x * 0.62) / size,
          -(isLink ? y : y * 0.62) / size,
          1.4 + Math.random(),
        )
        .setRotation(orientation())
        .setLinearDamping(0.48)
        .setAngularDamping(1.5)
        .setCcdEnabled(true),
    );
    world.createCollider(
      R.ColliderDesc.roundCuboid(0.405, 0.405, 0.405, 0.095)
        .setFriction(0.21)
        .setRestitution(0.68),
      body,
    );
    const mesh = new T.Mesh(geometry, mats[i]);
    mesh.scale.setScalar(size);
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.62, 32),
      new T.MeshBasicMaterial({
        color: 0x130705,
        transparent: true,
        opacity: 0.3,
      }),
    );
    group.add(mesh, shadow);
    function launch() {
      const { x, y } = control.force;
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 7;
      body.setLinvel(
        {
          x: Math.cos(angle) * speed + x * 0.67,
          y: Math.sin(angle) * speed + y * 0.67,
          z: 5 + rand() * 2,
        },
        true,
      );
      body.setAngvel({ x: rand() * 25, y: rand() * 25, z: rand() * 20 }, true);
    }
    launch();
    return {
      mesh,
      body,
      shadow,
      launch,
      still: 0,
      nudges: 0,
      from: new T.Vector3(),
      rotation: new T.Quaternion(),
      face: 0,
    };
  });
  control.resolve = () =>
    cubes.map((c) => top(new T.Quaternion().copy(c.body.rotation())).index);
  let released = false,
    elapsed = 0,
    glide = 0,
    done = false,
    acc = 0;
  function frame(dt: number) {
    if (done || document.hidden) return;
    if (glide) {
      glide = Math.min(1, glide + dt / 0.34);
      const t = glide * glide * (3 - 2 * glide);
      // Let the dice separate before expanding, then ease into the final size.
      const zoom = t * t * (2 - t) + 0.09 * Math.sin(Math.PI * t) * t;

      cubes.forEach(({ mesh, from, rotation, shadow, face }, i) => {
        const [x, y, s] = targets[i];
        mesh.position.lerpVectors(from, new T.Vector3(x, -y, s), t);
        const dest = new T.Quaternion().setFromEuler(
          new T.Euler(
            ...([
              [0, -1, 0],
              [0, 1, 0],
              [1, 0, 0],
              [-1, 0, 0],
              [0, 0, 0],
              [0, 2, 0],
            ][face].map((v) => (v * Math.PI) / 2) as [number, number, number]),
          ),
        );
        mesh.quaternion.slerpQuaternions(rotation, dest, t);
        mesh.scale.setScalar(size + (s - size) * zoom);
        shadow.scale.setScalar(mesh.scale.x);
        shadow.material.opacity = 0.3 * (1 - t);
        shadow.position.copy(mesh.position).setZ(0);
      });
      if (glide === 1) {
        done = true;
        finish(cubes.map((c) => c.face));
      }
      return;
    }
    if (!control.held) {
      if (!released && Math.hypot(control.force.x, control.force.y) > 0)
        cubes.forEach((c) => c.launch());
      released = true;
      elapsed += dt;
    }
    acc += Math.min(0.09, dt);
    while (acc >= 1 / 60) {
      acc -= 1 / 60;
      const velocities = cubes.map(({ body }) => body.linvel());
      world.step();
      cubes.forEach((c, i) => {
        const b = c.body,
          p = b.translation(),
          v = b.linvel(),
          u = velocities[i],
          a = b.angvel();
        const hit = Math.hypot(v.x - u.x, v.y - u.y, v.z - u.z);
        if (hit > 2) knock(hit / 14);
        if (control.held) {
          b.applyImpulse(
            {
              x: control.force.x * 0.07,
              y: control.force.y * 0.07,
              z: p.z < 1 ? 4 : 0,
            },
            true,
          );
          b.applyTorqueImpulse(
            { x: rand() * 0.25, y: rand() * 0.25, z: rand() * 0.25 },
            true,
          );
        }
        if (Math.abs(p.x) > X || Math.abs(p.y) > Y || p.z < 0 || p.z > 5) {
          b.setTranslation({ x: 0, y: 0, z: 3 }, true);
          c.launch();
        }
        c.still =
          Math.hypot(v.x, v.y, v.z, a.x, a.y, a.z) < 0.18 ? c.still + 1 : 0;
        if (
          c.still >= 15 &&
          (!top(new T.Quaternion().copy(b.rotation())).level || p.z > 0.8)
        ) {
          if (++c.nudges > 2) c.launch();
          else b.applyImpulse({ x: rand() * 2, y: rand() * 2, z: 2 }, true);
          c.still = 0;
        }
      });
    }
    for (const { mesh, body, shadow } of cubes) {
      const p = body.translation();
      mesh.position.set(p.x * size, p.y * size, p.z * size);
      mesh.quaternion.copy(body.rotation());
      shadow.position.set(
        (p.x + 0.09 * p.z) * size,
        (p.y - 0.11 * p.z) * size,
        0,
      );
      shadow.scale.setScalar(size);
      shadow.material.opacity = 0.16 / p.z;
    }
    if (released && (elapsed >= 3.55 || cubes.every((c) => c.still >= 15))) {
      for (const c of cubes) {
        c.from.copy(c.mesh.position);
        c.rotation.copy(c.mesh.quaternion);
        c.face = top(c.rotation).index;
      }
      glide = 0.001;
    }
  }
  return {
    group,
    frame,
    dispose() {
      world.free();
      mats.flat().forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      cubes.forEach((c) => {
        c.shadow.geometry.dispose();
        c.shadow.material.dispose();
      });
    },
  };
}
type Scene = Awaited<ReturnType<typeof create>>;
function View({ scene }: { scene: Scene }) {
  useFrame((_, dt) => scene.frame(dt));
  return (
    <>
      <ambientLight intensity={1.65} />
      <directionalLight position={[-3, 5, 7]} intensity={2.2} />
      <primitive object={scene.group} />
    </>
  );
}
export default function Roll(props: Props) {
  const [scene, set] = useState<Scene>();
  const initial = useRef(props);
  useEffect(() => {
    let gone = false,
      current: Scene | undefined;
    create(initial.current)
      .then((s) => {
        if (gone) s.dispose();
        else {
          current = s;
          set(s);
        }
      })
      .catch(() => {
        if (!gone) props.finish([]);
      });
    return () => {
      gone = true;
      current?.dispose();
    };
  }, []);
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 5000], near: 0.1, far: 10000, zoom: 1 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
    >
      {scene && <View scene={scene} />}
    </Canvas>
  );
}
