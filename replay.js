const scenario = document.querySelector('#qa-scenario');
const incomplete = document.querySelector('#qa-incomplete');
const timeline = document.querySelector('#qa-timeline');
const next = document.querySelector('#qa-next');
const replay = document.querySelector('#qa-replay');
const liveReplay = document.querySelector('#qa-live-replay');
const run = document.querySelector('#qa-run');
const examples = {
  rescue: ['إرسال بلاغ إنقاذ', 'التحقق من الدليل والموقع', 'إنشاء بطاقة حالة', 'متطوع يستلم المهمة', 'تحديث الحالة بعد الإنقاذ'],
  adoption: ['إرسال إعلان تبنّي', 'التحقق من الصورة', 'نشر بطاقة تبنّي', 'مراجعة طلب التبنّي'],
  lost: ['نشر بلاغ مفقود', 'مراجعة بلاغ معثور عليه', 'عرض تطابق محتمل لصاحب البلاغ'],
  geography: ['استخراج معلم من النص', 'مطابقة المعلم ضمن المدينة', 'اقتراح موقع تقريبي'],
  identity: ['طلب التحقق من الهوية', 'التحقق من جلسة المستخدم', 'فتح صفحة المستخدم'],
  push: ['طلب تفعيل التنبيهات', 'التحقق من الإذن والاشتراك', 'جدولة تنبيه تجريبي'],
};
const rejected = {
  rescue: 'بانتظار دليل أو موقع — لا تُنشأ حالة',
  adoption: 'تُطلب صورة — الإعلان لا يُنشر',
  lost: 'الدليل غير كافٍ — لا يُقترح تطابق',
  geography: 'الموقع غير مؤكد — يُطلب تحديد أدق',
  identity: 'بيانات الهوية غير صالحة — يُرفض الطلب',
  push: 'لا يوجد إذن أو اشتراك صالح — لا يُرسل تنبيه',
};
const suites = {
  rescue: ['worker', 'partner', 'zerofriction', 'native'],
  adoption: ['worker', 'partner'],
  lost: ['worker', 'partner', 'zt'],
  geography: ['geo', 'zt'],
  identity: ['worker', 'partner'],
  push: ['push', 'zerofriction'],
};

let remaining = [];
function append(text) {
  const item = document.createElement('li');
  item.textContent = text;
  timeline.append(item);
}
function advance() {
  if (!remaining.length) return;
  append(remaining.shift());
  next.disabled = remaining.length === 0;
}
run.addEventListener('click', () => {
  const id = scenario.value;
  timeline.replaceChildren();
  append('محاكاة توضيحية في المتصفح — لا يتصل هذا السيناريو بالبيئة الحية.');
  remaining = incomplete.checked ? [examples[id][0], rejected[id]] : [...examples[id]];
  advance();
});
next.addEventListener('click', advance);
replay.addEventListener('click', async () => {
  const id = scenario.value;
  replay.disabled = true;
  liveReplay.disabled = true;
  run.disabled = true;
  next.disabled = true;
  remaining = [];
  timeline.replaceChildren();
  try {
    const response = await fetch('./report.json');
    if (!response.ok) throw new Error('Report unavailable');
    const report = await response.json();
    append(`إعادة عرض ناتج CI المسجّل · ${report.build.commit.slice(0, 12)}`);
    const traces = await Promise.all(suites[id].map(async name => {
      const result = report.suites.find(suite => suite.name === name);
      if (!result) return [`${name}: لم تُشغّل في هذه الجولة`];
      const response = await fetch(`./out/traces/${name}.log`);
      const rows = response.ok ? (await response.text()).split('\n') : [];
      return [
        `${name}: ${result.pass} من ${result.tests} نجح (${Math.round(result.durationMs)} ms)`,
        ...rows.flatMap(line => {
          const attempt = line.match(/^Attempt (\d+)$/);
          if (attempt) return [`${name} — محاولة ${attempt[1]}`];
          const check = line.match(/^(ok|not ok) (\d+)$/);
          return check ? [`${name} — اختبار ${check[2]}: ${check[1] === 'ok' ? 'ناجح' : 'فشل'}`] : [];
        }),
      ];
    }));
    remaining = traces.flat();
    advance();
  } catch {
    append('تعذّر قراءة نتائج الجولة.');
  } finally {
    replay.disabled = false;
    liveReplay.disabled = false;
    run.disabled = false;
  }
});
liveReplay.addEventListener('click', async () => {
  replay.disabled = true;
  liveReplay.disabled = true;
  run.disabled = true;
  next.disabled = true;
  remaining = [];
  timeline.replaceChildren();
  try {
    const response = await fetch('./report.json');
    if (!response.ok) throw new Error('Report unavailable');
    const report = await response.json();
    append(`إعادة عرض أحداث حيّة مسجّلة · ${report.build.commit.slice(0, 12)}`);
    const labels = { pass: 'نجح', fail: 'فشل', blocked: 'لم يُنفّذ' };
    remaining = (report.liveE2E || []).map(({ channel, id, result, ms }) => `${channel} / ${id} — ${labels[result]} (${ms} ms)`);
    if (remaining.length) advance();
    else append('لا توجد أحداث حيّة مسجّلة في هذه الجولة.');
  } catch {
    append('تعذّر قراءة نتائج الجولة.');
  } finally {
    replay.disabled = false;
    liveReplay.disabled = false;
    run.disabled = false;
  }
});
