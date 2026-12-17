<p align="center">
  <img src="https://raw.githubusercontent.com/Cassette-Editor/oh-my-cassette/main/assets/banner.jpg" width="80%" alt="Oh My Cassette" />
</p>

<h1 align="center">Oh My Cassette</h1>

<p align="center">
  在 Claude Code、Codex、OpenCode、Hermes 里，和 <a href="https://trycassette.online">Cassette</a> 的剪辑 agent 对话来剪视频。<br />
  <sub>Cassette 桌面版的插件：剪辑工具由你电脑上的 Cassette 应用提供，这个插件把它们连同一份 skill 加到你的 agent 里。</sub>
</p>

<p align="center">
  <a href="https://github.com/Cassette-Editor/oh-my-cassette/blob/main/LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-blue" /></a>
  <a href="https://discord.gg/qd9NY4k8d7"><img alt="Discord" src="https://img.shields.io/discord/1514649803626250452?logo=discord&logoColor=white&label=Discord&color=5865F2" /></a>
  <a href="https://github.com/Cassette-Editor/oh-my-cassette/blob/main/README.md">English</a>
</p>

---

<p align="center">
  <img src="https://raw.githubusercontent.com/Cassette-Editor/oh-my-cassette/main/assets/demo-claude-code.gif" width="100%" alt="一次 Claude Code 会话：导入五段 4K 影片和一首曲子，要一支 30 秒预告片，改一次，导出" />
</p>

**一次真实的 Claude Code 会话，每条提示都是原样输入。** 五段 4K 旅行影片（共 10 分半）和一首曲子导入项目，两句话的需求和一句修改原样交给
Cassette agent，导出一支 30 秒 1080p 的 MP4。等待部分做了快进：实际导入用了 4 分半，第一版 9 分半，修改 3 分半，导出 1 分钟。
录制时用的是 0.5，当时经由 Cassette 已下线的云端服务；换成 Cassette 桌面版，对话过程完全一样。

> *Cut a 30-second teaser for Turkey from these five films, on the beat of Pamgaea.mp3. Open on a hot-air balloon
> lighting up at dawn in Cappadocia, travel from the ancient ruins to the sea, name each place when it first appears,
> and end on the misty lake with the title TURKEY.*
>
> *The ruins part drags. Keep only the two best Ephesus shots, and put the camel right after the balloons.*

<p align="center">
  <a href="https://github.com/Cassette-Editor/oh-my-cassette/releases/download/v0.5.0/turkey-teaser.mp4"><img src="https://raw.githubusercontent.com/Cassette-Editor/oh-my-cassette/main/assets/turkey-teaser.jpg" width="100%" alt="成片截图：黎明的热气球、骆驼、以弗所两个镜头、达特恰海岸、雾中湖面与 TURKEY 标题" /></a>
  <br /><sub><a href="https://github.com/Cassette-Editor/oh-my-cassette/releases/download/v0.5.0/turkey-teaser.mp4">观看这支预告片（MP4，30 秒，有声）</a>。素材与音乐署名见<a href="#署名">下文</a>。</sub>
</p>

## 30 秒安装

需要 [Cassette 桌面版](https://trycassette.online/download) 0.4.0 或更新版本，装在 Mac（Apple 芯片，macOS 15 或更新）或 Linux 上，
并登录你的 Cassette 账号。先打开它一次：它每次启动都会把 `cassette-mcp` 命令放进 `~/.local/bin`，不管应用装在哪里；这个目录需要在
你的 `PATH` 里。

**1. 把 Oh My Cassette 加到你的 agent。**

```bash
# Claude Code
claude plugin marketplace add Cassette-Editor/oh-my-cassette
claude plugin install oh-my-cassette@cassette-editor
```

```bash
# Codex
codex plugin marketplace add https://github.com/Cassette-Editor/oh-my-cassette.git
codex plugin add oh-my-cassette@cassette-editor
```

OpenCode、Hermes 或其他 MCP host 见下文[安装](#安装)。

**2. 在 Cassette 里允许它。** 新开一个会话，说：

> *Start a new Cassette project and import the clips in ./footage, then cut a 30-second travel video with a title at the start.*

你的 agent 第一次使用这些工具时，Cassette 会问你是否允许。允许一次即可，Cassette 会记住这个程序。

## 工作原理

```text
Claude Code / Codex / OpenCode / Hermes  ──stdio──▶  cassette-mcp  ──socket──▶  Cassette 应用  ──▶  Cassette 云端
```

- **工具是 Cassette 自己的。** Cassette 应用以登录在应用上的账号提供这些工具，入口是它的 `cassette-mcp` 命令：应用每次启动都会把
  启动器复制到它的 socket 旁边，并把 `~/.local/bin/cassette-mcp` 链接过去，所以不管应用装在哪里（包括 AppImage），这个命令都能用。
  插件按名字把这个命令注册为名为 `cassette` 的 MCP 服务器，并附上一份 skill；工具、工具说明和工作流说明都随 Cassette 更新，
  不需要插件发版。
- **由你的 agent 亲自启动这个命令。** Cassette 通过询问"是哪个程序启动了 `cassette-mcp`"来决定谁能用这些工具。插件让你的 agent
  直接运行它，中间不经过 shell 或任何包装，所以 Cassette 问到的就是你的 agent：在 Mac 上显示为它签名的开发者，在 Linux 上显示它的路径。
  如果中间隔一层转发程序，Cassette 问到的就会是那层程序，所有共用它的程序都会继承这次回答。
- **Cassette 会记住你的回答**，拒绝也会记住。它的"设置 › 高级"里列出了你回答过的程序；在那里移除一个，就会断开它，下次连接时
  Cassette 会重新询问。
- **Cassette 没在运行时**，这个命令会在后台启动它，最多等一分钟。
- **文件留在原处。** 导入时传的是这台电脑上的绝对路径，Cassette 把每个文件原地导入项目的媒体库，和用应用打开文件一样；agent
  这边不转码、不上传。导出保存在 Cassette 的导出文件夹，结果里会给出文件路径。
- **链接在 Cassette 里打开。** 结果里带 `cassette://app/editor/p/…` 链接，指向项目、某段对话、待审阅的计划、前后对比或待确认的分析。
  agent 用 Cassette 的展示工具打开链接，Cassette 会切到前台并停在那个位置；在装有 Cassette 正式版的电脑上，直接点击链接也能打开。

项目就是 Cassette 应用存在那台电脑上的项目（项目文件夹里的 `.cassette` 包）；Cassette 的剪辑 agent
在 Cassette 云端，以登录在应用上的账号运行。

**每个 MCP 连接的工程列表初始为空。** 在应用里选择要授权的工程。读取过往对话、调用不同的 Agent 模式和导出分别授权。应用会针对当前方案版本逐次确认执行或拒绝。撤销请求会打开历史面板，由你决定回到哪一步。退出账号会断开连接。

## 配置

| 变量 | 默认值 | 含义 |
| --- | --- | --- |
| `PATH` | 你的 shell 的 | 需要包含 `~/.local/bin`，Cassette 把 `cassette-mcp` 链接在那里。Claude Code 的安装程序已经加好了；否则在 shell 配置文件里加上 `export PATH="$HOME/.local/bin:$PATH"`。 |
| `CASSETTE_DESKTOP_DATA` | 未设置 | 由 `cassette-mcp` 读取，它会带着这个值启动 Cassette；只在使用单独的 Cassette 数据文件夹时需要。 |

host 按它启动时的 `PATH` 查找 `cassette-mcp`：改了 `PATH` 之后要重启 host。如果 `~/.local/bin/cassette-mcp` 已经是别的程序的文件，
Cassette 不会动它，也不会建立链接。

Claude Code 给 MCP 服务器 30 秒启动时间。启动 Cassette 只要几秒，但第一次连接时，如果 Cassette 的询问还在等你回答，可能会超时：
回答之后用 `/mcp` 重连，或者用 `MCP_TIMEOUT=90000` 启动 Claude Code。

## 安装

### Claude Code

插件（推荐）：就是开头那两条命令。它以 10 分钟的工具超时注册 `cassette-mcp`，并带上 skill
（[`skills/cassette-video-edit/SKILL.md`](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/skills/cassette-video-edit/SKILL.md)）。

Cassette 自带的 **Connect to Claude Code and Codex…** 菜单会把同一个命令加成用户级的 `cassette` 服务器。装了插件就不需要它：
对已经装了插件的 host，从这个菜单连接会删掉它自己加的那一项。如果是装插件之前加的，自己删掉：

```bash
claude mcp remove --scope user cassette
```

### Codex

插件：开头那两条命令（[`.codex-plugin/plugin.json`](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/.codex-plugin/plugin.json)
内联声明了服务器，设置 `tool_timeout_sec: 600`，并透传 `CASSETTE_DESKTOP_DATA`）。如果装插件之前用过 Cassette 的
Connect 菜单，请删掉它加的那一项，免得服务器定义两次：

```bash
codex mcp remove cassette
```

### OpenCode

在 `opencode.json`（项目里或 `~/.config/opencode/opencode.json`）加上下面这段：

```json
{
  "mcp": {
    "cassette": {
      "type": "local",
      "command": ["cassette-mcp"],
      "timeout": 600000
    }
  }
}
```

再把 skill 复制过去，让 OpenCode 加载：

```bash
mkdir -p ~/.config/opencode/skills/cassette-video-edit
curl -fsSL https://raw.githubusercontent.com/Cassette-Editor/oh-my-cassette/v0.8.0/skills/cassette-video-edit/SKILL.md \
  -o ~/.config/opencode/skills/cassette-video-edit/SKILL.md
```

### Hermes

```bash
hermes mcp add cassette --command cassette-mcp

mkdir -p ~/.hermes/skills/cassette-video-edit
curl -fsSL https://raw.githubusercontent.com/Cassette-Editor/oh-my-cassette/v0.8.0/skills/cassette-video-edit/SKILL.md \
  -o ~/.hermes/skills/cassette-video-edit/SKILL.md
```

在 `~/.hermes/config.yaml` 里设置 `mcp_servers.cassette.timeout: 600`，让单次调用的有限等待放得下。

### 其他 MCP host

命令 `cassette-mcp`（无参数），stdio 传输，工具超时 10 分钟。不按 `PATH` 查找命令的 host（比如从程序坞或桌面启动器打开的）
要写完整路径 `~/.local/bin/cassette-mcp`（展开成实际路径）。请由 host 直接启动它，不要套一层包装：Cassette 询问的是启动它的那个程序。
Cassette 无法凭 Mac 签名认出的程序会按路径记住，所以允许一个跑在共享解释器（比如 Python）上的 host，就等于允许所有用这个解释器跑的程序。

## 一个 turn 长什么样

```text
你:     Import intro.mp4 and beach.mov, then make a 20-second cut with the title "Kota Kinabalu".
agent:  （用两个文件的绝对路径调用 Cassette 的导入工具；Cassette 原地导入）
        （把你的原话原样传给 Cassette 的剪辑工具；运行期间持续推送进度）
        （用结果里的链接调用 Cassette 的展示工具：Cassette 切到前台，停在新剪好的片段上）
        "Done. Added a 20 s cut from both clips with the title at the start: cassette://app/editor/p/…"
你:     Export it.
agent:  （调用 Cassette 的导出工具）
        "Exported: <Cassette 保存在导出文件夹里的那个文件>"
```

## 用 `cassette` 和 `@cassette/sdk` 编写剪辑脚本

当你已经确定具体的剪辑步骤，或想批量重复同一套操作，可以使用 [Node SDK](sdk/README.md) 和[命令技能](skills/cassette-command/SKILL.md)。桌面应用需支持 `cassette operations` 列出的公开动作。需要根据素材做创作决策时，仍可通过 MCP 将任务交给 Cassette Agent。

```js
import {Cassette} from '@cassette/sdk';
const app = await Cassette.connect();
const project = await app.projects.choose({permissions: ['timeline.write']});
const {revision} = await project.timeline.read();
const batch = project.timeline.edit({revision, label: '片头'});
const gap = batch.addGap({durationFrames: 90});
batch.addText({text: '第一缕光', durationFrames: 60, position: {anchor: gap, offsetFrames: 0, lane: 1}});
await batch.check();
await batch.commit();
```

让同一个 Node 进程完成选择、读取、试算和提交。新进程的授权列表为空。应用按工程分别确认读取摘要、访问素材内容、修改时间线和导出，每一批导入都要单独确认。需要账号的功能沿用桌面登录。只有用户可以在应用内撤销和重做。版本过期时先重读相关区间，再决定如何修改。

## 从 0.7 或更早版本升级

到 0.7 为止，`oh-my-cassette` 命令都是转发到云端的 Cassette MCP 服务。Cassette 已经下线了这个服务：工具现在由 Cassette 桌面版
提供，这个命令只会列出 `cassette_bridge_status`，告诉你这一点。

- **更新插件**（或重新安装），或者按[安装](#安装)把 host 配置里的 `uvx oh-my-cassette==…` 换成 `cassette-mcp`。
- **（可选）删除旧的登录。** oh-my-cassette 不再负责任何登录：登录和退出都在 Cassette 应用里完成。早期版本为已下线的服务
  存了一份登录（服务端已不再认可）：钥匙串里的 `oh-my-cassette.oauth`（如果你存过自己的 OpenAI key，还有
  `oh-my-cassette.provider-key`），以及 `~/.config/oh-my-cassette` 里的连接信息。在 Mac 上用下面两条命令删除（Linux 上请用钥匙环自己的工具删除，比如 Seahorse）：

  ```bash
  for s in oh-my-cassette.oauth oh-my-cassette.provider-key; do while security delete-generic-password -s "$s" >/dev/null 2>&1; do :; done; done
  ```

  ```bash
  rm -rf ~/.config/oh-my-cassette
  ```

- **其他都不再沿用。** bridge 的那些 `CASSETTE_*` 变量（服务地址、token、工作区、上传和下载设置）不再生效，不再需要 ffmpeg，
  自己的 OpenAI key 在 Cassette 应用里设置，导出文件也改存到 Cassette 的导出文件夹，而不是 `cassette-exports/`。

## 更新

工具随 Cassette 应用一起更新。插件（服务器配置和 skill）通过 host 的插件管理器更新；版本记录见
[CHANGELOG.md](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/CHANGELOG.md)。

## 开发

```bash
git clone https://github.com/Cassette-Editor/oh-my-cassette && cd oh-my-cassette
uv sync --group dev
uv run pytest -q          # 清单，以及已停用的 PyPI 入口
(cd sdk && npm test)   # SDK，对着应用命令的替身测试
```

PyPI 包 `oh-my-cassette` 只为还配置着它的命令的 host 保留；发布流程见
[RELEASING.md](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/RELEASING.md)。

## 署名

演示素材作者 [yasin ilcebay](https://vimeo.com/yasinilcebay)，采用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 许可，
来自 Wikimedia Commons：
[Aizanoi Temple of Zeus](https://commons.wikimedia.org/wiki/File:Aizonai_Temple_of_Zeus_(4K)_-_TURKEY.webm)、
[Cappadocia](https://commons.wikimedia.org/wiki/File:Cappadocia_4K_-_TURKEY.webm)、
[Datça](https://commons.wikimedia.org/wiki/File:Dat%C3%A7a_-_TURKEY_4K.webm)、
[Ephesus](https://commons.wikimedia.org/wiki/File:Ephesus_Ancient_City_-_Celsus_Library_4K.webm)、
[Gölcük Lake](https://commons.wikimedia.org/wiki/File:G%C3%B6lc%C3%BCk_Natural_Park_4K_-_Turkey.webm)。
预告片对素材做了剪裁和重排，并加上了地名、标题和音乐。

音乐为 "Pamgaea" Kevin MacLeod (incompetech.com)<br />
Licensed under Creative Commons: By Attribution 4.0<br />
https://creativecommons.org/licenses/by/4.0/<br />
预告片使用了其中的一段。

## 许可证

代码采用 MIT 许可。Oh My Cassette 是插件；Cassette 和它的桌面版有自己的条款。

演示录屏（`assets/demo-claude-code.gif`）、预告片截帧（`assets/turkey-teaser.jpg`）和 release 附带的预告片
包含上面致谢的作品，不在 MIT 许可范围内，仍适用各自的许可（素材为 CC BY 3.0，音乐为 CC BY 4.0）。

<sub>MCP registry: `mcp-name: io.github.Cassette-Editor/oh-my-cassette`</sub>
