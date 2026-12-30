#!/usr/bin/env python3
"""Generate Chrome Web Store promo tiles and screenshots in EN and TH using headless Chrome/Edge."""

import os
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "store-assets"

BROWSER_CANDIDATES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


def find_browser() -> str:
    for path in BROWSER_CANDIDATES:
        if os.path.isfile(path):
            return path
    for name in ("chrome", "msedge", "google-chrome"):
        found = shutil.which(name)
        if found:
            return found
    raise RuntimeError("No Chrome or Edge executable found for headless rendering.")


COPY = {
    "en": {
        "lang_attr": "en",
        "tag": "Chrome Extension • YouTube & Facebook",
        "hero_title": "Copy Subtitles to AI<br/>in One Click",
        "hero_sub": "Extract YouTube & Facebook captions with ready-made prompts and auto-paste straight into ChatGPT, Gemini, or Claude.",
        "pill1": "YouTube & Facebook",
        "pill2": "6 AI Prompt Templates",
        "pill3": "1-Click Auto-Paste",
        "s1_kicker": "CLEAN OBSIDIAN STUDIO UI",
        "s1_title": "Instant Subtitles +<br/>Ready-Made AI Prompts",
        "s1_desc": "Pick your subtitle language, toggle timestamps, choose a prompt template, and copy or send straight to AI — all in one compact view.",
        "s1_b1": "Supports YouTube Watch, Shorts & Facebook Videos",
        "s1_b2": "Smart token counter & automatic long-video splitting",
        "s1_b3": "Bilingual interface: English (Default) & Thai",
        "s2_kicker": "EMBEDDED YOUTUBE SIDEBAR",
        "s2_title": "Built Right Into<br/>Your YouTube Page",
        "s2_desc": "Sub2AI sits cleanly at the top-right beside your video. Search any keyword in the transcript and click any line to jump straight to that moment.",
        "s2_b1": "Collapsible panel — never gets in the way",
        "s2_b2": "Click any timestamp to seek the video instantly",
        "s2_b3": "Auto-reloads subtitles when you switch videos",
        "s3_kicker": "ONE-CLICK AI WORKFLOW",
        "s3_title": "Send Directly to<br/>ChatGPT, Gemini & Claude",
        "s3_desc": "Skip manual copy-pasting. Sub2AI opens your favorite AI assistant and automatically fills the chat box with your prompt and transcript.",
        "s3_step1_t": "1. Open Video",
        "s3_step1_d": "YouTube Watch, Shorts, or Facebook Video with captions.",
        "s3_step2_t": "2. Pick Prompt",
        "s3_step2_d": "Summarize, Checklist, Key Notes, Social Post, or Custom.",
        "s3_step3_t": "3. Auto-Paste to AI",
        "s3_step3_d": "Opens ChatGPT, Gemini, or Claude and pastes automatically.",
        "promo_title": "Sub2AI",
        "promo_sub": "YouTube & Facebook Subtitles to AI",
        "promo_badge": "1-Click • ChatGPT • Gemini • Claude",
        "marquee_title": "Turn Any YouTube or Facebook Video Into AI Notes",
        "marquee_sub": "Extract subtitles, attach ready-made prompts, and auto-paste into ChatGPT, Gemini, or Claude in one click.",
        "ui_sub": "YouTube & Facebook Subtitle",
        "ui_vid_title": "How to Build Production AI Agents in 2026 — Full Walkthrough",
        "ui_lang_opt": "English (auto-generated)",
        "ui_ts": "Timestamps",
        "ui_prompt_head": "AI Prompt",
        "ui_stats": "14,280 chars (~4,080 tokens)",
        "ui_tpls": ["Summarize", "Checklist", "Key Notes", "Social Post", "Raw Only", "Custom"],
        "ui_preview_head": "Subtitle Preview",
        "ui_sidebar_head": "Transcript (click to seek)",
        "ui_search": "Search...",
        "ui_copy": "Copy Prompt + Subtitles",
        "ui_support": "Buy me a coffee",
        "ui_lang_btn": "EN",
        "ui_lines": [
            ("00:12", "Welcome back! Today we are breaking down the complete architecture for fast, reliable workflows."),
            ("00:28", "First, notice how extracting clean transcripts saves hours of manual note-taking every week."),
            ("00:45", "Next, we pair the transcript with structured prompts so the AI gives concise, actionable bullet points."),
            ("01:04", "Finally, let's test splitting long 2-hour podcasts into clean chunks with token estimates."),
        ],
    },
    "th": {
        "lang_attr": "th",
        "tag": "ส่วนขยาย Chrome • YouTube & Facebook",
        "hero_title": "คัดลอกซับไตเติลไป AI<br/>จบในคลิกเดียว",
        "hero_sub": "ดึงซับจาก YouTube และ Facebook พร้อม Prompt สำเร็จรูป ส่งไปวางใน ChatGPT, Gemini หรือ Claude ให้อัตโนมัติ",
        "pill1": "YouTube & Facebook",
        "pill2": "Prompt สำเร็จรูป 6 แบบ",
        "pill3": "วางเข้า AI อัตโนมัติ",
        "s1_kicker": "ดีไซน์ OBSIDIAN STUDIO DARK",
        "s1_title": "ดึงซับไว + Prompt สำเร็จรูป<br/>พร้อมใช้งานทันที",
        "s1_desc": "เลือกภาษาซับ เปิด/ปิดเวลา เลือกเทมเพลต Prompt แล้วกดคัดลอกหรือส่งตรงเข้า AI ได้ครบในหน้าต่างเดียว ไม่ต้องสลับแท็บไปมา",
        "s1_b1": "รองรับ YouTube ปกติ, Shorts และวิดีโอบน Facebook",
        "s1_b2": "คำนวณจำนวน Token และแบ่งท่อนคลิปยาวให้อัตโนมัติ",
        "s1_b3": "สลับภาษาได้ 2 ภาษา: English (ค่าเริ่มต้น) และ ภาษาไทย",
        "s2_kicker": "กล่องด้านขวาบนหน้า YOUTUBE",
        "s2_title": "แทรกไว้ด้านขวา YouTube<br/>อ่านง่าย คลิกข้ามเวลาได้",
        "s2_desc": "กล่อง Sub2AI แสดงเหนือวิดีโอแนะนำอย่างเป็นระเบียบ ค้นหาคำสำคัญในซับได้ และคลิกที่บรรทัดไหนเพื่อข้ามวิดีโอไปวินาทีนั้นทันที",
        "s2_b1": "พับ/กางกล่องได้ ไม่เกะกะการรับชมวิดีโอ",
        "s2_b2": "คลิกเวลาบนบรรทัดซับเพื่อข้ามไปช่วงนั้นของคลิปทันที",
        "s2_b3": "โหลดซับคลิปใหม่อัตโนมัติเมื่อเปลี่ยนวิดีโอ",
        "s3_kicker": "ส่งเข้า AI ในคลิกเดียว",
        "s3_title": "เปิดและวางข้อความลง<br/>ChatGPT, Gemini และ Claude",
        "s3_desc": "ลดขั้นตอนก๊อปวางซ้ำๆ กดปุ่มเดียว Sub2AI จะเปิดเว็บ AI ที่คุณเลือกและวาง Prompt พร้อมซับไตเติลลงในช่องแชตให้อัตโนมัติ",
        "s3_step1_t": "1. เปิดคลิปวิดีโอ",
        "s3_step1_d": "รองรับทั้ง YouTube Watch, Shorts และวิดีโอบน Facebook",
        "s3_step2_t": "2. เลือก Prompt ที่ต้องการ",
        "s3_step2_d": "สรุปใจความ, ถอด Checklist, แปล+สรุปไทย, โพสต์ หรือกำหนดเอง",
        "s3_step3_t": "3. ส่งเข้า AI อัตโนมัติ",
        "s3_step3_d": "เปิด ChatGPT, Gemini หรือ Claude แล้ววางข้อความให้ทันที",
        "promo_title": "Sub2AI",
        "promo_sub": "คัดลอกซับ YouTube & Facebook ไป AI",
        "promo_badge": "คลิกเดียว • ChatGPT • Gemini • Claude",
        "marquee_title": "เปลี่ยนคลิป YouTube & Facebook ยาวๆ ให้เป็นสรุปด้วย AI",
        "marquee_sub": "ดึงซับไตเติล แนบ Prompt สำเร็จรูป และส่งไปวางใน ChatGPT, Gemini หรือ Claude ได้ในคลิกเดียว",
        "ui_sub": "คัดลอกซับ YouTube & Facebook",
        "ui_vid_title": "สรุปเทคนิคใช้งาน AI ช่วยทำงานให้ไวขึ้น 10 เท่า — สอนครบในคลิปเดียว",
        "ui_lang_opt": "Thai (auto-generated)",
        "ui_ts": "ใส่เวลา",
        "ui_prompt_head": "Prompt สำหรับ AI",
        "ui_stats": "16,324 ตัวอักษร (~4,664 tokens)",
        "ui_tpls": ["สรุปใจความ", "ถอด Checklist", "แปล + สรุปไทย", "โพสต์ / สคริปต์", "ซับดิบ", "กำหนดเอง"],
        "ui_preview_head": "ตัวอย่างซับไตเติล",
        "ui_sidebar_head": "ซับไตเติล (คลิกข้ามเวลา)",
        "ui_search": "ค้นหาคำ...",
        "ui_copy": "คัดลอก Prompt + ซับไตเติล",
        "ui_support": "สนับสนุนค่ากาแฟผู้พัฒนา",
        "ui_lang_btn": "ไทย",
        "ui_lines": [
            ("00:12", "สวัสดีครับ วันนี้เราจะมาดูวิธีใช้ AI สรุปคลิปยาวๆ ให้จบภายในไม่กี่วินาที"),
            ("00:28", "ขั้นตอนแรก แค่ดึงซับไตเติลที่สะอาดออกมาพร้อมเลือกเทมเพลต Prompt ที่ต้องการ"),
            ("00:45", "จากนั้นกดปุ่มเดียวเพื่อส่งเข้า ChatGPT, Gemini หรือ Claude ได้เลยทันที"),
            ("01:04", "ถ้าคลิปยาวเกิน 1 ชั่วโมง ระบบจะแบ่งเป็นส่วนๆ ให้คัดลอกง่ายและไม่เกินลิมิต Token"),
        ],
    },
}

BASE_CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #090a0c;
  color: #f4f4f5;
  font-family: "Segoe UI", "Leelawadee UI", "Noto Sans Thai", -apple-system, BlinkMacSystemFont, sans-serif;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}
.canvas {
  width: 100vw;
  height: 100vh;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 56px 72px;
  background:
    radial-gradient(circle at 82% 20%, rgba(56, 189, 248, 0.14), transparent 46%),
    radial-gradient(circle at 14% 85%, rgba(16, 185, 129, 0.08), transparent 44%),
    #090a0c;
}
.left-col {
  width: 520px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  z-index: 2;
}
.kicker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.35);
  color: #7dd3fc;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.headline {
  font-size: 46px;
  font-weight: 800;
  line-height: 1.16;
  letter-spacing: -0.025em;
  color: #ffffff;
}
.desc {
  font-size: 18px;
  line-height: 1.6;
  color: #a1a1aa;
}
.bullets {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 6px;
}
.bullet {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  color: #e4e4e7;
  font-weight: 500;
}
.bcheck {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(56, 189, 248, 0.16);
  border: 1px solid rgba(56, 189, 248, 0.45);
  color: #38bdf8;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 800;
  flex-shrink: 0;
}

/* Mockup Popup Card */
.popup-card {
  width: 440px;
  background: #111214;
  border: 1px solid rgba(255, 255, 255, 0.13);
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 32px 72px rgba(0, 0, 0, 0.65);
}
.p-head { display: flex; align-items: center; justify-content: space-between; }
.p-brand { display: flex; align-items: center; gap: 10px; }
.p-mark {
  width: 32px; height: 32px; border-radius: 8px;
  background: #18191d; border: 1px solid rgba(255,255,255,0.16);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 800; color: #f4f4f5;
}
.p-title { font-size: 15px; font-weight: 700; color: #f4f4f5; }
.p-sub { font-size: 11.5px; color: #71717a; }
.p-badges { display: flex; align-items: center; gap: 6px; }
.yt-pill {
  padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700;
  background: rgba(239,68,68,0.14); color: #f87171; border: 1px solid rgba(239,68,68,0.28);
}
.lang-pill {
  padding: 4px 8px; border-radius: 7px; font-size: 11px; font-weight: 700;
  background: #18191d; color: #f4f4f5; border: 1px solid rgba(255,255,255,0.1);
}
.source-box {
  background: #18191d; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px;
  padding: 11px 12px; display: flex; flex-direction: column; gap: 9px;
}
.vid-name { font-size: 13.5px; font-weight: 600; color: #f4f4f5; line-height: 1.4; }
.ctrl-row { display: flex; align-items: center; gap: 8px; }
.fake-sel {
  flex: 1; padding: 7px 10px; border-radius: 8px; background: #0b0c0e;
  border: 1px solid rgba(255,255,255,0.08); font-size: 12px; color: #e4e4e7;
}
.fake-sw {
  display: inline-flex; align-items: center; gap: 7px; padding: 6px 10px;
  border-radius: 8px; background: #0b0c0e; border: 1px solid rgba(255,255,255,0.08);
  font-size: 12px; color: #f4f4f5;
}
.sw-on {
  width: 26px; height: 15px; border-radius: 999px; background: #38bdf8;
  position: relative;
}
.sw-on::after {
  content: ""; position: absolute; right: 2px; top: 2px;
  width: 11px; height: 11px; border-radius: 50%; background: #09090b;
}
.sec-hd { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #a1a1aa; font-weight: 600; }
.stats { font-size: 11px; color: #71717a; font-variant-numeric: tabular-nums; }
.tpl-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.tpl {
  padding: 7px 6px; border-radius: 8px; text-align: center; font-size: 11.5px;
  background: #18191d; border: 1px solid rgba(255,255,255,0.08); color: #a1a1aa; font-weight: 500;
}
.tpl.active {
  background: rgba(56,189,248,0.14); border-color: rgba(56,189,248,0.45);
  color: #e0f2fe; font-weight: 700;
}
.preview-well {
  background: #0b0c0e; border: 1px solid rgba(255,255,255,0.08); border-radius: 8px;
  padding: 10px 11px; display: flex; flex-direction: column; gap: 8px;
}
.t-line { display: flex; gap: 8px; align-items: flex-start; font-size: 12px; color: #d4d4d8; line-height: 1.45; }
.t-ts {
  font-family: Consolas, monospace; font-size: 11px; font-weight: 700;
  color: #38bdf8; background: rgba(56,189,248,0.12); padding: 1px 5px; border-radius: 4px;
  flex-shrink: 0;
}
.btn-main {
  width: 100%; padding: 10px; border-radius: 8px; background: #f4f4f5; color: #09090b;
  font-size: 13.5px; font-weight: 700; text-align: center;
}
.ai-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.ai-btn {
  padding: 8px 6px; border-radius: 8px; background: #18191d;
  border: 1px solid rgba(255,255,255,0.09); color: #f4f4f5; font-size: 12px; font-weight: 600;
  display: flex; align-items: center; justify-content: center; gap: 6px;
}
.dot { width: 7px; height: 7px; border-radius: 50%; }
.d-g { background: #10b981; }
.d-b { background: #60a5fa; }
.d-o { background: #f59e0b; }
.sup-btn {
  padding: 7px; border-radius: 8px; border: 1px solid rgba(251,191,36,0.24);
  background: rgba(251,191,36,0.07); color: #fde68a; font-size: 11.5px; font-weight: 600;
  text-align: center;
}
"""


def build_popup_card_html(c: dict, show_timestamps: bool = True) -> str:
    tpls = "".join(
        f'<div class="tpl{" active" if i == 0 else ""}">{label}</div>'
        for i, label in enumerate(c["ui_tpls"])
    )
    lines = "".join(
        f'<div class="t-line"><span class="t-ts">{ts}</span><span>{txt}</span></div>'
        if show_timestamps
        else f'<div class="t-line"><span>{txt}</span></div>'
        for ts, txt in c["ui_lines"][:3]
    )
    return f"""
    <div class="popup-card">
      <div class="p-head">
        <div class="p-brand">
          <div class="p-mark">CC</div>
          <div>
            <div class="p-title">Sub2AI</div>
            <div class="p-sub">{c["ui_sub"]}</div>
          </div>
        </div>
        <div class="p-badges">
          <span class="yt-pill">YouTube</span>
          <span class="lang-pill">{c["ui_lang_btn"]}</span>
        </div>
      </div>
      <div class="source-box">
        <div class="vid-name">{c["ui_vid_title"]}</div>
        <div class="ctrl-row">
          <div class="fake-sel">{c["ui_lang_opt"]}</div>
          <div class="fake-sw"><span class="sw-on"></span><span>{c["ui_ts"]}</span></div>
        </div>
      </div>
      <div class="sec-hd"><span>{c["ui_prompt_head"]}</span><span class="stats">{c["ui_stats"]}</span></div>
      <div class="tpl-grid">{tpls}</div>
      <div class="sec-hd"><span>{c["ui_preview_head"]}</span><span class="stats">{c["ui_search"]}</span></div>
      <div class="preview-well">{lines}</div>
      <div class="btn-main">{c["ui_copy"]}</div>
      <div class="ai-grid">
        <div class="ai-btn"><span class="dot d-g"></span>ChatGPT</div>
        <div class="ai-btn"><span class="dot d-b"></span>Gemini</div>
        <div class="ai-btn"><span class="dot d-o"></span>Claude</div>
      </div>
      <div class="sup-btn">{c["ui_support"]}</div>
    </div>
    """


def html_screenshot_1(c: dict) -> str:
    return f"""<!DOCTYPE html><html lang="{c["lang_attr"]}"><head><meta charset="utf-8"><style>{BASE_CSS}</style></head>
<body><div class="canvas">
  <div class="left-col">
    <div class="kicker">{c["s1_kicker"]}</div>
    <div class="headline">{c["s1_title"]}</div>
    <div class="desc">{c["s1_desc"]}</div>
    <div class="bullets">
      <div class="bullet"><span class="bcheck">✓</span><span>{c["s1_b1"]}</span></div>
      <div class="bullet"><span class="bcheck">✓</span><span>{c["s1_b2"]}</span></div>
      <div class="bullet"><span class="bcheck">✓</span><span>{c["s1_b3"]}</span></div>
    </div>
  </div>
  {build_popup_card_html(c, show_timestamps=True)}
</div></body></html>"""


def html_screenshot_2(c: dict) -> str:
    lines = "".join(
        f'<div class="t-line"><span class="t-ts">{ts}</span><span>{txt}</span></div>'
        for ts, txt in c["ui_lines"]
    )
    tpls = "".join(
        f'<div class="tpl{" active" if i == 0 else ""}">{label}</div>'
        for i, label in enumerate(c["ui_tpls"])
    )
    extra = """
    .yt-browser {
      width: 660px; height: 610px; background: #0f0f0f;
      border: 1px solid rgba(255,255,255,0.14); border-radius: 16px;
      overflow: hidden; box-shadow: 0 32px 72px rgba(0,0,0,0.7);
      display: flex; flex-direction: column;
    }
    .yt-topbar {
      height: 44px; background: #141414; border-bottom: 1px solid rgba(255,255,255,0.08);
      display: flex; align-items: center; justify-content: space-between; padding: 0 16px;
    }
    .yt-logo { font-weight: 800; font-size: 14px; color: #fff; display: flex; align-items: center; gap: 7px; }
    .yt-red { width: 22px; height: 15px; border-radius: 4px; background: #ef4444; display: inline-block; }
    .yt-body { flex: 1; display: grid; grid-template-columns: 1fr 310px; gap: 14px; padding: 14px; }
    .yt-player {
      background: linear-gradient(145deg, #1b2434, #0d1117);
      border-radius: 10px; height: 220px; position: relative;
      display: flex; align-items: flex-end; justify-content: center; padding: 16px;
      border: 1px solid rgba(255,255,255,0.08);
    }
    .yt-cc-cap {
      background: rgba(0,0,0,0.78); color: #fff; padding: 6px 12px; border-radius: 6px;
      font-size: 12px; text-align: center;
    }
    .yt-vid-t { margin-top: 12px; font-size: 15px; font-weight: 700; color: #f4f4f5; line-height: 1.4; }
    .yt-meta { margin-top: 8px; height: 12px; width: 65%; border-radius: 6px; background: #222; }
    .yt-meta2 { margin-top: 8px; height: 10px; width: 45%; border-radius: 6px; background: #1c1c1c; }
    .yt-sidebar {
      background: #111214; border: 1px solid rgba(56,189,248,0.4); border-radius: 12px;
      padding: 12px; display: flex; flex-direction: column; gap: 9px;
    }
    .yt-sidebar .t-line { font-size: 11px; }
    .yt-sidebar .tpl { font-size: 10px; padding: 5px 3px; }
    """
    return f"""<!DOCTYPE html><html lang="{c["lang_attr"]}"><head><meta charset="utf-8"><style>{BASE_CSS}{extra}</style></head>
<body><div class="canvas" style="padding: 48px 56px;">
  <div class="left-col" style="width: 460px;">
    <div class="kicker">{c["s2_kicker"]}</div>
    <div class="headline" style="font-size: 42px;">{c["s2_title"]}</div>
    <div class="desc" style="font-size: 17px;">{c["s2_desc"]}</div>
    <div class="bullets">
      <div class="bullet"><span class="bcheck">✓</span><span>{c["s2_b1"]}</span></div>
      <div class="bullet"><span class="bcheck">✓</span><span>{c["s2_b2"]}</span></div>
      <div class="bullet"><span class="bcheck">✓</span><span>{c["s2_b3"]}</span></div>
    </div>
  </div>
  <div class="yt-browser">
    <div class="yt-topbar">
      <div class="yt-logo"><span class="yt-red"></span>YouTube</div>
      <div style="font-size:11px;color:#71717a;">youtube.com/watch?v=...</div>
    </div>
    <div class="yt-body">
      <div>
        <div class="yt-player">
          <div class="yt-cc-cap">{c["ui_lines"][0][1]}</div>
        </div>
        <div class="yt-vid-t">{c["ui_vid_title"]}</div>
        <div class="yt-meta"></div>
        <div class="yt-meta2"></div>
      </div>
      <div class="yt-sidebar">
        <div class="p-head">
          <div class="p-brand">
            <div class="p-mark" style="width:26px;height:26px;font-size:10px;">CC</div>
            <div><div class="p-title" style="font-size:13px;">Sub2AI</div></div>
          </div>
          <span class="lang-pill">{c["ui_lang_btn"]}</span>
        </div>
        <div class="tpl-grid">{tpls}</div>
        <div class="sec-hd" style="font-size:11px;"><span>{c["ui_sidebar_head"]}</span></div>
        <div class="preview-well" style="gap:7px;padding:8px;">{lines}</div>
        <div class="btn-main" style="padding:8px;font-size:12px;">{c["ui_copy"]}</div>
        <div class="ai-grid">
          <div class="ai-btn" style="font-size:11px;padding:6px 4px;"><span class="dot d-g"></span>ChatGPT</div>
          <div class="ai-btn" style="font-size:11px;padding:6px 4px;"><span class="dot d-b"></span>Gemini</div>
          <div class="ai-btn" style="font-size:11px;padding:6px 4px;"><span class="dot d-o"></span>Claude</div>
        </div>
      </div>
    </div>
  </div>
</div></body></html>"""


def html_screenshot_3(c: dict) -> str:
    extra = """
    .center-canvas {
      width: 100vw; height: 100vh; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 36px; padding: 54px 72px;
      background:
        radial-gradient(circle at 50% 15%, rgba(56,189,248,0.14), transparent 50%),
        #090a0c;
    }
    .top-head { text-align: center; max-width: 820px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .steps-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; width: 100%; max-width: 1080px; }
    .step-card {
      background: #111214; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px;
      padding: 26px 24px; display: flex; flex-direction: column; gap: 14px;
    }
    .step-card.hl { border-color: rgba(56,189,248,0.45); background: #14171d; }
    .step-title { font-size: 20px; font-weight: 700; color: #fff; }
    .step-desc { font-size: 15px; line-height: 1.55; color: #a1a1aa; }
    .platform-row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
    .chip {
      padding: 6px 12px; border-radius: 999px; font-size: 12.5px; font-weight: 600;
      background: #18191d; border: 1px solid rgba(255,255,255,0.12); color: #e4e4e7;
      display: inline-flex; align-items: center; gap: 7px;
    }
    """
    return f"""<!DOCTYPE html><html lang="{c["lang_attr"]}"><head><meta charset="utf-8"><style>{BASE_CSS}{extra}</style></head>
<body><div class="center-canvas">
  <div class="top-head">
    <div class="kicker">{c["s3_kicker"]}</div>
    <div class="headline" style="font-size: 46px;">{c["s3_title"]}</div>
    <div class="desc" style="font-size: 18px;">{c["s3_desc"]}</div>
  </div>
  <div class="steps-grid">
    <div class="step-card">
      <div class="step-title">{c["s3_step1_t"]}</div>
      <div class="step-desc">{c["s3_step1_d"]}</div>
      <div class="platform-row">
        <span class="chip"><span class="dot" style="background:#ef4444;"></span>YouTube</span>
        <span class="chip"><span class="dot" style="background:#3b82f6;"></span>Facebook</span>
      </div>
    </div>
    <div class="step-card">
      <div class="step-title">{c["s3_step2_t"]}</div>
      <div class="step-desc">{c["s3_step2_d"]}</div>
      <div class="platform-row">
        <span class="chip">{c["ui_tpls"][0]}</span>
        <span class="chip">{c["ui_tpls"][1]}</span>
        <span class="chip">{c["ui_tpls"][5]}</span>
      </div>
    </div>
    <div class="step-card hl">
      <div class="step-title">{c["s3_step3_t"]}</div>
      <div class="step-desc">{c["s3_step3_d"]}</div>
      <div class="platform-row">
        <span class="chip"><span class="dot d-g"></span>ChatGPT</span>
        <span class="chip"><span class="dot d-b"></span>Gemini</span>
        <span class="chip"><span class="dot d-o"></span>Claude</span>
      </div>
    </div>
  </div>
</div></body></html>"""


def html_promo_small(c: dict) -> str:
    return f"""<!DOCTYPE html><html lang="{c["lang_attr"]}"><head><meta charset="utf-8"><style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 440px; height: 280px; overflow: hidden;
  font-family: "Segoe UI", "Leelawadee UI", "Noto Sans Thai", sans-serif;
  background: radial-gradient(circle at 85% 15%, rgba(56,189,248,0.22), transparent 55%), #0b0c0e;
  color: #f4f4f5; display: flex; flex-direction: column; justify-content: center;
  align-items: center; text-align: center; padding: 24px; gap: 14px;
}}
.mark {{
  width: 54px; height: 54px; border-radius: 14px; background: #18191d;
  border: 1px solid rgba(56,189,248,0.45); display: flex; align-items: center; justify-content: center;
  font-size: 20px; font-weight: 800; color: #fff;
}}
.title {{ font-size: 30px; font-weight: 800; letter-spacing: -0.02em; }}
.sub {{ font-size: 14.5px; color: #a1a1aa; line-height: 1.4; }}
.badge {{
  padding: 6px 14px; border-radius: 999px; background: rgba(56,189,248,0.14);
  border: 1px solid rgba(56,189,248,0.38); color: #7dd3fc; font-size: 12px; font-weight: 700;
}}
</style></head>
<body>
  <div class="mark">CC</div>
  <div class="title">{c["promo_title"]}</div>
  <div class="sub">{c["promo_sub"]}</div>
  <div class="badge">{c["promo_badge"]}</div>
</body></html>"""


def html_marquee(c: dict) -> str:
    return f"""<!DOCTYPE html><html lang="{c["lang_attr"]}"><head><meta charset="utf-8"><style>
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1400px; height: 560px; overflow: hidden;
  font-family: "Segoe UI", "Leelawadee UI", "Noto Sans Thai", sans-serif;
  background:
    radial-gradient(circle at 80% 25%, rgba(56,189,248,0.18), transparent 46%),
    radial-gradient(circle at 18% 85%, rgba(16,185,129,0.1), transparent 45%),
    #090a0c;
  color: #f4f4f5; display: flex; align-items: center; justify-content: space-between;
  padding: 48px 80px;
}}
.left {{ width: 760px; display: flex; flex-direction: column; gap: 18px; }}
.brand-row {{ display: flex; align-items: center; gap: 12px; }}
.mark {{
  width: 44px; height: 44px; border-radius: 11px; background: #18191d;
  border: 1px solid rgba(56,189,248,0.45); display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 800; color: #fff;
}}
.bname {{ font-size: 22px; font-weight: 800; }}
.tag {{
  padding: 5px 12px; border-radius: 999px; background: rgba(56,189,248,0.14);
  border: 1px solid rgba(56,189,248,0.35); color: #7dd3fc; font-size: 13px; font-weight: 700;
}}
.title {{ font-size: 46px; font-weight: 800; line-height: 1.15; letter-spacing: -0.025em; }}
.sub {{ font-size: 19px; color: #a1a1aa; line-height: 1.55; max-width: 680px; }}
.pills {{ display: flex; gap: 10px; margin-top: 6px; }}
.pill {{
  padding: 8px 16px; border-radius: 999px; background: #18191d;
  border: 1px solid rgba(255,255,255,0.12); color: #e4e4e7; font-size: 14px; font-weight: 600;
}}
.right {{
  width: 430px; background: #111214; border: 1px solid rgba(255,255,255,0.14);
  border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 12px;
  box-shadow: 0 28px 64px rgba(0,0,0,0.65);
}}
.r-row {{ display: flex; gap: 8px; }}
.r-btn {{
  flex: 1; padding: 10px; border-radius: 8px; background: #18191d;
  border: 1px solid rgba(255,255,255,0.1); text-align: center; font-size: 13px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; gap: 6px;
}}
.r-main {{
  padding: 12px; border-radius: 9px; background: #f4f4f5; color: #09090b;
  text-align: center; font-size: 15px; font-weight: 800;
}}
.dot {{ width: 8px; height: 8px; border-radius: 50%; }}
.r-line {{ display: flex; gap: 8px; font-size: 12.5px; color: #d4d4d8; line-height: 1.45; }}
.r-ts {{ font-family: Consolas, monospace; font-size: 11px; color: #38bdf8; background: rgba(56,189,248,0.12); padding: 1px 5px; border-radius: 4px; height: fit-content; }}
</style></head>
<body>
  <div class="left">
    <div class="brand-row">
      <div class="mark">CC</div>
      <div class="bname">Sub2AI</div>
      <div class="tag">{c["tag"]}</div>
    </div>
    <div class="title">{c["marquee_title"]}</div>
    <div class="sub">{c["marquee_sub"]}</div>
    <div class="pills">
      <div class="pill">{c["pill1"]}</div>
      <div class="pill">{c["pill2"]}</div>
      <div class="pill">{c["pill3"]}</div>
    </div>
  </div>
  <div class="right">
    <div class="r-line"><span class="r-ts">{c["ui_lines"][0][0]}</span><span>{c["ui_lines"][0][1]}</span></div>
    <div class="r-line"><span class="r-ts">{c["ui_lines"][1][0]}</span><span>{c["ui_lines"][1][1]}</span></div>
    <div class="r-main">{c["ui_copy"]}</div>
    <div class="r-row">
      <div class="r-btn"><span class="dot" style="background:#10b981;"></span>ChatGPT</div>
      <div class="r-btn"><span class="dot" style="background:#60a5fa;"></span>Gemini</div>
      <div class="r-btn"><span class="dot" style="background:#f59e0b;"></span>Claude</div>
    </div>
  </div>
</body></html>"""


def render_html_to_png(browser: str, html: str, width: int, height: int, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(html)
        tmp_path = Path(tmp.name)

    try:
        file_url = tmp_path.as_uri()
        cmd = [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={width},{height}",
            f"--screenshot={out_path}",
            file_url,
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        tmp_path.unlink(missing_ok=True)


def main() -> None:
    browser = find_browser()
    print(f"Using headless browser: {browser}")

    for lang in ("en", "th"):
        c = COPY[lang]
        out_dir = ASSETS_DIR / lang
        jobs = [
            ("screenshot-1-popup-1280x800.png", 1280, 800, html_screenshot_1(c)),
            ("screenshot-2-sidebar-1280x800.png", 1280, 800, html_screenshot_2(c)),
            ("screenshot-3-ai-workflow-1280x800.png", 1280, 800, html_screenshot_3(c)),
            ("promo-small-440x280.png", 440, 280, html_promo_small(c)),
            ("marquee-1400x560.png", 1400, 560, html_marquee(c)),
        ]
        for filename, w, h, html in jobs:
            out_path = out_dir / filename
            render_html_to_png(browser, html, w, h, out_path)
            print(f"Generated [{lang}]: {out_path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
