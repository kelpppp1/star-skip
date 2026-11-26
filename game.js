(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const overlay = $('overlay');
  const title = $('title');
  const description = $('description');
  const eyebrow = $('eyebrow');
  const controlsHelp = $('controls-help');
  const startButton = $('start');
  const botButton = $('bot-test');
  const sub = $('sub');
  const modeButton = $('mode-button');
  const scoreEl = $('score');
  const scoreLabel = $('score-label');
  const bestEl = $('best');
  const soundButton = $('sound');
  const pauseButton = $('pause');

  const WAVE_SPEED = 360;
  const WAVE_LENGTH = 5200;
  const GATE_WIDTH = 30;
  const WAVE_TOP = 56;
  const WAVE_BOTTOM = 484;
  const WAVE_GATES = [
    { x: 520, top: 296, bottom: 404 }, { x: 790, top: 126, bottom: 234 },
    { x: 1060, top: 262, bottom: 370 }, { x: 1330, top: 112, bottom: 220 },
    { x: 1600, top: 300, bottom: 408 }, { x: 1870, top: 144, bottom: 252 },
    { x: 2140, top: 268, bottom: 376 }, { x: 2410, top: 104, bottom: 212 },
    { x: 2680, top: 300, bottom: 408 }, { x: 2950, top: 142, bottom: 250 },
    { x: 3220, top: 260, bottom: 368 }, { x: 3490, top: 110, bottom: 218 },
    { x: 3760, top: 300, bottom: 408 }, { x: 4030, top: 140, bottom: 248 },
    { x: 4300, top: 258, bottom: 366 }, { x: 4570, top: 104, bottom: 212 },
    { x: 4840, top: 294, bottom: 402 }
  ];

  let width = 960, height = 540, scale = 1, lastFrame = 0, animation = 0;
  let state = 'menu', gameMode = 'wave', soundOn = false, audio = null;
  let botRunning = false, waveCleared = false, waveHeld = false;
  let world = 0, score = 0, best = 0, speed = 0, player, gates, runnerHazards, particles, backgroundStars;
  let spawnTimer = 0, shake = 0;

  function rand(min, max) { return min + Math.random() * (max - min); }
  function bestKey() { return `starskip-${gameMode}-best`; }
  function updateBestText() {
    best = Number(localStorage.getItem(bestKey()) || 0);
    bestEl.textContent = gameMode === 'wave' ? `${Math.floor(best)}%` : Math.floor(best);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = 960;
    height = 540;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.width * 9 / 16 * dpr);
    scale = canvas.width / width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }
  window.addEventListener('resize', resize);

  function reset() {
    world = 0;
    score = 0;
    speed = gameMode === 'wave' ? WAVE_SPEED : 380;
    spawnTimer = 0.9;
    shake = 0;
    waveHeld = false;
    waveCleared = false;
    const startY = gameMode === 'wave'
      ? (WAVE_GATES[0].top + WAVE_GATES[0].bottom) / 2
      : height - 74 - 30;
    player = { x: 150, y: startY, vy: 0, jumps: 0, grounded: true, trail: [] };
    gates = WAVE_GATES;
    runnerHazards = [];
    particles = [];
    backgroundStars = Array.from({ length: 90 }, () => ({
      x: Math.random() * width, y: Math.random() * height, r: rand(.5, 1.8),
      alpha: rand(.2, .8), parallax: rand(4, 28)
    }));
    updateHud();
  }

  function updateHud() {
    if (gameMode === 'wave') {
      scoreEl.textContent = `${Math.min(100, Math.floor(world / WAVE_LENGTH * 100))}%`;
      scoreLabel.textContent = 'Level';
    } else {
      scoreEl.textContent = String(Math.floor(score)).padStart(4, '0');
      scoreLabel.textContent = 'Distance';
    }
    updateBestText();
  }

  function setMenu(which) {
    overlay.hidden = false;
    botButton.hidden = gameMode !== 'wave';
    modeButton.textContent = gameMode === 'wave' ? 'Wave mode' : 'Runner mode';
    if (which === 'menu') {
      if (gameMode === 'wave') {
        eyebrow.textContent = 'One hard, hand-built level';
        title.textContent = 'Wave Trial';
        description.textContent = 'Hold to rise, release to dive. Thread the narrow gaps. One hit ends the run.';
        controlsHelp.innerHTML = '<span><kbd>HOLD</kbd> / <kbd>SPACE</kbd> rise</span><span class="touch-hint">• hold to rise</span><span>release to fall</span>';
        startButton.textContent = 'Start Wave Trial';
        sub.textContent = 'No powerups. No double jump. Can you clear all 17 gates?';
      } else {
        eyebrow.textContent = 'Single-jump arcade run';
        title.textContent = 'Ready to skip?';
        description.textContent = 'One jump, standable blocks, and spikes that get faster as you survive.';
        controlsHelp.innerHTML = '<span><kbd>SPACE</kbd> / <kbd>↑</kbd> jump</span><span class="touch-hint">• tap to jump</span><span><kbd>P</kbd> pause</span>';
        startButton.textContent = 'Start run';
        sub.textContent = 'No powerups and one jump per landing.';
      }
    } else if (which === 'paused') {
      eyebrow.textContent = 'Take a breath';
      title.textContent = 'Paused';
      description.textContent = 'The course is waiting for you.';
      startButton.textContent = 'Resume';
      sub.textContent = 'Press P or tap Resume to continue.';
    } else {
      eyebrow.textContent = botRunning ? 'Automatic level check' : 'Run complete';
      if (gameMode === 'wave' && botRunning) {
        title.textContent = waveCleared ? 'PLAYABLE' : 'NOT PLAYABLE';
        description.textContent = waveCleared
          ? 'The test bot cleared every gate using the same wave movement as the player.'
          : `The test bot hit a gate at ${Math.floor(world / WAVE_LENGTH * 100)}%. The level needs adjustment.`;
        startButton.textContent = 'Try it yourself';
        sub.textContent = 'The bot check runs the actual level and collision rules.';
      } else if (gameMode === 'wave') {
        title.textContent = waveCleared ? 'Level cleared!' : 'Wave crashed';
        description.textContent = waveCleared ? 'You made it through the whole tunnel.' : `You reached ${Math.floor(world / WAVE_LENGTH * 100)}% of the level.`;
        startButton.textContent = 'Try again';
        sub.textContent = 'Hold to rise. Release to dive.';
      } else {
        title.textContent = 'Nice run!';
        description.textContent = `You travelled ${Math.floor(score)} metres.`;
        startButton.textContent = 'Run it back';
        sub.textContent = 'One jump per landing.';
      }
    }
  }

  function beginRun(asBot = false) {
    if (state === 'paused' && !asBot) {
      state = 'playing';
      overlay.hidden = true;
      lastFrame = performance.now();
      animation = requestAnimationFrame(frame);
      return;
    }
    botRunning = asBot;
    reset();
    state = 'playing';
    overlay.hidden = true;
    lastFrame = performance.now();
    cancelAnimationFrame(animation);
    animation = requestAnimationFrame(frame);
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      waveHeld = false;
      setMenu('paused');
    } else if (state === 'paused') {
      state = 'playing';
      overlay.hidden = true;
      lastFrame = performance.now();
      animation = requestAnimationFrame(frame);
    }
  }

  function jump() {
    if (state !== 'playing' || gameMode !== 'runner' || !player.grounded) return;
    player.vy = -710;
    player.grounded = false;
    player.jumps = 1;
    beep(520, .055);
  }

  function beep(freq, duration) {
    if (!soundOn) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = freq;
      gain.gain.setValueAtTime(.035, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(); oscillator.stop(audio.currentTime + duration);
    } catch { }
  }

  function burst(x, y, color, amount) {
    for (let i = 0; i < amount; i++) particles.push({
      x, y, vx: rand(-130, 130), vy: rand(-160, 65), life: rand(.25, .65),
      max: .65, size: rand(2, 5), color
    });
  }

  function spawnRunnerHazard() {
    if (Math.random() < .58) {
      const count = score > 160 && Math.random() < .4 ? 2 : 1;
      for (let i = 0; i < count; i++) runnerHazards.push({ x: width + 30 + i * 35, width: 32, height: rand(36, 55), kind: 'spike' });
    } else {
      const height = rand(42, 68), width = rand(58, 88);
      runnerHazards.push({ x: width + 30, width, height, kind: 'block' });
    }
  }

  function finish(cleared = false) {
    state = 'over';
    waveHeld = false;
    if (gameMode === 'wave') waveCleared = cleared;
    shake = 9;
    const result = gameMode === 'wave' ? Math.floor(world / WAVE_LENGTH * 100) : Math.floor(score);
    const key = bestKey();
    best = Math.max(Number(localStorage.getItem(key) || 0), cleared && gameMode === 'wave' ? 100 : result);
    localStorage.setItem(key, String(best));
    if (gameMode === 'wave') burst(player.x, player.y, cleared ? '#68f3e1' : '#ff5b9a', 20);
    else burst(player.x + 15, player.y + 15, '#ff5b9a', 20);
    setMenu('over');
  }

  function updateWave(dt) {
    const waveSpeed = WAVE_SPEED;
    const upcomingGate = gates.find(gate => gate.x - world > player.x - 22);
    if (botRunning) {
      const targetGate = upcomingGate || gates[gates.length - 1];
      const target = (targetGate.top + targetGate.bottom) / 2;
      // Hysteresis prevents frame-by-frame input flicker around the target.
      if (player.y > target + 20) waveHeld = true;
      else if (player.y < target - 20) waveHeld = false;
    }
    world += waveSpeed * dt;
    player.y += (waveHeld ? -waveSpeed : waveSpeed) * dt;
    player.trail.unshift({ x: world, y: player.y });
    if (player.trail.length > 90) player.trail.pop();
    score = world / WAVE_LENGTH * 100;

    if (player.y < WAVE_TOP || player.y > WAVE_BOTTOM) { finish(false); return; }
    for (const gate of gates) {
      const x = gate.x - world;
      if (x < player.x + 12 && x + GATE_WIDTH > player.x - 12) {
        if (player.y < gate.top + 13 || player.y > gate.bottom - 13) { finish(false); return; }
      }
    }
    if (world >= WAVE_LENGTH) { finish(true); return; }
    updateHud();
  }

  function updateRunner(dt) {
    const ground = height - 74;
    world += speed * dt;
    speed = Math.min(660, 380 + score * .14);
    score += speed * dt * .075;
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnRunnerHazard();
      spawnTimer = rand(.84, 1.32) * Math.max(.67, 380 / speed);
    }
    const previousY = player.y, previousBottom = previousY + 30;
    player.vy += 1850 * dt;
    player.y += player.vy * dt;
    if (player.y >= ground - 30) {
      player.y = ground - 30;
      player.vy = 0;
      player.grounded = true;
    }
    const px = player.x + 4, pw = 22, bottom = player.y + 30;
    for (const hazard of runnerHazards) {
      hazard.x -= speed * dt;
      if (hazard.kind === 'spike') {
        const top = ground - hazard.height;
        if (px < hazard.x + hazard.width - 5 && px + pw > hazard.x + 5 && player.y + 27 > top + 7 && bottom > top + 12) {
          finish(false); return;
        }
      } else {
        const top = ground - hazard.height;
        const overlapX = px < hazard.x + hazard.width && px + pw > hazard.x;
        if (overlapX && player.vy >= 0 && previousBottom <= top + 10 && bottom >= top) {
          player.y = top - 30; player.vy = 0; player.grounded = true;
        } else if (overlapX && player.vy >= 0 && bottom > top && bottom - top < 52) {
          player.y = top - 30; player.vy = 0; player.grounded = true;
        }
      }
    }
    runnerHazards = runnerHazards.filter(hazard => hazard.x + hazard.width > -20);
    updateHud();
  }

  function update(dt) {
    if (state !== 'playing') return;
    if (gameMode === 'wave') updateWave(dt);
    else updateRunner(dt);
    for (const particle of particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 330 * dt;
      particle.life -= dt;
    }
    particles = particles.filter(particle => particle.life > 0);
    shake = Math.max(0, shake - dt * 25);
  }

  function roundedRect(x, y, w, h, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
  }

  function drawBackground() {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#0d1530'); bg.addColorStop(.65, '#111932'); bg.addColorStop(1, '#11182c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(width * .73, height * .31, 0, width * .73, height * .31, 330);
    glow.addColorStop(0, '#6d53d522'); glow.addColorStop(1, '#6d53d500');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
    for (const star of backgroundStars) {
      const x = ((star.x - world * star.parallax / 360) % width + width) % width;
      ctx.globalAlpha = star.alpha; ctx.fillStyle = '#dce8ff';
      ctx.beginPath(); ctx.arc(x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWave() {
    const top = WAVE_TOP, bottom = WAVE_BOTTOM;
    ctx.fillStyle = '#1c2947';
    ctx.fillRect(0, top, width, 2); ctx.fillRect(0, bottom, width, 2);
    ctx.globalAlpha = .18; ctx.strokeStyle = '#75a0d1'; ctx.lineWidth = 1;
    for (let y = top + 28; y < bottom; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const gate of gates) {
      const x = gate.x - world;
      if (x < -GATE_WIDTH || x > width + 10) continue;
      ctx.save();
      ctx.shadowBlur = 18; ctx.shadowColor = '#ff5b9a'; ctx.fillStyle = '#df3e82';
      ctx.fillRect(x, top, GATE_WIDTH, gate.top - top);
      ctx.fillRect(x, gate.bottom, GATE_WIDTH, bottom - gate.bottom);
      ctx.shadowBlur = 0; ctx.fillStyle = '#ffb0d0';
      ctx.fillRect(x - 2, gate.top - 3, GATE_WIDTH + 4, 4);
      ctx.fillRect(x - 2, gate.bottom - 1, GATE_WIDTH + 4, 4);
      ctx.fillStyle = '#7e224f';
      for (let y = top + 16; y < gate.top - 8; y += 23) ctx.fillRect(x + 8, y, 14, 3);
      for (let y = gate.bottom + 14; y < bottom - 8; y += 23) ctx.fillRect(x + 8, y, 14, 3);
      ctx.restore();
    }
    // Draw the actual wave path in world space, sliding left as the level advances.
    if (player.trail.length > 1) {
      ctx.save(); ctx.beginPath();
      for (let i = player.trail.length - 1; i >= 0; i--) {
        const point = player.trail[i];
        const x = player.x - (world - point.x);
        if (i === player.trail.length - 1) ctx.moveTo(x, point.y); else ctx.lineTo(x, point.y);
      }
      ctx.strokeStyle = '#68f3e1'; ctx.lineWidth = 3; ctx.shadowColor = '#68f3e1'; ctx.shadowBlur = 12; ctx.stroke(); ctx.restore();
    }
    // Wave arrow points along the current diagonal.
    ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(waveHeld ? -Math.PI / 4 : Math.PI / 4);
    ctx.shadowColor = '#68f3e1'; ctx.shadowBlur = 22; ctx.fillStyle = '#8dfff0';
    ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-12, -10); ctx.lineTo(-7, 0); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#effffc'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  }

  function drawRunner() {
    const ground = height - 74, offset = world % 50;
    ctx.strokeStyle = '#233452'; ctx.lineWidth = 1; ctx.globalAlpha = .46;
    for (let x = -offset; x < width; x += 50) { ctx.beginPath(); ctx.moveTo(x, ground); ctx.lineTo(x - 120, height); ctx.stroke(); }
    for (let y = ground; y < height; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#68f3e1'; ctx.shadowColor = '#68f3e1'; ctx.shadowBlur = 18; ctx.fillRect(0, ground, width, 2); ctx.shadowBlur = 0;
    for (const hazard of runnerHazards) {
      ctx.save();
      if (hazard.kind === 'spike') {
        const y = ground - hazard.height; ctx.shadowColor = '#ff5b9a'; ctx.shadowBlur = 18; ctx.fillStyle = '#ff5b9a';
        ctx.beginPath(); ctx.moveTo(hazard.x, ground); ctx.lineTo(hazard.x + hazard.width / 2, y); ctx.lineTo(hazard.x + hazard.width, ground); ctx.closePath(); ctx.fill();
      } else {
        const y = ground - hazard.height; ctx.shadowColor = '#68f3e1'; ctx.shadowBlur = 16; ctx.fillStyle = '#1d9f9f';
        roundedRect(hazard.x, y, hazard.width, hazard.height, 5); ctx.fill(); ctx.fillStyle = '#a8fff2'; ctx.fillRect(hazard.x + 5, y, hazard.width - 10, 3);
      }
      ctx.restore();
    }
    for (const trail of player.trail) {
      ctx.globalAlpha = trail.alpha; ctx.fillStyle = '#68f3e1'; ctx.beginPath(); ctx.arc(trail.x + 14, trail.y + 14, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(player.x + 15, player.y + 15); ctx.rotate(Math.PI / 4);
    ctx.shadowColor = '#68f3e1'; ctx.shadowBlur = 22; ctx.fillStyle = '#68f3e1'; roundedRect(-14, -14, 28, 28, 5); ctx.fill(); ctx.restore();
  }

  function draw() {
    if (!ctx || !player) return;
    ctx.save();
    if (shake) ctx.translate(rand(-shake, shake), rand(-shake, shake));
    drawBackground();
    if (gameMode === 'wave') drawWave(); else drawRunner();
    for (const particle of particles) {
      ctx.globalAlpha = Math.min(1, particle.life / particle.max); ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1; ctx.restore();
  }

  function frame(now) {
    const dt = Math.min(.025, (now - lastFrame) / 1000 || 0);
    lastFrame = now; update(dt); draw();
    if (state === 'playing') animation = requestAnimationFrame(frame);
  }

  function setWaveHeld(value) {
    if (state === 'playing' && gameMode === 'wave' && !botRunning) waveHeld = value;
  }

  startButton.addEventListener('click', () => beginRun(false));
  botButton.addEventListener('click', () => { if (gameMode === 'wave') beginRun(true); });
  pauseButton.addEventListener('click', () => { if (state === 'playing' || state === 'paused') togglePause(); });
  modeButton.addEventListener('click', () => {
    if (state === 'playing' || state === 'paused') return;
    gameMode = gameMode === 'wave' ? 'runner' : 'wave';
    updateBestText(); setMenu('menu'); draw();
  });
  soundButton.addEventListener('click', () => {
    soundOn = !soundOn; soundButton.textContent = soundOn ? '♫' : '♩';
    soundButton.setAttribute('aria-label', soundOn ? 'Mute sound' : 'Enable sound'); beep(550, .08);
  });
  canvas.addEventListener('pointerdown', event => {
    event.preventDefault();
    if (state === 'paused') { togglePause(); return; }
    if (state !== 'playing') { beginRun(false); return; }
    if (gameMode === 'wave') { canvas.setPointerCapture?.(event.pointerId); setWaveHeld(true); }
    else jump();
  });
  window.addEventListener('pointerup', () => setWaveHeld(false));
  window.addEventListener('pointercancel', () => setWaveHeld(false));
  window.addEventListener('keydown', event => {
    if (['Space', 'ArrowUp', 'KeyW'].includes(event.code)) {
      event.preventDefault();
      if (state === 'playing') {
        if (gameMode === 'wave') setWaveHeld(true);
        else if (!event.repeat) jump();
      } else if ((state === 'menu' || state === 'over') && !event.repeat) beginRun(false);
    } else if ((event.code === 'KeyP' || event.code === 'Escape') && (state === 'playing' || state === 'paused')) {
      togglePause();
    } else if (event.code === 'Enter' && (state === 'menu' || state === 'over')) beginRun(false);
  });
  window.addEventListener('keyup', event => {
    if (['Space', 'ArrowUp', 'KeyW'].includes(event.code)) setWaveHeld(false);
  });
  window.addEventListener('blur', () => setWaveHeld(false));

  reset();
  setMenu('menu');
  resize();
})();
