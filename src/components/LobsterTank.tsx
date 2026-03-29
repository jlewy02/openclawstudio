import React, { useEffect, useRef } from 'react';
import * as PIXI from 'pixi.js';

interface LobsterTankProps {
  agents: any[];
}

// ─── Color helpers ───────────────────────────────────────────────
function hexToRgb(hex: number) {
  return { r: (hex >> 16) & 0xff, g: (hex >> 8) & 0xff, b: hex & 0xff };
}
function rgbToHex(r: number, g: number, b: number) {
  return ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
}
function lighten(hex: number, amount: number) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(
    Math.min(255, r + Math.round((255 - r) * amount)),
    Math.min(255, g + Math.round((255 - g) * amount)),
    Math.min(255, b + Math.round((255 - b) * amount))
  );
}
function darken(hex: number, amount: number) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(
    Math.round(r * (1 - amount)),
    Math.round(g * (1 - amount)),
    Math.round(b * (1 - amount))
  );
}

// ─── Draw a cartoon lobster ──────────────────────────────────────
function drawCartoonLobster(themeColor: number, scale = 1.0): PIXI.Container {
  const container = new PIXI.Container();
  container.scale.set(scale);

  const light = lighten(themeColor, 0.35);
  const dark = darken(themeColor, 0.3);
  const belly = lighten(themeColor, 0.55);

  // ── Tail (3 segments behind body) ──
  const tail = new PIXI.Graphics();
  // Segment 3 (farthest)
  tail.beginPath();
  tail.roundRect(-8, 28, 16, 10, 3);
  tail.fill({ color: dark });
  // Tail fan
  tail.beginPath();
  tail.moveTo(-14, 38);
  tail.lineTo(0, 44);
  tail.lineTo(14, 38);
  tail.lineTo(10, 48);
  tail.lineTo(0, 50);
  tail.lineTo(-10, 48);
  tail.closePath();
  tail.fill({ color: themeColor });
  tail.stroke({ color: dark, width: 1 });
  // Segment 2
  tail.beginPath();
  tail.roundRect(-10, 18, 20, 12, 4);
  tail.fill({ color: themeColor });
  tail.stroke({ color: dark, width: 0.5 });
  // Segment 1 (closest to body)
  tail.beginPath();
  tail.roundRect(-12, 8, 24, 12, 5);
  tail.fill({ color: themeColor });
  tail.stroke({ color: dark, width: 0.5 });
  container.addChild(tail);

  // ── Walking legs (4 pairs) ──
  const legs = new PIXI.Graphics();
  for (let i = 0; i < 4; i++) {
    const ly = -5 + i * 8;
    // Left leg
    legs.moveTo(-10, ly);
    legs.lineTo(-22, ly + 10);
    legs.lineTo(-26, ly + 16);
    legs.stroke({ color: dark, width: 1.5 });
    // Right leg
    legs.moveTo(10, ly);
    legs.lineTo(22, ly + 10);
    legs.lineTo(26, ly + 16);
    legs.stroke({ color: dark, width: 1.5 });
  }
  container.addChild(legs);

  // ── Body (main oval) ──
  const body = new PIXI.Graphics();
  body.beginPath();
  body.ellipse(0, 0, 18, 22);
  body.fill({ color: themeColor });
  body.stroke({ color: dark, width: 1.5 });
  // Belly highlight
  body.beginPath();
  body.ellipse(0, 3, 11, 14);
  body.fill({ color: belly, alpha: 0.5 });
  // Body segments (decorative lines)
  for (let i = -1; i <= 1; i++) {
    body.moveTo(-12, i * 7);
    body.lineTo(12, i * 7);
    body.stroke({ color: dark, width: 0.3, alpha: 0.4 });
  }
  container.addChild(body);

  // ── Left Claw / Arm ──
  const leftArm = new PIXI.Container();
  // Arm segment
  const leftArmGfx = new PIXI.Graphics();
  leftArmGfx.moveTo(-18, -8);
  leftArmGfx.lineTo(-32, -22);
  leftArmGfx.stroke({ color: themeColor, width: 5 });
  leftArmGfx.moveTo(-32, -22);
  leftArmGfx.lineTo(-38, -30);
  leftArmGfx.stroke({ color: themeColor, width: 4 });
  leftArm.addChild(leftArmGfx);
  // Claw
  const leftClaw = new PIXI.Graphics();
  // Top pincer
  leftClaw.beginPath();
  leftClaw.moveTo(-38, -30);
  leftClaw.quadraticCurveTo(-52, -42, -42, -48);
  leftClaw.quadraticCurveTo(-34, -50, -34, -38);
  leftClaw.lineTo(-38, -30);
  leftClaw.fill({ color: light });
  leftClaw.stroke({ color: dark, width: 1.5 });
  // Bottom pincer
  leftClaw.beginPath();
  leftClaw.moveTo(-38, -30);
  leftClaw.quadraticCurveTo(-56, -32, -52, -24);
  leftClaw.quadraticCurveTo(-48, -20, -38, -26);
  leftClaw.lineTo(-38, -30);
  leftClaw.fill({ color: themeColor });
  leftClaw.stroke({ color: dark, width: 1.5 });
  leftArm.addChild(leftClaw);
  container.addChild(leftArm);

  // ── Right Claw / Arm ──
  const rightArm = new PIXI.Container();
  const rightArmGfx = new PIXI.Graphics();
  rightArmGfx.moveTo(18, -8);
  rightArmGfx.lineTo(32, -22);
  rightArmGfx.stroke({ color: themeColor, width: 5 });
  rightArmGfx.moveTo(32, -22);
  rightArmGfx.lineTo(38, -30);
  rightArmGfx.stroke({ color: themeColor, width: 4 });
  rightArm.addChild(rightArmGfx);
  const rightClaw = new PIXI.Graphics();
  // Top pincer
  rightClaw.beginPath();
  rightClaw.moveTo(38, -30);
  rightClaw.quadraticCurveTo(52, -42, 42, -48);
  rightClaw.quadraticCurveTo(34, -50, 34, -38);
  rightClaw.lineTo(38, -30);
  rightClaw.fill({ color: light });
  rightClaw.stroke({ color: dark, width: 1.5 });
  // Bottom pincer
  rightClaw.beginPath();
  rightClaw.moveTo(38, -30);
  rightClaw.quadraticCurveTo(56, -32, 52, -24);
  rightClaw.quadraticCurveTo(48, -20, 38, -26);
  rightClaw.lineTo(38, -30);
  rightClaw.fill({ color: themeColor });
  rightClaw.stroke({ color: dark, width: 1.5 });
  rightArm.addChild(rightClaw);
  container.addChild(rightArm);

  // ── Eyes ──
  const eyeContainer = new PIXI.Container();
  // Left eye stalk
  const leftStalk = new PIXI.Graphics();
  leftStalk.moveTo(-8, -20);
  leftStalk.lineTo(-12, -32);
  leftStalk.stroke({ color: themeColor, width: 3 });
  leftStalk.beginPath();
  leftStalk.circle(-12, -35, 6);
  leftStalk.fill({ color: 0xffffff });
  leftStalk.stroke({ color: dark, width: 1.5 });
  // Pupil
  leftStalk.beginPath();
  leftStalk.circle(-12, -35, 3);
  leftStalk.fill({ color: 0x111111 });
  // Highlight
  leftStalk.beginPath();
  leftStalk.circle(-14, -37, 1.5);
  leftStalk.fill({ color: 0xffffff });
  eyeContainer.addChild(leftStalk);

  // Right eye stalk
  const rightStalk = new PIXI.Graphics();
  rightStalk.moveTo(8, -20);
  rightStalk.lineTo(12, -32);
  rightStalk.stroke({ color: themeColor, width: 3 });
  rightStalk.beginPath();
  rightStalk.circle(12, -35, 6);
  rightStalk.fill({ color: 0xffffff });
  rightStalk.stroke({ color: dark, width: 1.5 });
  rightStalk.beginPath();
  rightStalk.circle(12, -35, 3);
  rightStalk.fill({ color: 0x111111 });
  rightStalk.beginPath();
  rightStalk.circle(10, -37, 1.5);
  rightStalk.fill({ color: 0xffffff });
  eyeContainer.addChild(rightStalk);
  container.addChild(eyeContainer);

  // ── Antennae ──
  const antennae = new PIXI.Graphics();
  // Left antenna
  antennae.moveTo(-6, -22);
  antennae.quadraticCurveTo(-20, -52, -30, -54);
  antennae.stroke({ color: dark, width: 1.2 });
  // Right antenna
  antennae.moveTo(6, -22);
  antennae.quadraticCurveTo(20, -52, 30, -54);
  antennae.stroke({ color: dark, width: 1.2 });
  // Shorter inner pair
  antennae.moveTo(-4, -21);
  antennae.quadraticCurveTo(-14, -40, -18, -44);
  antennae.stroke({ color: dark, width: 0.8 });
  antennae.moveTo(4, -21);
  antennae.quadraticCurveTo(14, -40, 18, -44);
  antennae.stroke({ color: dark, width: 0.8 });
  container.addChild(antennae);

  // ── Mouth (small happy curve) ──
  const mouth = new PIXI.Graphics();
  mouth.moveTo(-5, -14);
  mouth.quadraticCurveTo(0, -10, 5, -14);
  mouth.stroke({ color: dark, width: 1.2 });
  container.addChild(mouth);

  return container;
}

// ─── Bubble particle class ──────────────────────────────────────
interface Bubble {
  x: number;
  y: number;
  radius: number;
  speed: number;
  wobblePhase: number;
  wobbleSpeed: number;
  alpha: number;
  gfx: PIXI.Graphics;
}

function createBubble(screenWidth: number, screenHeight: number, stage: PIXI.Container): Bubble {
  const radius = 2 + Math.random() * 5;
  const x = Math.random() * screenWidth;
  const y = screenHeight + radius + Math.random() * 40;

  const gfx = new PIXI.Graphics();
  // Bubble body
  gfx.beginPath();
  gfx.circle(0, 0, radius);
  gfx.fill({ color: 0xffffff, alpha: 0.08 });
  gfx.stroke({ color: 0xffffff, width: 0.5, alpha: 0.2 });
  // Inner highlight
  gfx.beginPath();
  gfx.circle(-radius * 0.25, -radius * 0.25, radius * 0.3);
  gfx.fill({ color: 0xffffff, alpha: 0.3 });
  gfx.x = x;
  gfx.y = y;
  stage.addChild(gfx);

  return {
    x, y, radius,
    speed: 0.3 + Math.random() * 0.8,
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.5 + Math.random() * 1.5,
    alpha: 0.3 + Math.random() * 0.5,
    gfx,
  };
}

// ─── Seaweed drawing ────────────────────────────────────────────
function drawSeaweed(x: number, height: number, color: number): PIXI.Graphics {
  const seaweed = new PIXI.Graphics();
  const segments = 6;
  const segH = height / segments;

  for (let i = 0; i < segments; i++) {
    const yStart = -i * segH;
    const yEnd = -(i + 1) * segH;
    const width = 8 - i * 0.8;
    const xOffset = Math.sin(i * 0.8) * 6;

    seaweed.beginPath();
    seaweed.ellipse(xOffset, (yStart + yEnd) / 2, width, segH / 2);
    seaweed.fill({ color, alpha: 0.7 - i * 0.05 });
  }
  seaweed.x = x;
  return seaweed;
}

export const LobsterTank: React.FC<LobsterTankProps> = ({ agents }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const app = new PIXI.Application();

    const initPixi = async () => {
      await app.init({
        width: containerRef.current?.clientWidth || 800,
        height: containerRef.current?.clientHeight || 600,
        backgroundColor: 0x041428,
        resizeTo: containerRef.current!,
        antialias: true,
      });

      containerRef.current?.appendChild(app.canvas);
      appRef.current = app;

      const W = app.screen.width;
      const H = app.screen.height;

      // ═══════════════════════════════════════════════════════════
      // UNDERWATER ENVIRONMENT
      // ═══════════════════════════════════════════════════════════

      // ── Deep ocean gradient background ──
      const bg = new PIXI.Graphics();
      // Draw dark-to-teal gradient manually with horizontal strips
      const strips = 40;
      for (let i = 0; i < strips; i++) {
        const t = i / strips;
        const r = Math.round(4 + t * 8);
        const g = Math.round(20 + t * 40);
        const b = Math.round(40 + t * 50);
        const color = rgbToHex(r, g, b);
        const stripH = H / strips;
        bg.beginPath();
        bg.rect(0, i * stripH, W, stripH + 1);
        bg.fill({ color });
      }
      app.stage.addChild(bg);

      // ── Water caustics overlay ──
      const causticsContainer = new PIXI.Container();
      causticsContainer.alpha = 0.06;
      const causticsCount = 12;
      for (let i = 0; i < causticsCount; i++) {
        const cx = Math.random() * W;
        const cy = Math.random() * H * 0.6;
        const caustic = new PIXI.Graphics();
        caustic.beginPath();
        // Diamond-like shapes
        const size = 20 + Math.random() * 60;
        caustic.moveTo(cx, cy - size * 0.5);
        caustic.lineTo(cx + size * 0.3, cy);
        caustic.lineTo(cx, cy + size * 0.5);
        caustic.lineTo(cx - size * 0.3, cy);
        caustic.closePath();
        caustic.fill({ color: 0x40e0ff });
        (caustic as any)._baseX = cx;
        (caustic as any)._baseY = cy;
        (caustic as any)._phase = Math.random() * Math.PI * 2;
        (caustic as any)._speed = 0.3 + Math.random() * 0.5;
        causticsContainer.addChild(caustic);
      }
      app.stage.addChild(causticsContainer);

      // ── Sandy floor ──
      const floor = new PIXI.Graphics();
      const floorY = H - 60;
      // Sand gradient
      for (let i = 0; i < 30; i++) {
        const t = i / 30;
        const sandR = Math.round(160 + t * 40);
        const sandG = Math.round(130 + t * 30);
        const sandB = Math.round(80 + t * 20);
        floor.beginPath();
        floor.rect(0, floorY + i * 2, W, 3);
        floor.fill({ color: rgbToHex(sandR, sandG, sandB), alpha: 0.6 - t * 0.3 });
      }
      // Sand ripple texture
      for (let i = 0; i < 15; i++) {
        const rx = Math.random() * W;
        const rw = 30 + Math.random() * 50;
        floor.beginPath();
        floor.ellipse(rx, floorY + 10 + Math.random() * 30, rw, 2);
        floor.fill({ color: 0xc8a860, alpha: 0.15 });
      }
      // Small rocks
      for (let i = 0; i < 8; i++) {
        const rx = Math.random() * W;
        const ry = floorY + 5 + Math.random() * 25;
        const rr = 3 + Math.random() * 6;
        floor.beginPath();
        floor.ellipse(rx, ry, rr, rr * 0.6);
        floor.fill({ color: 0x6b5b45, alpha: 0.5 });
      }
      app.stage.addChild(floor);

      // ── Seaweed / Coral ──
      const seaweedLayer = new PIXI.Container();
      const seaweedColors = [0x1a7a3a, 0x2a9a4a, 0x0e6e30, 0x3ab060];
      const seaweedPositions = [50, 140, W - 60, W - 150, W * 0.35, W * 0.65];
      const seaweedData: { gfx: PIXI.Graphics; phase: number; speed: number }[] = [];
      seaweedPositions.forEach((sx, i) => {
        const height = 50 + Math.random() * 70;
        const color = seaweedColors[i % seaweedColors.length];
        const sw = drawSeaweed(sx, height, color);
        sw.y = floorY;
        seaweedLayer.addChild(sw);
        seaweedData.push({ gfx: sw, phase: Math.random() * Math.PI * 2, speed: 0.4 + Math.random() * 0.5 });
      });
      app.stage.addChild(seaweedLayer);

      // ── Bubbles ──
      const bubbleLayer = new PIXI.Container();
      app.stage.addChild(bubbleLayer);
      const bubbles: Bubble[] = [];
      for (let i = 0; i < 25; i++) {
        bubbles.push(createBubble(W, H, bubbleLayer));
      }

      // ── Floating particles (ambient dust) ──
      const dustLayer = new PIXI.Container();
      dustLayer.alpha = 0.3;
      interface Dust { gfx: PIXI.Graphics; vx: number; vy: number; }
      const dusts: Dust[] = [];
      for (let i = 0; i < 30; i++) {
        const d = new PIXI.Graphics();
        d.beginPath();
        d.circle(0, 0, 0.5 + Math.random() * 1.5);
        d.fill({ color: 0xccddee, alpha: 0.4 + Math.random() * 0.4 });
        d.x = Math.random() * W;
        d.y = Math.random() * H;
        dustLayer.addChild(d);
        dusts.push({ gfx: d, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.15 });
      }
      app.stage.addChild(dustLayer);

      // ═══════════════════════════════════════════════════════════
      // LOBSTER AGENTS
      // ═══════════════════════════════════════════════════════════

      const agentLayer = new PIXI.Container();
      app.stage.addChild(agentLayer);

      agents.forEach((agent, index) => {
        const cols = Math.min(agents.length, 3);
        const spacingX = W / (cols + 1);
        const spacingY = (H - 120) / (Math.ceil(agents.length / cols) + 1);
        const x = spacingX * ((index % cols) + 1);
        const y = spacingY * (Math.floor(index / cols) + 1) + 20;

        const agentContainer = new PIXI.Container();
        agentContainer.x = x;
        agentContainer.y = y;
        agentContainer.eventMode = 'static';
        agentContainer.cursor = 'pointer';

        const themeColor = agent.theme ? parseInt(agent.theme.replace('#', ''), 16) : 0xff003c;

        // ── Draw the cartoon lobster ──
        const lobster = drawCartoonLobster(themeColor, 0.85);
        agentContainer.addChild(lobster);

        // ── State-based glow aura ──
        const aura = new PIXI.Graphics();
        aura.beginPath();
        aura.circle(0, 0, 35);
        aura.fill({ color: themeColor, alpha: 0.08 });
        aura.x = 0;
        aura.y = 0;
        agentContainer.addChildAt(aura, 0);

        // ── Desk / workstation ──
        const desk = new PIXI.Graphics();
        desk.beginPath();
        desk.roundRect(-40, 32, 80, 12, 3);
        desk.fill({ color: 0x2a3040, alpha: 0.7 });
        desk.stroke({ color: 0x3a4050, width: 1 });
        // Tiny monitor on desk
        desk.beginPath();
        desk.roundRect(-15, 18, 30, 18, 2);
        desk.fill({ color: 0x0a1525, alpha: 0.9 });
        desk.stroke({ color: 0x4a5a6a, width: 0.8 });
        // Screen glow
        desk.beginPath();
        desk.roundRect(-12, 21, 24, 12, 1);
        desk.fill({ color: themeColor, alpha: 0.15 });
        agentContainer.addChild(desk);

        // ── Name tag (underwater sign style) ──
        const nameTag = new PIXI.Container();
        const tagBg = new PIXI.Graphics();
        const nameStyle = new PIXI.TextStyle({ fontFamily: 'Inter, system-ui', fontSize: 11, fill: '#ffffff', fontWeight: '600' });
        const nameLabel = new PIXI.Text({ text: agent.name, style: nameStyle });
        const tagW = nameLabel.width + 16;
        tagBg.beginPath();
        tagBg.roundRect(-tagW / 2, 0, tagW, 20, 4);
        tagBg.fill({ color: 0x0a1525, alpha: 0.85 });
        tagBg.stroke({ color: themeColor, width: 1, alpha: 0.5 });
        nameLabel.x = -nameLabel.width / 2;
        nameLabel.y = 3;
        nameTag.addChild(tagBg);
        nameTag.addChild(nameLabel);
        nameTag.y = 48;
        agentContainer.addChild(nameTag);

        // ── State-based animations ──
        const spawnTime = Date.now();
        let isHovered = false;

        app.ticker.add(() => {
          const t = Date.now() / 1000;
          const elapsed = (Date.now() - spawnTime) / 1000;

          // Entrance: scale up
          if (elapsed < 0.6) {
            const s = Math.min(1, elapsed / 0.6);
            const bounce = 1 + Math.sin(s * Math.PI) * 0.15;
            agentContainer.scale.set(s * bounce);
            return;
          }

          // Hover effect
          const targetScale = isHovered ? 1.08 : 1.0;
          agentContainer.scale.x += (targetScale - agentContainer.scale.x) * 0.1;
          agentContainer.scale.y += (targetScale - agentContainer.scale.y) * 0.1;

          // Aura pulse
          aura.alpha = 0.06 + Math.sin(t * 2 + index) * 0.03;
          const auraScale = 1 + Math.sin(t * 1.5 + index) * 0.08;
          aura.scale.set(auraScale);

          if (agent.state === 'thinking') {
            // Thinking: body sways, claws near "chin"
            lobster.rotation = Math.sin(t * 1.5 + index) * 0.06;
            lobster.y = Math.sin(t * 2 + index) * 3;
          } else if (agent.state === 'tool') {
            // Tool use: fast claw snapping animation
            lobster.y = Math.sin(t * 6) * 1.5;
            lobster.rotation = Math.sin(t * 8) * 0.02;
          } else if (agent.state === 'blocked' || agent.state === 'approval') {
            // Blocked: pulsing red danger aura
            aura.tint = 0xff003c;
            aura.alpha = 0.15 + Math.sin(t * 4) * 0.1;
            lobster.y = Math.sin(t * 0.8) * 2;
          } else {
            // Idle: gentle ocean drift
            lobster.y = Math.sin(t * 0.8 + index * 0.7) * 4;
            lobster.rotation = Math.sin(t * 0.5 + index) * 0.03;
          }
        });

        // ── Hover interactions ──
        agentContainer.on('pointerenter', () => { isHovered = true; });
        agentContainer.on('pointerleave', () => { isHovered = false; });

        // ── Live task card ──
        if (agent.currentTask) {
          const taskCard = new PIXI.Container();

          const cardBg = new PIXI.Graphics();
          cardBg.beginPath();
          cardBg.roundRect(0, 0, 130, 50, 8);
          cardBg.fill({ color: 0x081828, alpha: 0.92 });
          cardBg.stroke({ color: themeColor, width: 1, alpha: 0.5 });
          taskCard.addChild(cardBg);

          // Small "bubble connector" dots
          const dot1 = new PIXI.Graphics();
          dot1.beginPath();
          dot1.circle(-6, 35, 3);
          dot1.fill({ color: 0x081828, alpha: 0.8 });
          dot1.stroke({ color: themeColor, width: 0.5, alpha: 0.4 });
          taskCard.addChild(dot1);

          const dot2 = new PIXI.Graphics();
          dot2.beginPath();
          dot2.circle(-12, 44, 2);
          dot2.fill({ color: 0x081828, alpha: 0.6 });
          dot2.stroke({ color: themeColor, width: 0.5, alpha: 0.3 });
          taskCard.addChild(dot2);

          const taskStyle = new PIXI.TextStyle({
            fontFamily: 'Inter, system-ui', fontSize: 9, fill: '#b0c0d0',
            wordWrap: true, wordWrapWidth: 118, lineHeight: 12,
          });
          const taskText = new PIXI.Text({
            text: agent.currentTask.length > 60 ? agent.currentTask.slice(0, 60) + '...' : agent.currentTask,
            style: taskStyle,
          });
          taskText.x = 6;
          taskText.y = 6;
          taskCard.addChild(taskText);

          taskCard.x = 35;
          taskCard.y = -70;

          app.ticker.add(() => {
            taskCard.y = -70 + Math.sin(Date.now() / 800 + index) * 4;
          });

          agentContainer.addChild(taskCard);
        }

        // ── Voice / chat bubble ──
        if (agent.recentChat) {
          const chatBubble = new PIXI.Container();
          const chatText = agent.recentChat.length > 45 ? agent.recentChat.slice(0, 45) + '…' : agent.recentChat;

          const chatStyle = new PIXI.TextStyle({
            fontFamily: 'Inter, system-ui', fontSize: 9, fill: '#1a2a3a',
            wordWrap: true, wordWrapWidth: 110, lineHeight: 12,
          });
          const chatLabel = new PIXI.Text({ text: chatText, style: chatStyle });

          const bubbleW = Math.min(chatLabel.width + 14, 130);
          const bubbleH = chatLabel.height + 12;

          const bubbleBg = new PIXI.Graphics();
          bubbleBg.beginPath();
          bubbleBg.roundRect(0, 0, bubbleW, bubbleH, 10);
          bubbleBg.fill({ color: 0xeef4fa, alpha: 0.95 });
          // Speech tail
          bubbleBg.beginPath();
          bubbleBg.moveTo(bubbleW - 20, bubbleH);
          bubbleBg.lineTo(bubbleW - 10, bubbleH + 8);
          bubbleBg.lineTo(bubbleW - 5, bubbleH);
          bubbleBg.fill({ color: 0xeef4fa, alpha: 0.95 });

          chatBubble.addChild(bubbleBg);
          chatLabel.x = 7;
          chatLabel.y = 6;
          chatBubble.addChild(chatLabel);

          chatBubble.x = -bubbleW - 30;
          chatBubble.y = -50;

          app.ticker.add(() => {
            chatBubble.y = -50 + Math.cos(Date.now() / 600 + index) * 3;
            chatBubble.alpha = Math.max(0.4, 0.7 + Math.sin(Date.now() / 1500) * 0.3);
          });

          agentContainer.addChild(chatBubble);
        }

        // ── Subagent (mini lobster sidekick) ──
        if (agent.hasSubagent) {
          const subContainer = new PIXI.Container();
          subContainer.x = 55;
          subContainer.y = 10;

          const subLobster = drawCartoonLobster(0x8899aa, 0.4);
          subContainer.addChild(subLobster);

          const subLabelStyle = new PIXI.TextStyle({ fontFamily: 'Inter, system-ui', fontSize: 8, fill: '#8899aa' });
          const subLabel = new PIXI.Text({ text: 'Sub', style: subLabelStyle });
          subLabel.x = -subLabel.width / 2;
          subLabel.y = 22;
          subContainer.addChild(subLabel);

          // Pop-in entrance
          const subSpawn = Date.now();
          app.ticker.add(() => {
            const el = (Date.now() - subSpawn) / 1000;
            if (el < 0.5) {
              const s = el / 0.5;
              subContainer.scale.set(Math.min(s, 1));
              subContainer.y = 10 - 20 * (1 - s);
            } else {
              subContainer.scale.set(1);
              subLobster.y = Math.sin(Date.now() / 200) * 2;
            }
          });

          agentContainer.addChild(subContainer);
        }

        // ── Status label ──
        const isBlocked = agent.state === 'blocked' || agent.state === 'approval';
        const statusStyle = new PIXI.TextStyle({
          fontFamily: 'Inter, system-ui', fontSize: 9, fontWeight: '700',
          fill: isBlocked ? '#ff003c' : '#00f0ff',
        });
        const statusLabel = new PIXI.Text({ text: agent.status.toUpperCase(), style: statusStyle });
        statusLabel.x = -statusLabel.width / 2;
        statusLabel.y = 70;

        if (isBlocked) {
          app.ticker.add(() => {
            statusLabel.alpha = 0.5 + Math.sin(Date.now() / 150) * 0.5;
          });
        }
        agentContainer.addChild(statusLabel);

        agentLayer.addChild(agentContainer);
      });

      // ═══════════════════════════════════════════════════════════
      // GLOBAL ANIMATION LOOP
      // ═══════════════════════════════════════════════════════════
      app.ticker.add(() => {
        const t = Date.now() / 1000;

        // Animate bubbles
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.y -= b.speed;
          b.x += Math.sin(t * b.wobbleSpeed + b.wobblePhase) * 0.3;
          b.gfx.x = b.x;
          b.gfx.y = b.y;

          if (b.y < -20) {
            bubbleLayer.removeChild(b.gfx);
            b.gfx.destroy();
            bubbles[i] = createBubble(W, H, bubbleLayer);
          }
        }

        // Animate caustics
        causticsContainer.children.forEach((c) => {
          const caustic = c as any;
          caustic.alpha = 0.3 + Math.sin(t * caustic._speed + caustic._phase) * 0.3;
          caustic.x = caustic._baseX + Math.sin(t * 0.3 + caustic._phase) * 5;
        });

        // Animate seaweed
        seaweedData.forEach(({ gfx, phase, speed }) => {
          gfx.rotation = Math.sin(t * speed + phase) * 0.08;
        });

        // Animate dust particles
        dusts.forEach(({ gfx, vx, vy }) => {
          gfx.x += vx;
          gfx.y += vy;
          if (gfx.x < 0) gfx.x = W;
          if (gfx.x > W) gfx.x = 0;
          if (gfx.y < 0) gfx.y = H;
          if (gfx.y > H) gfx.y = 0;
        });
      });
    };

    initPixi();

    return () => {
      if (appRef.current) {
        appRef.current.destroy(true, { children: true, texture: true });
        appRef.current = null;
      }
    };
  }, [agents]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%', borderRadius: '12px', overflow: 'hidden' }} />;
};
