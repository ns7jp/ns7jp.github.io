# AIなしで自力再現・説明する実践ワークシート

このシートは、**「AIの案内なしで本人がゼロから手を動かし、自分の言葉で説明できる」**一次実績をポートフォリオへ追加するための実践ガイドです。
事実を偽らず、実際に自分の手で実行した結果と自分の言葉だけを記録してください。

---

## 演習1：Windows 端末でのネットワーク・共有アクセス一次切り分け（目安：15分）

### 実施ルール
- AIチャットや自動生成は使わず、自分のWindows PC（または検証VM）でコマンドを実行する。
- コマンド名はメモを見てよいが、「なぜそのコマンドを打ったか」「出力から何が言えるか」は自分の言葉で書く。

### 実行するコマンド例（PowerShell / コマンドプロンプト）
1. IPアドレス・デフォルトゲートウェイ・DNSサーバーを確認する
   ```powershell
   ipconfig /all
   ```
2. 名前解決の成否を比べる（正常なドメイン vs 存在しないホスト名）
   ```powershell
   nslookup example.com
   nslookup portal.invalid
   ```
3. 疎通とHTTP応答を確認する
   ```powershell
   Test-NetConnection -ComputerName example.com -Port 443
   ```
4. （検証VMがある場合）共有フォルダの接続状況を確認する
   ```powershell
   net use
   ```

### 本人記入欄（実行後に埋める）
- **実施日・環境**：YYYY-MM-DD / （例：自宅Windows 11 PC）
- **AI使用有無**：使用なし（コマンド確認・判断・文章作成すべて本人）
- **観測した結果の要点**：
  - `ipconfig /all` で確認した項目：
  - `nslookup` で正常時と失敗時の違い：
  - `Test-NetConnection` の結果：
- **自分の言葉での解説（面接で30秒で話す想定）**：
  - 「『サイトが開かない』と言われたら、まず＿＿を確認します。理由は＿＿だからです。」
- **詰まった点・次に調べたこと**：
  - 

---

## 演習2：Linux（Nginx）の停止→ログ確認→復旧の自力再現（目安：15〜20分）

### 実施ルール
- AIに次のコマンドを聞かずに、検証用Linux（Ubuntu / CentOS / WSL2）で実施する。
- 画面キャプチャまたは実行ログ（時刻つき）を1セット保存する。

### 実施の流れ
1. 正常時の状態を確認する（`systemctl status nginx` / `curl -I http://127.0.0.1`）
2. 自分で意図的に停止する（`sudo systemctl stop nginx`）
3. 異常時の表示とログを確認する（`curl -I http://127.0.0.1` / `systemctl status nginx` / `journalctl -u nginx -n 20`）
4. サービスを再起動して復旧を確認する（`sudo systemctl start nginx` / `curl -I http://127.0.0.1`）

### 本人記入欄（実行後に埋める）
- **実施日・環境**：YYYY-MM-DD / （例：Ubuntu 24.04 VM）
- **AI使用有無**：使用なし（手順実行・ログ確認・文章作成すべて本人）
- **正常時 → 停止時 → 復旧後の結果**：
  - 正常時：
  - 停止時：
  - 復旧後：
- **自分の言葉での解説（面接で30秒で話す想定）**：
  - 「停止したときに確認したコマンドは＿＿と＿＿です。復旧できたと判断した根拠は＿＿です。」
- **詰まった点・気づき**：
  - 

---

## ポートフォリオへの反映手順

1. 上記2件のうち、まずは1件を実際に自分の手で実行し、本人記入欄を埋める。
2. 記入した内容をもとに、`helpdesk.html` および `index.html` の目立つ位置へ「本人がAIなしで実機確認・解説した記録」として掲載する。
3. 掲載後、`node scripts/check-static-links.js`、`node scripts/check-html-structure.js`、`node scripts/check-site-quality.js` で検査が通ることを確認する。
