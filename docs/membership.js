const menuToggle = document.querySelector(".menu-toggle");
menuToggle?.addEventListener("click", () => {
  const expanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!expanded));
  document.body.classList.toggle("menu-open", !expanded);
});

document.querySelectorAll(".site-header nav a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle?.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  });
});

document.querySelectorAll("[data-ga4-event]").forEach((link) => {
  link.addEventListener("click", () => {
    if (typeof window.gtag !== "function") return;

    window.gtag("event", link.dataset.ga4Event, {
      cta_label: link.dataset.ctaLabel || "",
      link_url: link.href || "",
    });
  });
});

const contactForm = document.querySelector("#contact-form");
const contactEndpoint = contactForm?.dataset.directEndpoint;
const directContact = /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(contactEndpoint || "") &&
  typeof window.crypto?.randomUUID === "function";
const contactStatus = contactForm?.querySelector("#contact-status");
const contactProtocol = "quantlog-contact-v1";
let contactRequest;
let contactSending = false;

if (directContact) {
  document.querySelector("#contact-legacy-intro").hidden = true;
  document.querySelector("#contact-direct-intro").hidden = false;
  contactForm.querySelector("#contact-legacy-actions").hidden = true;
  contactForm.querySelector("#contact-direct-actions").hidden = false;
  contactForm.elements.namedItem("name").required = false;
  contactForm.querySelector("#contact-name-label").textContent = "お名前（任意）";
}

contactForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(contactForm);
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const message = String(formData.get("message") || "").trim();
  if (directContact) {
    if (contactSending) return;
    if (!email || !message) {
      contactStatus.textContent = "返信先メールアドレスとお問い合わせ内容を入力してください。";
      return;
    }

    const draft = JSON.stringify([name, email, message]);
    if (contactRequest?.draft !== draft) {
      contactRequest = { draft, id: window.crypto.randomUUID() };
    }
    const submitButton = contactForm.querySelector("[value='direct']");
    contactSending = true;
    submitButton.disabled = true;
    contactStatus.textContent = "送信しています…";

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(contactEndpoint, {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller.signal,
        body: new URLSearchParams({
          protocol: contactProtocol,
          submission_id: contactRequest.id,
          name,
          email,
          message,
          website: String(formData.get("website") || ""),
        }),
      });
      if (!response.ok) throw new Error("Contact service did not confirm receipt.");
      const result = await response.json();
      if (result.service !== contactProtocol) throw new Error("Unexpected contact response.");

      if (result.status === "accepted") {
        contactStatus.textContent = "お問い合わせを受け付けました。返信は入力したメールアドレスにお送りします。";
        const current = new FormData(contactForm);
        if (["name", "email", "message"].every((field) => current.get(field) === formData.get(field))) {
          contactForm.reset();
        }
        contactRequest = undefined;
      } else if (result.status === "invalid") {
        contactStatus.textContent = "受付できませんでした。入力内容を確認してください。";
      } else if (result.status === "rate_limited" || result.status === "unavailable") {
        contactStatus.textContent = "現在受付できません。時間をおいてお試しいただくか、下のメールアドレスをご利用ください。";
      } else {
        throw new Error("Contact service did not confirm receipt.");
      }
    } catch {
      contactStatus.textContent = "送信結果を確認できませんでした。入力を変えずにもう一度お試しください。";
    } finally {
      window.clearTimeout(timeout);
      contactSending = false;
      submitButton.disabled = false;
    }
    return;
  }

  const subject = encodeURIComponent("Quant Logへのお問い合わせ");
  const body = encodeURIComponent(
    `お名前：${name}\n返信先メールアドレス：${email}\n\nお問い合わせ内容：\n${message}`,
  );

  const recipient = "quantlog.tatsuya@gmail.com";
  const mailto = `mailto:${recipient}?subject=${subject}&body=${body}`;
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${recipient}&su=${subject}&body=${body}`;
  const status = contactForm.querySelector("#contact-status");

  if (event.submitter?.value === "mail-app") {
    window.location.href = mailto;
    if (status) status.textContent = "メールアプリが開かない場合は、Gmailかコピーをお使いください。";
    return;
  }

  window.location.href = gmail;
});

contactForm?.querySelector("#copy-contact")?.addEventListener("click", async () => {
  if (!contactForm.reportValidity()) return;
  const formData = new FormData(contactForm);
  const text = `宛先：quantlog.tatsuya@gmail.com\n件名：Quant Logへのお問い合わせ\n\nお名前：${String(formData.get("name") || "").trim()}\n返信先メールアドレス：${String(formData.get("email") || "").trim()}\n\nお問い合わせ内容：\n${String(formData.get("message") || "").trim()}`;
  const status = contactForm.querySelector("#contact-status");
  try {
    await navigator.clipboard.writeText(text);
    if (status) status.textContent = "宛先と本文をコピーしました。普段お使いのメールから送信してください。";
  } catch {
    if (status) status.textContent = "コピーできませんでした。下のメールアドレスへ直接送信してください。";
  }
});
