import React, { useEffect, useRef, useState } from "react";

import "./contact.css";

const ContactForm = ({ copy }) => {
  const [status, setStatus] = useState("");
  const message = useRef(null);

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
    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: AbortSignal.timeout(12_000),
      });
      const result = response.ok ? await response.json() : null;
      if (!result?.received) {
        setStatus(response.status === 429 ? "limited" : "error");
        return;
      }
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <form onSubmit={submit} onChange={() => setStatus("")}>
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
        <button type="submit">
          {status === "sending" ? copy.sending : copy.send}
        </button>
      </fieldset>
      <output>
        {status === "limited" && copy.limited}
        {status === "sent" && copy.sent}
        {status === "error" && copy.error}
      </output>
    </form>
  );
};

export default ContactForm;
