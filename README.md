<p align="center">
  <img src="docs/header.svg" width="100%" alt="逐浪 Zhulang · 海洋动物旅行地图" />
</p>

<p align="center"><strong>游到离起点近三千公里的地方，海豹会沿原路回来吗？</strong><br />在海底地形图上回放 9 条真实历史轨迹，跟着南象海豹、竖琴海豹和小蓝企鹅出海。</p>

<p align="center">
  <a href="https://github.com/1379475267-svg/zhulang/releases/latest/download/zhulang.html"><strong>↓ 下载离线版 · 12.3 MB</strong></a>　 · 　<a href="GUIDE.md">使用指南</a>　 · 　<a href="来源.md">数据与署名</a>　 · 　<a href="https://github.com/1379475267-svg/zhulang/releases">版本记录</a>
</p>

![逐浪实际运行界面，南象海豹从凯尔盖朗群岛附近向南出发](预览/南象海豹.png)

## 跟一只南象海豹出海

下载 `zhulang.html`，用 Chrome 或 Edge 打开。轨迹、地形和回放工具都在文件里，断网也能用。

1. 先看编号 **ct160-302-20** 的南象海豹。按 <kbd>Home</kbd> 或把时间轴拖到最左边，按空格播放。
2. 点 **跳到最远点**。这次记录里，离起点最远的回放点约为 **2,942 公里**。金线是已回放的路线，浅线是后续部分。
3. 点右侧图层，打开 **原始定位点**。放大看看卫星定位有多分散，再点左上角的距离卡核对实际定位时间。

| 选择一段旅程 | 比较两只动物的去程与回程 |
| --- | --- |
| ![九条历史轨迹的真实地图缩略图和设备编号](预览/旅行档案.png) | ![竖琴海豹与南象海豹的两条位移曲线](预览/旅程对比.png) |
| 每张缩略图独立缩放，白圈是起点，金点是离起点最远的位置。 | 以各自记录的时间进度对齐。可以比较曲线形状，也可以切到统一公里刻度。 |

## 企鹅何时可能在捕食？

<table>
<tr>
<td width="72%" valign="top">
<strong>小蓝企鹅 · L013m01</strong><br />
下方每根橙柱汇总 5 分钟内的捕食推断记录。点「下个捕食时段」，再切回「距起点」，看看同一时段的位移。<br /><br />
<img alt="小蓝企鹅的 GPS 轨迹及捕食推断时间轴" src="预览/企鹅的捕食时段.png" width="100%" />
<br /><br />
<strong>应用导出的 PNG</strong><br />
把竖琴海豹的旅程保存成图片，保留当前视野、实际定位时间和数据出处。<br /><br />
<img alt="逐浪实际导出的西北大西洋竖琴海豹旅行图" src="预览/导出示例.png" width="100%" />
</td>
<td width="28%" valign="top">
<strong>窄屏模式</strong><br />
双指缩放地图，拖动时间轴。<br /><br />
<img alt="逐浪在 390 像素宽浏览器中的小蓝企鹅回放页" src="预览/窄屏.png" width="100%" />
</td>
</tr>
</table>

### 用自己的轨迹试一试

可导入带时间的单段 **GPX**，或粘贴 **CSV / TSV**。每份文件上限 2 MB、12,000 个定位点。导入数据留在本机，刷新后清除。可另存轨迹 CSV 或导出图片。

<details>
<summary>复制一个跨日期变更线的示例</summary>

以下为构造的格式示例。把这三行粘进「导入轨迹」，两点相距约 222.39 公里。

```csv
time,lon,lat
2025-02-13T23:00:00Z,179,0
2025-02-14T00:00:00Z,-179,0
```

</details>

## 地图上的点从哪里来

| 数据 | 展示方式 |
| --- | --- |
| [Jonsen 等的 aniMotum 研究数据](https://zenodo.org/records/7478650) | 从 32,933 条卫星与 GPS 原始定位中保留 5,152 个回放点。题图取自南象海豹 `ct160-307-20` 的回放点。 |
| 企鹅加速度记录 | 5,797 条捕食推断中有 5,786 条落在定位时间范围内。橙柱只表示推断的时间分布，不能当成吃到的猎物数。 |
| [NOAA ETOPO1](https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.html) 与 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) | 展示海底与陆地地形。高程无法反映动物潜水深度。 |

长间断处不连线。显示的距离按首个回放点与当前点之间的球面夹角计算，不代表累计游程。资料用于观察历史记录，不能用于导航或寻找动物。

可查阅[逐条结果与选点规则](GUIDE.md)、[原始字段](原始数据/animREADME.txt)、[素材署名](来源.md)及[第三方许可](vendor/LICENSES.txt)。地图使用 [D3 Geo](https://github.com/d3/d3-geo) 和 [TopoJSON](https://github.com/topojson/topojson-client)。

<details>
<summary><strong>从源码构建与运行测试</strong></summary>

已打包的 HTML 可以直接运行。修改 `src/` 后，在仓库根目录用 Python 3.10 或更高版本重建。构建只用标准库和仓库中的本地资源。

```powershell
python -I -B -X utf8 .\构建.py
```

以下为可选测试。需要 Node.js 和 Chrome，安装测试依赖时需要网络。

```powershell
npm install --no-save --no-package-lock playwright-core@1.62.1
node .\tests\offline.cjs
node .\tests\touch.cjs
```

测试时浏览器处于离线模式。覆盖 9 条历史轨迹、定位间断、跨日期变更线、坐标投影、导入导出和模拟触屏手势。要改用 Edge，先在 PowerShell 执行 `$env:CHANNEL="msedge"`。

</details>

---

<p align="center"><a href="https://github.com/1379475267-svg/jingting">去「鲸听」听听鲸和海豹的声音　→</a></p>
