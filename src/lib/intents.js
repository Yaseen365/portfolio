const intents = {
  projects: /project|work|built/i,
  experience: /experien|job|intern|background/i,
  skills: /skill|stack|tech/i,
  contact: /contact|hire|email|reach/i,
};

export const findIntent = (text) =>
  Object.keys(intents).find((key) => intents[key].test(text));