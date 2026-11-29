import { type FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export interface QuoteProduct {
  code: string;
  size: string;
}

interface QuoteModalProps {
  product: QuoteProduct | null;
  onClose: () => void;
}

const initialFormState = {
  senderName: "",
  companyName: "",
  phone: "",
  email: "",
  quantity: "",
  shippingAddress: "",
};

type SubmitStatus = "idle" | "submitting" | "success" | "error";

export default function QuoteModal({ product, onClose }: QuoteModalProps) {
  const { t, i18n } = useTranslation();
  const [form, setForm] = useState(initialFormState);
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!product) return;

    setForm(initialFormState);
    setStatus("idle");
    setErrorMessage("");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && status !== "submitting") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const isSubmitting = status === "submitting";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setStatus("submitting");
    setErrorMessage("");

    try {
      const response = await fetch("/api/send-quote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productCode: product.code,
          productSize: product.size,
          senderName: form.senderName.trim(),
          companyName: form.companyName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          quantity: form.quantity.trim(),
          shippingAddress: form.shippingAddress.trim(),
          language: i18n.language?.startsWith("en") ? "en" : "id",
        }),
      });

      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setStatus("error");
        setErrorMessage(data.error || t("quoteModal.errorGeneric"));
        return;
      }

      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage(t("quoteModal.errorGeneric"));
    }
  };

  return (
    <div
      className="quote-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="quote-modal-box">
        <div className="quote-modal-header">
          <div className="quote-modal-header-top">
            <span className="quote-modal-eyebrow">{t("quoteModal.eyebrow")}</span>
            <button
              type="button"
              className="quote-modal-close"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label={t("quoteModal.close")}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div className="quote-modal-title-row">
            <h2 id="quote-modal-title" className="quote-modal-title">
              {product.code}
            </h2>
            <span className="quote-modal-size">{product.size}</span>
          </div>
        </div>

        {status === "success" ? (
          <div className="quote-success-state">
            <div className="quote-success-icon" aria-hidden="true">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="quote-success-title">{t("quoteModal.successTitle")}</h3>
            <p className="quote-success-desc">
              {t("quoteModal.successDesc", { code: product.code })}
            </p>
            <button type="button" className="quote-submit-btn" onClick={onClose}>
              {t("quoteModal.closeBtn")}
            </button>
          </div>
        ) : (
          <form className="quote-modal-form" onSubmit={handleSubmit}>
            <div className="quote-form-grid">
              <div className="quote-field">
                <label htmlFor="quote-sender-name" className="quote-label">
                  {t("quoteModal.fields.senderName")}
                </label>
                <input
                  id="quote-sender-name"
                  type="text"
                  required
                  disabled={isSubmitting}
                  className="quote-input"
                  placeholder={t("quoteModal.fields.senderNamePlaceholder")}
                  value={form.senderName}
                  onChange={(e) => setForm((prev) => ({ ...prev, senderName: e.target.value }))}
                />
              </div>

              <div className="quote-field">
                <label htmlFor="quote-company-name" className="quote-label">
                  {t("quoteModal.fields.companyName")}
                </label>
                <input
                  id="quote-company-name"
                  type="text"
                  required
                  disabled={isSubmitting}
                  className="quote-input"
                  placeholder={t("quoteModal.fields.companyNamePlaceholder")}
                  value={form.companyName}
                  onChange={(e) => setForm((prev) => ({ ...prev, companyName: e.target.value }))}
                />
              </div>

              <div className="quote-field">
                <label htmlFor="quote-phone" className="quote-label">
                  {t("quoteModal.fields.phone")}
                </label>
                <input
                  id="quote-phone"
                  type="tel"
                  required
                  disabled={isSubmitting}
                  className="quote-input"
                  placeholder={t("quoteModal.fields.phonePlaceholder")}
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                />
              </div>

              <div className="quote-field">
                <label htmlFor="quote-email" className="quote-label">
                  {t("quoteModal.fields.email")}
                </label>
                <input
                  id="quote-email"
                  type="email"
                  required
                  disabled={isSubmitting}
                  className="quote-input"
                  placeholder={t("quoteModal.fields.emailPlaceholder")}
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                />
              </div>

              <div className="quote-field quote-field-full">
                <label htmlFor="quote-quantity" className="quote-label">
                  {t("quoteModal.fields.quantity")}
                </label>
                <input
                  id="quote-quantity"
                  type="number"
                  min={1}
                  step={1}
                  required
                  disabled={isSubmitting}
                  className="quote-input"
                  placeholder={t("quoteModal.fields.quantityPlaceholder")}
                  value={form.quantity}
                  onChange={(e) => setForm((prev) => ({ ...prev, quantity: e.target.value }))}
                />
              </div>

              <div className="quote-field quote-field-full">
                <label htmlFor="quote-shipping-address" className="quote-label">
                  {t("quoteModal.fields.shippingAddress")}
                </label>
                <textarea
                  id="quote-shipping-address"
                  rows={3}
                  required
                  disabled={isSubmitting}
                  className="quote-input quote-textarea"
                  placeholder={t("quoteModal.fields.shippingAddressPlaceholder")}
                  value={form.shippingAddress}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, shippingAddress: e.target.value }))
                  }
                />
              </div>
            </div>

            {status === "error" && (
              <p className="quote-error-banner" role="alert">
                {errorMessage}
              </p>
            )}

            <button type="submit" className="quote-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? t("quoteModal.submitting") : t("quoteModal.submit")}
              {!isSubmitting && (
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M4 10h11M11 5l5 5-5 5" />
                </svg>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
