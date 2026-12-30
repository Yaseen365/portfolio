const intents = {
  projects: /project|\bwork\b(?!\s*experience)|built/i,
  experience: /experien|job|intern|background|worked/i,
  skills: /skill|stack|tech/i,
  contact: /contact|hire|email|reach/i,
};

export const findIntent = (text) =>
  Object.keys(intents).find((key) => intents[key].test(text));