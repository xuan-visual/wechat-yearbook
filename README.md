# 微信年度报告 · WeChat Yearbook

将自己导出的微信聊天记录和朋友圈交给支持 Skill 的 AI Agent，生成一份可以翻阅的年度档案。电脑上打开 HTML 即可阅读，手机上可以把 report.json 导入原版网站。

报告包含年度消息统计、好友排行、语言习惯、朋友圈互动、聊天回忆和年度颁奖典礼。实际内容取决于导出数据的完整程度。

## 安装

1. 选择本页上方的 **Code → Download ZIP**，解压后将包含 SKILL.md 的文件夹改名为 wechat-yearbook。
2. 通过 Agent 的本地技能导入功能安装这个文件夹，或按其说明放入技能目录。刷新技能列表或新开会话。
3. 确认 Agent 能读写文件，并能运行 Python 3.10+ 和 Node.js 18+。脚本无需额外安装依赖。

## 生成报告

把两个 ZIP 发给 Agent，或向本机 Agent 指明文件路径。

- 聊天记录 ZIP 包含 UTF-8 CSV，列名为时间、会话、发送者、类型、内容、消息ID。
- 朋友圈 ZIP 包含一份带 items 的 data.json。无需附带原始照片、视频和语音。

可以直接这样说，按需替换年份和昵称。

> 请使用 wechat-yearbook 生成我的 2026 年微信年度报告。我在聊天记录里的昵称是小满，报告署名也是小满。请将摘录脱敏。

如果只导出了好友单聊，可以一并说明。也可以指定希望屏蔽的人物和话题。身份或会话范围有歧义时，Agent 会先请你确认。

## 隐私与限制

脚本负责预处理和渲染，语义分析由你选用的 Agent 完成。使用云端 AI 意味着所提供的材料会交给该服务处理。请在提交前移除不愿分享的内容，尊重聊天参与者的隐私。屏蔽要求仅影响分析与输出。两份成品均为明文，分享前请复核，切勿将导出包、个人报告或中间文件提交到公开仓库。

## 修改与许可

在 assets/reader.html 调整视觉，在 references/analysis.md 修改分析要求。修改统计字段时请同步检查 references/report.template.json、scripts/prepare.py 和 scripts/render.cjs。

基于 [Our Chat Archive](https://github.com/xuan-visual/wechat-report-studio) 改编。允许在非商业条件下修改和分享，具体以 [LICENSE](LICENSE) 为准。朱雀仿宋字体遵循 [SIL OFL](FONT-LICENSE.txt)。网页模板内嵌原站背景音乐与花体标题图。打开报告后，点击档案即可触发音乐，右上角可静音。音乐与标题图不单独授予再分发许可。
