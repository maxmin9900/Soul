"use client";

import { createContext, useContext, useId, useState } from "react";
import { amountNames, formatAmount, isValidEmail, isValidPhone, MAX_INT, rawAmount, toLatinDigits, validHttpUrl, validInt, validSalaryRange } from "@/lib/validation";

type Control = HTMLInputElement | HTMLTextAreaElement;
type Errors = Record<string, string>;
const FormErrors = createContext<Errors>({});

export function useFieldError(name?: string) {
  const id = useId();
  const messages = useContext(FormErrors);
  const message = name && messages[name];
  return {
    attrs: message ? { "aria-invalid": true, "aria-describedby": id } as const : {},
    hint: message ? <span id={id} role="alert" className="soul-field-error">{message}</span> : null,
  };
}

export function readForm(form: HTMLFormElement) {
  const data = new FormData(form);
  for (const key of amountNames) {
    if (data.has(key)) data.set(key, rawAmount(String(data.get(key))));
  }
  return data;
}

export function formatNumericInput(input: HTMLInputElement) {
  const before = input.value;
  const money = amountNames.has(input.name) || input.name === "salaryRange";
  const next = money ? formatAmount(before) : toLatinDigits(before);
  if (next === before) return;
  const pos = input.selectionStart ?? before.length;
  const length = (s: string) => money ? rawAmount(s).length : s.length;
  const target = length(before.slice(0, pos));
  input.value = next;
  let index = 0, count = 0;
  while (index < next.length && count < target) {
    if (!money || next[index] !== ",") count++;
    index++;
  }
  input.setSelectionRange(index, index);
}

function validate(form: HTMLFormElement) {
  const errors: Errors = {};
  const fa = document.documentElement.lang === "fa";
  const data = readForm(form);
  const text = (key: string) => String(data.get(key) ?? "").trim();
  let first: HTMLElement | undefined;
  for (const el of form.elements) {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) || el.disabled || !el.name) continue;
    const field: Control = el;
    const name = field.name;
    const value = text(name);
    const reject = (persian: string, english: string) => {
      errors[name] = fa ? persian : english;
      first ??= field.type === "hidden" ? field.parentElement?.querySelector("button") ?? undefined : field;
    };
    if (field.type === "checkbox") {
      if (name === "departmentIds" && !data.has(name)) reject("حداقل یک دپارتمان را انتخاب کنید.", "Choose at least one department.");
      if (name === "roles" && !data.has(name)) reject("حداقل یک تأییدکننده انتخاب کنید.", "Choose at least one approver.");
      continue;
    }
    if (field.validity.badInput) reject("مقدار معتبر وارد کنید.", "Enter a valid value.");
    else if (field.required && !field.value.trim()) reject("تکمیل این فیلد الزامی است.", "This field is required.");
    else if (field instanceof HTMLInputElement && field.files?.[0] && field.files[0].size > 10 * 1024 * 1024)
      reject("حجم فایل باید حداکثر ۱۰ مگابایت باشد.", "The file must be at most 10 MB.");
    else if (!value && name !== "deductions") continue;
    else if (field.type === "file" && field instanceof HTMLInputElement && field.accept &&
      field.files?.[0] && !field.accept.split(",").some(ext => field.files![0].name.toLowerCase().endsWith(ext.trim())))
      reject("نوع فایل مجاز نیست.", "Choose an allowed file type.");
    else if (field.type === "email" && (!isValidEmail(value) || field.validity.typeMismatch))
      reject("ایمیل معتبر وارد کنید.", "Enter a valid email address.");
    else if (name === "phone" && !isValidPhone(value))
      reject("شماره موبایل معتبر مثل ۰۹۱۲۱۲۳۴۵۶۷ وارد کنید.", "Enter a valid Iranian mobile number.");
    else if (name === "meetingLink" && !validHttpUrl(value))
      reject("لینک جلسه باید با http یا https شروع شود.", "Enter an HTTP or HTTPS meeting link.");
    else if (name === "salaryRange" && !validSalaryRange(value))
      reject("مبلغ یا بازهٔ معتبر مثل ۶۰ تا ۸۵ میلیون تومان وارد کنید.", "Enter an amount or a range, e.g. 60,000–85,000.");
    else if (field instanceof HTMLInputElement && field.hasAttribute("data-integer")) {
      const min = Number(field.min || 0), max = Number(field.max || MAX_INT);
      const lower = name === "salaryMax" ? "salaryMin" : name === "ageMax" ? "ageMin" : null;
      if ((value && !/^\d+$/.test(value)) || !validInt(Number(value), min, max))
        reject(`عدد صحیح بین ${min.toLocaleString("fa")} و ${max.toLocaleString("fa")} وارد کنید.`, `Enter a whole number between ${min} and ${max}.`);
      else if (lower && text(lower) && Number(value) < Number(text(lower)))
        reject("حداکثر نباید از حداقل کمتر باشد.", "Maximum cannot be below minimum.");
      else if (form.id === "pay-form" && name === "deductions" && !validInt(
        Number(rawAmount((form.elements.namedItem("baseSalary") as HTMLInputElement).value)) + Number(text("bonus")) - Number(value)))
        reject("حقوق نهایی خارج از بازهٔ مجاز است.", "Net pay is outside the allowed range.");
    } else if (name === "endTime" && text("startTime") && value <= text("startTime"))
      reject("ساعت پایان باید بعد از شروع باشد.", "End time must be after start time.");
    else if (!field.validity.valid) reject("مقدار معتبر وارد کنید.", "Enter a valid value.");
  }
  return { errors, first };
}

export function ValidatedForm({ onSubmit, children, ...props }: React.ComponentProps<"form">) {
  const [errors, setErrors] = useState<Errors>({});
  const [attempted, setAttempted] = useState(false);
  return (
    <FormErrors.Provider value={errors}>
      <form {...props} noValidate
        onBlur={event => {
          const field: EventTarget = event.target;
          if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
          if (!field.name || !field.value || field.type === "checkbox") return;
          const { errors: next } = validate(event.currentTarget);
          setErrors(prev => ({ ...prev, [field.name]: next[field.name] }));
        }}
        onChange={event => {
          const form = event.currentTarget;
          if (attempted) setErrors(validate(form).errors);
          else {
            const field: EventTarget = event.target;
            if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
            if (errors[field.name]) setErrors({ ...errors, [field.name]: validate(form).errors[field.name] });
          }
        }}
        onSubmit={event => {
          const { errors: next, first } = validate(event.currentTarget);
          setAttempted(true);
          setErrors(next);
          if (Object.keys(next).length) {
            event.preventDefault();
            first?.focus();
            first?.scrollIntoView({ block: "center" });
            return;
          }
          onSubmit?.(event);
        }}>
        {children}
        {errors.departmentIds && <p role="alert" className="soul-field-error">{errors.departmentIds}</p>}
        {errors.roles && <p role="alert" className="soul-field-error">{errors.roles}</p>}
      </form>
    </FormErrors.Provider>
  );
}
