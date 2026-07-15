import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/* ═══════════════════════════════════════════
   AgriGuard Node v1.0 — 3D Exploded View
   ═══════════════════════════════════════════ */

/* ── Canvas-drawn badge texture ── */
function makeBadgeTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#1B4332";
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#95D5B2";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 45);
  ctx.lineTo(190, 70);
  ctx.lineTo(190, 130);
  ctx.quadraticCurveTo(190, 190, 128, 215);
  ctx.quadraticCurveTo(66, 190, 66, 130);
  ctx.lineTo(66, 70);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = "#B7E4C7";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 175);
  ctx.quadraticCurveTo(128, 130, 128, 100);
  ctx.moveTo(128, 140);
  ctx.quadraticCurveTo(100, 120, 95, 95);
  ctx.moveTo(128, 130);
  ctx.quadraticCurveTo(156, 110, 161, 85);
  ctx.stroke();
  ctx.fillStyle = "#F5F3EC";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("AGRIGUARD", 128, 235);
  return new THREE.CanvasTexture(c);
}

/* ── Hex shape helper ── */
function hexShape(radius) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const x = radius * Math.cos(a);
    const y = radius * Math.sin(a);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/* ── Parts data ── */
const PARTS_INFO = [
  { key: "probe",   label: "مسبار الاستشعار (رطوبة + EC)", color: "#C7CDD1", desc: "مجسان معدنيان لقياس رطوبة التربة ودرجة التوصيل الكهربي" },
  { key: "neck",    label: "طوق الربط المقاوم للماء",     color: "#8D9AA0", desc: "حلقة سيليكون تمنع تسرب المياه للدوائر الداخلية" },
  { key: "battery", label: "بطارية Li-ion قابلة للشحن",  color: "#5C6B73", desc: "بطارية ليثيوم ٣.٧ فولت — ٢٠٠٠ مللي أمبير" },
  { key: "pcb",     label: "لوحة ESP32 + دوائر القياس",   color: "#16261B", desc: "المعالج الرئيسي مع WiFi/BLE ودوائر تحويل الإشارة", zoomable: true },
  { key: "shell",   label: "الهيكل الخارجي (PC مقاوم)",   color: "#2D6A4F", desc: "غلاف سداسي من البولي كربونات المقاوم للأشعة فوق البنفسجية" },
  { key: "lid",     label: "الغطاء العلوي",               color: "#40916C", desc: "غطاء محكم الإغلاق يحمي المكونات الداخلية" },
  { key: "badge",   label: "شعار AgriGuard + لوحة شمسية", color: "#1B4332", desc: "لوحة شمسية صغيرة تشحن البطارية تلقائياً" },
];

const BOARD_COMPONENTS = [
  { key: "esp32",        label: "وحدة ESP32-WROOM",      color: "#111111", desc: "المعالج الرئيسي — يشغّل نموذج الذكاء الاصطناعي" },
  { key: "moisture_ic",  label: "دائرة قياس الرطوبة",     color: "#2D6A4F", desc: "ADC دقيق يحوّل قراءة المسبار إلى نسبة رطوبة رقمية" },
  { key: "ec_ic",        label: "دائرة قياس الملوحة EC",  color: "#40916C", desc: "تقيس التوصيل الكهربي للتربة لرصد الملوحة" },
  { key: "temp_sensor",  label: "حساس الحرارة NTC",       color: "#B8860B", desc: "ثيرمستور عالي الدقة لقياس حرارة التربة" },
  { key: "charge_ic",    label: "دائرة الشحن TP4056",     color: "#9E2A2B", desc: "تدير شحن البطارية من اللوحة الشمسية" },
  { key: "regulator",    label: "منظم الجهد 3.3V",        color: "#5C6B73", desc: "يثبّت الجهد لتغذية المعالج بأمان" },
  { key: "antenna",      label: "هوائي PCB مطبوع",        color: "#C7CDD1", desc: "ينقل البيانات لاسلكيًا إلى السحابة" },
  { key: "led",          label: "مؤشر LED للحالة",        color: "#E76F51", desc: "يومض بألوان مختلفة حسب الحالة" },
];

const GLOW_COLOR = new THREE.Color(0x52b788);
const SELECTED_COLOR = new THREE.Color(0xf4d35e);

export default function AgriGuard3DTeardown() {
  const mountRef = useRef(null);

  const stateRef = useRef({
    explode: 0, targetExplode: 0,
    theta: 0.6, targetTheta: 0.6,
    phi: 1.15, targetPhi: 1.15,
    radius: 7.5, targetRadius: 7.5,
    lookY: 0.4, targetLookY: 0.4,
    dragging: false, moved: false,
    lastX: 0, lastY: 0, downX: 0, downY: 0,
    autoRotate: true,
  });

  const [explodeUI, setExplodeUI] = useState(0);
  const [hovered, setHovered] = useState(null);
  const [hoveredBoard, setHoveredBoard] = useState(null);
  const [focusMode, setFocusMode] = useState("overview");
  const [selectedComponent, setSelectedComponent] = useState(null);

  const partsGroupRef = useRef({});
  const boardMeshesRef = useRef({});

  const partOrigMats = useRef(new Map());
  const partHlMats = useRef(new Map());
  const boardOrigMats = useRef(new Map());
  const boardHlMats = useRef(new Map());
  const boardSelMats = useRef(new Map());

  const raycasterRef = useRef(new THREE.Raycaster());
  const guideMatRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const rigRef = useRef(null);

  /* Build outer-part highlight mats */
  function buildPartHlMats(key, obj) {
    const origMap = new Map();
    const hlMap = new Map();
    obj.traverse((child) => {
      if (!child.isMesh) return;
      const m = child;
      origMap.set(m, m.material);
      const raw = Array.isArray(m.material) ? m.material[0] : m.material;
      const src = raw;
      const cloned = src.clone();
      cloned.emissive = GLOW_COLOR;
      cloned.emissiveIntensity = 1.2;
      cloned.needsUpdate = true;
      hlMap.set(m, cloned);
    });
    partOrigMats.current.set(key, origMap);
    partHlMats.current.set(key, hlMap);
  }

  /* Build board-component highlight/select mats */
  function buildBoardMats(mesh) {
    boardOrigMats.current.set(mesh, mesh.material);
    const src = mesh.material;
    const hl = src.clone();
    hl.emissive = GLOW_COLOR;
    hl.emissiveIntensity = 1.4;
    hl.needsUpdate = true;
    boardHlMats.current.set(mesh, hl);
    const sel = src.clone();
    sel.emissive = SELECTED_COLOR;
    sel.emissiveIntensity = 1.6;
    sel.needsUpdate = true;
    boardSelMats.current.set(mesh, sel);
  }

  /* ── Scene setup ── */
  useEffect(() => {
    const mount = mountRef.current;
    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f3ec);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    cameraRef.current = camera;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(4, 8, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xbfe3cf, 0.45);
    fill.position.set(-5, 2, -4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x95d5b2, 0.3);
    rim.position.set(0, 3, -6);
    scene.add(rim);

    const rig = new THREE.Group();
    rigRef.current = rig;
    scene.add(rig);

    const metal = new THREE.MeshStandardMaterial({ color: 0xc7cdd1, metalness: 0.75, roughness: 0.3 });
    const neckMat = new THREE.MeshStandardMaterial({ color: 0x8d9aa0, metalness: 0.5, roughness: 0.4 });
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.45, metalness: 0.05 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.4 });
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x16261b, roughness: 0.6 });
    const battMat = new THREE.MeshStandardMaterial({ color: 0x5c6b73, roughness: 0.35, metalness: 0.4 });

    const parts = {};

    /* probe */
    const probe = new THREE.Group();
    [-0.28, 0.28].forEach((x) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 16), metal);
      rod.position.set(x, 0, 0);
      probe.add(rod);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 16), metal);
      tip.position.set(x, -0.89, 0);
      probe.add(tip);
    });
    probe.userData = { rest: -1.55, exploded: -1.55, key: "probe" };
    rig.add(probe); parts.probe = probe;

    /* neck */
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.5, 24), neckMat);
    neck.userData = { rest: -0.55, exploded: -0.55, key: "neck" };
    rig.add(neck); parts.neck = neck;

    /* battery */
    const battery = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 24), battMat);
    battery.userData = { rest: 0.05, exploded: -0.55, key: "battery" };
    rig.add(battery); parts.battery = battery;

    /* PCB */
    const pcbGroup = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.055, 0.82), pcbMat);
    board.userData = { key: "pcb", isBoard: true };
    pcbGroup.add(board);

    const boardMeshes = {};
    function addComp(key, geo, h, x, z) {
      const info = BOARD_COMPONENTS.find((c) => c.key === key);
      const isMetal = key === "antenna" || key === "esp32";
      const mat = new THREE.MeshStandardMaterial({
        color: info.color, roughness: 0.45, metalness: isMetal ? 0.3 : 0.05,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, 0.055 / 2 + h / 2 + 0.001, z);
      mesh.userData = { key, boardComponent: true };
      pcbGroup.add(mesh);
      boardMeshes[key] = mesh;
      buildBoardMats(mesh);
    }
    addComp("esp32",       new THREE.BoxGeometry(0.34, 0.09, 0.3),              0.09, -0.22,  0.05);
    addComp("moisture_ic", new THREE.BoxGeometry(0.16, 0.05, 0.14),             0.05,  0.15,  0.22);
    addComp("ec_ic",       new THREE.BoxGeometry(0.16, 0.05, 0.14),             0.05,  0.34,  0.22);
    addComp("temp_sensor", new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12),  0.09,  0.15, -0.05);
    addComp("charge_ic",   new THREE.BoxGeometry(0.13, 0.045, 0.1),             0.045, 0.36, -0.08);
    addComp("regulator",   new THREE.BoxGeometry(0.1, 0.045, 0.08),             0.045, 0.36, -0.24);
    addComp("antenna",     new THREE.BoxGeometry(0.3, 0.03, 0.08),              0.03,  0.05, -0.33);
    addComp("led",         new THREE.BoxGeometry(0.04, 0.04, 0.04),             0.04, -0.4,  -0.3);

    boardMeshesRef.current = boardMeshes;
    pcbGroup.userData = { rest: 0.55, exploded: 0.75, key: "pcb", zoomable: true };
    rig.add(pcbGroup); parts.pcb = pcbGroup;

    /* shell */
    const shellShape = hexShape(0.62);
    const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
      depth: 1.3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 6,
    });
    shellGeo.rotateX(-Math.PI / 2);
    shellGeo.translate(0, -0.65, 0);
    const shell = new THREE.Mesh(shellGeo, shellMat);
    shell.userData = { rest: 0, exploded: 2.6, key: "shell" };
    rig.add(shell); parts.shell = shell;

    /* lid */
    const lidShape = hexShape(0.64);
    const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 6,
    });
    lidGeo.rotateX(-Math.PI / 2);
    const lid = new THREE.Mesh(lidGeo, lidMat);
    lid.userData = { rest: 0.68, exploded: 3.5, key: "lid" };
    rig.add(lid); parts.lid = lid;

    /* badge */
    const badgeTex = makeBadgeTexture();
    const badge = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 32),
      new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.35 }),
    );
    badge.rotation.x = -Math.PI / 2;
    badge.userData = { rest: 0.86, exploded: 4.3, key: "badge" };
    rig.add(badge); parts.badge = badge;

    /* guide line */
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -2.3, 0), new THREE.Vector3(0, 5, 0),
    ]);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0x8a9a8e, dashSize: 0.06, gapSize: 0.06, transparent: true, opacity: 0,
    });
    const guide = new THREE.Line(lineGeo, lineMat);
    guide.computeLineDistances();
    rig.add(guide);
    guideMatRef.current = lineMat;

    partsGroupRef.current = parts;
    for (const k of Object.keys(parts)) buildPartHlMats(k, parts[k]);

    /* camera */
    const st = stateRef.current;
    function updateCamera() {
      st.theta += (st.targetTheta - st.theta) * 0.08;
      st.phi += (st.targetPhi - st.phi) * 0.08;
      st.radius += (st.targetRadius - st.radius) * 0.08;
      st.lookY += (st.targetLookY - st.lookY) * 0.08;
      camera.position.set(
        st.radius * Math.sin(st.phi) * Math.sin(st.theta),
        st.radius * Math.cos(st.phi) + st.lookY,
        st.radius * Math.sin(st.phi) * Math.cos(st.theta),
      );
      camera.lookAt(0, st.lookY, 0);
    }
    updateCamera();

    const dom = renderer.domElement;
    function getPointer(e) {
      const rect = dom.getBoundingClientRect();
      const cx = e.clientX;
      const cy = e.clientY;
      return {
        x: ((cx - rect.left) / rect.width) * 2 - 1,
        y: -((cy - rect.top) / rect.height) * 2 + 1,
        cx, cy,
      };
    }
    function onDown(e) {
      const p = getPointer(e);
      st.dragging = true; st.moved = false;
      st.lastX = p.cx; st.lastY = p.cy;
      st.downX = p.cx; st.downY = p.cy;
    }
    function onMove(e) {
      if (!st.dragging) return;
      const p = getPointer(e);
      const dx = p.cx - st.lastX;
      const dy = p.cy - st.lastY;
      if (Math.abs(p.cx - st.downX) > 4 || Math.abs(p.cy - st.downY) > 4) st.moved = true;
      if (st.moved) {
        st.autoRotate = false;
        st.targetTheta -= dx * 0.006;
        st.targetPhi = Math.min(2.4, Math.max(0.5, st.targetPhi - dy * 0.006));
      }
      st.lastX = p.cx; st.lastY = p.cy;
    }
    function onUp(e) {
      if (st.dragging && !st.moved) {
        const p = getPointer(e);
        raycasterRef.current.setFromCamera(new THREE.Vector2(p.x, p.y), camera);
        const hits = raycasterRef.current.intersectObjects(rig.children, true);
        for (const h of hits) {
          let o = h.object;
          while (o) {
            if (o.userData && typeof o.userData.key === "string") {
              handlePick(o.userData);
              return;
            }
            o = o.parent;
          }
        }
      }
      st.dragging = false;
    }
    function onWheel(e) {
      e.preventDefault();
      const minR = focusMode === "board" ? 1.4 : 4;
      const maxR = focusMode === "board" ? 5 : 14;
      st.targetRadius = Math.min(maxR, Math.max(minR, st.targetRadius + e.deltaY * 0.005));
    }

    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    dom.addEventListener("wheel", onWheel, { passive: false });

    let raf;
    function animate() {
      raf = requestAnimationFrame(animate);
      st.explode += (st.targetExplode - st.explode) * 0.09;
      if (st.autoRotate) st.targetTheta += 0.0025;
      Object.values(parts).forEach((m) => {
        m.position.y = m.userData.rest + (m.userData.exploded - m.userData.rest) * st.explode;
      });
      if (guideMatRef.current) guideMatRef.current.opacity = st.explode * 0.8;
      updateCamera();
      renderer.render(scene, camera);
    }
    animate();

    function onResize() {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("wheel", onWheel);
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* outer-part hover highlight */
  useEffect(() => {
    for (const [, origMap] of partOrigMats.current) {
      for (const [mesh, mat] of origMap) mesh.material = mat;
    }
    for (const k of Object.keys(partsGroupRef.current)) {
      const o = partsGroupRef.current[k];
      if (o) o.scale.set(1, 1, 1);
    }
    if (hovered && focusMode === "overview") {
      const hl = partHlMats.current.get(hovered);
      if (hl) for (const [m, hm] of hl) m.material = hm;
      const o = partsGroupRef.current[hovered];
      if (o) o.scale.set(1.06, 1.06, 1.06);
    }
  }, [hovered, focusMode]);

  /* board-component hover/select highlight */
  useEffect(() => {
    if (focusMode !== "board") {
      for (const [mesh, orig] of boardOrigMats.current) {
        mesh.material = orig;
        mesh.scale.set(1, 1, 1);
      }
      return;
    }
    for (const [mesh, orig] of boardOrigMats.current) {
      mesh.material = orig;
      mesh.scale.set(1, 1, 1);
    }
    if (hoveredBoard && hoveredBoard !== selectedComponent) {
      const mesh = boardMeshesRef.current[hoveredBoard];
      if (mesh) {
        const hm = boardHlMats.current.get(mesh);
        if (hm) mesh.material = hm;
        mesh.scale.set(1.1, 1.1, 1.1);
      }
    }
    if (selectedComponent) {
      const mesh = boardMeshesRef.current[selectedComponent];
      if (mesh) {
        const sm = boardSelMats.current.get(mesh);
        if (sm) mesh.material = sm;
        mesh.scale.set(1.2, 1.2, 1.2);
      }
    }
  }, [hoveredBoard, selectedComponent, focusMode]);

  /* actions */
  function handlePick(ud) {
    if (ud.boardComponent) selectBoardComponent(ud.key);
    else if (ud.key === "pcb") enterBoardMode();
  }
  function enterBoardMode() {
    const st = stateRef.current;
    st.autoRotate = false;
    st.targetExplode = 1;
    setExplodeUI(1);
    st.targetRadius = 2.6;
    st.targetPhi = 0.75;
    st.targetTheta = 0.5;
    st.targetLookY = 0.75;
    setFocusMode("board");
    setSelectedComponent(null);
  }
  function selectBoardComponent(key) {
    if (focusMode !== "board") enterBoardMode();
    setSelectedComponent(key);
    const mesh = boardMeshesRef.current[key];
    if (mesh) {
      const st = stateRef.current;
      st.targetLookY = 0.75;
      st.targetTheta = Math.atan2(mesh.position.x, mesh.position.z) + 0.25;
      st.targetRadius = 2.0;
      st.targetPhi = 0.7;
    }
  }
  function exitBoardMode() {
    const st = stateRef.current;
    st.targetRadius = 7.5;
    st.targetPhi = 1.15;
    st.targetTheta = 0.6;
    st.targetLookY = 0.4;
    setFocusMode("overview");
    setSelectedComponent(null);
    setHoveredBoard(null);
  }
  function setExplode(v) {
    setExplodeUI(v);
    stateRef.current.targetExplode = v;
  }

  const selectedInfo = BOARD_COMPONENTS.find((c) => c.key === selectedComponent);
  const hoveredPartInfo = PARTS_INFO.find((p) => p.key === hovered);

  return (
    <div dir="rtl" style={{ minHeight: "100%", padding: "0 0 40px" }}>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: "2 1 500px", minWidth: 320 }}>
          <div style={{ position: "relative" }}>
            <div
              ref={mountRef}
              style={{
                width: "100%", height: 500, borderRadius: 16,
                overflow: "hidden", border: "1px solid #E4E0D4",
                touchAction: "none", cursor: "grab",
                boxShadow: "0 6px 28px rgba(27,67,50,0.10)",
              }}
            />
            {focusMode === "board" && (
              <button
                onClick={exitBoardMode}
                style={{
                  position: "absolute", top: 12, insetInlineStart: 12,
                  background: "#1B4332", color: "#F5F3EC", border: "none",
                  borderRadius: 10, padding: "9px 16px", fontSize: 13, fontWeight: 700,
                  cursor: "pointer", boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
                  display: "flex", alignItems: "center", gap: 6,
                }}
              >
                <span style={{ transform: "scaleX(-1)", display: "inline-block" }}>→</span>
                رجوع للعرض الكامل
              </button>
            )}
            {focusMode === "board" && selectedInfo && (
              <div style={{
                position: "absolute", bottom: 12, insetInlineStart: 12, insetInlineEnd: 12,
                background: "linear-gradient(135deg,rgba(27,67,50,0.95),rgba(45,106,79,0.95))",
                color: "#F5F3EC", borderRadius: 12, padding: "12px 16px",
                boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
                display: "flex", alignItems: "center", gap: 12,
              }}>
                <span style={{
                  width: 14, height: 14, borderRadius: 4,
                  background: selectedInfo.color, flexShrink: 0,
                  boxShadow: `0 0 12px ${selectedInfo.color}`,
                  border: "2px solid #F4D35E",
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 800 }}>{selectedInfo.label}</div>
                  <div style={{ fontSize: 12, color: "#B7E4C7", marginTop: 3, lineHeight: 1.5 }}>{selectedInfo.desc}</div>
                </div>
                <button
                  onClick={() => setSelectedComponent(null)}
                  style={{
                    background: "rgba(255,255,255,.15)", color: "#F5F3EC",
                    border: "none", borderRadius: 6, width: 26, height: 26,
                    fontSize: 14, cursor: "pointer", flexShrink: 0,
                  }}
                >×</button>
              </div>
            )}
            {focusMode === "overview" && hoveredPartInfo && (
              <div style={{
                position: "absolute", top: 12, insetInlineEnd: 12,
                background: "rgba(27,67,50,0.92)", color: "#F5F3EC",
                borderRadius: 10, padding: "10px 14px", maxWidth: 280,
                boxShadow: "0 4px 16px rgba(0,0,0,.2)", pointerEvents: "none",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: hoveredPartInfo.color, flexShrink: 0 }} />
                  <div style={{ fontSize: 13, fontWeight: 800 }}>{hoveredPartInfo.label}</div>
                </div>
                <div style={{ fontSize: 11.5, color: "#B7E4C7", marginTop: 4, lineHeight: 1.5 }}>{hoveredPartInfo.desc}</div>
                {hoveredPartInfo.zoomable && (
                  <div style={{ fontSize: 11, color: "#F4D35E", marginTop: 4, fontWeight: 700 }}>🖱️ اضغط للتكبير</div>
                )}
              </div>
            )}
          </div>

          <div style={{
            marginTop: 14, background: "#FFFFFF", border: "1px solid #E4E0D4",
            borderRadius: 12, padding: "14px 18px",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "#5C6F63", marginBottom: 6 }}>
              <span>مجمّع</span>
              <span>مفكوك بالكامل</span>
            </div>
            <input
              type="range" min={0} max={100} value={explodeUI * 100}
              onChange={(e) => setExplode(Number(e.target.value) / 100)}
              style={{ width: "100%", accentColor: "#2D6A4F" }}
            />
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button onClick={() => { setExplode(0); exitBoardMode(); }} style={{
                flex: 1, padding: "9px 10px", borderRadius: 8, border: "1.5px solid #1B4332",
                background: explodeUI === 0 && focusMode === "overview" ? "#1B4332" : "#FFFFFF",
                color: explodeUI === 0 && focusMode === "overview" ? "#F5F3EC" : "#1B4332",
                fontWeight: 700, fontSize: 12.5, cursor: "pointer", transition: "all .2s",
              }}>الشكل الكامل</button>
              <button onClick={() => setExplode(1)} style={{
                flex: 1, padding: "9px 10px", borderRadius: 8, border: "none",
                background: explodeUI === 1 ? "#1B4332" : "#2D6A4F", color: "#F5F3EC",
                fontWeight: 700, fontSize: 12.5, cursor: "pointer", transition: "all .2s",
              }}>فك كامل</button>
              <button onClick={() => { stateRef.current.autoRotate = true; }} style={{
                flex: 1, padding: "9px 10px", borderRadius: 8, border: "1.5px solid #E4E0D4",
                background: "#FFFFFF", color: "#5C6F63", fontWeight: 700, fontSize: 12.5,
                cursor: "pointer", transition: "all .2s",
              }}>↻ تدوير تلقائي</button>
            </div>
          </div>
        </div>

        <div style={{ flex: "1 1 270px", minWidth: 240 }}>
          {focusMode === "overview" ? (
            <>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#5C6F63", marginBottom: 10 }}>
                مكونات الجهاز ({PARTS_INFO.length})
              </div>
              <div style={{
                background: "#FFFFFF", border: "1px solid #E4E0D4", borderRadius: 12,
                overflow: "hidden", boxShadow: "0 2px 12px rgba(27,67,50,0.05)",
              }}>
                {PARTS_INFO.map((p, i) => {
                  const isHov = hovered === p.key;
                  return (
                    <div
                      key={p.key}
                      onMouseEnter={() => setHovered(p.key)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => p.zoomable && enterBoardMode()}
                      style={{
                        display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px",
                        borderBottom: i < PARTS_INFO.length - 1 ? "1px solid #F0EEE4" : "none",
                        background: isHov ? "linear-gradient(90deg,#E8F5EE,#F5FFF8)" : "transparent",
                        cursor: p.zoomable ? "pointer" : "default",
                        transition: "all 0.25s ease",
                        transform: isHov ? "translateX(-4px)" : "translateX(0)",
                      }}
                    >
                      <span style={{
                        width: 14, height: 14, borderRadius: 4, background: p.color, flexShrink: 0,
                        marginTop: 2, border: "1px solid rgba(0,0,0,0.15)",
                        boxShadow: isHov ? `0 0 10px ${p.color}88` : "none",
                        transition: "box-shadow 0.25s",
                      }} />
                      <div style={{ flex: 1 }}>
                        <div style={{
                          fontSize: 13, fontWeight: isHov ? 700 : 500,
                          color: isHov ? "#1B4332" : "#3A4F42", transition: "all 0.2s",
                        }}>{p.label}</div>
                        <div style={{
                          fontSize: 11.5, color: "#7A8F80",
                          maxHeight: isHov ? 50 : 0, opacity: isHov ? 1 : 0,
                          overflow: "hidden", transition: "all 0.3s ease",
                          marginTop: isHov ? 4 : 0, lineHeight: 1.5,
                        }}>{p.desc}</div>
                      </div>
                      {p.zoomable && (
                        <span style={{
                          fontSize: 10.5, color: isHov ? "#1B4332" : "#2D6A4F",
                          fontWeight: 800, whiteSpace: "nowrap", marginTop: 2,
                        }}>تكبير ↗</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#5C6F63", marginBottom: 10 }}>
                مكونات اللوحة ({BOARD_COMPONENTS.length})
              </div>
              <div style={{
                background: "#FFFFFF", border: "1px solid #E4E0D4", borderRadius: 12,
                overflow: "hidden", boxShadow: "0 2px 12px rgba(27,67,50,0.05)",
              }}>
                {BOARD_COMPONENTS.map((c, i) => {
                  const isSel = selectedComponent === c.key;
                  const isHov = hoveredBoard === c.key;
                  return (
                    <div
                      key={c.key}
                      onMouseEnter={() => setHoveredBoard(c.key)}
                      onMouseLeave={() => setHoveredBoard(null)}
                      onClick={() => selectBoardComponent(c.key)}
                      style={{
                        display: "flex", alignItems: "flex-start", gap: 10,
                        padding: "11px 14px",
                        borderBottom: i < BOARD_COMPONENTS.length - 1 ? "1px solid #F0EEE4" : "none",
                        background: isSel
                          ? "linear-gradient(90deg,#F4D35E33,#FFF8E1)"
                          : isHov ? "linear-gradient(90deg,#E8F5EE,#F5FFF8)" : "transparent",
                        cursor: "pointer", transition: "all 0.2s ease",
                        transform: isHov || isSel ? "translateX(-4px)" : "translateX(0)",
                      }}
                    >
                      <span style={{
                        width: 14, height: 14, borderRadius: 4, background: c.color, flexShrink: 0, marginTop: 2,
                        border: isSel ? "2px solid #F4D35E" : "1px solid rgba(0,0,0,0.15)",
                        boxShadow: isSel ? `0 0 12px ${c.color}cc` : isHov ? `0 0 10px ${c.color}88` : "none",
                        transition: "all 0.25s",
                      }} />
                      <div style={{ flex: 1 }}>
                        <div style={{
                          fontSize: 12.5, fontWeight: isSel || isHov ? 700 : 500,
                          color: isSel ? "#1B4332" : "#3A4F42", transition: "all 0.2s",
                        }}>{c.label}</div>
                        <div style={{
                          fontSize: 11, color: "#7A8F80",
                          maxHeight: isSel || isHov ? 50 : 0, opacity: isSel || isHov ? 1 : 0,
                          overflow: "hidden", transition: "all 0.3s ease",
                          marginTop: isSel || isHov ? 3 : 0, lineHeight: 1.5,
                        }}>{c.desc}</div>
                      </div>
                      {isSel && (
                        <span style={{ fontSize: 10, color: "#B8860B", fontWeight: 800, marginTop: 2, whiteSpace: "nowrap" }}>● محدد</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div style={{
            marginTop: 14, background: "#FFFFFF", border: "1px solid #E4E0D4",
            borderRadius: 12, padding: "12px 14px",
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#5C6F63", marginBottom: 6 }}>💡 تلميح</div>
            <div style={{ fontSize: 11.5, color: "#7A8F80", lineHeight: 1.7 }}>
              {focusMode === "overview"
                ? "مرّر الماوس على أي مكوّن لإضاءته. اضغط على لوحة ESP32 للتكبير ورؤية المكونات الإلكترونية."
                : "اضغط على أي مكوّن لتمييزه. اسحب للتدوير، استخدم العجلة للتكبير."}
            </div>
          </div>

          <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {[
              { label: "مكونات خارجية", value: PARTS_INFO.length },
              { label: "مكونات اللوحة", value: BOARD_COMPONENTS.length },
            ].map((s) => (
              <div key={s.label} style={{
                background: "#FFFFFF", border: "1px solid #E4E0D4",
                borderRadius: 10, padding: "10px 12px", textAlign: "center",
              }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#1B4332" }}>{s.value}</div>
                <div style={{ fontSize: 10.5, color: "#5C6F63", marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
