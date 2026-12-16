export const parseContact = (data) => {
  const { name, email, message } = data ?? {};
  if (
    ![name, email, message].every(
      (value) => typeof value === "string" && value.trim()
    ) ||
    name.length > 80 ||
    message.length > 2000 ||
    email.length > 254 ||
    email.split("@")[0].length > 64 ||
    !/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/iu.test(
      email
    )
  ) {
    return null;
  }

  return {
    name: name.trim(),
    email,
    message: message.trim(),
  };
};
