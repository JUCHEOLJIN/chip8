import { Chip8 } from "./chip8";

const chip8 = new Chip8();

document.body.innerHTML = `
    <input type="file" id="rom" accept=".ch8,.rom" />
    <br><br>
    <canvas id="screen" width="640" height="320"></canvas>
    <br>
    <button id="step">한 단계 실행</button>
    <button id="run">자동 실행</button>
    <button id="stop">정지</button>
  `;

const canvas = document.getElementById("screen") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;

// 화면 그리기
function render() {
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 64; x++) {
      ctx.fillStyle = chip8.display[y][x] ? "white" : "black";
      ctx.fillRect(x * 10, y * 10, 10, 10);
    }
  }
}

render();

// ROM 파일 로드
document.getElementById("rom")!.addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files![0];
  const buffer = await file.arrayBuffer();
  const rom = new Uint8Array(buffer);
  chip8.loadROM(rom);
});

// 한 단계 실행
document.getElementById("step")!.addEventListener("click", () => {
  chip8.cycle();
  render();
});

// 자동 실행
let running = false;
let timer: number;

document.getElementById("run")!.addEventListener("click", () => {
  if (running) return;
  running = true;

  timer = setInterval(() => {
    for (let i = 0; i < 10; i++) {
      chip8.cycle();
    }
    render();
  }, 16);
});

document.getElementById("stop")!.addEventListener("click", () => {
  running = false;
  clearInterval(timer);
});

// 키보드 매핑
const keyMap: { [key: string]: number } = {
  "1": 0x1,
  "2": 0x2,
  "3": 0x3,
  "4": 0xc,
  q: 0x4,
  w: 0x5,
  e: 0x6,
  r: 0xd,
  a: 0x7,
  s: 0x8,
  d: 0x9,
  f: 0xe,
  z: 0xa,
  x: 0x0,
  c: 0xb,
  v: 0xf,
};

// 키 눌림
document.addEventListener("keydown", (e) => {
  const key = keyMap[e.key.toLowerCase()];
  if (key !== undefined) {
    chip8.keys[key] = 1;
    console.log(`🔵 키 ${key} 눌림 (${e.key})`); // 🔵 추가
  }
});

// 키 뗌
document.addEventListener("keyup", (e) => {
  const key = keyMap[e.key.toLowerCase()];
  if (key !== undefined) {
    chip8.keys[key] = 0;
    console.log(`🔴 키 ${key} 뗌 (${e.key})`); // 🔴 추가
  }
});

setInterval(() => {
  chip8.updateTimers();
}, 1000 / 60); // 16.67ms마다 (60Hz)
