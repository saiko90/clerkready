"use client";
import { useEffect, useRef, useState } from "react";

// Decorative WebGL scene: a flat PDF page is scanned, its text breaks into particles,
// and the particles rebuild a structured, accessible page. Hidden from assistive tech.
export default function HeroScene() {
  const host = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const [isPaused, setPaused] = useState(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const dark = true; // the hero is always a night scene so the light effects read

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        el.classList.add("noscene");
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0.9, 10.2);

      const TEAL = new THREE.Color("#0b5d63");
      const TEAL_LIGHT = new THREE.Color("#5cc3c9");
      const PAPER = new THREE.Color("#f4f7f7");
      const INK = new THREE.Color("#6f7a7e");

      // Lights: soft sky, a key light that casts shadows, and a teal glow on the rebuilt page.
      scene.add(new THREE.HemisphereLight(0xffffff, 0x1d6a70, 1.35));
      const key = new THREE.DirectionalLight(0xfff6e8, 2.2);
      key.position.set(-5, 9, 7);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
      key.shadow.radius = 6;
      scene.add(key);
      const glow = new THREE.PointLight(TEAL_LIGHT, 26, 10, 2);
      glow.position.set(2.6, 0.4, 2.2);
      scene.add(glow);

      const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.45 }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -2.55;
      ground.receiveShadow = true;
      scene.add(ground);

      const world = new THREE.Group();
      world.position.x = -0.15;
      world.scale.setScalar(0.76);
      scene.add(world);

      // Round sprite for particles.
      const spriteCanvas = document.createElement("canvas");
      spriteCanvas.width = spriteCanvas.height = 64;
      const sc = spriteCanvas.getContext("2d")!;
      const grad = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.35, "rgba(255,255,255,.55)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      sc.fillStyle = grad;
      sc.fillRect(0, 0, 64, 64);
      const sprite = new THREE.CanvasTexture(spriteCanvas);

      // ---- The PDF page (left) ----
      const pdf = new THREE.Group();
      pdf.position.set(-2.7, 0.05, 0);
      pdf.rotation.set(-0.06, 0.5, 0.02);
      world.add(pdf);
      const paperMat = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.92, metalness: 0 });
      const paper = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.5, 0.03), paperMat);
      paper.castShadow = true;
      pdf.add(paper);
      const lineGeo = new THREE.BoxGeometry(1, 0.045, 0.006);
      const lineMat = new THREE.MeshStandardMaterial({ color: INK, roughness: 1 });
      const LINES = 28;
      const lines = new THREE.InstancedMesh(lineGeo, lineMat, LINES);
      const m4 = new THREE.Matrix4();
      const lineY: number[] = [];
      for (let i = 0; i < LINES; i++) {
        const y = 1.48 - i * 0.107 - (i > 2 ? 0.12 : 0) - (i > 12 ? 0.1 : 0);
        const w = i === 0 ? 1.6 : i < 3 ? 1.1 : 1.3 + ((i * 37) % 9) / 13;
        lineY.push(y);
        m4.makeScale(w, i === 0 ? 2.2 : 1, 1).setPosition(-1.12 + w / 2, y, 0.02);
        lines.setMatrixAt(i, m4);
      }
      pdf.add(lines);

      // Scanner light bar sweeping down the PDF.
      const scanBar = new THREE.Mesh(
        new THREE.PlaneGeometry(2.9, 0.035),
        new THREE.MeshBasicMaterial({ color: TEAL_LIGHT, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      const scanGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.7),
        new THREE.MeshBasicMaterial({ map: sprite, color: TEAL_LIGHT, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      scanBar.position.z = scanGlow.position.z = 0.04;
      pdf.add(scanBar, scanGlow);

      // ---- The rebuilt, structured page (right) ----
      const page = new THREE.Group();
      page.position.set(2.5, 0.15, 0.4);
      page.rotation.set(-0.04, -0.38, -0.01);
      world.add(page);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 3.6, 0.05),
        new THREE.MeshPhysicalMaterial({ color: PAPER, roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.4 }),
      );
      panel.castShadow = true;
      page.add(panel);
      type Block = { mesh: import("three").Mesh; base: import("three").Vector3; phase: number; heat: number };
      const blocks: Block[] = [];
      const spec: [number, number, number, string][] = [
        // width, height, indent, kind
        [2.1, 0.24, 0, "h1"], [1.6, 0.06, 0, "p"], [1.2, 0.06, 0, "p"],
        [1.3, 0.14, 0, "h2"], [1.8, 0.06, 0.18, "li"], [1.5, 0.06, 0.18, "li"], [1.7, 0.06, 0.18, "li"],
        [1.1, 0.14, 0, "h2"], [1.9, 0.06, 0, "p"], [1.6, 0.06, 0, "p"],
        [1.2, 0.14, 0, "h2"], [2.2, 0.36, 0, "table"],
      ];
      let cy = 1.5;
      for (const [w, h, indent, kind] of spec) {
        cy -= h / 2;
        const heading = kind === "h1" || kind === "h2";
        const mat = new THREE.MeshStandardMaterial({
          color: heading ? TEAL : kind === "table" ? TEAL_LIGHT : INK,
          roughness: heading ? 0.4 : 0.8, metalness: heading ? 0.1 : 0,
          emissive: heading ? TEAL : TEAL_LIGHT, emissiveIntensity: 0,
          transparent: kind === "table", opacity: kind === "table" ? 0.35 : 1,
        });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, heading ? 0.09 : 0.04), mat);
        const x = -1.22 + indent + w / 2;
        mesh.position.set(x, cy, 0.08);
        mesh.castShadow = true;
        page.add(mesh);
        if (kind === "li") {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), new THREE.MeshStandardMaterial({ color: TEAL }));
          dot.position.set(-1.12, cy, 0.09);
          page.add(dot);
        }
        blocks.push({ mesh, base: mesh.position.clone(), phase: blocks.length * 0.55, heat: 0 });
        cy -= h / 2 + (heading ? 0.12 : 0.07);
      }

      // ---- Particles flowing from the scan line to the blocks ----
      const N = reduce ? 0 : 1100;
      const pos = new Float32Array(N * 3);
      const from: import("three").Vector3[] = [], ctrl: import("three").Vector3[] = [], to: number[] = [];
      const t = new Float32Array(N), speed = new Float32Array(N);
      const tmp = new THREE.Vector3();
      const scanWorld = () => { pdf.updateMatrixWorld(); return scanBar.getWorldPosition(new THREE.Vector3()); };
      const spawn = (i: number, scanY: number) => {
        const local = new THREE.Vector3(-1.2 + Math.random() * 2.3, scanY + (Math.random() - 0.5) * 0.06, 0.05);
        from[i] = pdf.localToWorld(local);
        to[i] = Math.floor(Math.random() * blocks.length);
        ctrl[i] = new THREE.Vector3(-0.2 + Math.random() * 0.6, 1.2 + Math.random() * 1.6, 1.6 + Math.random() * 1.4);
        t[i] = 0;
        speed[i] = 0.35 + Math.random() * 0.45;
      };
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const pMat = new THREE.PointsMaterial({ size: 0.11, map: sprite, color: TEAL_LIGHT, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
      const points = new THREE.Points(pGeo, pMat);
      scene.add(points);

      // Ambient dust in the light.
      const D = reduce ? 0 : 260;
      const dust = new Float32Array(D * 3);
      for (let i = 0; i < D; i++) { dust[i * 3] = (Math.random() - 0.5) * 14; dust[i * 3 + 1] = (Math.random() - 0.5) * 7; dust[i * 3 + 2] = (Math.random() - 0.5) * 6; }
      const dGeo = new THREE.BufferGeometry();
      dGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
      const dustPts = new THREE.Points(dGeo, new THREE.PointsMaterial({ size: 0.04, map: sprite, color: 0x9fd8db, transparent: true, opacity: 0.55, depthWrite: false }));
      scene.add(dustPts);

      // ---- Sizing, pointer and scroll parallax ----
      const resize = () => {
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.z = Math.max(10.2, 13.2 / (w / h));
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      let mx = 0, my = 0, scrollY = 0;
      const onMove = (e: PointerEvent) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; };
      const onScroll = () => { scrollY = window.scrollY; };
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });

      let visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
      io.observe(el);

      // ---- Animation loop ----
      const clock = new THREE.Clock();
      let started = false, raf = 0;
      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (!visible || document.hidden || paused.current) { clock.getDelta(); return; }
        const dt = Math.min(clock.getDelta(), 0.05);
        const time = clock.elapsedTime;

        // Scanner position (loops top to bottom every 4.5 s).
        const cycle = (time % 4.5) / 4.5;
        const scanY = 1.65 - cycle * 3.3;
        scanBar.position.y = scanGlow.position.y = scanY;
        (scanGlow.material as import("three").MeshBasicMaterial).opacity = 0.35 + Math.sin(time * 6) * 0.08;
        // Lines the scanner has passed fade slightly, as if lifted off.
        const c = new THREE.Color();
        for (let i = 0; i < LINES; i++) {
          const passed = lineY[i] > scanY ? 1 : 0;
          lines.setColorAt(i, c.copy(INK).lerp(TEAL_LIGHT, passed * 0.35 * Math.max(0, 1 - (lineY[i] - scanY) * 1.2)));
        }
        if (lines.instanceColor) lines.instanceColor.needsUpdate = true;

        if (!started) { scanWorld(); for (let i = 0; i < N; i++) { spawn(i, 1.65 - Math.random() * 3.3); t[i] = Math.random(); } started = true; }
        page.updateMatrixWorld();
        for (let i = 0; i < N; i++) {
          t[i] += dt * speed[i];
          if (t[i] >= 1) { const b = blocks[to[i]]; b.heat = 1; spawn(i, scanY); }
          const u = t[i], iu = 1 - u;
          const target = page.localToWorld(tmp.copy(blocks[to[i]].base));
          pos[i * 3] = iu * iu * from[i].x + 2 * iu * u * ctrl[i].x + u * u * target.x;
          pos[i * 3 + 1] = iu * iu * from[i].y + 2 * iu * u * ctrl[i].y + u * u * target.y;
          pos[i * 3 + 2] = iu * iu * from[i].z + 2 * iu * u * ctrl[i].z + u * u * target.z;
        }
        pGeo.attributes.position.needsUpdate = true;

        // Blocks breathe and glow when particles land.
        for (const b of blocks) {
          b.heat = Math.max(0, b.heat - dt * 1.6);
          b.mesh.position.z = b.base.z + Math.sin(time * 1.2 + b.phase) * 0.03 + b.heat * 0.06;
          (b.mesh.material as import("three").MeshStandardMaterial).emissiveIntensity = b.heat * 0.9;
        }
        glow.intensity = 14 + Math.sin(time * 2) * 4;

        dustPts.rotation.y = time * 0.02;
        // Pointer + scroll parallax, eased.
        world.rotation.y += (mx * 0.28 - world.rotation.y) * 0.05;
        world.rotation.x += (my * 0.12 - world.rotation.x) * 0.05;
        world.position.y += (scrollY * 0.0015 + Math.sin(time * 0.6) * 0.06 - world.position.y) * 0.08;
        pdf.rotation.z = 0.02 + Math.sin(time * 0.7) * 0.01;
        renderer.render(scene, camera);
      };

      if (reduce) {
        // One still frame: scanner mid-page, blocks in place.
        scanBar.position.y = scanGlow.position.y = 0.2;
        renderer.render(scene, camera);
        const still = () => renderer.render(scene, camera);
        ro.disconnect();
        const ro2 = new ResizeObserver(() => { resize(); still(); });
        ro2.observe(el);
        cleanup = () => { ro2.disconnect(); };
      } else {
        frame();
        setMoving(true);
      }
      el.classList.add("ready");

      const prevCleanup = cleanup;
      cleanup = () => {
        prevCleanup();
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("scroll", onScroll);
        scene.traverse((o) => {
          const mesh = o as import("three").Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          const mat = mesh.material as import("three").Material | import("three").Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
        });
        sprite.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => { disposed = true; cleanup(); };
  }, []);

  return (
    <>
      <div ref={host} className="scene" aria-hidden="true" />
      {moving && (
        <button type="button" className="scene-pause" aria-pressed={isPaused}
          onClick={() => { paused.current = !paused.current; setPaused(paused.current); }}>
          {isPaused ? "Play animation" : "Pause animation"}
        </button>
      )}
    </>
  );
}
