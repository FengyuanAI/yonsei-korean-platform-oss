# 可选音频包

默认构建不读取私人音频。仅在准备了有权使用的录音后启用以下选项。不要把录音、音频索引或带有私人音频的构建结果提交到公开仓库。

1. 在项目下新建 `public/audio/`，放入自己的音频，文件名可用英文字母、数字、下划线和短横线，扩展名可用 mp3、wav、m4a 或 ogg。
2. 在同一目录保存 UTF-8 编码的 `index.json`。键是页面传给播放器的韩语文字，需匹配空格和标点，值为相邻音频的文件名。下例需要自己提供 hello.mp3。

```json
{
  "안녕하십니까": "hello.mp3"
}
```

3. 在 PowerShell 运行以下命令，使用后清除本次设置。

```powershell
$env:INCLUDE_LOCAL_AUDIO='1'
try { npm run build } finally { Remove-Item Env:INCLUDE_LOCAL_AUDIO }
```

macOS 或 Linux 可运行 `INCLUDE_LOCAL_AUDIO=1 npm run build`。

播放器只在播放对应文字时访问该音频。索引中缺少文字，或媒体无法解码时尝试浏览器韩语语音。索引里的文件不存在时构建会失败并提示对应文本。更改索引后请重建。重新运行默认的 `npm run build` 会生成不含自备音频的产物。

首次打开的环境若无韩语语音，可先在系统语音设置中安装韩语语音包并重启浏览器。浏览器限制自动连播时，可点各句旁的喇叭逐句播放。
