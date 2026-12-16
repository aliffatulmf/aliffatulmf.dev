export const verifyContact = async (token, secret, ip) => {
  if (typeof token !== "string" || !token.trim() || token.length > 2048) {
    return false;
  }

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        redirect: "error",
        body: new URLSearchParams({ secret, response: token, remoteip: ip }),
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!response.ok) {
      return false;
    }
    const result = await response.json();
    return (
      result.success === true &&
      result.action === "contact" &&
      result.hostname === "me.aliffatulmf.workers.dev"
    );
  } catch {
    return false;
  }
};
