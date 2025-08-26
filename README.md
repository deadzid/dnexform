# DNEXForm

A comprehensive form management and workflow system built with Next.js, React, and Supabase.

## Project Structure

The project follows a standard Next.js structure with a `src` directory:

```
src/
  app/        # Next.js App Router components and pages
    admin/    # Admin functionality
    api/      # API routes
    approver/ # Approver functionality
    user/     # User functionality
    login/    # Login pages
  components/ # Reusable UI components
  lib/        # Utility functions
  forms/      # Form management functionality
  database/   # Database utility functions
  Messages/   # Internationalization files
  Data/       # Static data files
  styles/     # Global styles
public/       # Static assets
```

## Tech Stack

- **Frontend**: Next.js, React, TypeScript
- **UI**: Tailwind CSS, Shadcn UI
- **Form Builder**: Form.io
- **Backend**: Supabase (PostgreSQL)
- **Authentication**: Custom auth system with Supabase

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

3. Run the development server:

```bash
npm run dev
```

## Features

- Role-based access control (User, Approver, Admin)
- Dynamic form builder and management
- Multistep form submission process
- Financial and non-financial form sections
- Document upload and management
- Approval workflow with comments and history
- Categorized form listing and search

## Database Schema

See [DATABASE_SETUP.md](DATABASE_SETUP.md) for details on the database structure and setup.

# DnexForm

A web application for dynamic form management, approval workflows, and analytics, built with Next.js, React, Tailwind CSS, Supabase, Shadcn UI, and Form.io.

## Features

- Role-based dashboards (User, Approver, Admin)
- Dynamic form builder (Form.io)
- Supabase integration for authentication, storage, and database
- Approval and comments workflow
- Submission analytics
- Responsive design with Tailwind CSS

## Stack

- Next.js (React, SSR)
- TypeScript
- Tailwind CSS
- Shadcn UI
- Supabase
- Form.io

## Structure

- `app/` - Main application pages (user, approver, admin)
- `components/` - Reusable UI components
- `lib/` - Utility modules (Supabase, auth, Form.io)
- `public/` - Static assets
- `styles/` - Global and Tailwind styles

## Setup

1. Install dependencies: `npm install`
2. Configure `.env.local` with Supabase credentials
3. Run the dev server: `npm run dev`

---

# DnexForm 表单系统

一个用于动态表单管理、审批流程和分析的 Web 应用，基于 Next.js、React、Tailwind CSS、Supabase、Shadcn UI 和 Form.io 构建。

## 功能

- 基于角色的仪表板（用户、审批人、管理员）
- 动态表单构建器（Form.io）
- Supabase 集成（认证、存储、数据库）
- 审批与评论流程
- 提交分析
- 响应式设计（Tailwind CSS）

## 技术栈

- Next.js（React, SSR）
- TypeScript
- Tailwind CSS
- Shadcn UI
- Supabase
- Form.io

## 结构

- `app/` - 主要应用页面（用户、审批人、管理员）
- `components/` - 可复用 UI 组件
- `lib/` - 工具模块（Supabase、认证、Form.io）
- `public/` - 静态资源
- `styles/` - 全局和 Tailwind 样式

## 启动

1. 安装依赖：`npm install`
2. 配置 `.env.local`（Supabase 凭证）
3. 启动开发服务器：`npm run dev`

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
