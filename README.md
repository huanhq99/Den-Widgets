# DenPlayer 模块

## Den Widget SDK 0.2.0（开发预览）

模块作者可使用 [Den Widget SDK](packages/den-widget-sdk/README.md)：宿主接口类型、一键模板、离线测试与检查命令，按统一协议编写新模块。源码在本仓库，克隆后即可使用，暂未发布 npm。工具不改变现有 App，不保证 Rex／ForwardWidget 专有 API 全部可用；平台边界见 SDK 文档。

0.2.0 对应新增公开模块接口的配套 App 运行层；App 更新尚未上传，旧版安装包不会自动获得新能力。

## DenPlayer 模块合集

[`den-modules.json`](den-modules.json) 将可选 Den JS、猫源订阅和第三方 ForwardWidget 模块收进一个目录。导入一个文件后，按需选择其中的模块／订阅，不会默认安装全部来源。它与原来的 `manifest.json` 官方模块目录分开，不恢复 App 中已移除的红果／黄果默认项。

在 Den 的模块管理中选择「通过链接添加」，粘贴我们的合集地址：

```text
https://raw.githubusercontent.com/huanhq99/Den-Widgets/main/den-modules.json
```

**需要包含混合合集适配的新版 Den；App 适配仍待发布，线上 Build 30 不包含该适配。** 合集清单公开与 App 新版发布是独立的步骤。文件采用 JSON 格式，保留兼容导入字段。

- 直接 JS：红果接口适配、黄果接口适配、小说、漫画。红果／黄果需要填写自己的服务地址，本目录不提供私有服务、Cookie 或密钥。
- 猫源订阅：牛二、潇洒、Y佬、L佬、SMDL。点击添加会调用原 CatVod 导入器，完成下载、校验和站点发现，再进入该订阅的站点列表。
- 宝宝巴士乐园：将原合集41项展开到总目录，保留原作者和脚本链接，用户逐项选择安装。本目录共50项（4个Den JS＋5个猫源订阅＋41个ForwardWidget JS）。
- 豆儿的下载链接需要账号信息，当前不在公开目录中附带账号口令；用户仍可自行导入其带授权的原始订阅。

本目录只记录原作者和原链接，没有复制第三方脚本或改变其许可。部分条目的上游清单标识与脚本实际运行时 `WidgetMetadata.id` 不同（如网盘类 `bus.*` / `catpaw.*`），本目录按脚本实际标识校正，并保留 `upstreamCatalogId` 用于追溯。第三方订阅由原作者更新；“格式兼容”不保证每个站点可用。牛二等四源此前完成站点发现；SMDL本地新版验证58入口和部分公开视频短时解码；宝宝巴士脚本已完成版本与ID核对，尚未逐站验证公网播放。Rex `REXENC` 加密脚本目前无法执行，未收录。

iPhone／iPad和Mac主App接入混合目录；iPad尚未单独运行验证。Apple TV没有CatVod运行时，也没有此混合目录的完整管理界面，本目录不宣称支持TV。普通ForwardWidget客户端也不一定能处理目录中的猫源／嵌套合集条目。

## 原官方模块导入链接

在支持模块合集的 Den 中打开 **设置 → 模块 → 右上角添加 → 通过链接添加**，粘贴：

```
https://raw.githubusercontent.com/huanhq99/Den-Widgets/main/manifest.json
```

也提供相同内容的 `.fwd` 清单：

```
https://raw.githubusercontent.com/huanhq99/Den-Widgets/main/den-widgets.fwd
```

新版 Den 默认展示此官方合集，不需要重复添加。进入合集，选择需要的模块安装；点击已安装的模块填写参数并检查连接。**合集、插件、内容来源是三个层次：导入清单不会安装所有插件，安装插件也不会把它放上首页。** 首页显示统一在 **设置 → 首页配置** 中选择。

GitHub 的 `blob` 文件页面不是原始文件；推荐复制上面的 Raw 链接。Den 也能转换本仓库的项目地址和 GitHub 文件链接。其他 ForwardWidget 客户端请使用 Raw / .fwd 链接。

## 1. 红果短剧

Den 的红果短剧功能接入的服务端项目是 **[N3urda/hongguoTV](https://github.com/N3urda/hongguoTV)**，通过其 **API v1** 获取推荐、搜索、剧集详情和播放地址。已有服务器可以继续使用；希望将接口直接部署到 Cloudflare 的用户，可按下面的独立教程操作。

**[红果 Cloudflare 部署教程 →](services/hongguo-worker/README.md)**：从下载源码、登录 CF、设置访问口令到导入 Den，附更新方法和常见报错。接口与 JS 都可部署到自己的 CF，无需 NAS 常驻。**目前是 0.1.1 测试版：已验证同一匿名会话两集完整传输，以及首集完整播放后自动接播第二集。** 更多剧集、长暂停和不同网络仍需验证，详见教程的测试范围。

项目分工与来源：

- **红果服务端：**[N3urda/hongguoTV](https://github.com/N3urda/hongguoTV)，提供红果内容接口与媒体代理，采用 [GPL-3.0 许可](https://github.com/N3urda/hongguoTV/blob/main/LICENSE)。服务端及其修改须遵循上游许可。
- **Den 模块适配器：**本仓库的 [`hongguo.js`](./hongguo.js)，用于连接上述自部署服务；本仓库的 MIT 许可仅适用于本仓库的适配器、清单、测试和文档，不改变上游服务端的许可。
- **Cloudflare 测试后端：**[`services/hongguo-worker`](services/hongguo-worker)，保留 API v1、更新底层请求；此目录整体为 GPL-3.0-only，来源及 Apache-2.0 等许可另有说明，不因放在此仓库而改成 MIT。
- **Den App：**负责原生界面、播放器、选集、收藏和续播。本仓库提供模块适配器，App 源码不在此仓库中。

1. 在合集中安装“红果短剧”。
2. 点击红果模块，填写完整的服务地址（包括协议、端口和必要的路径），例如 `http://NAS-IP:8787/`。
3. 如服务器设置了口令，在“服务口令”中填写；否则留空。
4. 点击“检查连接”。成功后，可在首页配置中添加红果模块或推荐分类。

支持推荐、搜索、分集、按需解析当前集。剧集 ID 保持字符串，避免大整数精度丢失。媒体代理地址必须与配置的服务同源，服务口令不会被发往外部 CDN。服务器本身需要能够正常请求上游；改用 HTTPS 不会修复上游返回的 502。

请求协议：`GET health`、`GET api/home?page=`、`GET api/search?q=&page=`、`GET api/series/{id}`、`GET api/episodes/{id}/play?fresh=1`。媒体链接只在开始播放该集时解析，不在详情页批量预解析。

## 2. 黄果接口适配

`huangguo.js` 是按用户提供脚本的接口结构重新实现的适配器，**没有转载原脚本、嵌入原脚本的代理密钥，也没有提供默认内容服务器**。

安装后填写你有权使用的 API 地址。若该接口返回加密封面，再填写你自己的封面解密代理与 Token；未配置代理时显示文字占位。提供热门、最新、排行榜、短剧、漫剧和搜索入口。分类无结果时保留空列表，不替换成其他分类。

兼容接口：`GET api/videos`、`GET api/search`、`GET api/ranks/hot`、`GET api/videos/{id}`、`GET api/videos/{id}/play?ep=`。打开 60 集详情不会发起 50 次播放解析；用户点第几集才请求哪集。封面代理 Token 不会附加到播放请求中。

实际服务可用性、封面代理和媒体播放取决于用户配置的服务。自动测试使用本地自建数据，没有访问或验证第三方内容站。

## 3. 小说书源与漫画图源

`novel.js` 和 `comic.js` 是 **Den 阅读扩展**，分别打开 App 内的小说书源、漫画图源管理和阅读器。它们不是视频列表脚本，需要支持 `denReadingKind` 的新版 Den；其他 ForwardWidget 客户端不一定支持。

1. 在官方合集中安装“小说书源”或“漫画图源”，再次点击进入模块配置。
2. 点击“导入与管理书源/图源”，粘贴具体 JSON 下载链接、来源 JSON，或选择本地 JSON 文件。
3. 支持阅读 3.x 与异次元来源。混合合集只预览和导入当前类型，导入前可以核对来源；网页首页地址本身不等于书源 JSON。
4. 返回模块点击“打开小说/漫画”，选择来源搜索，进入详情、章节与阅读。收藏、章节进度、小说书签、漫画页码与现有阅读入口共用本机资料。
5. 要显示在首页，在独立的“设置 → 首页配置”中手动添加该模块；首页展示收藏与最近阅读，点击继续打开对应阅读器。安装不会改变默认首页。

不附带第三方书源合集或内容站账号。Android 专用 API、动态 WebView、远程 jsLib、特殊解密等规则仍有兼容限制。禁用或移除阅读插件只影响模块入口和首页候选，不删除书源、收藏或阅读进度。

模块的 `WidgetMetadata` 声明 `denReadingKind: "novel"` 或 `"comic"`，`modules` 留空，由 Den 路由到内置阅读引擎；不把小说正文、漫画图片交给视频播放器。导入和更新规则需要用户在 App 中操作，不在安装插件时自动执行来源规则。

## 运行与更新

- 查看版本：进入合集列表，各模块右侧显示版本。
- 更新清单：点击合集中“刷新”。刷新不会重置模块参数或自动执行清单中的其他插件。
- 更新脚本：进入已安装模块，点击“更新模块”。配置和首页引用保持不变。
- 停用、移除：在模块设置中操作。收藏和首页位置保留，方便之后恢复。
- 分享来源：只分享清单链接。不要把自己的服务口令、Cookie、代理 Token 写入公开 JS 或提交到仓库。

## 给开发者

清单是 `manifest.json` / `den-widgets.fwd`，每项包含 `id`、`title`、`description`、`author`、`version`、`url`。增加插件时添加新的 JS 和清单条目，并同步提高版本。脚本必须导出 `WidgetMetadata` 及其声明的函数。

Den 支持 `Widget.http`、`Widget.storage`、常见 HTML/DOM 接口与可中断的 JS Worker。普通列表函数返回数组，`loadDetail` 返回详情/分集或播放地址。搜索及 `type: stream` 解析函数不会进入首页分类候选。此仓库没有宣称支持 ForwardWidget 的所有扩展或加密格式。

`loadDetail` 使用链接字符串；Den 另外传入兼容字符串转换的对象，其 `__parameters` 包含当前全局参数，因此从收藏打开详情时也能得到最新设置。其他客户端通过先运行列表函数保存的 `Widget.storage` 配置获取参数。`configCheckFunction` 是 Den 可选扩展，不影响列表/详情函数。

## 测试

不需要安装依赖，Node.js 22 或更新版本：

```
node checks.mjs
```

测试验证字符串 ID、分页、60 集详情零预解析、指定集按需解析、同源限制、参数、清单和空密钥默认值。`node checks.mjs --serve` 在本机 8798 端口启动用于 App 集成检查的合成数据接口；不是内容服务器。实际服务端播放兼容性需要另外验证。

## 许可

适配器、清单、根目录测试和原有文档使用 MIT 许可。`services/hongguo-worker` 独立后端目录按其 GPL-3.0-only 及保留的上游许可分发，详见该目录 LICENSE／NOTICE；根目录 MIT 不覆盖其 GPL 后端。Den 名称与图标用于标识此项目，不代表上游服务或 ForwardWidget 官方授权。
