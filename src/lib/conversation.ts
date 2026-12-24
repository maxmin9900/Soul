export type ChatLanguage = "fa" | "en";

function simplify(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[يى]/g,"ی").replace(/ك/g,"ک")
    .replace(/[\u064b-\u065fـ]/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
}

export function chatLanguage(question: string, fallback: ChatLanguage): ChatLanguage {
  const clean = simplify(question);
  if (/(?:به انگلیسی|انگلیسی بگو|انگلیسی جواب|in english|english please)/.test(clean)) return "en";
  if (/(?:به فارسی|فارسی بگو|فارسی جواب|in persian|in farsi|persian please|farsi please)/.test(clean)) return "fa";
  const words = clean.replace(/^(?:سلام|درود|hello|hi|hey) (?=.+)/,"").replace(/\bhr\s*[0-9۰-۹٠-٩]+/g,"").trim();
  if (/^(english|انگلیسی)$/.test(words)) return "en";
  if (/^(persian|farsi|فارسی)$/.test(words)) return "fa";
  if (/[ء-غف-يپچژکگی]/.test(words)) return "fa";
  if (/^(salam|dorood|dorud|merci|khobi|khoobi)$/.test(words)) return "fa";
  return /[a-z]/.test(words) ? "en" : /^(سلام|درود)/.test(clean) ? "fa" : /^(hi|hello|hey)/.test(clean) ? "en" : fallback;
}

export function languageSwitch(text: string) {
  return /^(?:(?:please |لطفا )?(?:answer |reply |say it |respond |تکرار کن )?(?:in |به )?(?:فارسی|انگلیسی|english|persian|farsi)(?: please| بگو| جواب بده| لطفا| پاسخ بده)?)$/.test(simplify(text));
}

export function conversation(question: string, lang: ChatLanguage) {
  const en = lang === "en";
  const words = simplify(question);
  const greeting = /^(?:س+لا+م+(?: علیکم)?|درود(?: بر شما)?|وقت(?:تون| شما| شما هم)? (?:بخیر|به خیر)|(?:صبح|روز|عصر|شب)(?:تون| شما| شما هم)? (?:بخیر|به خیر)|salam|dorood|dorud|hell+o+|hi+|hey+|good (?:morning|afternoon|evening|night))(?= |$)/;
  const greeted = greeting.test(words) || /^👋/u.test(question.trim());
  const rest = words.replace(greeting,"").trim().replace(greeting,"").trim().replace(/^(?:there|soul|سول|عزیزم|دوست عزیز|دستیار|ربات|دوست من|رفیق|عزیز)(?: |$)/,"").trim();
  const welcome = en ? "Hello! I’m Soul’s assistant. How can I help?" : "سلام! من دستیار سول هستم. چطور می‌تونم کمکت کنم؟";
  let reply = "";
  if (greeted && !rest) reply = welcome;
  else if (/^(?:خوبی|خوبید|حالت خوبه|حال شما خوبه|چطوری|چطورید|حالت چطوره|حال شما چطوره|چه خبر|khobi|khoobi|how are you(?: doing)?|how s it going)$/.test(rest))
    reply = en ? "Thanks for asking! I’m ready to help. What would you like to do in Soul?" : "ممنون که پرسیدی! آماده‌ام کمکت کنم. توی سول چه کاری می‌خوای انجام بدی؟";
  else if (/^(?:مرسی|merci|خیلی ممنون|ممنونم?|سپاس(?:گزارم)?|متشکرم|دمت گرم|thank you|thanks|thx)(?: so much| a lot| از شما| ازت)?$/.test(rest))
    reply = en ? "You’re welcome! Let me know if you have another question." : "خواهش می‌کنم! اگر سؤال دیگه‌ای داری بپرس.";
  else if (/^(?:خداحافظ|خدا حافظ|فعلا|بدرود|bye|goodbye|see you)$/.test(rest))
    reply = en ? "Goodbye! Have a good day." : "خداحافظ! روز خوبی داشته باشی.";
  else if (/^(?:اسمت چیه|نامت چیه|تو کی هستی|کی هستی|who are you|what s your name|what is your name)$/.test(rest))
    reply = en ? "I’m Soul’s assistant. I can guide you through the app and help you find information in your documents." : "من دستیار سول هستم. می‌تونم دربارهٔ امکانات سامانه و اسناد در دسترست راهنمایی‌ات کنم.";
  else if (/^(?:کمک|راهنما|راهنمایی|چه کارهایی میتونی انجام بدی|چیکار میکنی|help|can you help me|what can you do|what can you help me with)$/.test(rest))
    reply = en ? "I can help with your profile, ID photos, bank details, work reports and documents you can access. Try “How do I submit a work report?”" : "می‌تونم دربارهٔ پروفایل، تصاویر مدارک، اطلاعات بانکی، گزارش کار و اسنادی که به آن‌ها دسترسی داری راهنمایی کنم. مثلاً بپرس «چطور گزارش کار ثبت کنم؟»";
  const prefix = greeted && reply !== welcome ? en ? "Hello! " : "سلام! " : "";
  return {reply: reply ? prefix+reply : "", prefix, query:greeted ? rest : question};
}
