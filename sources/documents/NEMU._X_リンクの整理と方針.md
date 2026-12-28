> 2026-12-28 時点の写し。元の文書：[NEMU. X リンクの整理と方針](https://claude.ai/artifact/7wfgAai58xh2mNsomDhXxQ)（開けるのは本人だけ）

# NEMU. X リンクの整理と方針

2026年12月27日 · @タコ山田

**方針：まず全リポジトリに効く「共通の道具」を直し、NEMU. は 3D モデルと動きを小さく比べてから広げる。For Pixiv と研究には、指示文を 1 通ずつ送る。** 2026 年 12 月 27 日に見直し、Issue と PR にした。

「nemu」の X のリンク 18 件は、すべて Discord のプレビューで読んだ。長い投稿は途中で切れているので、冒頭だけのものは表にそう書いた。

## 方針と、今の状態

1. **共通の道具：毎回読む決まりを短くし、作る前に完了条件を見せる**
   - [study-plan の PR 17](https://github.com/noriakiumei/study-plan/pull/17) にした。AI の決まりを変えるので、マージは本人が決める。
   - マージのあと、NEMU-Lab、for-pixiv、research、grad-exam に配る。
2. **NEMU. の 3D モデル：靴 1 つで、三角形を減らす作り方を比べる**（[#272](https://github.com/noriakiumei/NEMU-Lab/issues/272)）
   - 視体積交差法（いくつかの方向の輪郭から形を削り出す方法）、Blender のデシメート（三角形を減らす機能）、[LATO.2](https://github.com/LoHhhha/LATO.2) を比べる。
   - どこまで減らすかは、結果の表を見て本人が決める。
3. **NEMU. の動き：腕の奥行きと手の向きだけを、SAM 3D Body と比べる**（[#273](https://github.com/noriakiumei/NEMU-Lab/issues/273)）
   - 良くならなければ、そこでやめる。
   - 走る動きは、歩きの直しが落ち着いてから。まだ Issue にしていない。
4. **NEMU. の聞く力：短い返事の聞き落としを比べる**（[#107](https://github.com/noriakiumei/NEMU-Lab/issues/107) に候補を追記）
   - 本人のマイクでの録音が要る。
5. **NEMU. の声：Irodori の「声」と「話し方」を分けた指定を試す**（[#82](https://github.com/noriakiumei/NEMU-Lab/issues/82)）
   - 「失敗しやすい原因」の記事が出てから。それまでは何もしない。
6. **NEMU. の開発の守り（並行）**
   - 画面を動かして確かめる手順を Skill にする（[#274](https://github.com/noriakiumei/NEMU-Lab/issues/274)）。
   - NEMU-Lab の `AGENTS.md` を短くする（[#275](https://github.com/noriakiumei/NEMU-Lab/issues/275)）。
7. **For Pixiv と研究：下の指示文を送る**
   - 本人の時間は、面接までは面接の準備が先。2〜6 は AI が進め、本人は結果を見て選ぶだけにする。

## 見直しで変えた所と理由

| 変えた所 | 理由 |
| --- | --- |
| 共通の道具を最初にした | 1 回直せば全リポジトリに効く。前の版は NEMU. に寄っていた |
| 動きの比較から「足のすべり」を外した | 前もって解いた踊りでは、すでに平均 0.8 mm まで減っている（決定 059）。残る問題は腕の奥行き |
| COSMI の考え方を使う案を、方針から外した | コードとデータがまだない。公開されたら見直す |
| 聞く力は新しい Issue にしなかった | 同じ比較の #107 が開いている |
| 声は記事を待つことにした | 失敗の原因が分かる前に試すと、やり直しになりやすい（意見） |
| 次に誰が話すかの予測（VAP、[#190](https://github.com/noriakiumei/NEMU-Lab/issues/190)）を外した | 試験済みで、割り込みが 11 回から 20 回に増えて見送られている（決定 071） |
| ほかのプロジェクトへは、指示文で頼む形にした | 本人が「勉強計画」で意見を出し、そこから各プロジェクトへ指示を出す形に合わせた |

## NEMU. 以外のプロジェクトへの案

同じリンクを、ほかのプロジェクトの今の中身と照らした。合うのは 3 つ。

### 共通の道具（study-plan から全リポジトリへ配る）

[Claude Code の使い方の記事](https://claude.dev/blog/rethinking-claude-code-best-practices/)から。いちばん効きそうなのはここ（意見）。

- **決まりの文を短くする（PR 17）。** 4 つのリポジトリの `AGENTS.md` は、同じ共通部分を持つ。重なっている文だけを削り、4,587 バイトを 4,022 バイトにした。「してはいけないこと」とマージの条件は変えていない。
- **作る前に完了条件を見せる（PR 17）。** 体験が大きく変わる機能では、案に、見て確かめられる条件を 1〜3 個付ける。
- **GitHub の側の守り（まだしない。本人が決める）。** 記事によると、プロジェクトのスレッドではリポジトリのフックと禁止の設定が効かない。study-plan、for-pixiv、research、grad-exam の `main` には、GitHub の側の保護もない。無料プランでは、[非公開のリポジトリに保護を付けられない](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)。今のプランは未確認。

### For Pixiv（インターンの準備）

- **面接の質問 4「AI に任せたところと、自分で決めたところは？」の準備に使う。** 記事は「間違えたとき元に戻せるか」で、任せる範囲を分けている。NEMU. の PR 3 本を、本人がこの見方で説明してみる。答えは本人が作る。
- **試作で、合格の条件を作る前に 2〜3 個書く。** 「どう確かめたか」を面接で説明しやすくなる（意見）。
- 新しい勉強時間は足さず、今の「NEMU. の説明」と試作の中で行う。

### 研究

- **身振りの記録を調べる道具の候補に、SAM 3D Body を加える。** 本命のテーマには、教師の手の動きから図を出す案がある。1 台のカメラの動画から、体と手の動きを立体で読める。
- GPU のない PC では 1 枚に 5〜15 秒かかるので、授業中には使えず、録画をあとで調べる用。まず軽い MediaPipe で足りるかを見るのが先（意見）。

### 合うものがなかったところ

- **院試**：なし。
- **勉強計画の日程と優先順位**：なし。`plan.md` は変えない。

## ほかのプロジェクトへ送る指示文のひな形

本人が「勉強計画」で出した意見や指示を、調整役がまとめて各プロジェクトへ送るときに使う。[使い方の記事](https://claude.dev/blog/rethinking-claude-code-best-practices/)と[指示の書き方の記事](https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/)をもとに、Claude が組み立てた案。

```
【してほしいこと】1 文で。何が、どうなればよいか。
【理由】本人の言葉をそのまま引用。調整役の読み方は「推測」と分けて書く。
【できたと言える状態】見て確かめられる条件を 1〜3 個。
【しないこと】今回の範囲の外。本人の承認が要る操作。
【読むもの】ファイルや Issue のリンク。中身は写さない。
【返してほしいこと】結果、どう確かめたか、自分で決めたこと。
止まったら、推測で進めず、できた所までと、止まった理由を返す。
```

書くときのこつ：

- **手順は細かく書かない。** 目的と条件を渡し、やり方は受け取った側に任せる。
- **送り先の `AGENTS.md` にある決まりは繰り返さない。** 同じ文が増えると、食い違いのもとになる。
- **1 通に 1 つの目的。** 別の話は別の指示にする（意見）。
- **承認は、本人の言葉があるときだけ書く。** 調整役の判断を、本人の承認のように書かない。
- NEMU. など Issue のある作業では、「できたと言える状態」の代わりに「完了条件」と書く（用語辞書の決まり）。

### For Pixiv への指示文

```
【してほしいこと】面接の質問 4「AI に任せたところと、自分で決めたところは？」に、
本人が NEMU. の PR 1 本を例に、自分の言葉で答えられるようにする。
【理由】本人の言葉：「改善案はNEMu.だけ？それ以外もある気がする」
「それらを踏まえた上でもう一度方針を見直してから適用して」。
この質問を選んだのは「勉強計画」側の提案。ピクシブの採用担当の座談会（新卒採用の話）に、
生成 AI との役割分担を自分の言葉で説明できるかを見る、とあるため。
【できたと言える状態】本人が何も見ずに 1 分で話し、
「なぜ任せたか」「間違いにどう気づいたか」の追加の質問にも答えられる。
【しないこと】答えを代わりに書かない。計画の時間を増やさず、
今の「NEMU. の説明」の中で行う。
【読むもの】interview/pixiv-interview-info.md の「練習で使う質問」、
https://claude.dev/blog/rethinking-claude-code-best-practices/
（間違えたとき元に戻せるかで、任せる範囲を分ける考え方）
【返してほしいこと】本人が詰まった所と、次に練習する質問。
止まったら、推測で進めず、できた所までと、止まった理由を返す。
```

### 研究への指示文

```
【してほしいこと】教師の身振りの録画から、手と体の動きを読む道具の候補を、
MediaPipe と SAM 3D Body の 2 つで比べたメモを themes/ に 1 つ作る。
【理由】本人の言葉：「改善案はNEMu.だけ？それ以外もある気がする」
「それらを踏まえた上でもう一度方針を見直してから適用して」。
本命のテーマに「発話と手の動きから映像を出す」道があり、発話の側の部品調べ
（themes/speech-to-text.md）はあるが、手の側がない。ここを選んだのは「勉強計画」側の提案。
【できたと言える状態】手の指まで読めるか、その場で使える速さか、要る PC、
使える条件（ライセンス）が、出典の URL 付きで表になっている。
どちらを先に試すかの意見と、その理由が 1 つある。
【しないこと】道具を入れて動かさない。テーマの進め方（身振りか脳計測か）を決めない。
本人の作業を増やさない。
【読むもの】themes/mental-imagery-for-teaching.md、themes/speech-to-text.md、
https://github.com/facebookresearch/sam-3d-body 、
https://github.com/AmmarkoV/SAM3DBody-cpp 、
https://github.com/google-ai-edge/mediapipe
【返してほしいこと】メモのリンク、先に試すほうと理由、確かめられなかったこと。
止まったら、推測で進めず、できた所までと、止まった理由を返す。
```

## 今は使わないもの

- **Motorica**：動きを作る AI。サイトに料金と使う条件が見つからなかった。NEMU-Lab は有料のサービスを使わない決まり。
- **GNM Body**：Google の体のモデル。動画から動きを読む機能はなく、NEMU. には自分の体があるので使い道が薄い（意見）。
- **RGB MoCap の非商用のモデル**：GVHMR、ExMR、PromptHMR は研究などに限られる。使うなら、中で選べる GEM-X にする。
- **Claude Skills 67 選**：「#勉強計画」のリンク。題名だけ分かった。まとめて入れると指示が増え、公式の記事がすすめる方向と逆になる（意見）。

## リンクの整理：3D モデル

| リンク | 投稿の中身 | その先と、NEMU. での扱い |
| --- | --- | --- |
| [ブーツを視体積交差法で](https://x.com/gznnk_/status/2136749787294945489) | Opus 5.6 に作らせ、軽くきれいにできた。形によって方法を使い分ける | #272 で比べる |
| [デシメートで減らす](https://x.com/gznnk_/status/2136735171160518734) | Blender の機能で減らせるが、形が崩れた | #272 で比べる |
| [LATO.2 で頭を軽く](https://x.com/gznnk_/status/2136775082282483888) | 頭のメッシュがかなり減った | [LATO.2](https://github.com/LoHhhha/LATO.2)：MIT、NVIDIA の GPU が必須（メモリ約 8 GB）、200〜5,000 頂点 |
| [テクスチャのずれを直す](https://x.com/gznnk_/status/2136790502041338011) | 展開図ではなく角度ごとに絵を作り、スクリプトで写し戻す | 模様がずれたときの直し方として残す |
| [OpenCV の紹介](https://x.com/studio_yebisu/status/2136767093563634000) | 「有効な手段」とある。冒頭だけで、何に使うかは不明 | 輪郭を元の絵と機械で比べる使い方が合いそう（推測） |
| [3D キャラ制作の資料まとめ](https://x.com/watasida_yoo/status/2136655860374098119) | Tripo と Three.js で安く作る話。冒頭だけ | 記事の本文は見つからなかった |

## リンクの整理：動き

| リンク | 投稿の中身 | その先と、NEMU. での扱い |
| --- | --- | --- |
| [歩きと走り（第 2 弾）](https://x.com/nabe_ai_dev_pt/status/2135025955135721672) | 重力と床からの力で、体の動きを追う | [gait-motion-lab](https://github.com/na-bey/gait-motion-lab)（MIT）、[力学の説明](https://github.com/na-bey/gait-motion-lab/blob/main/MECHANICS.md)、[出典](https://github.com/na-bey/gait-motion-lab/blob/main/SOURCES.md)。歩きは取り入れ済み（決定 060） |
| [同じ人の次の予告](https://x.com/nabe_ai_dev_pt/status/2136278448243151169) | いろいろなモデルに合えば公開したい | 公開を待つ |
| [動画生成から動きへ](https://x.com/gznnk_/status/2136712228284064131) | Qwen-Image と MiniMax で動画を作り、骨格を読んで 3D モデルに当てる | 撮れない動きの元の動画に使えそう（意見）。生成サービスの料金は未確認 |
| [動画から動きを起こす](https://x.com/gznnk_/status/2136724238547726572) | SAM 3D Body と Opus 5.6 で、なかなかうまくいった | [SAM 3D Body](https://github.com/facebookresearch/sam-3d-body)：独自の許諾で、条件つきで利用と改変ができる。[C++ 版](https://github.com/AmmarkoV/SAM3DBody-cpp)は CPU でも動き、BVH で書き出せる |
| [COSMI](https://x.com/tokufxug/status/2136633615308271665) | 動きの断片を組み合わせて、複合の動きを作る | [紹介ページ](https://ptrvilya.github.io/cosmi/)、[論文](https://arxiv.org/abs/2610.03252)。22.2 万本、275 時間 |
| [動画作りの流れ](https://x.com/cfenghub/status/2119366315970294122) | RGB MoCap で動きを読み、骨格を移し、動画にする。冒頭だけ | [RGB MoCap](https://github.com/toyxyz/toyxyz_RGBMocap)：Windows と NVIDIA の GPU が必須。足と手の接地を直せる。本体は MIT |
| [踊らせる実験](https://x.com/studio_yebisu/status/2135877020538245526)、[その続き](https://x.com/studio_yebisu/status/2135877022677377191) | ダンス動画を緑の人型にし、自分のモデルに踊らせる | [GNM Body](https://google.github.io/GNM/body/index)（Apache-2.0、プレビュー版） |
| [Motorica](https://x.com/80level/status/1770171348762911067) | 撮影なしで動きを作る AI | [公式サイト](https://motorica.com/) |

## リンクの整理：声と AI の使い方

| リンク | 投稿の中身 | その先と、NEMU. での扱い |
| --- | --- | --- |
| [Irodori の声作り](https://x.com/studiomasakaki/status/2136802264883057138) | 失敗しやすい原因が分かってきた。記事はこれから | [同じ人の v5-Small の記事](https://studiomasakaki.com/articles/13073007/)。#82 で使う |
| [Claude Code の使い方の見直し](https://x.com/claudedevs/status/2133677663692947473) | 長く任せるときの、リポジトリの整え方 | [公式の記事](https://claude.dev/blog/rethinking-claude-code-best-practices/)、[確かめ方](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)、[指示の書き方](https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/)。PR 17、#274、#275 に使った |
| [作った人の 28 分の動画](https://x.com/0xjokker/status/2079585205438808490) | 指示の書き方の講演 | [要約](https://explainx.ai/blog/boris-cherny-mastering-claude-code-30-minutes-talk-tips-claude-md-plan-first-2026)。同じ講演かは推測。食い違えば公式の記事を優先 |

「#勉強計画」からは、[Opus 5.6 と Blender の 3D 動画の教科書](https://x.com/29meat_ai/status/2135743374787227777)と [Claude Skills 67 選](https://x.com/ClaudeCode_love/article/2045082723027751079)の 2 件。どちらも題名だけ分かった。
