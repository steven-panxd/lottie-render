# lottie-render

[在线体验：Lottie 转 MP4](https://lottie.xuedo.ng/) — 本地预览、服务器真实转换，直接下载 MP4。

**在 Node.js 后端或自托管 HTTP 服务中，将 Lottie 动画转换为 MP4 视频。**

[English](README.md) · [免安装体验](#免安装体验) · [快速开始](#快速开始) · [HTTP API](docs/http-api.md) · [性能实测](docs/benchmarks.md)

适用于已有 Lottie / bodymovin JSON、需要增加视频导出功能的应用。可以直接调用 Node.js 库，也可以部署一个渲染服务，供 Python、Go 等后端通过 HTTP 调用。

![仓库自带动画的渲染预览](assets/demo.gif)

上方为 GIF 预览；实际输出为 MP4。[示例输入](assets/demo-animation.json)包含 90 帧，默认输出 400 × 400、30 fps、时长 3 秒的视频。

## 免安装体验

打开 **[lottie.xuedo.ng](https://lottie.xuedo.ng/)**，选择 Lottie JSON 文件或点击 **Try a sample**，预览后点击 **Convert to MP4**，完成后通过 **Download MP4** 下载。预览在浏览器本地进行，点击转换才会上传文件。输出为白色背景、不含音频的 H.264 MP4。

共享 demo 接受素材已内嵌的自包含 JSON：**单文件不超过 2 MiB、动画不超过 10 秒、输出最高 512 px / 30 FPS**。降低帧率时保持原时长，不加载外部素材网址。同时只处理一个转换任务，每 IP 每分钟最多接受 5 次尝试；繁忙或触发限流时请稍后重试。传输结束或任务失败后清理临时文件。

自动化和业务集成请自行部署，不要依赖共享 demo 接口。参见 [demo 配置](docs/demo.md) 和 [在现有 VPS 上部署](docs/vps.md)；后者也包含正式站浏览器 E2E 测试的运行方式。

## 适合什么场景

- 为生成 Lottie 动画的应用增加“导出视频”功能。
- 通过 HTTP 上传动画 JSON，获取 MP4 文件。
- 在脚本或已有任务队列中，顺序转换一批动画。

渲染器使用 lottie-web 和 Chromium，逐帧定位、截图，再交给 FFmpeg 编码；截图耗时不会决定视频的播放速度。播放器随包提供，渲染浏览器会阻止 HTTP(S) 素材请求。

**使用前确认：** 当前输出为不带音频、不带透明通道的 MP4；需要 Node.js 20+、Chromium 和 FFmpeg。服务不内置任务队列。

## 快速开始

### 1. 安装依赖

先安装 Node.js 20+ 和 FFmpeg，再安装 npm 包：

```bash
# macOS（Homebrew）
brew install ffmpeg

# Ubuntu / Debian 使用下面的命令替代上面的命令
# sudo apt-get update && sudo apt-get install -y ffmpeg

npm install lottie-render
ffmpeg -version
```

首次安装会下载 Chromium，需要额外时间和数百 MB 空间。Linux 如缺少浏览器系统依赖，可执行 `npx playwright install --with-deps chromium`。也可以使用 [Docker 部署](DOCKER.md)。

### 2. 准备输入和脚本

使用自己的自包含 Lottie JSON，或下载仓库里的示例：

```bash
curl -fL https://raw.githubusercontent.com/steven-panxd/lottie-render/main/assets/demo-animation.json -o animation.json
```

将下面的代码保存为 **`render.mjs`**；使用 `.mjs` 扩展名即可运行 `import` 和顶层 `await`：

```js
import { renderLottie } from 'lottie-render';

const result = await renderLottie('animation.json', {
  outputPath: 'output.mp4',
  backgroundColor: '#ffffff',
});

if (!result.success) throw new Error(result.error);
console.log(`Saved ${result.videoPath}`);
```

### 3. 生成视频

```bash
node render.mjs
```

成功后打开 `output.mp4`。示例默认生成 3 秒、400 × 400、30 fps 的视频。输出路径已有文件时会覆盖。

## 直接运行仓库演示

安装好 Node.js 20+ 和 FFmpeg 后执行：

```bash
git clone https://github.com/steven-panxd/lottie-render.git
cd lottie-render
npm ci
npm run demo
```

命令会构建库、渲染自带动画，将结果写入 `videos/demo.mp4`，并打印耗时。重复执行会覆盖该视频。

也可以指定自己的输入和输出：

```bash
npm run demo -- samples/animation.json videos/animation.mp4
```

代码现在提供 CLI 和真实在线演示页面。在仓库里运行：

```bash
npm run build
node dist/cli.js doctor
node dist/cli.js render assets/demo-animation.json -o output.mp4 --fps 15
npm run serve:demo
```

打开 http://localhost:3000，即可上传 JSON、在服务端真实渲染、预览并下载 MP4。Docker 一条命令：

```bash
docker compose -f compose.demo.yml up --build -d
```

Demo 默认限制并发 1、上传 2 MiB、源时长 10 秒、最大 512 像素、30 fps、300 个输出帧、60 秒渲染超时；无需数据库和 Redis。[完整部署说明](docs/demo.md)。

包含这些改动的新 npm 版本发布后，可以使用 `npx lottie-render doctor`、`npx lottie-render render animation.json -o output.mp4` 和 `npx lottie-render serve --preset demo`。发布前请使用上面的仓库命令。

只使用库时，可通过 `npm install lottie-render --omit=optional` 跳过 HTTP 服务依赖；普通安装包含这些依赖，方便直接运行服务。

## 作为 HTTP 服务运行

在仓库目录内执行：

```bash
cp .env.example .env
# 编辑 .env，将 API_KEY 替换为随机生成的强密钥。
docker compose up -d --build
curl --fail http://localhost:3000/api/health
```

将下面的 `your-api-key` 替换为 `.env` 中相同的密钥：

```bash
curl --fail-with-body http://localhost:3000/api/render \
  -H "X-API-Key: your-api-key" \
  -F "file=@assets/demo-animation.json" \
  -F "backgroundColor=#ffffff" \
  -o output.mp4
```

成功响应直接返回 MP4；错误响应为 JSON。`--fail-with-body` 会让 HTTP 错误产生非零退出码，因此请确认命令成功后再打开输出文件。请求会等待渲染完成；超过并发上限时返回 `503`。

[部署与排错](DOCKER.md) · [完整 HTTP API](docs/http-api.md) · [库 API 参数](docs/api.md)（详细参考文档为英文）

## 性能与边界

[性能实测](docs/benchmarks.md)包含机器配置、原始结果和复现方法。仓库内执行 `npm run benchmark` 可测量自己的机器，需要 `ffprobe`（通常随 FFmpeg 安装）。简单样例的结果不代表复杂动画的性能。

- **没有透明视频和音频输出。** `backgroundColor: 'transparent'` 不会保留透明通道，建议明确指定背景色。
- **库默认保留旧的 fps 行为。** 设置 `frameRateMode: 'resample'` 会保持源时长并重新采样，时长向上取整到完整输出帧。CLI 和 Demo 默认使用此模式。
- **宽高使用偶数像素。** 当前 H.264 编码使用 `yuv420p`。
- **远程图片、字体不会自动下载。** 请内嵌素材，并检查实际导出效果；文字效果取决于播放器可用的字形或字体。
- **截图逐帧写入临时磁盘，关闭 Chromium 后再编码。** 默认上限为 6,000 个输出帧、单边 4,096 像素，整个任务超时 120 秒；支持取消和进度回调。复杂动画及文件缓存仍会占用内存。
- **服务并发限制仅在单进程内生效。** 批量任务、跨实例调度需要自行接入队列。

普通生产 API 模式必须配置 API key；显式开启 `RENDER_PRESET=demo` 才允许匿名访问并启用 Demo 限制。浏览器只允许播放器自带的本地文件和内嵌素材；这些措施不等于完整隔离，详见[安全说明](README.md#security)。

## 开发与反馈

```bash
npm run typecheck
npm run build
npm test
```

测试包含真实浏览器、FFmpeg、HTTP API 和 npm 打包安装流程。

如果遇到渲染问题，欢迎[提交 issue](https://github.com/steven-panxd/lottie-render/issues/new)，附上可公开的 JSON、预期效果、实际结果及运行环境。提出新功能时，也请描述你希望完成的导出流程。

如果它帮你解决了问题，欢迎点一个 Star，方便以后找到，也让我知道项目对你有用。

## 许可证

[MIT](LICENSE)

## 用 GitHub Actions 自动生成 MP4

提交 Lottie JSON 后自动转换为 MP4，无需服务器或 API key。[完整示例与复制步骤](examples/github-actions/README.md)包含示例动画、锁定的 npm 依赖、视频验证和保留 7 天的下载产物。

Fork 后启用 Actions，在 **Render Lottie to MP4 → Run workflow** 手动运行；或将 JSON 提交到 `examples/github-actions/animations/` 触发自动转换。运行成功后，在 **Artifacts** 下载 `lottie-mp4`（需要登录 GitHub）。已有仓库只需复制示例目录和 `.github/workflows/render-lottie.yml`，默认分支不是 `main` 时修改分支配置。
