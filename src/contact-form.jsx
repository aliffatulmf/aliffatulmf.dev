import React, { useEffect, useRef, useState } from "react";

import "./contact.css";

const Verification = ({ widgetRef, setStatus }) => {
  const challenge = useRef(null);
  useEffect(() => {
    const container = challenge.current;
    const failed = (code) => {
      const blocked = /^(?:300|600)/u.test(String(code));
      setStatus(blocked ? "blocked" : "verification");
      return true;
    };
    const render = () => {
      widgetRef.current = window.turnstile.render(container, {
        sitekey: import.meta.env.DEV
          ? "1x00000000000000000000AA"
          : "0x4AAAAAAGydpC0bLnIRKtss",
        retry: "never",
        action: "contact",
        appearance: "interaction-only",
        theme: "dark",
        size: "flexible",
        callback: () =>
          setStatus((current) =>
            ["blocked", "verification", "waiting"].includes(current)
              ? ""
              : current
          ),
        "error-callback": failed,
        "refresh-expired": "auto",
        "refresh-timeout": "auto",
      });
    };
    const script = document.createElement("script");
    if (window.turnstile) {
      render();
    } else {
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.addEventListener("load", render);
      script.addEventListener("error", failed);
      document.head.append(script);
    }
    return () => {
      script.removeEventListener("load", render);
      script.removeEventListener("error", failed);
      script.remove();
      if (widgetRef.current !== null) {
        window.turnstile.remove(widgetRef.current);
        widgetRef.current = null;
      }
    };
  }, [setStatus, widgetRef]);

  return <div className="contact-check" ref={challenge} />;
};

const ContactForm = ({ copy }) => {
  const [status, setStatus] = useState("");
  const message = useRef(null);

  const widgetRef = useRef(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const field = message.current;
    if (field.validity.customError) {
      field.setCustomValidity(copy.emptyMessage);
    }
  }, [copy.emptyMessage]);

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (status === "sending") {
      return;
    }
    const fields = new FormData(form);
    if (!fields.get("cf-turnstile-response")) {
      setStatus((current) =>
        ["blocked", "verification"].includes(current) ? current : "waiting"
      );
      return;
    }
    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fields)),
        signal: AbortSignal.timeout(18_000),
      });
      const result = response.ok ? await response.json() : null;
      if (result?.preview) {
        setStatus("preview");
      } else if (result?.received) {
        form.reset();
        setStatus("sent");
      } else {
        const errors = { 403: "verification", 429: "limited" };
        setStatus(errors[response.status] ?? "error");
      }
    } catch {
      setStatus("error");
    }
    if (widgetRef.current !== null) {
      window.turnstile.reset(widgetRef.current);
    }
  };

  return (
    <form
      onSubmit={submit}
      onChange={() =>
        setStatus((current) =>
          ["verification", "blocked"].includes(current) ? current : ""
        )
      }
    >
      <fieldset disabled={status === "sending"}>
        <label>
          {copy.name}
          <input
            name="name"
            autoComplete="name"
            maxLength={80}
            required
            pattern=".*\S.*"
          />
        </label>
        <label>
          {copy.email}
          <input
            type="email"
            name="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </label>
        <label>
          {copy.message}
          <textarea
            ref={message}
            name="message"
            rows={4}
            maxLength={2000}
            required
            onInput={({ currentTarget }) =>
              currentTarget.setCustomValidity(
                currentTarget.value.trim() ? "" : copy.emptyMessage
              )
            }
          />
        </label>
        <Verification
          key={attempt}
          widgetRef={widgetRef}
          setStatus={setStatus}
        />
        <button type="submit">
          {status === "sending" ? copy.sending : copy.send}
        </button>
      </fieldset>
      <output>
        {status === "preview" && copy.preview}
        {status === "blocked" && copy.blocked}
        {status === "verification" && copy.verification}
        {status === "waiting" && copy.waiting}
        {status === "limited" && copy.limited}
        {status === "sent" && copy.sent}
        {status === "error" && copy.error}
      </output>
      {["blocked", "verification", "waiting"].includes(status) && (
        <button
          type="button"
          onClick={() => {
            setStatus("");
            setAttempt((value) => value + 1);
          }}
        >
          {copy.retry}
        </button>
      )}
    </form>
  );
};

export default ContactForm;
