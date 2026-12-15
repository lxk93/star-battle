# 第三方组件与素材

## Three.js

本项目使用 Three.js r160，采用 MIT 许可。原始许可全文随库保留在 [src/THREE-LICENSE.txt](src/THREE-LICENSE.txt)。根目录的单文件游戏也保留了该许可声明。

项目地址为 https://github.com/mrdoob/three.js 。

## 行星贴图

下列输入图像来自 Three.js 示例的 planets 目录，用于程序合成行星、月球、云层与夜面灯光。

- https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg
- https://threejs.org/examples/textures/planets/earth_clouds_1024.png
- https://threejs.org/examples/textures/planets/earth_lights_2048.png
- https://threejs.org/examples/textures/planets/moon_1024.jpg

本仓库记录素材来源。素材的权利和许可仍归各自原作者，Three.js 代码的 MIT 许可不自动覆盖所有示例素材。

## 开发依赖

Puppeteer、NumPy、Pillow 与 OpenCV 仅用于开发测试和素材生成，按各自发布的许可使用。玩家运行打包后的游戏无需安装这些工具。
