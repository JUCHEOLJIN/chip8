import { Chip8 } from "./chip8";

const chip8 = new Chip8();

document.body.innerHTML = `
    <input type="file" id="rom" accept=".ch8" />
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
  console.log("ROM 로드 완료!", rom.length, "바이트");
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
