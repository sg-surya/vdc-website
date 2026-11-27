/* ============================================================
   VDC — "The armillary"
   A slow, quiet instrument of orbits. Built with Three.js.
   ============================================================ */

(function () {
  "use strict";

  var canvas = document.getElementById("scene");
  if (!canvas || !window.THREE) return;

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isMobile = window.matchMedia("(max-width: 780px)").matches;
  var pixels = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
  } catch (error) {
    canvas.parentElement.classList.add("no-webgl");
    return;
  }

  renderer.setPixelRatio(pixels);
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.setClearColor(0x000000, 0);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 10.6);

  var group = new THREE.Group();
  scene.add(group);

  var cyan = 0x6fe3ec;
  var pale = 0xd9d4c7;
  var glowTexture = makeGlowTexture();
  var rings = [];
  var sprites = [];
  var started = false;
  var startTime = 0;
  var scrollProgress = 0;
  var pointer = { x: 0, y: 0 };
  var pointerTarget = { x: 0, y: 0 };
  var baseX = 2.3;
  var baseY = 0.15;
  var baseScale = 1;
  var baseZ = 10.6;
  var inView = true;
  var pageVisible = true;
  var reduced = prefersReduced;

  function makeGlowTexture() {
    var size = 128;
    var c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.12, "rgba(214,252,255,0.9)");
    g.addColorStop(0.36, "rgba(111,227,236,0.3)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var texture = new THREE.CanvasTexture(c);
    texture.needsUpdate = true;
    return texture;
  }

  function ringGroup(radius, segments, color, opacity, width) {
    var g = new THREE.Group();
    var points = [];
    for (var i = 0; i <= segments; i++) {
      var a = (i / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
    }
    var geometry = new THREE.BufferGeometry().setFromPoints(points);
    var material = new THREE.LineBasicMaterial({
      color: color,
      transparent: true,
      opacity: opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var line = new THREE.Line(geometry, material);
    line.scale.setScalar(width || 1);
    g.add(line);
    return g;
  }

  function addRing(radius, opacity, color, config) {
    var g = ringGroup(radius, 220, color, opacity);
    g.rotation.set(config.x || 0, config.y || 0, config.z || 0);
    group.add(g);
    rings.push({
      obj: g,
      baseX: config.x || 0,
      baseY: config.y || 0,
      baseZ: config.z || 0,
      speed: config.speed || 0.02,
      phase: config.phase || 0,
      drift: config.drift || 0.1
    });
    return g;
  }

  /* The outer instrument ring, with fine engraved ticks. */
  var outer = addRing(3.42, 0.5, cyan, { x: 1.24, y: 0.15, z: 0.18, speed: 0.018, phase: 0.4 });
  var tickPoints = [];
  var tickCount = 84;
  for (var t = 0; t < tickCount; t++) {
    var angle = (t / tickCount) * Math.PI * 2;
    var long = t % 7 === 0;
    var r1 = 3.42;
    var r2 = long ? 3.54 : 3.48;
    tickPoints.push(new THREE.Vector3(Math.cos(angle) * r1, Math.sin(angle) * r1, 0));
    tickPoints.push(new THREE.Vector3(Math.cos(angle) * r2, Math.sin(angle) * r2, 0));
  }
  var tickGeometry = new THREE.BufferGeometry().setFromPoints(tickPoints);
  var tickLine = new THREE.LineSegments(
    tickGeometry,
    new THREE.LineBasicMaterial({
      color: cyan,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  outer.add(tickLine);

  addRing(2.82, 0.34, cyan, { x: 0.44, y: 1.06, z: 0.3, speed: 0.026, phase: 2.1 });
  addRing(2.38, 0.42, pale, { x: 1.52, y: -0.32, z: 0.82, speed: 0.022, phase: 4.2 });
  addRing(3.92, 0.13, pale, { x: 0.22, y: 0.5, z: 0.06, speed: 0.012, phase: 1.2, drift: 0.06 });

  /* A broken outer arc — the composition is deliberately unfinished. */
  var arcPoints = [];
  for (var ap = 0; ap <= 160; ap++) {
    var aa = 0.28 * Math.PI + (ap / 160) * Math.PI * 1.36;
    arcPoints.push(new THREE.Vector3(Math.cos(aa) * 4.85, Math.sin(aa) * 4.85, 0));
  }
  var arc = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(arcPoints),
    new THREE.LineBasicMaterial({
      color: pale,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  arc.rotation.set(0.9, 0.24, 0.15);
  group.add(arc);

  /* Two strands of a helix, wound through the instrument. */
  function addStrand(radius, turns, color, opacity, phase) {
    var pts = [];
    var count = 320;
    for (var i = 0; i <= count; i++) {
      var p = i / count;
      var a = phase + p * Math.PI * 2 * turns;
      pts.push(new THREE.Vector3(
        Math.cos(a) * radius,
        (p - 0.5) * 5.0,
        Math.sin(a) * radius
      ));
    }
    var strand = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: color,
        transparent: true,
        opacity: opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    strand.rotation.set(0.18, 0, 0.22);
    group.add(strand);
    return strand;
  }
  var strandA = addStrand(2.96, 1.35, cyan, 0.24, 0.4);
  var strandB = addStrand(3.16, 1.15, pale, 0.08, 2.6);

  /* Dust, as a shell of individual points. */
  var dustCount = isMobile ? 260 : 560;
  var dustPositions = new Float32Array(dustCount * 3);
  for (var d = 0; d < dustCount; d++) {
    var phi = Math.acos(1 - 2 * Math.random());
    var theta = Math.random() * Math.PI * 2;
    var radius = 2.6 + Math.random() * 3.1;
    dustPositions[d * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    dustPositions[d * 3 + 1] = Math.cos(phi) * radius * 0.8;
    dustPositions[d * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
  }
  var dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  var dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      color: 0xbff6fa,
      size: 0.035,
      map: glowTexture,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    })
  );
  group.add(dust);

  /* A handful of brighter nodes. */
  var nodePositions = [];
  for (var n = 0; n < 18; n++) {
    var na = Math.random() * Math.PI * 2;
    var nr = 2.3 + Math.random() * 1.5;
    nodePositions.push(
      Math.cos(na) * nr,
      Math.sin(na) * nr * 0.85,
      (Math.random() - 0.5) * 1.8
    );
  }
  var nodeGeometry = new THREE.BufferGeometry();
  nodeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(nodePositions, 3));
  var nodes = new THREE.Points(
    nodeGeometry,
    new THREE.PointsMaterial({
      color: 0xeaffff,
      size: 0.11,
      map: glowTexture,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    })
  );
  group.add(nodes);

  /* Core light. */
  var core = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0x8ff2f7,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false
    })
  );
  core.scale.setScalar(5.6);
  group.add(core);

  var coreInner = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false
    })
  );
  coreInner.scale.setScalar(1.15);
  group.add(coreInner);
  sprites.push(core, coreInner);

  /* Layout. */
  function layout() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    isMobile = width <= 780;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
    renderer.setSize(width, height, false);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    baseX = isMobile ? 0.55 : width < 1200 ? 1.85 : 2.5;
    baseY = isMobile ? 0.25 : 0.12;
    baseScale = isMobile ? 0.74 : width < 1200 ? 0.88 : 1;
    baseZ = isMobile ? 13.6 : 10.6;

    camera.position.z = baseZ;
    group.position.set(baseX, baseY, 0);
    group.scale.setScalar(baseScale);
  }

  function setProgress(value) {
    scrollProgress = Math.max(0, Math.min(1, value));
  }

  function intro() {
    if (started) return;
    started = true;
    startTime = performance.now();
  }

  function onPointerMove(event) {
    pointerTarget.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointerTarget.y = (event.clientY / window.innerHeight) * 2 - 1;
  }

  var clock = new THREE.Clock();
  var smoothIntro = 0;

  function render() {
    var isVisible = inView && pageVisible;
    if (isVisible) {
      var time = clock.getElapsedTime();

      if (started && !reduced) {
        var elapsed = (performance.now() - startTime) / 1000;
        smoothIntro = Math.min(1, elapsed / 2.4);
        smoothIntro = 1 - Math.pow(1 - smoothIntro, 3);
      } else if (reduced) {
        smoothIntro = 1;
      }

      pointer.x += (pointerTarget.x - pointer.x) * 0.035;
      pointer.y += (pointerTarget.y - pointer.y) * 0.035;

      if (!reduced) {
        rings.forEach(function (ring) {
          ring.obj.rotation.x = ring.baseX + Math.sin(time * ring.speed + ring.phase) * ring.drift * 0.32;
          ring.obj.rotation.y = ring.baseY + time * ring.speed * 0.55;
          ring.obj.rotation.z = ring.baseZ + Math.sin(time * ring.speed * 0.7 + ring.phase) * ring.drift;
        });
        strandA.rotation.y = time * 0.035;
        strandB.rotation.y = -time * 0.024;
        dust.rotation.y = time * 0.012;
        nodes.rotation.y = -time * 0.016;
        var pulse = 1 + Math.sin(time * 0.7) * 0.035;
        core.scale.setScalar(5.6 * pulse);
        coreInner.scale.setScalar(1.15 * (1 + Math.sin(time * 1.1) * 0.05));
      }

      group.rotation.x = pointer.y * 0.09;
      group.rotation.y = pointer.x * 0.16;

      var introScale = baseScale * (0.88 + 0.12 * smoothIntro);
      var scrollEase = scrollProgress * scrollProgress * (3 - 2 * scrollProgress);
      group.position.x = baseX + scrollEase * 0.65;
      group.position.y = baseY + scrollEase * 2.5;
      group.position.z = -scrollEase * 1.2;
      group.scale.setScalar(introScale * (1 - scrollEase * 0.14));
      camera.position.z = baseZ + scrollEase * 2.1 - smoothIntro * 0.35;
      camera.position.x = pointer.x * 0.16;
      camera.position.y = -pointer.y * 0.12;
      camera.lookAt(0, 0, 0);

      var opacity = Math.max(0, 1 - scrollEase * 1.35);
      if (started) {
        canvas.style.opacity = String(smoothIntro * opacity);
      }

      renderer.render(scene, camera);
    }
    window.requestAnimationFrame(render);
  }

  layout();
  window.addEventListener("resize", layout);
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  if (window.IntersectionObserver) {
    var hero = document.querySelector(".hero");
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
    }, { rootMargin: "80px" }).observe(hero);
  }

  document.addEventListener("visibilitychange", function () {
    pageVisible = !document.hidden;
  });

  window.VDCScene = {
    setProgress: setProgress,
    intro: intro
  };

  render();
})();
