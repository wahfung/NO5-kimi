/**
 * 多普勒效应虚拟实验 - 主应用逻辑
 *
 * 功能模块：
 * 1. 物理引擎 - 计算多普勒效应
 * 2. Canvas渲染 - 可视化模拟
 * 3. 交互控制 - 用户输入处理
 * 4. 数据展示 - 实时数据显示
 */

// ============================================
// 配置常量
// ============================================
const CONFIG = {
  // 物理参数
  DEFAULT_SOUND_SPEED: 340, // 默认声速 (m/s)
  MAX_SPEED: 340, // 最大速度 (m/s)
  MIN_FREQ: 20, // 最小频率 (Hz)
  MAX_FREQ: 20000, // 最大频率 (Hz)

  // 渲染参数
  FPS: 60, // 目标帧率
  WAVE_SPEED: 100, // 波形显示速度
  PIXELS_PER_METER: 2, // 像素与米换算

  // 视觉效果
  SOURCE_RADIUS: 20, // 声源半径
  OBSERVER_RADIUS: 18, // 观察者半径
  WAVE_WIDTH: 2, // 波线宽度
  MAX_WAVES: 50, // 最大波数

  // 颜色
  COLOR_SOURCE: "#e74c3c",
  COLOR_SOURCE_LIGHT: "#ff6b6b",
  COLOR_OBSERVER: "#3498db",
  COLOR_OBSERVER_LIGHT: "#5dade2",
  COLOR_WAVE: "rgba(255, 255, 255, 0.3)",
  COLOR_GRID: "rgba(255, 255, 255, 0.05)",
};

// ============================================
// 状态管理
// ============================================
const state = {
  // 播放状态
  isPlaying: true,
  lastFrameTime: 0,

  // 物理参数
  soundSpeed: CONFIG.DEFAULT_SOUND_SPEED,
  sourceFreq: 440,

  // 声源状态
  source: {
    x: 0,
    y: 0,
    speed: 0,
    direction: 0, // 角度，0表示向右
    vx: 0,
    vy: 0,
  },

  // 观察者状态
  observer: {
    x: 0,
    y: 0,
    speed: 0,
    direction: 180, // 角度，180表示向左
    vx: 0,
    vy: 0,
  },

  // 声波数组
  waves: [],

  // 波形数据
  sourceWaveform: [],
  observedWaveform: [],
  waveformIndex: 0,

  // 计算结果
  observedFreq: 440,
  freqChangePercent: 0,
  distance: 0,
  relativeVelocity: 0,

  // 交互状态
  isDragging: null, // 'source' | 'observer' | null
  dragOffset: { x: 0, y: 0 },

  // Canvas尺寸
  canvasWidth: 0,
  canvasHeight: 0,
};

// ============================================
// DOM元素引用
// ============================================
const elements = {};

// ============================================
// 初始化
// ============================================
function init() {
  // 获取DOM元素
  cacheElements();

  // 初始化Canvas
  initCanvas();

  // 初始化事件监听
  initEventListeners();

  // 初始化位置
  resetPositions();

  // 初始化波形数据
  initWaveforms();

  // 开始动画循环
  requestAnimationFrame(animationLoop);

  // 启动数据更新定时器
  setInterval(updateDataDisplay, 50);

  console.log("多普勒效应虚拟实验已初始化");
}

// 缓存DOM元素
function cacheElements() {
  // Canvas
  elements.simulationCanvas = document.getElementById("simulationCanvas");
  elements.simulationCtx = elements.simulationCanvas.getContext("2d");
  elements.waveformCanvas = document.getElementById("waveformCanvas");
  elements.waveformCtx = elements.waveformCanvas.getContext("2d");

  // 控制按钮
  elements.playPauseBtn = document.getElementById("playPauseBtn");
  elements.resetBtn = document.getElementById("resetBtn");
  elements.saveBtn = document.getElementById("saveBtn");
  elements.loadBtn = document.getElementById("loadBtn");
  elements.helpBtn = document.getElementById("helpBtn");

  // 输入控件
  elements.sourceFreq = document.getElementById("sourceFreq");
  elements.sourceFreqValue = document.getElementById("sourceFreqValue");
  elements.sourceSpeed = document.getElementById("sourceSpeed");
  elements.sourceSpeedValue = document.getElementById("sourceSpeedValue");
  elements.sourceDirection = document.getElementById("sourceDirection");
  elements.sourceDirectionDisplay = document.getElementById(
    "sourceDirectionDisplay",
  );

  elements.observerSpeed = document.getElementById("observerSpeed");
  elements.observerSpeedValue = document.getElementById("observerSpeedValue");
  elements.observerDirection = document.getElementById("observerDirection");
  elements.observerDirectionDisplay = document.getElementById(
    "observerDirectionDisplay",
  );

  elements.soundSpeed = document.getElementById("soundSpeed");
  elements.soundSpeedValue = document.getElementById("soundSpeedValue");

  // 数据显示
  elements.dataSourceFreq = document.getElementById("dataSourceFreq");
  elements.dataObservedFreq = document.getElementById("dataObservedFreq");
  elements.dataFreqChange = document.getElementById("dataFreqChange");
  elements.dataSourceVel = document.getElementById("dataSourceVel");
  elements.dataObserverVel = document.getElementById("dataObserverVel");
  elements.dataRelativeVel = document.getElementById("dataRelativeVel");
  elements.dataDistance = document.getElementById("dataDistance");

  // 状态显示
  elements.motionStatus = document.getElementById("motionStatus");
  elements.effectMarker = document.getElementById("effectMarker");

  // 预设按钮
  elements.presetButtons = document.querySelectorAll(".btn-preset");

  // 弹窗
  elements.helpModal = document.getElementById("helpModal");
  elements.closeModal = document.getElementById("closeModal");

  // 可折叠面板
  elements.collapsibleHeaders = document.querySelectorAll(
    ".collapsible-header",
  );
}

// 初始化Canvas
function initCanvas() {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
}

// 调整Canvas大小
function resizeCanvas() {
  const simContainer = elements.simulationCanvas.parentElement;
  const waveContainer = elements.waveformCanvas.parentElement;

  // 模拟画布
  elements.simulationCanvas.width = simContainer.clientWidth;
  elements.simulationCanvas.height = simContainer.clientHeight;
  state.canvasWidth = elements.simulationCanvas.width;
  state.canvasHeight = elements.simulationCanvas.height;

  // 波形画布
  elements.waveformCanvas.width = waveContainer.clientWidth - 32;
  elements.waveformCanvas.height = waveContainer.clientHeight - 60;
}

// 初始化事件监听
function initEventListeners() {
  // 播放控制
  elements.playPauseBtn.addEventListener("click", togglePlayPause);
  elements.resetBtn.addEventListener("click", resetSimulation);

  // 保存/加载
  elements.saveBtn.addEventListener("click", saveScene);
  elements.loadBtn.addEventListener("click", loadScene);

  // 帮助
  elements.helpBtn.addEventListener("click", () => {
    elements.helpModal.classList.add("active");
  });
  elements.closeModal.addEventListener("click", () => {
    elements.helpModal.classList.remove("active");
  });
  elements.helpModal.addEventListener("click", (e) => {
    if (e.target === elements.helpModal) {
      elements.helpModal.classList.remove("active");
    }
  });

  // 声源参数
  elements.sourceFreq.addEventListener("input", (e) => {
    state.sourceFreq = parseInt(e.target.value);
    elements.sourceFreqValue.textContent = state.sourceFreq;
    initWaveforms();
  });

  elements.sourceSpeed.addEventListener("input", (e) => {
    state.source.speed = parseFloat(e.target.value);
    elements.sourceSpeedValue.textContent = state.source.speed.toFixed(1);
    updateVelocity(state.source);
  });

  elements.sourceDirection.addEventListener("input", (e) => {
    state.source.direction = parseInt(e.target.value);
    updateDirectionDisplay(
      elements.sourceDirectionDisplay,
      state.source.direction,
    );
    updateVelocity(state.source);
  });

  // 观察者参数
  elements.observerSpeed.addEventListener("input", (e) => {
    state.observer.speed = parseFloat(e.target.value);
    elements.observerSpeedValue.textContent = state.observer.speed.toFixed(1);
    updateVelocity(state.observer);
  });

  elements.observerDirection.addEventListener("input", (e) => {
    state.observer.direction = parseInt(e.target.value);
    updateDirectionDisplay(
      elements.observerDirectionDisplay,
      state.observer.direction,
    );
    updateVelocity(state.observer);
  });

  // 声速
  elements.soundSpeed.addEventListener("input", (e) => {
    state.soundSpeed = parseInt(e.target.value);
    elements.soundSpeedValue.textContent = state.soundSpeed;
  });

  // 预设按钮
  elements.presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });

  // Canvas交互
  elements.simulationCanvas.addEventListener("mousedown", handleMouseDown);
  elements.simulationCanvas.addEventListener("mousemove", handleMouseMove);
  elements.simulationCanvas.addEventListener("mouseup", handleMouseUp);
  elements.simulationCanvas.addEventListener("mouseleave", handleMouseUp);

  // 触摸支持
  elements.simulationCanvas.addEventListener("touchstart", handleTouchStart, {
    passive: false,
  });
  elements.simulationCanvas.addEventListener("touchmove", handleTouchMove, {
    passive: false,
  });
  elements.simulationCanvas.addEventListener("touchend", handleMouseUp);

  // 可折叠面板
  elements.collapsibleHeaders.forEach((header) => {
    header.addEventListener("click", () => {
      const section = header.parentElement;
      section.classList.toggle("collapsed");
    });
  });
}

// ============================================
// 物理计算
// ============================================

// 更新速度分量
function updateVelocity(obj) {
  const rad = (obj.direction * Math.PI) / 180;
  obj.vx = Math.cos(rad) * obj.speed;
  obj.vy = Math.sin(rad) * obj.speed;
}

// 计算多普勒效应
function calculateDopplerEffect() {
  // 计算距离
  const dx = state.observer.x - state.source.x;
  const dy = state.observer.y - state.source.y;
  state.distance = Math.sqrt(dx * dx + dy * dy) / CONFIG.PIXELS_PER_METER;

  // 计算连线方向的角度
  const angleToObserver = Math.atan2(dy, dx);
  const angleToSource = angleToObserver + Math.PI;

  // 计算速度在连线方向的分量
  const sourceRad = (state.source.direction * Math.PI) / 180;
  const observerRad = (state.observer.direction * Math.PI) / 180;

  // 声源朝向观察者的速度分量（为正表示接近）
  const vs = state.source.speed * Math.cos(angleToObserver - sourceRad);

  // 观察者朝向声源的速度分量（为正表示接近）
  const vo = state.observer.speed * Math.cos(angleToSource - observerRad);

  // 相对速度
  state.relativeVelocity = vo - vs;

  // 多普勒效应公式: f' = f * (v + vo) / (v - vs)
  // v: 声速, vo: 观察者速度(朝向声源为正), vs: 声源速度(朝向观察者为正)
  const v = state.soundSpeed;

  // 限制速度不超过声速
  const effectiveVs = Math.max(-v + 1, Math.min(v - 1, vs));
  const effectiveVo = Math.max(-v + 1, Math.min(v - 1, vo));

  state.observedFreq =
    (state.sourceFreq * (v + effectiveVo)) / (v - effectiveVs);

  // 频率变化百分比
  state.freqChangePercent =
    ((state.observedFreq - state.sourceFreq) / state.sourceFreq) * 100;
}

// ============================================
// 位置管理
// ============================================

// 重置位置
function resetPositions() {
  const centerX = state.canvasWidth / 2;
  const centerY = state.canvasHeight / 2;

  state.source.x = centerX - 150;
  state.source.y = centerY;
  state.observer.x = centerX + 150;
  state.observer.y = centerY;

  // 清空声波
  state.waves = [];
}

// 重置模拟
function resetSimulation() {
  // 重置参数
  state.sourceFreq = 440;
  state.soundSpeed = CONFIG.DEFAULT_SOUND_SPEED;
  state.source.speed = 0;
  state.source.direction = 0;
  state.observer.speed = 0;
  state.observer.direction = 180;

  // 更新UI
  elements.sourceFreq.value = 440;
  elements.sourceFreqValue.textContent = "440";
  elements.sourceSpeed.value = 0;
  elements.sourceSpeedValue.textContent = "0";
  elements.sourceDirection.value = 0;
  updateDirectionDisplay(elements.sourceDirectionDisplay, 0);
  elements.observerSpeed.value = 0;
  elements.observerSpeedValue.textContent = "0";
  elements.observerDirection.value = 180;
  updateDirectionDisplay(elements.observerDirectionDisplay, 180);
  elements.soundSpeed.value = 340;
  elements.soundSpeedValue.textContent = "340";

  // 更新速度
  updateVelocity(state.source);
  updateVelocity(state.observer);

  // 重置位置
  resetPositions();

  // 重置波形
  initWaveforms();

  // 确保播放
  if (!state.isPlaying) {
    togglePlayPause();
  }
}

// 应用预设
function applyPreset(preset) {
  switch (preset) {
    case "approach":
      // 声源朝向观察者运动
      state.source.speed = 170;
      state.source.direction = 0;
      state.observer.speed = 0;
      state.observer.direction = 180;
      break;
    case "recede":
      // 声源远离观察者运动
      state.source.speed = 170;
      state.source.direction = 180;
      state.observer.speed = 0;
      state.observer.direction = 180;
      break;
    case "passby":
      // 声源经过观察者
      state.source.speed = 200;
      state.source.direction = 90;
      state.observer.speed = 0;
      state.observer.direction = 180;
      // 调整位置
      state.source.x = state.canvasWidth / 2;
      state.source.y = state.canvasHeight / 2 - 200;
      state.observer.x = state.canvasWidth / 2;
      state.observer.y = state.canvasHeight / 2;
      break;
    case "static":
      // 静止
      state.source.speed = 0;
      state.source.direction = 0;
      state.observer.speed = 0;
      state.observer.direction = 180;
      break;
  }

  // 更新UI
  elements.sourceSpeed.value = state.source.speed;
  elements.sourceSpeedValue.textContent = state.source.speed.toFixed(1);
  elements.sourceDirection.value = state.source.direction;
  updateDirectionDisplay(
    elements.sourceDirectionDisplay,
    state.source.direction,
  );
  elements.observerSpeed.value = state.observer.speed;
  elements.observerSpeedValue.textContent = state.observer.speed.toFixed(1);
  elements.observerDirection.value = state.observer.direction;
  updateDirectionDisplay(
    elements.observerDirectionDisplay,
    state.observer.direction,
  );

  // 更新速度
  updateVelocity(state.source);
  updateVelocity(state.observer);
}

// 更新方向显示
function updateDirectionDisplay(element, angle) {
  const arrows = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
  const index = Math.round(angle / 45) % 8;
  element.textContent = arrows[index];
  element.style.transform = `rotate(0deg)`;
}

// ============================================
// 交互处理
// ============================================

// 获取鼠标在Canvas中的位置
function getCanvasPosition(e) {
  const rect = elements.simulationCanvas.getBoundingClientRect();
  const clientX = e.clientX || (e.touches && e.touches[0].clientX);
  const clientY = e.clientY || (e.touches && e.touches[0].clientY);
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  };
}

// 检查点击位置
function checkHit(pos) {
  // 检查声源
  const dx = pos.x - state.source.x;
  const dy = pos.y - state.source.y;
  if (dx * dx + dy * dy <= CONFIG.SOURCE_RADIUS * CONFIG.SOURCE_RADIUS * 2) {
    return "source";
  }

  // 检查观察者
  const ox = pos.x - state.observer.x;
  const oy = pos.y - state.observer.y;
  if (
    ox * ox + oy * oy <=
    CONFIG.OBSERVER_RADIUS * CONFIG.OBSERVER_RADIUS * 2
  ) {
    return "observer";
  }

  return null;
}

// 鼠标按下
function handleMouseDown(e) {
  const pos = getCanvasPosition(e);
  const hit = checkHit(pos);

  if (hit) {
    state.isDragging = hit;
    if (hit === "source") {
      state.dragOffset.x = pos.x - state.source.x;
      state.dragOffset.y = pos.y - state.source.y;
    } else {
      state.dragOffset.x = pos.x - state.observer.x;
      state.dragOffset.y = pos.y - state.observer.y;
    }
    e.preventDefault();
  }
}

// 鼠标移动
function handleMouseMove(e) {
  if (!state.isDragging) {
    // 检查悬停状态
    const pos = getCanvasPosition(e);
    const hit = checkHit(pos);
    elements.simulationCanvas.style.cursor = hit ? "grab" : "default";
    return;
  }

  const pos = getCanvasPosition(e);
  const newX = pos.x - state.dragOffset.x;
  const newY = pos.y - state.dragOffset.y;

  // 边界限制
  const margin = 30;
  const clampedX = Math.max(margin, Math.min(state.canvasWidth - margin, newX));
  const clampedY = Math.max(
    margin,
    Math.min(state.canvasHeight - margin, newY),
  );

  if (state.isDragging === "source") {
    state.source.x = clampedX;
    state.source.y = clampedY;
  } else {
    state.observer.x = clampedX;
    state.observer.y = clampedY;
  }

  elements.simulationCanvas.style.cursor = "grabbing";
}

// 鼠标释放
function handleMouseUp() {
  state.isDragging = null;
  elements.simulationCanvas.style.cursor = "default";
}

// 触摸事件处理
function handleTouchStart(e) {
  if (e.touches.length === 1) {
    handleMouseDown(e);
  }
}

function handleTouchMove(e) {
  if (state.isDragging) {
    e.preventDefault();
    handleMouseMove(e);
  }
}

// ============================================
// 动画循环
// ============================================

// 主动画循环
function animationLoop(timestamp) {
  // 计算时间差
  const deltaTime = timestamp - state.lastFrameTime;
  state.lastFrameTime = timestamp;

  if (state.isPlaying) {
    // 更新物理
    updatePhysics(deltaTime);

    // 生成新波
    generateWaves(deltaTime);

    // 更新波形
    updateWaveforms();
  }

  // 计算多普勒效应
  calculateDopplerEffect();

  // 渲染
  renderSimulation();
  renderWaveform();

  // 继续循环
  requestAnimationFrame(animationLoop);
}

// 更新物理
function updatePhysics(deltaTime) {
  // 限制deltaTime防止卡顿
  const dt = Math.min(deltaTime, 50) / 1000; // 转换为秒

  // 更新声源位置
  if (state.source.speed > 0) {
    state.source.x += state.source.vx * CONFIG.PIXELS_PER_METER * dt;
    state.source.y += state.source.vy * CONFIG.PIXELS_PER_METER * dt;

    // 边界反弹
    const margin = CONFIG.SOURCE_RADIUS + 10;
    if (
      state.source.x < margin ||
      state.source.x > state.canvasWidth - margin
    ) {
      state.source.direction = 180 - state.source.direction;
      updateVelocity(state.source);
      elements.sourceDirection.value = state.source.direction;
      updateDirectionDisplay(
        elements.sourceDirectionDisplay,
        state.source.direction,
      );
    }
    if (
      state.source.y < margin ||
      state.source.y > state.canvasHeight - margin
    ) {
      state.source.direction = -state.source.direction;
      updateVelocity(state.source);
      elements.sourceDirection.value = state.source.direction;
      updateDirectionDisplay(
        elements.sourceDirectionDisplay,
        state.source.direction,
      );
    }
  }

  // 更新观察者位置
  if (state.observer.speed > 0) {
    state.observer.x += state.observer.vx * CONFIG.PIXELS_PER_METER * dt;
    state.observer.y += state.observer.vy * CONFIG.PIXELS_PER_METER * dt;

    // 边界反弹
    const margin = CONFIG.OBSERVER_RADIUS + 10;
    if (
      state.observer.x < margin ||
      state.observer.x > state.canvasWidth - margin
    ) {
      state.observer.direction = 180 - state.observer.direction;
      updateVelocity(state.observer);
      elements.observerDirection.value = state.observer.direction;
      updateDirectionDisplay(
        elements.observerDirectionDisplay,
        state.observer.direction,
      );
    }
    if (
      state.observer.y < margin ||
      state.observer.y > state.canvasHeight - margin
    ) {
      state.observer.direction = -state.observer.direction;
      updateVelocity(state.observer);
      elements.observerDirection.value = state.observer.direction;
      updateDirectionDisplay(
        elements.observerDirectionDisplay,
        state.observer.direction,
      );
    }
  }
}

// 生成声波
function generateWaves(deltaTime) {
  // 根据频率计算波生成间隔（缩放以便可视化）
  const waveInterval = (1000 / state.sourceFreq) * 80;

  // 生成新波
  if (
    state.waves.length === 0 ||
    timestampDiff(state.waves[state.waves.length - 1].timestamp) > waveInterval
  ) {
    state.waves.push({
      x: state.source.x,
      y: state.source.y,
      radius: 5, // 初始半径不为0，避免中心过亮
      timestamp: performance.now(),
      sourceVx: state.source.vx,
      sourceVy: state.source.vy,
    });
  }

  // 更新现有波
  const waveSpeed =
    state.soundSpeed * CONFIG.PIXELS_PER_METER * (deltaTime / 1000);

  for (let i = state.waves.length - 1; i >= 0; i--) {
    const wave = state.waves[i];
    wave.radius += waveSpeed;

    // 移除超出边界的波
    if (wave.radius > Math.max(state.canvasWidth, state.canvasHeight) * 0.8) {
      state.waves.splice(i, 1);
    }
  }

  // 限制波的数量
  if (state.waves.length > CONFIG.MAX_WAVES) {
    state.waves.shift();
  }
}

// 计算时间差
function timestampDiff(timestamp) {
  return performance.now() - timestamp;
}

// ============================================
// 渲染
// ============================================

// 渲染模拟画面
function renderSimulation() {
  const ctx = elements.simulationCtx;
  const w = state.canvasWidth;
  const h = state.canvasHeight;

  // 清空画布
  ctx.fillStyle = CONFIG.COLOR_GRID;
  ctx.fillRect(0, 0, w, h);

  // 绘制网格
  drawGrid(ctx, w, h);

  // 绘制连线
  drawConnectionLine(ctx);

  // 绘制声波
  drawWaves(ctx);

  // 绘制声源
  drawSource(ctx);

  // 绘制观察者
  drawObserver(ctx);

  // 绘制速度向量
  drawVelocityVectors(ctx);
}

// 绘制网格
function drawGrid(ctx, w, h) {
  ctx.strokeStyle = CONFIG.COLOR_GRID;
  ctx.lineWidth = 1;

  const gridSize = 50;

  ctx.beginPath();
  for (let x = 0; x <= w; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
}

// 绘制连线
function drawConnectionLine(ctx) {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 5]);

  ctx.beginPath();
  ctx.moveTo(state.source.x, state.source.y);
  ctx.lineTo(state.observer.x, state.observer.y);
  ctx.stroke();

  ctx.setLineDash([]);
}

// 绘制声波
function drawWaves(ctx) {
  // 保存当前状态
  ctx.save();

  state.waves.forEach((wave, index) => {
    // 计算进度 (0 = 新生成, 1 = 消失)
    const progress = index / state.waves.length;

    // 使用渐变色：从声源颜色过渡到观察者颜色
    const sr = parseInt(CONFIG.COLOR_SOURCE.slice(1, 3), 16);
    const sg = parseInt(CONFIG.COLOR_SOURCE.slice(3, 5), 16);
    const sb = parseInt(CONFIG.COLOR_SOURCE.slice(5, 7), 16);

    const or = parseInt(CONFIG.COLOR_OBSERVER.slice(1, 3), 16);
    const og = parseInt(CONFIG.COLOR_OBSERVER.slice(3, 5), 16);
    const ob = parseInt(CONFIG.COLOR_OBSERVER.slice(5, 7), 16);

    // 根据观察者位置调整颜色偏向
    const dx = state.observer.x - wave.x;
    const dy = state.observer.y - wave.y;
    const distToObserver = Math.sqrt(dx * dx + dy * dy);
    const maxDist = Math.max(state.canvasWidth, state.canvasHeight) * 0.5;
    const colorBias = Math.min(1, distToObserver / maxDist);

    const mixedR = Math.round(sr + (or - sr) * colorBias);
    const mixedG = Math.round(sg + (og - sg) * colorBias);
    const mixedB = Math.round(sb + (ob - sb) * colorBias);

    // 透明度：新生成的波更亮，老波逐渐淡出
    const alpha = Math.max(0.03, 0.9 * (1 - progress));

    // 线宽：随扩散逐渐变细
    const lineWidth = Math.max(0.5, 4 * (1 - progress));

    // 绘制多层效果

    // 1. 外发光层（最外层模糊）
    ctx.shadowBlur = 20 * (1 - progress);
    ctx.shadowColor = `rgba(${mixedR}, ${mixedG}, ${mixedB}, ${alpha * 0.3})`;
    ctx.strokeStyle = `rgba(${mixedR}, ${mixedG}, ${mixedB}, ${alpha * 0.2})`;
    ctx.lineWidth = lineWidth * 3;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();

    // 2. 主波线层
    ctx.shadowBlur = 8 * (1 - progress);
    ctx.shadowColor = `rgba(${mixedR}, ${mixedG}, ${mixedB}, ${alpha})`;
    ctx.strokeStyle = `rgba(${mixedR}, ${mixedG}, ${mixedB}, ${alpha})`;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.stroke();

    // 3. 内圈高光层
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.6})`;
    ctx.lineWidth = Math.max(0.5, lineWidth * 0.4);
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius - 1, 0, Math.PI * 2);
    ctx.stroke();

    // 4. 新增：径向渐变填充（仅在波较新时）
    if (progress < 0.3) {
      const fillGradient = ctx.createRadialGradient(
        wave.x,
        wave.y,
        wave.radius * 0.9,
        wave.x,
        wave.y,
        wave.radius,
      );
      fillGradient.addColorStop(0, `rgba(${mixedR}, ${mixedG}, ${mixedB}, 0)`);
      fillGradient.addColorStop(
        0.5,
        `rgba(${mixedR}, ${mixedG}, ${mixedB}, ${alpha * 0.1})`,
      );
      fillGradient.addColorStop(
        1,
        `rgba(${mixedR}, ${mixedG}, ${mixedB}, ${alpha * 0.3})`,
      );

      ctx.fillStyle = fillGradient;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 恢复状态
  ctx.restore();
}

// 绘制声源
function drawSource(ctx) {
  const x = state.source.x;
  const y = state.source.y;
  const r = CONFIG.SOURCE_RADIUS;

  // 外圈发光效果
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r * 2);
  gradient.addColorStop(0, CONFIG.COLOR_SOURCE);
  gradient.addColorStop(0.5, CONFIG.COLOR_SOURCE_LIGHT);
  gradient.addColorStop(1, "transparent");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r * 2, 0, Math.PI * 2);
  ctx.fill();

  // 主体
  ctx.fillStyle = CONFIG.COLOR_SOURCE;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // 内圈
  ctx.fillStyle = CONFIG.COLOR_SOURCE_LIGHT;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.fill();

  // 图标
  ctx.fillStyle = "white";
  ctx.font = "16px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🔊", x, y);

  // 标签
  ctx.fillStyle = "white";
  ctx.font = "12px Arial";
  ctx.fillText("声源", x, y + r + 15);
}

// 绘制观察者
function drawObserver(ctx) {
  const x = state.observer.x;
  const y = state.observer.y;
  const r = CONFIG.OBSERVER_RADIUS;

  // 外圈发光效果
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r * 2);
  gradient.addColorStop(0, CONFIG.COLOR_OBSERVER);
  gradient.addColorStop(0.5, CONFIG.COLOR_OBSERVER_LIGHT);
  gradient.addColorStop(1, "transparent");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r * 2, 0, Math.PI * 2);
  ctx.fill();

  // 主体
  ctx.fillStyle = CONFIG.COLOR_OBSERVER;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // 内圈
  ctx.fillStyle = CONFIG.COLOR_OBSERVER_LIGHT;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.fill();

  // 图标
  ctx.fillStyle = "white";
  ctx.font = "16px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("👂", x, y);

  // 标签
  ctx.fillStyle = "white";
  ctx.font = "12px Arial";
  ctx.fillText("观察者", x, y + r + 15);

  // 接收状态指示
  if (state.observedFreq > state.sourceFreq) {
    // 高频 - 蓝色闪烁
    ctx.strokeStyle = `rgba(52, 152, 219, ${0.5 + Math.sin(performance.now() / 100) * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (state.observedFreq < state.sourceFreq) {
    // 低频 - 红色闪烁
    ctx.strokeStyle = `rgba(231, 76, 60, ${0.5 + Math.sin(performance.now() / 100) * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// 绘制速度向量
function drawVelocityVectors(ctx) {
  // 声源速度向量
  if (state.source.speed > 0) {
    drawVector(
      ctx,
      state.source.x,
      state.source.y,
      state.source.vx,
      state.source.vy,
      CONFIG.COLOR_SOURCE,
    );
  }

  // 观察者速度向量
  if (state.observer.speed > 0) {
    drawVector(
      ctx,
      state.observer.x,
      state.observer.y,
      state.observer.vx,
      state.observer.vy,
      CONFIG.COLOR_OBSERVER,
    );
  }
}

// 绘制向量
function drawVector(ctx, x, y, vx, vy, color) {
  const scale = 0.5; // 缩放因子
  const endX = x + vx * scale;
  const endY = y + vy * scale;

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 3]);

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  ctx.setLineDash([]);

  // 箭头
  const angle = Math.atan2(vy, vx);
  const arrowLength = 8;
  const arrowAngle = Math.PI / 6;

  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - arrowLength * Math.cos(angle - arrowAngle),
    endY - arrowLength * Math.sin(angle - arrowAngle),
  );
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - arrowLength * Math.cos(angle + arrowAngle),
    endY - arrowLength * Math.sin(angle + arrowAngle),
  );
  ctx.stroke();
}

// ============================================
// 波形渲染
// ============================================

// 初始化波形数据
function initWaveforms() {
  const length = 200;
  state.sourceWaveform = new Array(length).fill(0);
  state.observedWaveform = new Array(length).fill(0);
  state.waveformIndex = 0;
}

// 更新波形数据
function updateWaveforms() {
  const time = performance.now() / 1000;
  const length = state.sourceWaveform.length;

  // 生成原始波形
  for (let i = 0; i < length; i++) {
    const t = time * 10 + i * 0.2;
    state.sourceWaveform[i] = Math.sin((t * state.sourceFreq) / 100) * 0.8;
  }

  // 生成观察波形（根据多普勒效应调整频率）
  const freqRatio = state.observedFreq / state.sourceFreq;
  for (let i = 0; i < length; i++) {
    const t = time * 10 + i * 0.2 * freqRatio;
    state.observedWaveform[i] = Math.sin((t * state.sourceFreq) / 100) * 0.8;
  }
}

// 渲染波形
function renderWaveform() {
  const ctx = elements.waveformCtx;
  const w = elements.waveformCanvas.width;
  const h = elements.waveformCanvas.height;

  // 清空画布
  ctx.fillStyle = "#16213e";
  ctx.fillRect(0, 0, w, h);

  // 绘制网格
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 20) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += 20) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // 中心线
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  // 绘制原始波形（上半部分）
  drawWaveformLine(
    ctx,
    state.sourceWaveform,
    0,
    h / 2 - 10,
    CONFIG.COLOR_SOURCE,
    0.8,
  );

  // 绘制观察波形（下半部分）
  drawWaveformLine(
    ctx,
    state.observedWaveform,
    h / 2 + 10,
    h / 2 - 10,
    CONFIG.COLOR_OBSERVER,
    0.8,
  );
}

// 绘制波形线
function drawWaveformLine(ctx, data, yOffset, height, color, amplitude) {
  const w = elements.waveformCanvas.width;
  const step = w / data.length;

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();

  for (let i = 0; i < data.length; i++) {
    const x = i * step;
    const y = yOffset + height / 2 + ((data[i] * height) / 2) * amplitude;

    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }

  ctx.stroke();
}

// ============================================
// 数据展示
// ============================================

// 更新数据显示
function updateDataDisplay() {
  // 更新数值显示
  elements.dataSourceFreq.textContent = `${state.sourceFreq} Hz`;
  elements.dataObservedFreq.textContent = `${state.observedFreq.toFixed(1)} Hz`;

  // 频率变化百分比
  const changePercent = state.freqChangePercent;
  const sign = changePercent >= 0 ? "+" : "";
  elements.dataFreqChange.textContent = `${sign}${changePercent.toFixed(1)}%`;
  elements.dataFreqChange.style.color =
    changePercent > 0 ? "#e74c3c" : changePercent < 0 ? "#3498db" : "#95a5a6";

  // 速度显示
  const sourceDir = getDirectionArrow(state.source.direction);
  const observerDir = getDirectionArrow(state.observer.direction);
  elements.dataSourceVel.textContent = `${state.source.speed.toFixed(1)} m/s ${sourceDir}`;
  elements.dataObserverVel.textContent = `${state.observer.speed.toFixed(1)} m/s ${observerDir}`;

  // 相对速度
  const relVelSign = state.relativeVelocity >= 0 ? "+" : "";
  elements.dataRelativeVel.textContent = `${relVelSign}${state.relativeVelocity.toFixed(1)} m/s`;
  elements.dataRelativeVel.style.color =
    state.relativeVelocity > 0
      ? "#e74c3c"
      : state.relativeVelocity < 0
        ? "#3498db"
        : "#95a5a6";

  // 距离
  elements.dataDistance.textContent = `${state.distance.toFixed(1)} m`;

  // 更新状态指示器
  updateStatusIndicator();

  // 更新效应标记位置
  updateEffectMarker();
}

// 获取方向箭头
function getDirectionArrow(angle) {
  const arrows = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
  const index = Math.round(angle / 45) % 8;
  return arrows[index];
}

// 更新状态指示器
function updateStatusIndicator() {
  const statusEl = elements.motionStatus;
  const iconEl = statusEl.querySelector(".status-icon");
  const textEl = statusEl.querySelector(".status-text");

  if (!state.isPlaying) {
    iconEl.textContent = "⏸️";
    textEl.textContent = "已暂停";
    return;
  }

  if (state.source.speed === 0 && state.observer.speed === 0) {
    iconEl.textContent = "⏸️";
    textEl.textContent = "静止状态";
  } else if (state.observedFreq > state.sourceFreq * 1.01) {
    iconEl.textContent = "🔺";
    textEl.textContent = "频率升高（接近）";
  } else if (state.observedFreq < state.sourceFreq * 0.99) {
    iconEl.textContent = "🔻";
    textEl.textContent = "频率降低（远离）";
  } else {
    iconEl.textContent = "➡️";
    textEl.textContent = "频率稳定";
  }
}

// 更新效应标记位置
function updateEffectMarker() {
  // 将频率变化映射到0-100%的位置
  // -50% 到 +50% 的变化范围
  const maxChange = 50;
  const clampedChange = Math.max(
    -maxChange,
    Math.min(maxChange, state.freqChangePercent),
  );
  const position = 50 + (clampedChange / maxChange) * 50;

  elements.effectMarker.style.left = `${position}%`;
}

// ============================================
// 播放控制
// ============================================

// 切换播放/暂停
function togglePlayPause() {
  state.isPlaying = !state.isPlaying;
  elements.playPauseBtn.innerHTML = state.isPlaying ? "⏸️ 暂停" : "▶️ 播放";
}

// ============================================
// 场景保存/加载
// ============================================

// 保存场景
function saveScene() {
  const scene = {
    sourceFreq: state.sourceFreq,
    soundSpeed: state.soundSpeed,
    source: {
      x: state.source.x,
      y: state.source.y,
      speed: state.source.speed,
      direction: state.source.direction,
    },
    observer: {
      x: state.observer.x,
      y: state.observer.y,
      speed: state.observer.speed,
      direction: state.observer.direction,
    },
  };

  localStorage.setItem("dopplerEffectScene", JSON.stringify(scene));
  showNotification("场景已保存！");
}

// 加载场景
function loadScene() {
  const saved = localStorage.getItem("dopplerEffectScene");
  if (!saved) {
    showNotification("没有找到保存的场景");
    return;
  }

  try {
    const scene = JSON.parse(saved);

    // 恢复参数
    state.sourceFreq = scene.sourceFreq || 440;
    state.soundSpeed = scene.soundSpeed || 340;

    // 恢复声源
    state.source.x = scene.source.x;
    state.source.y = scene.source.y;
    state.source.speed = scene.source.speed;
    state.source.direction = scene.source.direction;

    // 恢复观察者
    state.observer.x = scene.observer.x;
    state.observer.y = scene.observer.y;
    state.observer.speed = scene.observer.speed;
    state.observer.direction = scene.observer.direction;

    // 更新UI
    elements.sourceFreq.value = state.sourceFreq;
    elements.sourceFreqValue.textContent = state.sourceFreq;
    elements.soundSpeed.value = state.soundSpeed;
    elements.soundSpeedValue.textContent = state.soundSpeed;

    elements.sourceSpeed.value = state.source.speed;
    elements.sourceSpeedValue.textContent = state.source.speed.toFixed(1);
    elements.sourceDirection.value = state.source.direction;
    updateDirectionDisplay(
      elements.sourceDirectionDisplay,
      state.source.direction,
    );

    elements.observerSpeed.value = state.observer.speed;
    elements.observerSpeedValue.textContent = state.observer.speed.toFixed(1);
    elements.observerDirection.value = state.observer.direction;
    updateDirectionDisplay(
      elements.observerDirectionDisplay,
      state.observer.direction,
    );

    // 更新速度
    updateVelocity(state.source);
    updateVelocity(state.observer);

    // 重置波形
    initWaveforms();

    showNotification("场景已加载！");
  } catch (e) {
    showNotification("加载场景失败");
  }
}

// 显示通知
function showNotification(message) {
  // 创建通知元素
  const notification = document.createElement("div");
  notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: var(--primary-color);
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        z-index: 10000;
        font-size: 14px;
        animation: slideDown 0.3s ease;
    `;
  notification.textContent = message;

  document.body.appendChild(notification);

  // 3秒后移除
  setTimeout(() => {
    notification.style.animation = "slideUp 0.3s ease";
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// 添加动画样式
const style = document.createElement("style");
style.textContent = `
    @keyframes slideDown {
        from { transform: translateX(-50%) translateY(-100%); opacity: 0; }
        to { transform: translateX(-50%) translateY(0); opacity: 1; }
    }
    @keyframes slideUp {
        from { transform: translateX(-50%) translateY(0); opacity: 1; }
        to { transform: translateX(-50%) translateY(-100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// ============================================
// 启动应用
// ============================================

// DOM加载完成后初始化
document.addEventListener("DOMContentLoaded", init);
