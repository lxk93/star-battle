# 开发工具

在仓库根目录执行 python dev/build.py，即可从 source.html、src 和 assets 重新生成单文件游戏和分享 ZIP。打包仅需 Python 标准库。

安装 Node.js 后运行 npm install，再运行 npm test，可检查五关通关、无限模式、记录保存和触屏操作。npm run test:balance 用于模拟不同难度和操作策略，npm run test:tour 用于截图检查。截图输出到本目录，并通过 .gitignore 排除。

测试默认使用 Puppeteer 安装的 Chrome。已有浏览器时可通过 BROWSER_EXECUTABLE 指定可执行文件，PUPPETEER_MODULE 可选地指定兼容的 Puppeteer 模块。

重新生成背景和纹理需要 requirements-art.txt 中的 Python 依赖。按 space.py、finish.py、sectors.py 的顺序执行后，再运行 build.py。

earth.jpg、clouds.png、lights.png 和 moon.jpg 是合成图像的输入素材，来源见根目录 THIRD_PARTY_NOTICES.md。素材生成会更新 assets 中的图像数据，无需在每次打包时运行。
