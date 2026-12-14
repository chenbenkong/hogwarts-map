<p align="center">
  <img src="public/crest.svg" alt="霍格沃茨地图徽记" width="96" />
</p>
<h1 align="center">霍格沃茨魔法学校 3D 校园地图</h1>
<p align="center"><a href="https://chenbenkong.github.io/hogwarts-map/">打开校园地图（本仓库 GitHub Pages 部署）</a> · <a href="https://hogwarts.yu3jia.top/">原项目站点</a></p>

从黑湖的船屋出发，沿崖壁石阶走到礼堂，或从天文塔俯瞰整个校园。这幅非官方互动地图以 Three.js、WebGL 2、TypeScript 和 Vite 构建，收录了城堡与周边的 25 个地点。

![从黑湖望向黄昏中的霍格沃茨城堡](previews/overview.png)

## 本地运行

使用 Node.js 22.12 或更新的兼容版本。

```sh
npm ci
npm run dev
```

打开[本地地图](http://127.0.0.1:5193/)。请使用支持 WebGL 2 的浏览器并启用硬件加速。

- `npm run build` 执行类型检查，生成可直接托管的 `dist/`。运行 `npm run preview` 可预览生产构建。
- 在 Vercel 导入仓库时，将生产分支设为 `main`。仓库中的 [`vercel.json`](vercel.json) 指定了安装命令、构建命令和输出目录。连接后，推送到 `main` 会自动发布，其他分支可预览。
- GitHub Pages：仓库内的 [`deploy-pages.yml`](.github/workflows/deploy-pages.yml) 在推送到 `main` 时用 Node.js 24 执行 `npm ci` 与 `npm run build`，并把 `dist/` 发布到 <https://chenbenkong.github.io/hogwarts-map/>。
- `npm run offline` 在项目根目录生成 `霍格沃茨地图.html`。双击即可离线浏览，贴图、字体和音效均随文件提供。

## 浏览地图

### 天气效果与性能

- 右下角工具栏的「大雾」(G) 与「暴雨」(R) 相互独立、可叠加；每次点击循环「关 → 弱 → 中 → 强」三档（按钮角标显示档位）。大雾在后期通道按深度与噪声散射并包裹中景，暴雨为分层斜向 GPU 雨幕，湖面会有雨滴涟漪，切换无需重新加载。
- 加载链路：四张贴图通过 `link rel=preload` 并行预取，Service Worker 对带哈希的静态资源使用缓存优先，重复访问更快；移动/低配设备自动对贴图降采样并降低各向异性。
- 本仓库为 [NemoArce2007/hogwarts-map](https://github.com/NemoArce2007/hogwarts-map) 的副本，新增天气开关与加载优化；原始版权归原作者所有。

- 左键拖动旋转，右键拖动平移，滚轮缩放。触屏单指旋转，双指平移或缩放。
- 点建筑、场地或地名查看地点介绍，使用卡片底部的前后地点继续浏览。
- 从地点索引浏览 25 个地点，也可以按 `/` 搜索中英文名称或别称。选中地点后，地址末尾会保留该点位，例如[天文塔](https://hogwarts.yu3jia.top/#astronomy)。
- `M` 切换正北俯视与三维全景，`N` 朝北，`H` 回到默认机位，`L` 切换地名标注，`F` 进入或退出全屏。方向键调整角度，`+` 和 `-` 缩放。
- 底部可以切换白昼、黄昏与星夜。右上角音量按钮开启本地合成的环境音，默认静音。系统启用减少动态效果时，定位操作直接切换到目标机位。

## 赞助商

<table>
  <tr>
    <td align="center" valign="middle" width="160">
      <a href="https://yu3jia.top/"><img src=".github/assets/sponsors/gpt.svg" alt="GPT" width="30" />&nbsp; <img src=".github/assets/sponsors/claude.svg" alt="Claude" width="30" />&nbsp; <img src=".github/assets/sponsors/gemini.png" alt="Gemini" width="30" /></a>
    </td>
    <td valign="middle">
      感谢<strong>御三家</strong>为本站提供域名解析和代码托管支持。御三家提供 GPT、Claude、Gemini、Grok 等海外 AI 会员代充服务。<a href="https://yu3jia.top/">访问御三家</a>
    </td>
  </tr>
</table>

## 参与贡献

欢迎补充建筑细节、地点资料和移动端体验反馈。指出布局差异时，请注明参考的电影版本、画面或模型照片。提交视觉改动时，请附上同一机位的前后截图。[提 Issue](https://github.com/NemoArce2007/hogwarts-map/issues/new) · [提交 PR](https://github.com/NemoArce2007/hogwarts-map/pulls)

如果你喜欢这张地图，欢迎[在 GitHub 上点个 Star](https://github.com/NemoArce2007/hogwarts-map)。

## 数据和比例

地图主要参考《哈利·波特与混血王子》时期的城堡微缩模型。建筑尺寸、部分教学空间的位置及外围地形为近似设计。当前版本展示校园外景，不包含室内楼层或可进入的房间。

- `src/geometry.ts` 合并几何体并保留拾取分组。`src/architecture.ts`、`src/castle.ts` 与 `src/outer.ts` 分别构建建筑构件、主堡与外围场地。单位按米估算，Y 向上，北为负 Z。
- `src/land.ts` 根据高度场生成岩岸、山岭、林带和湖岸碎石。`src/materials.ts` 生成尖拱窗、板岩瓦和钟面纹理。
- `src/render.ts` 使用 Three.js、湖面镜像、静态阴影、基于深度的接触阴影、薄雾及高光泛光。`src/navigation.ts` 处理相机、输入和拾取，`src/collision.ts` 根据屋面三角形生成高度表。
- `src/places.ts` 管理地点、别称与相机位置。`src/labels.ts` 控制屏幕投影和避让。`src/song.woff2` 是地图中文用字的 Noto Serif SC 子集，新增文字会回退到系统宋体。
- `src/audio.ts` 使用 Web Audio 合成环境声与短旋律。

![黑湖与星夜中的城堡](previews/night.png)

## 建筑与素材参考

- [华纳兄弟伦敦制片厂美术部门与城堡模型](https://www.wbstudiotour.co.uk/the-experience/explore-the-tour/art-department/)、[Hogwarts 4D 平面图与立面研究](https://hogwarts4d.home.blog/tag/plan-view/) 和 [天文塔研究](https://hogwarts4d.home.blog/2021/09/06/starting-the-astronomy-tower/) 用于建筑布局与比例对照。页面不分发参考图。
- [Atria / 潮汐码头](https://github.com/xx0666cc-eng/atria-tidal-pier/) 用于方案对照。地图的模型、镜头和网页交互单独实现。
- Poly Haven 的 [Castle Wall Slates](https://polyhaven.com/a/castle_wall_slates)、[Mossy Rock](https://polyhaven.com/a/mossy_rock)、[Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) 和 [Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky) 以 [CC0](https://polyhaven.com/license) 提供，已转码为 WebP。

## 许可

项目原创源代码采用 [MIT 许可](LICENSE)。Three.js、Lucide、Cinzel 和 Noto Serif SC 的许可文本见 [public/](public/)。第三方素材和赞助商品牌标志保留各自的许可与权利。霍格沃茨等相关名称归各自的权利人所有。