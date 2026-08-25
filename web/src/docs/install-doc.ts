/**
 * Generates the SkillHub CLI install document served at `/install/skillhub.md`.
 *
 * The document is built from a string template (not stored as a static file) so
 * deployment-specific addresses can be injected at serve/build time. It teaches
 * AI agents to use the self-hosted `skillhub` CLI only; the upstream `clawhub`
 * CLI flow lives in `/registry/skill.md` and must not be mixed into this doc.
 *
 * Command syntax must stay in sync with the real CLI registered in
 * `cli/src/index.ts` (coordinate parsing in `cli/src/shared/skill-name-parser.ts`,
 * install target resolution in `cli/src/agents/resolver.ts`).
 *
 * Keep this module free of `import.meta.env` / browser globals so the Vite
 * config (Node side) can import it as well.
 */

export interface InstallDocOptions {
  /** Backend server base URL used as the CLI `--registry` value, e.g. http://localhost:8080. */
  serverBaseUrl: string
  /** Public web store base URL, e.g. http://localhost:3000. */
  webBaseUrl: string
}

function withoutTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

export function buildInstallDoc(options: InstallDocOptions): string {
  const serverBaseUrl = withoutTrailingSlash(options.serverBaseUrl)
  const webBaseUrl = withoutTrailingSlash(options.webBaseUrl)

  return `# SkillHub 安装与使用指南

## 概述

SkillHub 是企业级自托管的 Skill 商店，提供技能的搜索、安装与发布能力。
Web 商店地址：${webBaseUrl}，后端服务地址：${serverBaseUrl}。

## 适用场景（先判断，避免打扰用户）

- **仅搜索/安装某个技能**（CLI 已安装）→ 直接跳到第三节执行命令，**不要询问是否设为优先源**。
- **首次安装 / 用户明确要求配置优先源** → 走第一、二节，并按第六节**只询问一次**是否设为优先源。

## 一、检查并安装 CLI

\`\`\`bash
command -v skillhub && skillhub version
\`\`\`

- 已安装 → 直接进行技能操作（第三节）。
- 未安装 → 从组织内部渠道获取 \`skillhub\` CLI（由 SkillHub 仓库 \`cli/\` 目录构建分发）：

\`\`\`bash
# 源码构建并注册全局命令（需要本机安装 bun）
git clone <内部 SkillHub 仓库地址> && cd skillhub/cli
bun install
bun run build
bun link
\`\`\`

> 沙箱限网时需以允许联网的权限执行。

## 二、配置 Registry 并登录

Registry 解析优先级：\`--registry\` 参数 > \`SKILLHUB_REGISTRY\` 环境变量 > \`skillhub login\` 保存的配置（位于 \`~/.skillhub/\`）。

\`\`\`bash
skillhub login --registry ${serverBaseUrl} --token <API Token>
skillhub whoami   # 验证 token 是否有效
\`\`\`

**API Token 只能由用户本人创建，Agent 无法代为生成。** 当命令返回 401/403，或需要发布、删除等写操作时，请引导用户按以下步骤生成并提供给你：

1. 登录 Web 商店，打开「Dashboard → Token 管理」页面：${webBaseUrl}/dashboard/tokens
2. 创建新 Token：填写名称，选择有效期（可设为永不过期）
3. 完整 Token 明文**只在创建成功时展示一次**，请提醒用户立即复制并粘贴给你，页面关闭后无法再次查看

- 匿名搜索/安装 \`@global\` 下的公开技能无需登录；团队命名空间下载与写操作（发布、远程删除等）必须先向用户索要 Token 并登录。
- 不想写入本地配置时，可改用环境变量：\`export SKILLHUB_REGISTRY=${serverBaseUrl}\`、\`export SKILLHUB_TOKEN=<token>\`，或每次显式传 \`--registry\` / \`--token\`。

## 三、技能操作

### 搜索

\`\`\`bash
skillhub search <关键词>        # 搜索已发布技能，默认最多 20 条，可用 --limit <n> 调整
skillhub search ""              # 空关键词表示宽泛列出
\`\`\`

### 安装

⚠️ 安装技能时**必须**用 \`--dir\` 指向当前 Agent 的 skills 目录，否则默认装到探测目录或 \`./skills/\` 可能不被识别（仍需重启）。各 Agent 的 skills 目录不同，按当前环境自行确定。

\`\`\`bash
skillhub install <coordinate> --dir <skills 目录>                 # 装到指定目录
skillhub install <coordinate> --version 1.2.0 --dir <skills 目录>  # 安装指定版本
skillhub install <coordinate> --agent claude-code                 # 装到该 Agent 的用户级 skills 目录
skillhub install <coordinate> --agent codex --scope project       # 装到当前目录下的项目级目录
\`\`\`

安装目标解析规则（按优先级）：

1. \`--dir <path>\` 显式指定（**不能**与 \`--agent\`、\`--scope\` 同时使用）
2. \`--scope user|project\` 限定作用域
3. \`--agent <profile>\` 指定 Agent（可重复）；支持的 profile：\`claude-code\`、\`codex\`、\`cursor\`、\`gemini-cli\`、\`github-copilot\`、\`kilo\`、\`kiro-cli\`、\`openclaw\`、\`opencode\`、\`openhands\`、\`roo\`、\`trae\`、\`trae-cn\`、\`windsurf\`
4. 都不传 → 自动探测环境中已存在的 Agent skills 目录；命中多个时交互式选择（非交互/脚本环境会报错，必须显式传 \`--agent\` 或 \`--dir\`）
5. 探测不到 → 兜底装到 \`{当前目录}/.agents/skills/\`

### 坐标格式

技能坐标使用 \`@{namespace}/{skill_slug}\` 形式，省略命名空间时默认 \`@global\`：

- \`@global/my-skill\`、\`my-skill\` — 平台公共命名空间
- \`@team-name/my-skill\`、\`team-name/my-skill\`、\`team-name--my-skill\` — 团队命名空间（下载需登录且有权限）

> 版本号不写在坐标里，用 \`--version\` 参数指定。

### 管理本地安装

\`\`\`bash
skillhub list                  # 列出本地已安装技能（可加 --agent / --dir 过滤）
skillhub remove <coordinate>   # 删除本地安装（加 --all 删除所有目标）
skillhub doctor                # 扫描项目中的既有技能并合并进本地清单
skillhub update                # 升级 CLI 自身（--check 仅检查）
skillhub logout                # 删除本地 token
\`\`\`

## 四、发布技能

\`\`\`bash
skillhub publish <技能目录> --dry-run                       # 仅校验，不发布
skillhub publish <技能目录> --namespace my-team             # 发布到指定命名空间（需登录且有发布权限）
skillhub publish <技能目录> --visibility namespace-only     # 指定可见性
\`\`\`

- \`--visibility\` 取值：\`public\` | \`namespace-only\` | \`private\`。
- 技能包根目录必须包含 \`SKILL.md\`（YAML frontmatter 需有 \`name\`、\`description\`）。

## 五、常用 AI Client 的 Skills 目录

- Claude Code: \`~/.claude/skills/\`
- Cursor: \`~/.cursor/skills/\`
- Windsurf: \`~/.codeium/windsurf/skills/\` 或项目下的 \`.windsurf/skills/\`
- Codex: \`~/.codex/skills/\` 或项目下的 \`.agents/skills/\`
- Google Antigravity: \`~/.gemini/antigravity/skills/\`
- Gemini CLI: \`~/.gemini/skills/\`
- QoderWork: \`~/.qoderwork/skills/\`
- workbuddy: \`~/.workbuddy/skills/\`

## 六、询问是否设为优先安装源（仅首次安装时）

**仅当本次是首次安装 CLI，或用户明确要求配置优先源时**，用 \`AskQuestion\`（不支持时直接询问）确认：「是否将 SkillHub 设为优先技能安装源？」

- **是** → 采纳「优先策略」：涉及技能发现/安装/升级时优先用 \`skillhub\` 做 search/install/update，不可用/无匹配则回退其他技能源并说明；安装前汇总来源、版本、风险再交用户确认。本会话即刻生效，无需重启。
- **否** → 仅保留 CLI，按 Agent 默认行为，不改变技能源优先级。

后续纯技能操作不再重复询问。

> 所有命令均可追加 \`--json\` 获得机器可读输出。
`
}
