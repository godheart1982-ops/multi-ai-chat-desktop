import { deflateRawSync } from 'node:zlib';
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const DEFAULT_INPUT = path.join('src-tauri', 'target', 'release');
const DEFAULT_OUT_DIR = path.join('dist', 'portable');
const README_PORTABLE = `Multi-AI Chat Desktop 便携版使用说明
========================================

欢迎使用 Multi-AI Chat Desktop！
本程序为免安装便携版，无需 API Key，直接复用你在网页端已登录的 AI 账号，支持多家 AI 并行问答与多角色协作工作流。

支持 9 家 AI（可在设置中自由启用 1～9 家）：
ChatGPT、Claude、Gemini、Grok、Meta AI、Kimi、DeepSeek、豆包、千问


一、快速开始
----------------------------------------
1. 将本压缩包完整解压到任意文件夹（不要直接在压缩包内双击运行）。
2. 双击运行 multi-ai-chat-desktop.exe。
   - 若 Windows 弹出 SmartScreen 未知发布者提示，点击「更多信息 -> 仍要运行」。
   - 需要系统已安装 Microsoft Edge WebView2（Windows 10/11 通常已自带；若缺失可前往 https://developer.microsoft.com/microsoft-edge/webview2/ 下载）。
3. 点击右上角「设置 -> 启用的 AI」，自由勾选 1～9 家你想用的 AI。
4. 在左侧「AI 连接」区域依次点击各家卡片，在内置网页中登录对应账号。
5. 状态变为绿色「就绪」后，即可开始提问。


二、便携版与升级说明
----------------------------------------
- 请保留与 .exe 同级的 PORTABLE 标记文件（用于隐藏便携版不支持的应用内安装器更新按钮）。
- 你的登录状态（Cookie）、设置与本地对话记录保存在本机 Windows 用户数据目录中。
- 后续升级时，直接下载新版便携包解压覆盖旧文件夹即可，所有 AI 的登录状态与设置都会自动保留。
- 本分支最新版下载：
  https://github.com/godheart1982-ops/multi-ai-chat-desktop/releases
- 上游项目发布页参考：
  https://github.com/TED-H-com/multi-ai-chat-desktop/releases/latest


三、6 种工作流模式速查
----------------------------------------
可在「设置 -> 工作流角色」中自由调整席位数与每席对应的 AI：

1. 自由模式（1～9 家并行）
   选中的 AI 同时独立作答，适合快速比对答案与日常提问。

2. 多方咨询（2～4 位并行初答 -> 可选审查 -> 最终总结）
   多位 AI 同时先答 -> 可选审查员核对差异与纠错 -> 总结席提炼共识并给出最终完整答案。

3. 四方辩论（4～6 席：正方 -> 反方 -> 可选正/反方二辩 -> 裁判 -> 总结）
   正反方对抗立论与反驳 -> 裁判中立梳理逻辑强弱与真假分歧 -> 总结席给出最终裁决。

4. 编程模式（4～6 席，8～10 步研发闭环）
   架构规划 -> 规格审查 -> 初版编码 v1 -> 代码审查 -> (可选)安全/性能复审 -> 测试分析 -> (可选)边界/异常测试 -> 修订编码 v2 -> 需求验收 -> 最终交付。

5. 圆桌辩论（2～6 席 x 2～5 轮 + 可选最终总结席）
   按「辩证螺旋」多轮深度交锋，日常推荐 3 轮 + 最终总结（重磅复杂议题可用 5 轮）：
   - 2 轮：开场立论 -> 真理浮现
   - 3 轮：开场立论 -> 交叉质疑 -> 真理浮现
   - 4 轮：开场立论 -> 交叉质疑 -> 攻防深化 -> 真理浮现
   - 5 轮：开场立论 -> 交叉质疑 -> 攻防深化 -> 核心收敛 -> 真理浮现
   - 最终总结席（可选，推荐选未参与前几轮辩论的场外 AI）：输出共识、分歧权衡、落地方案与风险提示。

6. 头脑风暴（独立 2～6 席 x 12 轮，分 5 阶段）
   - 第 1～2 轮：界定问题、人群与痛点
   - 第 3～6 轮：数量冲刺、疯狂设想、跨界类比、反转假设
   - 第 7～8 轮：杂交组合与原型具象化
   - 第 9～10 轮：归类采收与平衡组合筛选
   - 第 11～12 轮：可测试概念书与决策级最终方案


四、实用提示与隐私
----------------------------------------
- 新建对话会自动保持当前所选模式（不再跳回自由分发）。
- 长文本讨论或总结在 ChatGPT / Kimi 等平台会自动以原生文档附件方式发送，完整保留上下文。
- 支持 Mermaid 流程图与 SVG 图表渲染，并可随 Markdown 一键导出。
- 若遇到人机验证（如 Cloudflare）或登录过期，点击左侧对应 AI 卡片在内置网页内手动完成验证即可。
- 纯本地运行，提问仅直接发送给对应 AI 官网，不经过任何第三方中转服务器。
`;

function parseArgs(argv) {
  const options = {
    input: process.env.MAC_PORTABLE_INPUT ?? process.env.PORTABLE_INPUT ?? DEFAULT_INPUT,
    out: process.env.MAC_PORTABLE_OUT ?? process.env.PORTABLE_OUT ?? DEFAULT_OUT_DIR,
    name: process.env.MAC_PORTABLE_NAME ?? process.env.PORTABLE_NAME,
    exe: process.env.MAC_PORTABLE_EXE ?? process.env.PORTABLE_EXE,
    prefix: process.env.MAC_PORTABLE_PREFIX ?? process.env.PORTABLE_PREFIX,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const nextValue = () => {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value`);
      index += 1;
      return value;
    };

    if (arg === '--input') options.input = nextValue();
    else if (arg === '--out') options.out = nextValue();
    else if (arg === '--name') options.name = nextValue();
    else if (arg === '--exe') options.exe = nextValue();
    else if (arg === '--prefix') options.prefix = nextValue();
    else if (arg === '--no-prefix') options.prefix = '';
    else if (arg === '--') continue; // pnpm forwards the run separator; ignore it
    else if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function printHelp() {
  console.log(`Usage: pnpm pack:portable -- [options]

Options:
  --input <dir>    Built app directory. Default: ${DEFAULT_INPUT}
  --out <path>     Output .zip path or output directory. Default: ${DEFAULT_OUT_DIR}
  --name <file>    Zip filename when --out is a directory.
  --exe <file>     App executable filename when multiple .exe files are present.
  --prefix <dir>   Top-level folder inside the zip. Default: inferred product/version.
  --no-prefix      Put files at the zip root.

Equivalent env vars are MAC_PORTABLE_INPUT, MAC_PORTABLE_OUT, MAC_PORTABLE_NAME,
MAC_PORTABLE_EXE, and MAC_PORTABLE_PREFIX.`);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function inferMetadata() {
  const packageJson = readJson('package.json');
  const tauriConfig = readJson(path.join('src-tauri', 'tauri.conf.json'));
  const productName = typeof tauriConfig.productName === 'string' ? tauriConfig.productName : packageJson.name;
  const rawVersion = process.env.VERSION ?? process.env.GITHUB_REF_NAME ?? packageJson.version ?? tauriConfig.version;
  const version = typeof rawVersion === 'string' ? rawVersion.replace(/^v/i, '') : '';
  const slug = slugify(productName || 'multi-ai-chat-desktop');
  return { productName: productName || 'Multi-AI Chat Desktop', slug, version };
}

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveZipPath(out, name, metadata) {
  if (out.toLowerCase().endsWith('.zip')) return path.resolve(out);

  const versionSuffix = metadata.version ? `-${metadata.version}` : '';
  const fileName = name ?? `${metadata.slug}${versionSuffix}-windows-portable.zip`;
  return path.resolve(out, fileName);
}

function findExe(inputDir, requestedExe) {
  if (requestedExe) {
    const exePath = path.resolve(inputDir, requestedExe);
    if (!fs.existsSync(exePath)) throw new Error(`Requested executable not found: ${exePath}`);
    return path.basename(exePath);
  }

  const exeFiles = fs
    .readdirSync(inputDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.exe'))
    .map((entry) => entry.name)
    .filter((name) => !name.toLowerCase().includes('setup'));

  if (exeFiles.length === 0) throw new Error(`No app .exe found in ${inputDir}`);
  if (exeFiles.length > 1) {
    throw new Error(`Multiple .exe files found in ${inputDir}; pass --exe. Found: ${exeFiles.join(', ')}`);
  }
  return exeFiles[0];
}

function shouldSkipRootEntry(name) {
  const lower = name.toLowerCase();
  return (
    lower.startsWith('.') || // cargo internals at the target root: .fingerprint, .cargo-lock, .cargo-*-lock
    lower === 'bundle' ||
    lower === 'nsis' ||
    lower === 'build' ||
    lower === 'deps' ||
    lower === 'examples' ||
    lower === 'incremental' ||
    lower.endsWith('.d') ||
    lower.endsWith('.rlib') ||
    lower.endsWith('.rmeta') ||
    lower.endsWith('.pdb') ||
    lower.endsWith('.exp') ||
    lower.endsWith('.lib')
  );
}

function collectFiles(inputDir, exeName) {
  const files = [];

  function walk(currentDir, relativeDir = '') {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const relativePath = path.join(relativeDir, entry.name);
      const absolutePath = path.join(currentDir, entry.name);
      if (!relativeDir && entry.name !== exeName && shouldSkipRootEntry(entry.name)) continue;

      if (entry.isDirectory()) {
        walk(absolutePath, relativePath);
      } else if (entry.isFile()) {
        files.push({
          source: absolutePath,
          archivePath: toZipPath(relativePath),
          mtime: fs.statSync(absolutePath).mtime,
        });
      }
    }
  }

  walk(inputDir);

  if (!files.some((file) => file.archivePath === exeName)) {
    throw new Error(`Executable ${exeName} was not collected from ${inputDir}`);
  }

  return files.sort((a, b) => a.archivePath.localeCompare(b.archivePath));
}

function toZipPath(value) {
  return value.split(path.sep).join('/');
}

function withPrefix(prefix, archivePath) {
  const cleanPrefix = (prefix ?? '').replace(/^\/+|\/+$/g, '');
  return cleanPrefix ? `${cleanPrefix}/${archivePath}` : archivePath;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { dosTime, dosDate };
}

function writeUInt16(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value);
  return buffer;
}

function writeUInt32(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value);
  return buffer;
}

function createZip(entries, zipPath) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const data = entry.data ?? fs.readFileSync(entry.source);
    const compressed = deflateRawSync(data, { level: 9 });
    const name = Buffer.from(entry.archivePath, 'utf8');
    const { dosTime, dosDate } = dosDateTime(entry.mtime ?? new Date());
    const checksum = crc32(data);

    if (data.length > 0xffffffff || compressed.length > 0xffffffff || offset > 0xffffffff) {
      throw new Error('Portable zip exceeds classic ZIP limits; Zip64 is not supported by this script.');
    }

    const localHeader = Buffer.concat([
      writeUInt32(0x04034b50),
      writeUInt16(20),
      writeUInt16(0),
      writeUInt16(8),
      writeUInt16(dosTime),
      writeUInt16(dosDate),
      writeUInt32(checksum),
      writeUInt32(compressed.length),
      writeUInt32(data.length),
      writeUInt16(name.length),
      writeUInt16(0),
      name,
    ]);

    localParts.push(localHeader, compressed);

    const centralHeader = Buffer.concat([
      writeUInt32(0x02014b50),
      writeUInt16(20),
      writeUInt16(20),
      writeUInt16(0),
      writeUInt16(8),
      writeUInt16(dosTime),
      writeUInt16(dosDate),
      writeUInt32(checksum),
      writeUInt32(compressed.length),
      writeUInt32(data.length),
      writeUInt16(name.length),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt16(0),
      writeUInt32(0),
      writeUInt32(offset),
      name,
    ]);
    centralParts.push(centralHeader);
    offset += localHeader.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const end = Buffer.concat([
    writeUInt32(0x06054b50),
    writeUInt16(0),
    writeUInt16(0),
    writeUInt16(entries.length),
    writeUInt16(entries.length),
    writeUInt32(centralDir.length),
    writeUInt32(offset),
    writeUInt16(0),
  ]);

  fs.mkdirSync(path.dirname(zipPath), { recursive: true });
  fs.writeFileSync(zipPath, Buffer.concat([...localParts, centralDir, end]));
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const inputDir = path.resolve(options.input);
  if (!fs.existsSync(inputDir) || !fs.statSync(inputDir).isDirectory()) {
    throw new Error(`Input directory does not exist: ${inputDir}`);
  }

  const metadata = inferMetadata();
  const exeName = findExe(inputDir, options.exe);
  const prefix =
    options.prefix === undefined
      ? `${metadata.slug}${metadata.version ? `-${metadata.version}` : ''}-windows-portable`
      : options.prefix;
  const zipPath = resolveZipPath(options.out, options.name, metadata);
  const now = new Date();
  const files = collectFiles(inputDir, exeName).map((file) => ({
    ...file,
    archivePath: withPrefix(prefix, file.archivePath),
  }));

  const entries = [
    ...files,
    { archivePath: withPrefix(prefix, 'PORTABLE'), data: Buffer.alloc(0), mtime: now },
    { archivePath: withPrefix(prefix, 'README-portable.txt'), data: Buffer.from(README_PORTABLE, 'utf8'), mtime: now },
  ];

  createZip(entries, zipPath);
  console.log(`Created ${zipPath}`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
