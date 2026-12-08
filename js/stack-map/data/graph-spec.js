// The shape of the map: cores, hubs, leaves, shared foundations, and what belongs to what.
// Positions are starting guesses; layout.js relaxes them.
export const CORES = [
  ["fe", "Frontend", "browserframe", "72E6C2", [-2.6, 0.4, 1.8]],
  ["be", "Backend", "serverrack", "F5B84B", [2.8, 0.5, 1.2]],
];
export const HUBS = [
  ["react", "React", "react", "61DAFB", [-5.0, 1.4, 2.6]],
  ["angular", "Angular", "angular", "DD0031", [-1.0, 4.0, -2.4]],
  ["node", "Node.js", "nodedotjs", "5FA04E", [5.2, 1.6, 2.4]],
  ["nest", "NestJS", "nestjs", "E0234E", [4.8, -2.6, -2.6]],
];
export const SATS = {
  react: [
    ["next", "Next.js", "nextdotjs", "E8EAED"],
    ["query", "TanStack Query", "reactquery", "FF4154"],
    ["zustand", "Zustand", undefined, "9AA8C2"],
    ["redux", "Redux", "redux", "764ABC"],
    ["tailwind", "Tailwind", "tailwindcss", "06B6D4"],
    ["mui", "MUI", "mui", "007FFF"],
    ["chakra", "Chakra UI", "chakraui", "319795"],
    ["rhf", "React Hook Form", "reacthookform", "EC5990"],
    ["zod", "Zod", "zod", "3E67B1"],
    ["storybook", "Storybook", "storybook", "FF4785"],
    ["rn", "React Native", "react", "61DAFB"],
  ],
  angular: [
    ["rxjs", "RxJS", "reactivex", "B7178C"],
    ["signals", "Signals", "pulsetrace", "DD0031"],
    ["playwright", "Playwright", "playwright", "45BA4B"],
    ["primeng", "PrimeNG", "primeng", "03C4A1"],
    ["jasmine", "Jasmine", "jasmine", "8A4182"],
    ["cypress", "Cypress", "cypress", "69D3A7"],
  ],
  node: [
    ["express", "Express", "express", "E8EAED"],
    ["graphql", "GraphQL", "graphql", "E10098"],
    ["rest", "REST APIs", "twoway", "6BA539"],
  ],
  nest: [],
};
export const RADIUS = { react: 2.5, angular: 2.5, node: 1.9, nest: 2 };
export const SHARED = [
  ["js", "JavaScript", "javascript", "F7DF1E", [0.0, -1.3, 0.6]],
  ["ts", "TypeScript", "typescript", "3178C6", [1.0, 3.2, -1.0]],
  ["html", "HTML", "html5", "E34F26", [-4.6, -3.0, 0.2]],
  ["css", "CSS", "css3", "1572B6", [-2.8, -3.8, -1.6]],
  ["sass", "Sass", "sass", "CC6699", [-1.6, -2.9, 1.6]],
  ["mongo", "MongoDB", "mongodb", "47A248", [5.4, -3.0, -0.4]],
  ["mysql", "MySQL", "mysql", "4479A1", [2.6, -3.0, 1.6]],
  ["typeorm", "TypeORM", "typeorm", "FE0803", [6.4, -1.0, 1.2]],
  ["prisma", "Prisma", "prisma", "5A67D8", [4.0, -3.8, -1.0]],
  ["drizzle", "Drizzle", "drizzle", "C5F74F", [6.8, -2.4, -1.6]],
  ["supabase", "Supabase", "supabase", "3ECF8E", [3.4, -4.2, 1.8]],
  ["cr", "Code Review", "reviewlens", "72E6C2", [3.0, 2.0, -3.6]],
  ["ai", "AI", "sparkle", "A78BFA", [-1.2, -2.6, 4.0]],
  ["claude", "Claude", "claude", "D97757", [-3.2, -3.8, 4.2]],
  ["gpt", "GPT", "openai", "74AA9C", [0.8, -4.2, 4.0]],
  ["antigravity", "Antigravity", undefined, "4285F4", [-1.6, -4.8, 3.0]],
  ["jest", "Jest", "jest", "C21325", [1.4, -4.6, -1.0]],
];
export const FOUND = [["git", "Git", "git", "F05032", [1.0, -3.9, -2.6]]];
export const CONTAINS = {
  fe: [
    "React",
    "Angular",
    "HTML",
    "CSS",
    "Sass",
    "JavaScript",
    "TypeScript",
    "Code Review",
    "AI",
  ],
  be: [
    "Node.js",
    "NestJS",
    "Express",
    "MongoDB",
    "MySQL",
    "Supabase",
    "TypeORM",
    "Prisma",
    "Drizzle",
    "Jest",
    "Code Review",
    "AI",
    "JavaScript",
    "TypeScript",
  ],
};
