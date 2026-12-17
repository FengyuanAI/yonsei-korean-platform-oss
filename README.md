# 韩语自习室 · 한국어 자습실 · Korean Study Room

**[下载桌面版 · 데스크톱 다운로드 · Download for desktop (v1.1.0)][desktop]** | [网页部署包 · 웹 배포용 · Web build][web] | [更新说明 · 변경 사항 · Release notes][release]

[desktop]: https://github.com/FengyuanAI/yonsei-korean-platform-oss/releases/download/v1.1.0/korean-study-room-desktop-v1.1.0.zip
[web]: https://github.com/FengyuanAI/yonsei-korean-platform-oss/releases/download/v1.1.0/korean-study-room-web-v1.1.0.zip
[release]: https://github.com/FengyuanAI/yonsei-korean-platform-oss/releases/tag/v1.1.0

[한국어](#한국어) · [中文](#中文) · [English](#english)

《延世韩国语》1–6 册配套的韩语自学工具，面向中文使用者。
『연세 한국어』 1~6권 구성에 맞춘 중국어 사용자용 한국어 자습 도구입니다.
A self-study Korean learning tool for Chinese speakers, organized by *Yonsei Korean* books 1–6.

> 由学习者独立制作，与延世大学及其韩国语学堂无隶属或背书关系。
> 학습자가 개인적으로 만든 프로젝트이며, 연세대학교 및 한국어학당과 관련이 없고 공식 승인을 받지 않았습니다.
> An independent learner project, not affiliated with or endorsed by Yonsei University or its Korean Language Institute.

---

## 한국어

### 주요 기능

- 최신 소스에는 12가지 활용형, 유형별 검색, 받아쓰기와 TOPIK 51~53번 문장 완성 연습이 있습니다. v1.1.0 배포 파일에는 포함되지 않습니다. 개인 자료는 「词形活用 → TOPIK 重点」에서 가져오세요. 기기를 바꾸면 학습 기록보다 자료를 먼저 가져오세요.

> 앱 화면은 중국어로 되어 있습니다. 아래 괄호 안에 실제 메뉴 이름을 함께 적었습니다.

- **단어·문법·활용**: 왼쪽 위에서 권과 과를 선택합니다. 총 60과, 220개 어휘 단원, 4,445개 어휘·표현, 396개 문법 항목을 제공합니다. 단어 카드 아래의 한자를 누르면 같은 한자를 쓰는 단어 묶음(한자어 가족)을 볼 수 있습니다.
- **특별 훈련**(专项训练): 발음과 받침, 상황 듣기, 한자어 가족, 문장 만들기·구별하기, 따라 읽기(녹음 비교), 음운 변동, 두 가지 숫자 체계와 시간 표현을 연습할 수 있습니다. 1권에는 새로 작성한 상황 대화 30개(과마다 3개)가 번역·핵심 정리·자기 평가와 함께 들어 있습니다.
- **오늘의 계획**(今日计划): 현재 권에서 새 단어를 하루 10개(기본값)씩 배정합니다. FSRS 알고리즘으로 복습 일정을 정하고 틀린 문제를 먼저 복습합니다. 단어 시험, 받아쓰기, 외워 쓰기 기록은 따로 저장됩니다.
- **한글 손글씨 입력**: 외워 쓰기, 받아쓰기, 숫자 입력 문제에서 손글씨로 답할 수 있습니다. 인식은 기기 안에서만 이루어집니다.

### 바로 사용하기 (설치 불필요)

1. [데스크톱 ZIP][desktop]을 내려받아 압축을 모두 풉니다. GitHub의 **Source code**는 직접 빌드할 때 사용합니다.
2. `korean-study-room-desktop` 폴더에서 `index.html`을 더블클릭합니다. `handwriting` 폴더와 `CREDITS.txt`를 함께 보관하세요.

**업데이트 전** 기존 앱의 **学习设置 → 导出备份**에서 학습 기록을 내보내세요. 새 폴더에서 기록이 보이지 않으면 **学习设置 → 导入备份**으로 복원할 수 있습니다.

### 소스에서 실행하기

[Node.js](https://nodejs.org/) 24 이상과 npm이 필요합니다. 처음 설치할 때만 인터넷 연결이 필요합니다.

```sh
git clone https://github.com/FengyuanAI/yonsei-korean-platform-oss.git
cd yonsei-korean-platform-oss
npm ci          # 의존성 설치
npm run dev     # 개발 서버 실행 후 터미널에 표시된 주소(보통 http://localhost:5173)를 브라우저로 엽니다
```

### 빌드해서 사용하기

```sh
npm run build
```

빌드가 끝나면 프로젝트 최상위 폴더의 `index.html`을 열어도 자동으로 `dist/index.html`로 이동합니다.

- `dist/index.html`: 더블클릭해서 바로 여는 데스크톱(오프라인) 버전입니다. 옆에 있는 `handwriting` 폴더와 `CREDITS.txt`를 함께 두세요.
- `dist-web/`: 웹 배포용입니다. `npm run preview`로 로컬에서 미리 보거나, HTTPS 웹 서버에 이 폴더의 내용만 올리세요. 서버는 `.wasm` 파일을 `application/wasm`, `.mjs` 파일을 JavaScript MIME 유형으로 제공해야 합니다.

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 데스크톱 버전 `dist/`와 웹 버전 `dist-web/` 생성 |
| `npm run build:web` | 웹 버전만 생성 |
| `npm run preview` | 빌드된 웹 버전 미리 보기 |
| `npm test` | 엔진, 1~6권 어휘, 문제은행 검사 |
| `npm run check` | 테스트 + 빌드 + 브라우저 검수 |

### 음성과 녹음

- 기본적으로 기기·브라우저의 한국어 음성(TTS)을 사용합니다. 한국어 음성 팩이 없으면 듣기·따라 읽기 음성이 나오지 않을 수 있습니다. 직접 준비한 음성 파일을 쓰려면 [docs/audio.md](docs/audio.md)를 참고하세요.
- 녹음하려면 마이크 권한이 필요하며 HTTPS 또는 localhost 환경을 권장합니다. 녹음은 한 번에 최대 30초이고 현재 페이지의 메모리에만 남습니다.
- 녹음, 손글씨, 학습 기록은 어디에도 업로드되지 않습니다.

### 학습 기록과 백업

기록을 가져올 때 유효한 항목과 일별 통계는 유지됩니다. 가져오기 직전의 기록은 **学习设置 → 导出替换前副本**에서 내보낼 수 있습니다. 가장 최근의 사본 하나만 보관합니다.

학습 기록은 현재 브라우저에만 저장되며 클라우드 동기화는 없습니다. 브라우저 데이터를 지우거나, 기기를 바꾸거나, 사이트 주소를 바꾸기 전에 오른쪽 위 **学习设置 → 导出备份**(학습 설정 → 백업 내보내기)으로 JSON 파일을 저장하고, 같은 메뉴에서 다시 가져오세요.

---

## 中文

### 主要功能

- **新版源码中的词形活用** 支持十二格、跨册速查、规律筛选、短语、同形词辨析和遮盖默写。「专项训练 → TOPIK 写作」提供 51–53 题原创示例。补句按参考用语判分。上面的 v1.1.0 下载包未包含这些更新。
- **可选的本机资料包** 在「词形活用 → TOPIK 重点」导入兼容的 `form-bank.json`，仅存于当前浏览器。程序按原形、词性与类型合并词条，合并出处，按韩文去重例句。进度备份不含资料包。迁移设备时先导入相同资料包，再恢复学习进度。公开构建仅含词卡关联、规则和原创练习，不内置个人 TOPIK 资料。

- **单词、语法、活用**：左上角切换册次和课次。共 60 课、220 个词汇单元、4,445 条词汇与表达、396 个语法学习项。点击词卡下方的汉字可查看汉字词族。
- **专项训练**：发音与收音、情景听力、汉字词家族、组句与辨析、跟读对比，以及音变、两套数词和时间表达练习。第一册有 30 段新编情景对话（每课 3 段），附译文、要点与自评。
- **今日计划**：从当前册安排新词，默认每天 10 个，使用 FSRS 算法安排复习，优先复习错题。单词测验、听写、默写分开记录。
- **韩语手写输入**：默写、听写和数词输入题可以用手写作答，识别完全在本机完成。

### 直接下载使用（免安装）

1. 下载[桌面版 ZIP][desktop]，将整个压缩包解压。GitHub 的 **Source code** 供自行构建使用。
2. 打开 `korean-study-room-desktop` 文件夹，双击 `index.html`。请保留同目录的 `handwriting` 文件夹和 `CREDITS.txt`。

**升级前**，请先在旧版的 **学习设置 → 导出备份** 保存进度。新目录中若看不到原记录，可在 **学习设置 → 导入备份** 中恢复。

需要自行部署网站时，下载[网页部署包][web]，将 `korean-study-room-web` 内的文件上传到静态服务器。本地双击使用请选择桌面版。

### 从源码运行

需要 [Node.js](https://nodejs.org/) 24 及以上版本和 npm。只有首次安装依赖时需要联网。

```sh
git clone https://github.com/FengyuanAI/yonsei-korean-platform-oss.git
cd yonsei-korean-platform-oss
npm ci          # 安装依赖
npm run dev     # 启动开发服务器，然后在浏览器打开终端显示的地址（通常是 http://localhost:5173）
```

### 构建后使用

```sh
npm run build
```

- `dist/index.html`：双击即可打开的桌面（离线）版。请保留旁边的 `handwriting` 文件夹与 `CREDITS.txt`。
- `dist-web/`：网页部署版。可用 `npm run preview` 本机预览，或只把该文件夹内容上传到 HTTPS 网站。服务器需为 `.wasm` 提供 `application/wasm`、为 `.mjs` 提供 JavaScript MIME 类型。

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 生成桌面版 `dist/` 和网页版 `dist-web/` |
| `npm run build:web` | 只构建网页版 |
| `npm run preview` | 本机预览已构建的网页版 |
| `npm test` | 检查引擎、六册词表和题库 |
| `npm run check` | 测试 + 构建 + 浏览器验收 |

### 语音与录音

- 默认使用设备或浏览器自带的韩语语音（TTS）。未安装韩语语音包时，听力和跟读示范可能无法播放。如需使用自备音频，请看 [docs/audio.md](docs/audio.md)。
- 录音需要授予麦克风权限，建议在 HTTPS 或 localhost 下使用。单次最长 30 秒，只保留在当前页面内存中。
- 应用不会上传录音、手写笔迹或答题记录。

### 运行与加载

构建后双击项目根目录的 `index.html` 会自动打开 `dist/index.html`。网页部署仍使用 `dist-web/`。仅下载源码时，请先运行 `npm ci` 和 `npm run build`。

网页版按需加载汉字词族、听力、组句等面板，六册基础课表与词条保持可用。题目与活用在首次使用时计算。单文件版会内联这些面板，可通过本地文件协议运行。更新专项数据后运行 `npm run prepare:assets` 生成 `data/drill-keys.json`。更新词源后运行 `node scripts/build-families.mjs`。测试会对比词卡入口和词族索引。

### 学习进度与备份

连续答题会合并保存，离开页面时立即写入本地日志。打开旧记录时可跳过已下架条目，保留有效记录与每日统计。导入替换前会在浏览器保存一份副本，可从学习设置中选择「导出替换前副本」。副本只保留最近一次。

进度只保存在当前浏览器中，没有云同步。清空浏览器数据、换设备或更换网址前，请在右上角 **学习设置 → 导出备份** 保存 JSON 文件，之后在同一位置导入即可恢复。

---

## English

### Features

- The source build adds twelve forms, a cross-book search, phrase practice, contrast drills and original TOPIK 51–53 prompts. The v1.1.0 downloads predate these features. Import an optional local `form-bank.json` under 词形活用 → TOPIK 重点 before restoring progress on a new device. The browser stores the bank separately from progress backups.

> The app interface is in Chinese; actual menu names are shown in parentheses.

- **Vocabulary, grammar & conjugation**: Pick a book and lesson in the top-left corner. 60 lessons, 220 vocabulary units, 4,445 words and expressions, and 396 grammar items. Click the Hanja under a word card to see its Sino-Korean word family.
- **Focused training** (专项训练): Pronunciation and final consonants (batchim), situational listening, Sino-Korean word families, sentence building and distinction, shadowing with recording comparison, sound-change rules, both number systems, and time expressions. Book 1 includes 30 original dialogues (3 per lesson) with translations, key points, and self-assessment.
- **Daily plan** (今日计划): Introduces new words from the current book (10 per day by default), schedules reviews with FSRS, and prioritizes mistakes. Quizzes, dictation, and recall-writing are tracked separately.
- **Korean handwriting input**: Answer recall, dictation, and number questions by hand. Recognition runs entirely on your device.

### Quick start (no installation)

1. Download the [desktop ZIP][desktop] and extract the entire archive. GitHub’s **Source code** archives require a build step.
2. Open `korean-study-room-desktop` and double-click `index.html`. Keep the `handwriting` folder and `CREDITS.txt` beside it.

**Before upgrading**, export your progress from the old version using **学习设置 → 导出备份**. If the new folder opens with an empty history, restore the JSON file using **学习设置 → 导入备份**.

### Run from source

Requires [Node.js](https://nodejs.org/) 24+ and npm. An internet connection is only needed for the first install.

```sh
git clone https://github.com/FengyuanAI/yonsei-korean-platform-oss.git
cd yonsei-korean-platform-oss
npm ci          # install dependencies
npm run dev     # start the dev server, then open the URL shown in the terminal (usually http://localhost:5173)
```

### Build

```sh
npm run build
```

After building, you can also double-click `index.html` at the project root. It opens `dist/index.html` automatically.

- `dist/index.html`: Desktop (offline) build — just double-click it. Keep the `handwriting` folder and `CREDITS.txt` next to it.
- `dist-web/`: Web build. Preview locally with `npm run preview`, or upload only this folder's contents to an HTTPS site. Your server must serve `.wasm` as `application/wasm` and `.mjs` with a JavaScript MIME type.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build desktop `dist/` and web `dist-web/` |
| `npm run build:web` | Build the web version only |
| `npm run preview` | Preview the built web version |
| `npm test` | Check the engine, book 1–6 vocabulary, and question bank |
| `npm run check` | Tests + build + browser acceptance tests |

### Speech & recording

- Uses your device/browser Korean voice (TTS) by default. Without a Korean voice pack, listening and shadowing audio may not play. To use your own audio files, see [docs/audio.md](docs/audio.md).
- Recording needs microphone permission; HTTPS or localhost is recommended. Each recording is up to 30 seconds and stays only in page memory.
- Recordings, handwriting, and study history are never uploaded.

### Progress & backup

Imports retain valid records and daily totals when an old item is missing. **学习设置 → 导出替换前副本** exports the most recent pre-import snapshot.

Progress is stored only in the current browser; there is no cloud sync. Before clearing browser data, switching devices, or changing the site URL, use **学习设置 → 导出备份** (Settings → Export backup, top right) to save a JSON file, and import it from the same menu to restore.

---

## Contributing · 기여 · 参与维护

See [CONTRIBUTING.md](CONTRIBUTING.md). Data lives in `data/vocabulary`, `data/lessons`, and `data/grammar`; after editing etymology fields run `node scripts/build-families.mjs`, then `npm test`.

## License · 라이선스 · 许可

Original code: [MIT](LICENSE). Learning data and vocabulary-derived content: CC BY-SA 3.0. Models and third-party components keep their own licenses — see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
