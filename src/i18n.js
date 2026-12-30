// Sub2AI Bilingual i18n Dictionary (Default: English, Toggle: Thai)
(() => {
  const STRINGS = {
    en: {
      brandSubPopup: "YouTube & Facebook Subtitle",
      brandSubSidebar: "YouTube Subtitle to AI",
      refreshTitle: "Refresh subtitles",
      togglePanelTitle: "Collapse / Expand panel",
      langToggleTitle: "Switch language (EN / TH)",
      detecting: "Detecting",
      unsupported: "Unsupported",
      readingPage: "Reading page info...",
      searchingSubs: "Searching subtitles...",
      noSubsFoundOpt: "No subtitles found",
      unsupportedPageOpt: "Unsupported page",
      refreshPageOpt: "Please refresh the page",
      timestamps: "Timestamps",
      timestampsTitle: "Include [mm:ss] timestamps before each line",
      promptSectionTitle: "AI Prompt",
      customPromptPlaceholder: "Enter your custom prompt, e.g., Summarize key pros and cons in a table...",
      chunkSectionTitle: "Long video — Split parts",
      chunkPartsInfo: "{n} parts",
      chunkAll: "All",
      chunkPart: "Part {n}",
      previewTitle: "Subtitle Preview",
      sidebarTranscriptTitle: "Transcript (click to seek)",
      searchPlaceholder: "Search...",
      emptySubs: "No subtitle data yet",
      loadingSubs: "Loading subtitles...",
      searchNoMatch: "No matching text found",
      moreLinesHint: "...showing {shown} of {total} lines (Copy includes all)",
      copyBtn: "Copy Prompt + Subtitles",
      copiedBtn: "Copied!",
      charsCount: "{chars} chars (~{tokens} tokens)",
      zeroChars: "0 chars",
      supportText: "Buy me a coffee",
      supportTitle: "Support the developer on Buy Me a Coffee",
      toastCopied: "Copied Prompt + Subtitles to clipboard!",
      toastCopyFailed: "Copy failed",
      toastOpeningAi: "Opening {ai} and pasting...",
      toastAiFallback: "Copied to clipboard — paste in your AI chat",
      toastQuickCopied: "Copied subtitles + Prompt ({n} lines) — ready to paste in AI!",
      toastQuickNoSubs: "No subtitles found for this video",
      toastQuickFbNoSubs: "No subtitles captured yet — play video & turn on CC first",
      toastQuickFailed: "Failed to load subtitles — try opening the Sub2AI menu",
      hintOpenVideo: "Open a YouTube or Facebook video page to use Sub2AI.",
      hintYtNoVideo: "Open a YouTube Watch or Shorts video first.",
      hintYtNoSubs: "No subtitles available for this video (captions may be disabled).",
      hintFbNoSubs: "No subtitles captured yet — play the video, turn on CC (Captions), then click Refresh.",
      hintLoadFailed: "Failed to load subtitles. Try clicking Refresh or selecting another language.",
      hintConnectionFailed: "Cannot connect to this page. Refresh the video tab once and try again.",
      hintUnsupported: "Works on YouTube and Facebook video pages.",
      videoTitleLabel: "Video title",
      videoLinkLabel: "Link",
      partLabel: "(Part {i}/{n})",
      fabText: "Copy to AI",
      fabTitle: "Sub2AI: Click to copy subtitles + prompt for AI",
      templates: [
        {
          id: "summary",
          label: "Summarize",
          prompt:
            "Summarize the key takeaways from this video transcript clearly using bullet points and highlight actionable insights:"
        },
        {
          id: "checklist",
          label: "Checklist",
          prompt:
            "Convert this video transcript into a clear, actionable step-by-step guide or checklist:"
        },
        {
          id: "translate_summary",
          label: "Key Notes",
          prompt:
            "Extract the main ideas, key terms, and structured study notes from this video transcript:"
        },
        {
          id: "content_post",
          label: "Social Post",
          prompt:
            "Rewrite the core insights from this video into an engaging, concise social media post with a strong hook and takeaway:"
        },
        {
          id: "raw_only",
          label: "Raw Only",
          prompt: ""
        },
        {
          id: "custom",
          label: "Custom",
          prompt: ""
        }
      ]
    },
    th: {
      brandSubPopup: "คัดลอกซับ YouTube & Facebook",
      brandSubSidebar: "คัดลอกซับ YouTube ไป AI",
      refreshTitle: "รีเฟรชซับไตเติล",
      togglePanelTitle: "พับ / กางกล่อง",
      langToggleTitle: "เปลี่ยนภาษา (EN / TH)",
      detecting: "กำลังตรวจ",
      unsupported: "ไม่รองรับ",
      readingPage: "กำลังอ่านข้อมูลหน้าเว็บ...",
      searchingSubs: "กำลังค้นหาซับไตเติล...",
      noSubsFoundOpt: "ไม่พบซับไตเติล",
      unsupportedPageOpt: "ไม่รองรับหน้านี้",
      refreshPageOpt: "กรุณารีเฟรชหน้าเว็บ",
      timestamps: "ใส่เวลา",
      timestampsTitle: "รวมเวลา [mm:ss] หน้าแต่ละท่อน",
      promptSectionTitle: "Prompt สำหรับ AI",
      customPromptPlaceholder: "พิมพ์คำสั่ง Prompt ที่ต้องการ เช่น สรุปเป็นตารางเปรียบเทียบข้อดีข้อเสีย...",
      chunkSectionTitle: "แบ่งส่วนคลิปยาว",
      chunkPartsInfo: "แบ่งได้ {n} ส่วน",
      chunkAll: "ทั้งหมด",
      chunkPart: "ส่วนที่ {n}",
      previewTitle: "ตัวอย่างซับไตเติล",
      sidebarTranscriptTitle: "ซับไตเติล (คลิกข้ามเวลา)",
      searchPlaceholder: "ค้นหาคำ...",
      emptySubs: "ยังไม่มีข้อมูลซับไตเติล",
      loadingSubs: "กำลังโหลดซับไตเติล...",
      searchNoMatch: "ไม่พบคำที่ค้นหา",
      moreLinesHint: "...แสดง {shown} จาก {total} ท่อน (กดคัดลอกจะได้ครบทั้งหมด)",
      copyBtn: "คัดลอก Prompt + ซับไตเติล",
      copiedBtn: "คัดลอกแล้ว!",
      charsCount: "{chars} ตัวอักษร (~{tokens} tokens)",
      zeroChars: "0 ตัวอักษร",
      supportText: "สนับสนุนค่ากาแฟผู้พัฒนา",
      supportTitle: "สนับสนุนค่ากาแฟผู้พัฒนาผ่าน Buy Me a Coffee",
      toastCopied: "คัดลอก Prompt + ซับไตเติลลง Clipboard แล้ว!",
      toastCopyFailed: "คัดลอกไม่สำเร็จ",
      toastOpeningAi: "กำลังเปิด {ai} และวางข้อความให้...",
      toastAiFallback: "คัดลอกลง Clipboard แล้ว เปิดเว็บ AI แล้ววางได้เลย",
      toastQuickCopied: "คัดลอกซับ + Prompt แล้ว ({n} ท่อน) วางใน AI ได้เลย!",
      toastQuickNoSubs: "ไม่พบซับไตเติลในคลิปนี้",
      toastQuickFbNoSubs: "ยังจับซับไม่พบ ลองกดเล่นคลิปและเปิดปุ่ม CC ก่อนครับ",
      toastQuickFailed: "ดึงข้อความซับไม่สำเร็จ ลองเปิดเมนู Sub2AI ด้านบน",
      hintOpenVideo: "กรุณาเปิดหน้าวิดีโอ YouTube หรือ Facebook ก่อนใช้งาน Sub2AI",
      hintYtNoVideo: "กรุณาเปิดหน้าวิดีโอ YouTube (Watch หรือ Shorts) ก่อนใช้งาน",
      hintYtNoSubs: "ไม่พบซับไตเติลในคลิปนี้ (เจ้าของคลิปอาจปิดซับไว้)",
      hintFbNoSubs: "ยังจับซับไม่พบ — ลองกดเล่นวิดีโอและเปิดปุ่ม CC บนคลิป Facebook แล้วกดรีเฟรชอีกครั้ง",
      hintLoadFailed: "โหลดซับไตเติลไม่สำเร็จ ลองกดรีเฟรชหรือเลือกภาษาอื่น",
      hintConnectionFailed: "เชื่อมต่อหน้าเว็บไม่ได้ ลองรีเฟรชแท็บวิดีโอ 1 ครั้งแล้วลองใหม่",
      hintUnsupported: "รองรับเฉพาะหน้าวิดีโอ YouTube และ Facebook",
      videoTitleLabel: "ชื่อคลิป",
      videoLinkLabel: "ลิงก์",
      partLabel: "(ส่วนที่ {i}/{n})",
      fabText: "Copy to AI",
      fabTitle: "Sub2AI: กดเพื่อคัดลอกซับ + Prompt ไปวางใน AI ทันที",
      templates: [
        {
          id: "summary",
          label: "สรุปใจความ",
          prompt:
            "ช่วยสรุปใจความสำคัญจากซับไตเติลคลิปนี้เป็นภาษาไทย แบ่งเป็นหัวข้อสั้นๆ อ่านง่าย พร้อมไฮไลต์ประเด็นสำคัญที่นำไปใช้ได้จริง:"
        },
        {
          id: "checklist",
          label: "ถอด Checklist",
          prompt:
            "ช่วยถอดเนื้อหาจากคลิปนี้เป็นขั้นตอน (Step-by-step) หรือ Checklist ที่ทำตามได้จริงเป็นภาษาไทย กระชับ ชัดเจน:"
        },
        {
          id: "translate_summary",
          label: "แปล + สรุปไทย",
          prompt:
            "ช่วยแปลและสรุปเนื้อหาจากซับไตเติลคลิปนี้เป็นภาษาไทยที่อ่านเป็นธรรมชาติ พร้อมอธิบายคำศัพท์สำคัญ (ถ้ามี):"
        },
        {
          id: "content_post",
          label: "โพสต์ / สคริปต์",
          prompt:
            "ช่วยนำเนื้อหาจากคลิปนี้ไปเรียบเรียงใหม่เป็นโพสต์สรุปความรู้สำหรับลงโซเชียล (ภาษาไทย) มี Hook เปิดน่าสนใจ เนื้อหากระชับ และสรุปปิดท้าย:"
        },
        {
          id: "raw_only",
          label: "ซับดิบ",
          prompt: ""
        },
        {
          id: "custom",
          label: "กำหนดเอง",
          prompt: ""
        }
      ]
    }
  };

  function normalizeLang(lang) {
    return lang === "th" ? "th" : "en";
  }

  function getStrings(lang) {
    return STRINGS[normalizeLang(lang)];
  }

  function t(lang, key, vars) {
    const dict = getStrings(lang);
    let str = dict[key] ?? STRINGS.en[key] ?? key;
    if (vars && typeof str === "string") {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      }
    }
    return str;
  }

  window.SUB2AI_I18N = {
    DEFAULT_LANG: "en",
    STRINGS,
    normalizeLang,
    getStrings,
    t
  };
})();
