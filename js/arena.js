/**
 * arena.js — BlazeType 3D Floating Poke Ball & Elemental Energy Core.
 *
 * Plain script (no modules, no build step). Depends on the global THREE
 * from the Three.js r128 CDN script loaded before this file, and on the
 * globals from js/types.js (TYPE_COLORS). If the primary CDN is blocked
 * (some networks block cdnjs), it retries Three.js from jsdelivr before
 * giving up. If THREE is missing or WebGL is unavailable, the arena hides
 * itself and shows the static fallback artwork instead — it never throws
 * and never shows a blank stage.
 *
 * Exposes window.BlazeTypeArena = { setElement(type), setTheme(theme) }.
 */
(function () {
  'use strict';

  var container = document.getElementById('arena-canvas');
  var stage = document.getElementById('arena-stage');
  var fallbackEl = document.getElementById('arena-fallback');
  var elementLabel = document.getElementById('arena-element');
  var statusEl = document.getElementById('arena-status');

  // The app may call setElement/setTheme before the scene exists (e.g.
  // while the fallback CDN is still loading). Remember the last request
  // so the scene starts in the right state.
  var pendingElement = 'Water';
  var pendingTheme =
    document.documentElement.getAttribute('data-theme') || 'dark';

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  var api = {
    setElement: function (type) {
      pendingElement = type;
      if (elementLabel) elementLabel.textContent = type;
    },
    setTheme: function (theme) {
      pendingTheme = theme;
    },
  };
  window.BlazeTypeArena = api;

  if (!container || !stage) return;

  var reducedMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showFallback() {
    container.style.display = 'none';
    if (fallbackEl) fallbackEl.hidden = false;
    setStatus('3D unavailable on this device — showing artwork');
  }

  /* ------------------------------------------------------------------ */
  /* Scene (runs once THREE is available)                                 */
  /* ------------------------------------------------------------------ */

  function startScene() {
    var THREE = window.THREE;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      showFallback();
      return;
    }
    // Some environments hand back a renderer whose context is lost.
    if (!renderer.getContext || !renderer.getContext()) {
      showFallback();
      return;
    }

    /* ------------------------- Scene setup -------------------------- */

    var R = 1; // Poke Ball radius
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, 4 / 3, 0.1, 100);
    camera.position.set(0, 0.4, 5.6);
    camera.lookAt(0, 0, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0); // transparent: panel bg shows through
    renderer.domElement.className = 'arena-gl';
    container.appendChild(renderer.domElement);

    var ambient = new THREE.AmbientLight(0xffffff, 0.85);
    var directional = new THREE.DirectionalLight(0xffffff, 1.0);
    directional.position.set(3, 4, 5);
    scene.add(ambient);
    scene.add(directional);

    // Element-tinted point light in front of the ball.
    var elementLight = new THREE.PointLight(0x6390f0, 1.1, 14);
    elementLight.position.set(0, 0.5, 2.6);
    scene.add(elementLight);

    /* ---------------- Poke Ball (no external models) ---------------- */

    var world = new THREE.Group();
    scene.add(world);

    var ball = new THREE.Group();
    world.add(ball);

    var redMat = new THREE.MeshStandardMaterial({
      color: 0xe3350d,
      roughness: 0.32,
      metalness: 0.12,
    });
    var whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf5f5f2,
      roughness: 0.38,
      metalness: 0.08,
    });
    var blackMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1c,
      roughness: 0.45,
      metalness: 0.25,
    });

    var topHalf = new THREE.Mesh(
      new THREE.SphereGeometry(R, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      redMat
    );
    var bottomHalf = new THREE.Mesh(
      new THREE.SphereGeometry(R, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      whiteMat
    );
    ball.add(topHalf);
    ball.add(bottomHalf);

    var band = new THREE.Mesh(
      new THREE.TorusGeometry(R * 0.99, 0.05, 16, 80),
      blackMat
    );
    band.rotation.x = Math.PI / 2;
    ball.add(band);

    var button = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.1, 32),
      whiteMat
    );
    button.rotation.x = Math.PI / 2;
    button.position.set(0, 0, R * 0.97);
    ball.add(button);

    var buttonRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.022, 12, 48),
      blackMat
    );
    buttonRing.position.set(0, 0, R * 0.98);
    ball.add(buttonRing);

    /* ------------- Orbital ring + particles (elemental) ------------- */

    var ringMat = new THREE.MeshBasicMaterial({
      color: 0x6390f0,
      transparent: true,
      opacity: 0.9,
    });
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(R * 1.62, 0.032, 8, 120),
      ringMat
    );
    ring.rotation.x = 1.15;
    ring.rotation.z = 0.2;
    world.add(ring);

    var PARTICLE_COUNT = 120;
    var particleGeo = new THREE.BufferGeometry();
    var particleBase = new Float32Array(PARTICLE_COUNT * 3);
    var particlePos = new Float32Array(PARTICLE_COUNT * 3);
    var particleCol = new Float32Array(PARTICLE_COUNT * 3);
    var i;
    for (i = 0; i < PARTICLE_COUNT; i++) {
      // Random point in a shell around the ball.
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      var rad = R * (1.45 + Math.random() * 1.15);
      particleBase[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      particleBase[i * 3 + 1] = rad * Math.sin(phi) * Math.sin(theta);
      particleBase[i * 3 + 2] = rad * Math.cos(phi);
    }
    particlePos.set(particleBase);
    particleGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(particlePos, 3)
    );
    particleGeo.setAttribute(
      'color',
      new THREE.BufferAttribute(particleCol, 3)
    );
    var particleMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      depthWrite: false,
    });
    var particles = new THREE.Points(particleGeo, particleMat);
    world.add(particles);

    var tmpColor = new THREE.Color();

    function paintParticles(hex) {
      tmpColor.set(hex);
      for (var j = 0; j < PARTICLE_COUNT; j++) {
        var c = tmpColor.clone();
        c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.28);
        particleCol[j * 3] = c.r;
        particleCol[j * 3 + 1] = c.g;
        particleCol[j * 3 + 2] = c.b;
      }
      particleGeo.attributes.color.needsUpdate = true;
    }

    /* ---------------- Elemental reactivity + theme ------------------ */

    var pulse = 0; // brief intensity boost on element change

    function setElement(type) {
      pendingElement = type;
      var hex =
        (typeof TYPE_COLORS !== 'undefined' && TYPE_COLORS[type]) || '#f0883e';
      if (elementLabel) elementLabel.textContent = type;
      ringMat.color.set(hex);
      elementLight.color.set(hex);
      paintParticles(hex);
      pulse = 1;
    }

    function setTheme(theme) {
      pendingTheme = theme;
      if (theme === 'light') {
        ambient.intensity = 1.25;
        directional.intensity = 0.75;
        elementLight.intensity = 0.9;
        particleMat.opacity = 0.7;
      } else {
        ambient.intensity = 0.85;
        directional.intensity = 1.0;
        elementLight.intensity = 1.1;
        particleMat.opacity = 0.85;
      }
    }

    api.setElement = setElement;
    api.setTheme = setTheme;

    // Read-only debug state for automated verification (rotation targets,
    // drag state, current element). Harmless in production.
    api._state = function () {
      return {
        rotX: rotX,
        rotY: rotY,
        targetRotX: targetRotX,
        targetRotY: targetRotY,
        dragging: dragging,
      };
    };

    /* --------------------- Drag to rotate --------------------------- */

    var dragging = false;
    var lastX = 0;
    var lastY = 0;
    var targetRotX = 0;
    var targetRotY = 0;
    var rotX = 0;
    var rotY = 0;
    var canvas = renderer.domElement;

    canvas.addEventListener('pointerdown', function (ev) {
      dragging = true;
      lastX = ev.clientX;
      lastY = ev.clientY;
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (e) {
        /* older browsers: capture unsupported, drag still works */
      }
      canvas.classList.add('dragging');
    });

    canvas.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      var dx = ev.clientX - lastX;
      var dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      targetRotY += dx * 0.008;
      targetRotX += dy * 0.008;
      targetRotX = Math.max(-0.9, Math.min(0.9, targetRotX));
    });

    function endDrag() {
      dragging = false;
      canvas.classList.remove('dragging');
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    /* --------------------------- Resize ----------------------------- */

    function resize() {
      var w = container.clientWidth;
      var h = container.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(container);
    }
    window.addEventListener('resize', resize);
    resize();

    /* ------------- Animation loop (pauses when offscreen) ----------- */

    var clock = new THREE.Clock();
    var rafId = null;
    var visible = true;

    function frame() {
      rafId = null;
      if (!visible || document.hidden) return;
      var t = clock.getElapsedTime();

      // Ease the ball toward the drag target; idle spin when untouched.
      rotX += (targetRotX - rotX) * 0.12;
      rotY += (targetRotY - rotY) * 0.12;
      ball.rotation.x = rotX;
      ball.rotation.y = rotY;
      if (!dragging && !reducedMotion) {
        targetRotY += 0.005;
      }

      // Gentle floating bob.
      world.position.y = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.15;

      // Slow ring spin + particle drift.
      if (!reducedMotion) {
        ring.rotation.z += 0.002;
        particles.rotation.y += 0.0016;
        for (var k = 0; k < PARTICLE_COUNT; k++) {
          particlePos[k * 3 + 1] =
            particleBase[k * 3 + 1] + Math.sin(t * 0.8 + k * 0.7) * 0.05;
        }
        particleGeo.attributes.position.needsUpdate = true;
      }

      // Element-change pulse: brief glow boost that eases back out.
      if (pulse > 0) {
        pulse = Math.max(0, pulse - 0.02);
        ringMat.opacity = 0.9 + pulse * 0.1;
        elementLight.intensity =
          (document.documentElement.getAttribute('data-theme') === 'light'
            ? 0.9
            : 1.1) +
          pulse * 0.9;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(frame);
    }

    function startLoop() {
      if (rafId === null) {
        rafId = requestAnimationFrame(frame);
      }
    }

    function stopLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(function (entries) {
        visible = entries[0] && entries[0].isIntersecting;
        if (visible && !document.hidden) startLoop();
        else stopLoop();
      }).observe(stage);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop();
      else if (visible) startLoop();
    });

    /* ---------------------------- Init ------------------------------ */

    setTheme(pendingTheme);
    setElement(pendingElement);
    setStatus('3D arena live — drag the Poké Ball to spin it');
    startLoop();
  }

  /* ------------------------------------------------------------------ */
  /* Boot: use the CDN THREE if present, else retry via jsdelivr.       */
  /* ------------------------------------------------------------------ */

  if (window.THREE) {
    startScene();
  } else {
    setStatus('Loading 3D arena…');
    var fallbackScript = document.createElement('script');
    fallbackScript.src =
      'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
    fallbackScript.onload = function () {
      if (window.THREE) startScene();
      else showFallback();
    };
    fallbackScript.onerror = function () {
      showFallback();
    };
    document.head.appendChild(fallbackScript);
  }
})();
