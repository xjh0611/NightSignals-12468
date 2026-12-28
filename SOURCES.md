# 文件来源与许可范围

本题依据这套实际开发的复节奏教学网页和短片整理。两轮委托文字是对教学情境的重写。未引用真实客户对话或学校、学员资料。设计、编程和说明使用 AI 辅助，所有交付内容均围绕本题制作。未使用库存插画、音乐录音、现成曲目、第三方采样、外部模型文件或其他订单的成品。

|文件|来源和用途|
|---|---|
|BRIEF.md、README.md、RUBRIC.md、AUDIO.md、SOURCES.md|本题撰写的任务、演示方法、验收表、声音说明与本清单|
|inputs/plan.svg|本题绘制的矢量构图、图层和节奏位置标注。只用 SVG 图元及系统字体|
|score.cjs|本题编写的音高、力度、音色参数和事件生成器|
|inputs/events.json、score.js|由 score.cjs 生成，前者是输入数据，后者为可在本地直接加载的同内容脚本|
|index.html、player.js、scene.js|本题编写的页面、内联图标与样式、交互、音频时钟和 Canvas 场景|
|synth.js、audio.cjs|本题编写的两组五分音合成器和立体声 PCM 编码逻辑|
|render.cjs、render.sh|本题编写的逐帧绘制与音视频封装流程|
|Beacons.mp4|以上程序生成的无控件画面和原创合成音，经 FFmpeg 编码|
|frames/0.png、frames/12.png、frames/16.png、frames/47.png、frames/48.png、frames/383.png|渲染时从相应帧的画布直接输出，无外部图片|
|test.cjs、audio-test.cjs、browser-test.html、verify.py|本题编写的调度、合成、浏览器及成片检测程序|
|check.sh、reproduce.sh、CHECKS.txt|本题的检查和复现脚本，以及当次命令输出与浏览器核验记录|

## 工具与许可证

浏览器版使用原生 Canvas 2D、Web Audio 和系统字体。项目不打包字体、第三方运行库或可执行工具。以下为制作、重渲染或验收时使用的独立工具，其许可仍由各自权利人提供。

- [@napi-rs/canvas 0.1.100](https://www.npmjs.com/package/@napi-rs/canvas/v/0.1.100) 使用 [MIT 许可](https://github.com/Brooooooklyn/canvas/blob/main/LICENSE)。Skia 的许可见 [上游说明](https://skia.googlesource.com/skia/+/main/LICENSE)。
- [Node.js](https://github.com/nodejs/node) 的主体采用 MIT，附属组件见 [许可清单](https://github.com/nodejs/node/blob/main/LICENSE)。
- [Python](https://www.python.org/) 使用 [PSF 及相关许可](https://docs.python.org/3/license.html)。
- [FFmpeg](https://ffmpeg.org/) 的许可见 [官方说明](https://ffmpeg.org/legal.html)。本次使用启用 [x264](https://www.videolan.org/developers/x264.html) 的 GPL 构建。
- [GNU Bash](https://www.gnu.org/software/bash/) 及 [GNU diffutils](https://www.gnu.org/software/diffutils/) 等命令行工具的许可证见 [GNU GPL](https://www.gnu.org/licenses/gpl-3.0.html)。

## 本题交付权限

在订单款项支付后，按该订单约定向买方转让本题新制且交付方有权转让的交付物权利，允许买方对上述交付内容进行 AI 模型训练、评测、改写、加工及相应使用。该范围涵盖本题的需求文档、图形、数据、代码、合成声音、成片、关键帧和验收资料。既有作品、私人资料与第三方工具不在转让范围内。
