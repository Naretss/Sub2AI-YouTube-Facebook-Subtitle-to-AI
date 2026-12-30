# Chrome Web Store Listing — Sub2AI

## Store Metadata (English — Default)

- **Name:** Sub2AI — YouTube & Facebook Subtitle to AI
- **Short Summary (≤132 chars):**
  Copy YouTube & Facebook subtitles with ready-made AI prompts and paste directly into ChatGPT, Gemini, or Claude in one click.
- **Category:** Productivity
- **Languages:** English (Default), Thai

### Detailed Description (English)
Stop wasting time watching hour-long videos just to find key takeaways. **Sub2AI** extracts subtitles from **YouTube** (including Watch & Shorts) and **Facebook Videos**, pairs them with ready-made AI prompts, and sends them straight into **ChatGPT, Gemini, or Claude** in a single click.

**Key Features:**
- **YouTube Embedded Sidebar Panel:** Appears neatly at the top-right of YouTube video pages with collapsible UI, live transcript search, and click-to-seek timestamps.
- **YouTube & Facebook Support:** Works with manual and auto-generated captions on YouTube, plus captures WebVTT/SRT captions on Facebook videos.
- **Ready-Made AI Prompts:** Choose from Summarize, Checklist, Key Notes, Social Post, Raw Subtitles, or write & save your own Custom Prompt.
- **1-Click Send to AI:** Automatically copies and pastes your formatted prompt + transcript directly into ChatGPT, Gemini, or Claude.
- **Smart Long-Video Chunking:** Automatically splits long transcripts into manageable parts with character & token estimates.
- **Timestamp Toggle:** Include `[mm:ss]` timestamps for reference or remove them to save tokens.
- **Bilingual Interface:** Clean Obsidian Studio Dark UI available in **English (Default)** and **Thai (ไทย)**.
- **100% Local & Private:** No accounts, no tracking, no external backend servers.

---

## Store Metadata (ภาษาไทย — Thai)

- **ชื่อ:** Sub2AI — คัดลอกซับไตเติล YouTube & Facebook ไป AI
- **คำอธิบายสั้น (≤132 ตัวอักษร):**
  คัดลอกซับไตเติล YouTube และ Facebook พร้อม Prompt สำเร็จรูป ส่งไปวางใน ChatGPT, Gemini หรือ Claude ได้ในคลิกเดียว

### คำอธิบายแบบละเอียด (ภาษาไทย)
ประหยัดเวลาดูคลิปยาวเป็นชั่วโมง! **Sub2AI** ช่วยดึงซับไตเติลจาก **YouTube** (ทั้งคลิปปกติและ Shorts) และ **Facebook Video** มาจับคู่กับ **Prompt สำเร็จรูป** แล้วส่งไปวางใน **ChatGPT, Gemini หรือ Claude** ได้ทันทีในคลิกเดียว

**ฟีเจอร์เด่น:**
- **กล่อง Sub2AI ด้านขวา YouTube:** แสดงเหนือคลิปแนะนำทันที พับ/กางได้ ค้นหาคำในซับได้ และคลิกที่บรรทัดซับเพื่อข้ามเวลาในคลิปได้ทันที
- **รองรับทั้ง YouTube & Facebook:** ดึงได้ทั้งซับปกติและ Auto-caption บน YouTube รวมถึงดักจับไฟล์ซับไตเติลของวิดีโอบน Facebook
- **Prompt สำเร็จรูปสำหรับ AI:** สรุปใจความ, ถอด Checklist, แปล+สรุปไทย, สร้างโพสต์/สคริปต์, ซับดิบ หรือกำหนด Prompt เองได้
- **ส่งไป AI ในคลิกเดียว:** คัดลอกและเปิดแท็บ ChatGPT / Gemini / Claude พร้อมวางข้อความลงช่องแชตให้อัตโนมัติ
- **แบ่งท่อนคลิปยาวอัตโนมัติ:** แบ่งซับคลิปยาวออกเป็นส่วนๆ พร้อมแสดงจำนวนตัวอักษรและประมาณการ Token
- **สลับภาษาได้ 2 ภาษา:** รองรับทั้ง **English (Default)** และ **ภาษาไทย (TH)**
- **ปลอดภัย 100%:** ทำงานในเครื่องทั้งหมด ไม่เก็บข้อมูลส่วนตัวและไม่ส่งข้อมูลไปเซิร์ฟเวอร์ภายนอก

---

## Single Purpose & Permission Justifications (for Chrome Web Store Review)

- **Single Purpose:** Extract video subtitles/captions from YouTube and Facebook pages, format them with user-selected AI prompts, and copy or paste them into ChatGPT, Gemini, or Claude.
- **`activeTab`:** Required to query the active YouTube or Facebook tab when the user opens the extension popup.
- **`storage`:** Stores user preferences locally (language, prompt template, custom prompt, timestamp preference, panel collapse state) and temporarily holds the user-triggered prompt for auto-pasting into the opened AI tab.
- **`clipboardWrite`:** Copies the formatted subtitles and prompt when the user clicks Copy or an AI shortcut button.
- **Host permissions (`youtube.com`, `facebook.com`):** Needed to read subtitle tracks and display the embedded YouTube sidebar panel / quick copy button.
- **Host permissions (`chatgpt.com`, `gemini.google.com`, `claude.ai`):** Needed only to paste the user-requested subtitle prompt into the chat input field when the user clicks one of the AI shortcut buttons.
