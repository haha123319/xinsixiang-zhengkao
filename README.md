# 新思想政考通 · 学位政治刷题（Android）

离线优先的学位政治备考刷题 App：题库 AES-256-GCM 加密、激活码离线验签、模考 / 每日一练 / 错题本 / 背题 / 考点速记 / 学习报告、书院修行、题库热更新与离线导入。

- **下载安装包**：https://github.com/haha123319/xinsixiang-zhengkao/releases/latest/download/xinsixiang-zhengkao.apk
- **下载 / 安装说明页**：https://haha123319.github.io/xinsixiang-zhengkao/ （未开启 Pages 时可看仓库内 `docs/index.html`）
- **题库热更新源**：`https://raw.githubusercontent.com/haha123319/xinsixiang-zhengkao/main/docs/bank.pack.json`

## 仓库结构

```
app/                      离线 Web App（HTML/CSS/JS，无外链资源，Capacitor 直接以它作为 webDir）
  config.js               内置卖家公钥 + 公钥指纹（不含私钥）
  bank.pack.js            加密题库包（密文，不含明文题目）
  secure.js               ES256 验签 + PBKDF2/AES-256-GCM 解密装载（仅内存）
  act.js                  本机码、激活码验签与叠加/续期/到期/时钟回拨规则
  shu.js                  书院修行（称号 / 18 灯 / 文房四宝 / 集章册 / 徽章）
  exam.js more.js session.js poster.js store.js sound.js update.js ui.js
  index.html app.css
android/                  Capacitor 8 安卓工程（图标 / 启动页为纯矢量 XML）
  app/src/main/java/cn/zhengkao/app/MainActivity.java   关闭 WebView 远程调试
  app/build.gradle        签名配置（从环境变量读取密钥，密钥不入库）
docs/
  index.html              买家下载与激活说明页（可直接作 GitHub Pages 首页）
  bank.pack.json          最新题库包（热更新源，与 APK 内置同格式）
.github/workflows/android.yml   云打包：npm ci → cap sync → gradle assembleRelease → 签名 → 发 Release
capacitor.config.json     appId cn.zhengkao.app · webDir app · androidScheme https
package.json / package-lock.json
```

> 卖家侧工具（离线发码器、题库编辑页）、明文题库 `bank_v5.json`、AES 密钥分片、签名私钥**均不在本仓库**，只在卖家本机保管。请勿在任何 Issue / PR / 提交中粘贴激活码、私钥或题库内容。

## 云打包（GitHub Actions）

推送到 `main` 或手动运行 **Actions → Build Android APK**：

1. `npm ci`
2. `npx cap sync android`（把 `app/` 同步进 `android/app/src/main/assets/public`）
3. `gradle assembleRelease`（JDK 21 / Gradle 8.14.3 / Android SDK 36）
4. 用仓库 Secrets 中的发布密钥签名
5. APK 上传为 Actions artifact，并覆盖发布到滚动 Release `apk-latest`（`/releases/latest/download/xinsixiang-zhengkao.apk`）

### 必需的 Actions Secrets（Settings → Secrets and variables → Actions）

| Secret 名称 | 内容 |
|---|---|
| `KEYSTORE_BASE64` | 发布密钥库（PKCS12）单行 base64：`base64 -w0 zhengkao-release.p12` |
| `KEYSTORE_PASSWORD` | 密钥库口令 |
| `KEY_ALIAS` | 密钥别名（`zhengkao`） |

密钥库文件与口令由卖家本机保管、**不进仓库**；如更换密钥，已装旧版的用户无法覆盖安装新包（Android 签名校验），请沿用同一密钥库。

## 本地开发

```bash
npm install
npx cap sync android
cd android && gradle assembleRelease     # 需要 JDK 21 + Android SDK（platform 36、build-tools）
```

本地构建同样通过环境变量提供签名：`KEYSTORE_FILE`（.p12 路径）、`KEYSTORE_PASSWORD`、`KEY_ALIAS`、`KEY_PASSWORD`（可选，默认同库口令）。未提供时产出的 release APK 不签名，仅供调试。

## 更新题库（无需重打 APK）

题库包 `docs/bank.pack.json` 与 APK 内置 `app/bank.pack.js` 是同一 `ZSKPACK` 格式（AES-256-GCM + ES256 签名）。卖家在题库编辑页改题 / 改答案 / 改规则 / 改开通页配置后，导出新 rev 的 `bank.pack.json` 覆盖 `docs/bank.pack.json` 即可：

- 在线：App 启动自动检查（每天一次）或「我的 → 题库更新/导入 → 检查更新」，拉取、验签、保存后自动重载；
- 离线：把 `.zsk` 文件发给买家，在「我的 → 题库更新/导入 → 选择文件」导入；
- rev 必须高于用户当前题库 rev，验签失败 / 被篡改 / 旧版本一律拒绝；更新后无需重装、无需重新激活，学习记录保留。

## 免责声明

本项目为个人学习备考工具，非官方应用；题库与资料版权归原作者所有，仅供学习交流，请勿传播或破解题库。
