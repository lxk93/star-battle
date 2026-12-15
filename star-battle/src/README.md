# 游戏源码

| 文件 | 用途 |
| --- | --- |
| game.js | 初始化场景、镜头和渲染循环 |
| campaign.js | 五大星域、难度、选关和浏览器记录 |
| mission.js | 波次、敌机行为、伤害和胜负结算 |
| threats.js | 首领预警、弹幕与区域攻击 |
| controls.js | 键鼠、触屏、暂停和强化选择 |
| hud.js | 准星、预警和状态界面 |
| models.js | 战机、敌机和通用模型工具 |
| bosses.js | 五个首领模型与动画 |
| battlefx.js | 爆炸碎片与离子尾迹 |
| fleet.js | 远景舰队与交火光效 |
| atmosphere.js | 星域动态光效 |
| canopy.js | 第一人称座舱与仪表 |
| sound.js | Web Audio 音效与配乐 |
| screen.css | 菜单和界面样式 |
| three.min.js | 本地 Three.js 库 |

脚本由根目录的 source.html 按顺序加载。修改后运行 python dev/build.py 更新发布文件。
