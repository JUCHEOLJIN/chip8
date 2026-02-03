export class Chip8 {
  memory = new Uint8Array(4096);
  V = new Uint8Array(16);
  pc = 0x200;
  I = 0;
  display: number[][] = [];
  stack = new Uint16Array(16);
  sp = 0;

  keys = new Uint8Array(16);

  delayTimer = 0;
  soundTimer = 0;

  constructor() {
    // 화면 초기화
    for (let y = 0; y < 32; y++) {
      this.display[y] = [];
      for (let x = 0; x < 64; x++) {
        this.display[y][x] = 0;
      }
    }

    // 폰트 로드 (숫자 0~F 모양)

    this.loadFont();

    console.log("CHIP-8 준비 완료!");
  }

  loadFont() {
    const font = [
      // 0
      0xf0, 0x90, 0x90, 0x90, 0xf0,
      // 1
      0x20, 0x60, 0x20, 0x20, 0x70,
      // 2
      0xf0, 0x10, 0xf0, 0x80, 0xf0,
      // 3
      0xf0, 0x10, 0xf0, 0x10, 0xf0,
      // 4
      0x90, 0x90, 0xf0, 0x10, 0x10,
      // 5
      0xf0, 0x80, 0xf0, 0x10, 0xf0,
      // 6
      0xf0, 0x80, 0xf0, 0x90, 0xf0,
      // 7
      0xf0, 0x10, 0x20, 0x40, 0x40,
      // 8
      0xf0, 0x90, 0xf0, 0x90, 0xf0,
      // 9
      0xf0, 0x90, 0xf0, 0x10, 0xf0,
      // A
      0xf0, 0x90, 0xf0, 0x90, 0x90,
      // B
      0xe0, 0x90, 0xe0, 0x90, 0xe0,
      // C
      0xf0, 0x80, 0x80, 0x80, 0xf0,
      // D
      0xe0, 0x90, 0x90, 0x90, 0xe0,
      // E
      0xf0, 0x80, 0xf0, 0x80, 0xf0,
      // F
      0xf0, 0x80, 0xf0, 0x80, 0x80,
    ];

    for (let i = 0; i < font.length; i++) {
      this.memory[i] = font[i];
    }
  }

  loadROM(rom: Uint8Array) {
    // 0x200부터 ROM 데이터 복사
    for (let i = 0; i < rom.length; i++) {
      this.memory[0x200 + i] = rom[i];
    }
    // PC 초기화
    this.pc = 0x200;
  }

  // 한 사이클 실행
  cycle() {
    // 1. 명령어 읽기 (2바이트를 합쳐서 하나로)
    const opcode = (this.memory[this.pc] << 8) | this.memory[this.pc + 1];
    console.log("읽은 명령어:", opcode.toString(16));

    // 2. PC 이동 (다음 명령어로)
    this.pc += 2;

    // 3. 실행
    this.execute(opcode);
  }

  execute(opcode: number) {
    // 맨 앞 숫자로 종류 구분
    const firstDigit = opcode & 0xf000;
    const x = (opcode & 0x0f00) >> 8;
    const nn = opcode & 0x00ff;
    const nnn = opcode & 0x0fff;

    switch (firstDigit) {
      case 0x0000: {
        if (opcode === 0x00e0) {
          // 화면 전체를 0으로
          for (let row = 0; row < 32; row++) {
            for (let col = 0; col < 64; col++) {
              this.display[row][col] = 0;
            }
          }
        } else if (opcode === 0x00ee) {
          // 0x00EE: 서브루틴에서 리턴
          this.sp--; // 스택 포인터 감소
          this.pc = this.stack[this.sp]; // 저장된 주소로 돌아가기
        }
        break;
      }

      case 0x1000: {
        // 0x1NNN: 점프
        this.pc = nnn;
        break;
      }

      case 0x2000: {
        // 0x2NNN: 서브루틴 호출
        this.stack[this.sp] = this.pc; // 현재 PC 저장
        this.sp++; // 스택 포인터 증가
        this.pc = nnn; // 서브루틴으로 점프
        break;
      }

      case 0x3000: {
        // 0x3XNN: VX == NN이면 다음 명령어 스킵
        if (this.V[x] === nn) {
          this.pc += 2; // 추가로 2 증가 (스킵)
        }
        break;
      }

      case 0x4000: {
        // 0x4XNN: VX != NN이면 다음 명령어 스킵
        if (this.V[x] !== nn) {
          this.pc += 2; // 추가로 2 증가 (스킵)
        }
        break;
      }

      case 0x5000: {
        // 0x5XY0: VX == VY이면 스킵
        const y = (opcode & 0x00f0) >> 4;
        if (this.V[x] === this.V[y]) {
          this.pc += 2;
        }
        break;
      }

      case 0x6000: {
        // 0x6XNN: VX에 NN을 넣어라
        this.V[x] = nn;
        break;
      }

      case 0x7000: {
        // 0x7XNN: VX에 NN을 더하기
        this.V[x] += nn;
        break;
      }

      case 0x8000: {
        // 0x8XY_: 산술/논리 연산
        const y = (opcode & 0x00f0) >> 4;
        const lastDigit = opcode & 0x000f;

        switch (lastDigit) {
          case 0x0: {
            // 0x8XY0: VX = VY
            this.V[x] = this.V[y];
            break;
          }

          case 0x1: {
            // 0x8XY1: VX |= VY (OR)
            this.V[x] |= this.V[y];
            console.log(`V${x} |= V${y} (${this.V[x]})`);
            break;
          }

          case 0x2: {
            // 0x8XY2: VX &= VY (AND)
            this.V[x] &= this.V[y];
            console.log(`V${x} &= V${y} (${this.V[x]})`);
            break;
          }

          case 0x3: {
            // 0x8XY3: VX ^= VY (XOR)
            this.V[x] ^= this.V[y];
            console.log(`V${x} ^= V${y} (${this.V[x]})`);
            break;
          }

          case 0x4: {
            // 0x8XY4: VX += VY (캐리 플래그)
            const sum = this.V[x] + this.V[y];

            // 캐리 플래그: 255를 넘으면 1, 아니면 0
            this.V[0xf] = sum > 255 ? 1 : 0;

            // 결과는 하위 8비트만 (0~255)
            this.V[x] = sum & 0xff;
            break;
          }

          case 0x5: {
            // 0x8XY5: VX -= VY (보로우 플래그)
            // VF = VX >= VY ? 1 : 0
            this.V[0xf] = this.V[x] >= this.V[y] ? 1 : 0;
            this.V[x] = (this.V[x] - this.V[y]) & 0xff;
            break;
          }

          case 0x6: {
            // 0x8XY6: VX >>= 1 (오른쪽 시프트)
            // VF = 시프트되기 전 최하위 비트
            this.V[0xf] = this.V[x] & 0x1; // 최하위 비트
            this.V[x] >>= 1;
            break;
          }

          case 0x7: {
            // 0x8XY7: VX = VY - VX (역 뺄셈)
            // VF = VY >= VX ? 1 : 0
            this.V[0xf] = this.V[y] >= this.V[x] ? 1 : 0;
            this.V[x] = (this.V[y] - this.V[x]) & 0xff;
            break;
          }

          case 0xe: {
            // 0x8XYE: VX <<= 1 (왼쪽 시프트)
            // VF = 시프트되기 전 최상위 비트
            this.V[0xf] = (this.V[x] & 0x80) >> 7; // 최상위 비트
            this.V[x] = (this.V[x] << 1) & 0xff;
            break;
          }
        }
        break;
      }

      case 0x9000: {
        // 0x9XY0: VX != VY이면 다음 명령어 스킵
        const y = (opcode & 0x00f0) >> 4;
        if (this.V[x] !== this.V[y]) {
          this.pc += 2;
        }
        break;
      }

      case 0xa000: {
        // 0xANNN: I에 NNN을 넣어라
        this.I = nnn;
        break;
      }

      case 0xb000: {
        // 0xBNNN: PC = V0 + NNN (동적 점프)
        this.pc = this.V[0] + nnn;
        break;
      }

      case 0xc000: {
        // 0xCXNN: VX = random & NN
        const random = Math.floor(Math.random() * 256);
        this.V[x] = random & nn;
        break;
      }

      case 0xd000: {
        // 0xDXYN: (VX, VY) 위치에 높이 N 스프라이트 그리기
        const vx = this.V[x];
        const vy = this.V[(opcode & 0x00f0) >> 4];
        const height = opcode & 0x000f;

        this.V[0xf] = 0;

        for (let row = 0; row < height; row++) {
          const spriteByte = this.memory[this.I + row];

          for (let col = 0; col < 8; col++) {
            const bit = (spriteByte >> (7 - col)) & 1;

            if (bit === 1) {
              const px = (vx + col) % 64;
              const py = (vy + row) % 32;

              if (this.display[py][px] === 1) {
                this.V[0xf] = 1;
              }

              this.display[py][px] ^= 1;
            }
          }
        }
        break;
      }

      case 0xf000: {
        // 0xFX__: 특수 연산
        const lastByte = opcode & 0x00ff;

        switch (lastByte) {
          case 0x07: {
            // 0xFX07: VX = delay timer
            this.V[x] = this.delayTimer;
            break;
          }

          case 0x0a: {
            // 0xFX0A: 키 입력 대기
            let keyPressed = false;

            // 모든 키 확인
            for (let i = 0; i < 16; i++) {
              if (this.keys[i] === 1) {
                this.V[x] = i;
                keyPressed = true;
                break;
              }
            }

            // 키가 안 눌렸으면 이 명령어 다시 실행
            if (!keyPressed) {
              this.pc -= 2;
            }
            break;
          }

          case 0x15: {
            // 0xFX15: delay timer = VX
            this.delayTimer = this.V[x];
            break;
          }

          case 0x18: {
            // 0xFX18: sound timer = VX
            this.soundTimer = this.V[x];
            break;
          }

          case 0x1e: {
            // 0xFX1E: I += VX, I 레지스터에 VX 값을 더합니다.
            this.I += this.V[x];
            break;
          }

          case 0x29: {
            // 0xFX29: I = VX의 폰트 주소
            this.I = this.V[x] * 5;
            break;
          }

          case 0x33: {
            // 0xFX33: BCD 변환
            const value = this.V[x];

            // 백의 자리
            this.memory[this.I] = Math.floor(value / 100);

            // 십의 자리
            this.memory[this.I + 1] = Math.floor(value / 10) % 10;

            // 일의 자리
            this.memory[this.I + 2] = value % 10;
            break;
          }

          case 0x55: {
            // 0xFX55: V0~VX를 memory[I]부터 저장
            for (let i = 0; i <= x; i++) {
              this.memory[this.I + i] = this.V[i];
            }
            break;
          }

          case 0x65: {
            // 0xFX65: memory[I]부터 V0~VX로 로드
            for (let i = 0; i <= x; i++) {
              this.V[i] = this.memory[this.I + i];
            }
            break;
          }
        }
        break;
      }

      case 0xe000: {
        // 0xEX__: 키보드
        const lastByte = opcode & 0x00ff;

        switch (lastByte) {
          case 0x9e: {
            // 0xEX9E: VX 키가 눌렸으면 스킵
            if (this.keys[this.V[x]] === 1) {
              this.pc += 2;
            }
            break;
          }

          case 0xa1: {
            // 0xEXA1: VX 키가 안 눌렸으면 스킵
            if (this.keys[this.V[x]] === 0) {
              this.pc += 2;
            }
            break;
          }
        }
        break;
      }
    }
  }

  updateTimers() {
    if (this.delayTimer > 0) {
      this.delayTimer--;
    }
    if (this.soundTimer > 0) {
      this.soundTimer--;
    }
  }
}
