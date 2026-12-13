# 韩语自习室 · 来源、署名和许可

本项目为独立制作的非官方学习工具，与延世大学及其韩国语学堂没有隶属、赞助或背书关系。“延世”只用于标明配套学习的教材系列。

## 代码

本项目原创代码按根目录 LICENSE 的 MIT 许可提供。教学数据、模型、第三方软件与字典分别适用各自条款。代码许可不授予任何教材、商标、校徽或教师录音的使用权。

## 词库和学习资料

Open Yonsei Korean Vocabulary contributors, “Open Yonsei Korean Vocabulary dataset”, version 0.1.0, CC BY-SA 3.0.
https://github.com/Amulopapa67/open-yonsei-korean-vocabulary
https://github.com/Amulopapa67/open-yonsei-korean-vocabulary/blob/main/LICENSE.md
https://github.com/Amulopapa67/open-yonsei-korean-vocabulary/blob/main/SOURCES.md
https://github.com/Amulopapa67/open-yonsei-korean-vocabulary/blob/main/LICENSES/THIRD_PARTY_NOTICES.md
https://creativecommons.org/licenses/by-sa/3.0/legalcode

六册词表以该项目索引为依据。第 1 册另结合既有个人词卡整理，第 2 至 6 册从各册索引提取。调整包括转为 JSON、筛选字段、校勘部分读音、添加编号、语法关联、可接受写法及活用分类。汉字词族按词源分组，用 OpenCC 生成简体查询别名。data 下的学习数据及本项目有权授权的教学内容、词库派生字段与新增对话按 CC BY-SA 3.0 共享。再分享时须保留相应署名和来源、标明修改并遵循相同方式共享条件。第三方内容保留其各自许可。

上游部分义项、发音及词源来自韩国国立国语院韩国语基础词典及其镜像，沿用上游列出的来源和修订版本。
- National Institute of Korean Language, Korean Basic Dictionary https://krdict.korean.go.kr/
- https://www.korean.go.kr/front/page/pageView.do?mn_id=105&page_id=P000189
- https://huggingface.co/datasets/binjang/NIKL-korean-english-dictionary/tree/3b4cfd2126debfd5440cade3ef6c2a3c20cf7cf9 （镜像标注 MIT）
- https://huggingface.co/datasets/hac541309/basic_korean_dict/tree/1ba29964518a8e859e5898cdeacfc46ff8215a60 （镜像元数据 CC BY-SA 3.0，原词典另有条款，详见上游说明）

学习资料按课次整理，语法说明、拼句、情景对话供练习使用。未附教材 PDF、原书录音、个人音频库或旧版对话文件。自行添加内容时请核实分享权限。

## 手写识别及第三方软件

手写识别权重和字典来自 Rebeccaaaaaaaa/korean-handwriting-rec，采用 Apache-2.0。推理运行库 ONNX Runtime Web 采用 MIT。版本、修改与完整许可见 public/handwriting 目录，发布时请保留。
https://huggingface.co/Rebeccaaaaaaaa/korean-handwriting-rec
https://github.com/microsoft/onnxruntime/tree/v1.24.3

前端使用 Vue、Phosphor Icons Vue、ts-fsrs、idb-keyval，构建期生成词族索引使用 opencc-js。完整软件声明随每次构建生成到 CREDITS.txt。其他开发工具的名称、版本和许可标识见 package-lock.json。
