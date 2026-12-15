export const parseContact = (data) => {
  const { name, email, message } = data ?? {};
  if (
    ![name, email, message].every(
      (value) => typeof value === "string" && value.trim()
    ) ||
    name.length > 80 ||
    message.length > 2000 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+$/u.test(email)
  ) {
    return null;
  }

  return {
    date: new Date(),
    name: name.trim(),
    email,
    message: message.trim(),
  };
};
