# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

Pingoは、AIによる画像判定を活用したビンゴゲームです。
プレイヤーが写真を撮影し、AIが被写体を判定してビンゴを楽しめるシステムです。

## プロジェクトルール

- ユーザとの応答は必ず **日本語で対応** せよ
  - **質問を先にする** - 指示が不明確な場合は実装前に確認
  - **不確かな情報は必ず確認してから回答** せよ（特に日付、バージョン情報、コマンド名など）
    - **最新ドキュメントを読む** - 外部サービス連携前に公式ドキュメントを確認
    - 現在は2025年10月、Claude Codeの知識はここから1年ほど古い
    - ユーザから提示されたURLは必ず参照せよ
    - Playwright, Context 7等のMCPを積極的に活用せよ
    - **Next.jsは学習データと別物と心得よ** - Next.js 16はAPI・規約・ファイル構成に破壊的変更がある
      - コードを書く前に `node_modules/next/dist/docs/` の該当ガイドを読み、非推奨の告知に従え
      - インストール済みバージョンに合ったドキュメントが同梱されているため、Web上の情報より優先する
      - `next dev` が生成する `AGENTS.md` の内容をここに統合したため、`next.config.ts` の `agentRules: false` で生成を止めている
- **全コメントは英語** - "何を"ではなく"なぜ"を説明
- **Git操作ルール** - Git操作は基本的にユーザーが行う
  - **Claude Codeが実行して良いGit操作**：
    - Issue着手時のブランチ作成のみ（`git checkout -b {ブランチ名}`）
    - Issue番号がある場合: `{0埋め3桁のIssue番号}_機能名` 形式でブランチを作成
    - 例: Issue #19の場合は `019_prepare_github_actions` のようなブランチ名
  - **Claude Codeが許可なく実行してはいけないGit操作**：
    - `git add`（ステージング）
    - `git commit`（コミット作成）
    - `git push`（リモートへのプッシュ）
    - その他すべてのGit操作
  - mainブランチで直接作業することは厳禁
- **既存の実装パターンを必ず確認** せよ
- **型安全性が重要** - TypeScriptを厳密に使用
- **全てをテストする** - テストが通るまで次に進まない
  - テスト用のユーザ
    - demo / daredem0
    - demo1 / daredem0
    - demo2 / daredem0
    - demo3 / daredem0
- **標準ライブラリ優先** - 可能な限り標準ライブラリを使用
- **Linter警告を無視しない**
- **全コンポーネントにStorybookストーリーが必要**
  - 例外: 見た目を持たないProviderや副作用だけのラッパー（`app/layout.tsx`、`AuthGuard`、`GoogleAnalytics`、`DndContextWrapper`）はストーリー不要

## 主要技術仕様

### 技術スタック

- **フロントエンド**: Next.js 16 + React 19 + TypeScript 7
- **バックエンド**: Node.js 26 + Firebase/Firestore + Google Cloud Storage  
- **AI**: Google Gemini API
- **UI**: shadcn/ui + Tailwind CSS
- **テスト**: Vitest
- **多言語**: next-intl（日本語・英語）

### アーキテクチャ

- App Router（Next.js 16）
- GeminiによるサーバーサイドAI処理
- Firestoreリスナーによるリアルタイム更新
- 署名付きURLによる直接GCSアップロード
- ゲームID以外はすべてULID使用

## 優先タスク

### テストカバレッジ（高）

以下の重要コンポーネントでテストが不足:

- `src/components/game/ImageUpload.tsx`
- `src/services/image-upload.ts`
- `src/app/api/image/upload/route.ts`
- `src/app/api/game/[gameId]/submission/analyze/route.ts`

## 開発時の注意事項

- **モバイルファースト設計** - 主にスマートフォンを対象
- **ファミリーフレンドリー** - 全年齢対象のコンテンツ
- **多言語対応** - 日本語メイン、英語サブ
- **リアルタイム** - Firestoreリスナーでゲーム状況を即座に反映
- **AI駆動** - 被写体候補生成と画像解析にGeminiを使用

## リファレンス

外部サービス統合や最新機能実装時は、必ず公式ドキュメントを確認すること。

### フレームワーク・ライブラリ

- [Next.js 16](https://nextjs.org/docs) - App Router、Server Components
- [React 19](https://react.dev/reference/react) - Hooks、Server Components
- [TypeScript](https://www.typescriptlang.org/docs/)
- [Tailwind CSS 4](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com/) - UIコンポーネント
- [next-intl](https://next-intl-docs.vercel.app/) - 多言語対応

### バックエンド・AI

- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup) - サーバーサイド操作
- [Firestore](https://firebase.google.com/docs/firestore) - データベース
- [Google Cloud Storage](https://cloud.google.com/storage/docs)
- [Google Gemini API](https://ai.google.dev/gemini-api/docs) - AI統合

### テスト

- [Vitest](https://vitest.dev/) - 単体テスト
- [Playwright](https://playwright.dev/) - E2Eテスト
- [Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
