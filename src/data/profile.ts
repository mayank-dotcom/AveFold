export type SkillIconKey =
  | "nextjs"
  | "mongodb"
  | "langchain"
  | "electron"
  | "nodejs"
  | "colab"
  | "postgresql"
  | "fastapi";

export interface SkillItem {
  id: SkillIconKey;
  label: string;
}

export interface SocialBubbleItem {
  id: "phone" | "email" | "linkedin" | "twitter" | "portfolio";
  label: string;
  href: string;
}

export interface PortfolioProfile {
  role: string;
  name: string;
  subtitle: string;
  aboutTitle: string;
  bio: string;
  skillsTitle: string;
  skills: SkillItem[];
  email: string;
  backContacts: SocialBubbleItem[];
  artwork: {
    backgroundSrc: string;
    backgroundAlt: string;
    leftIllustrationSrc: string;
    leftIllustrationAlt: string;
    backIllustrationSrc: string;
  };
}

export const portfolioProfile: PortfolioProfile = {
  role: "Fullstack Engineer / Developer",
  name: "Mayank Mishra",
  subtitle: "Software Engineer",
  aboutTitle: "about me",
  bio: "Full-stack developer building smart web apps with MERN, Next.js, Socket.io, Django & FastAPI, plus RAG with LangChain, Hugging Face, MongoDB Atlas & PyTorch LLMs.",
  skillsTitle: "technical skills",
  skills: [
    { id: "nextjs", label: "next.js" },
    { id: "mongodb", label: "mongodb" },
    { id: "langchain", label: "langchain" },
    { id: "electron", label: "electron.js" },
    { id: "nodejs", label: "node.js" },
    { id: "colab", label: "google colab" },
    { id: "postgresql", label: "postgresql" },
    { id: "fastapi", label: "fastapi" },
  ],
  email: "mayank642work@gmail.com",
  backContacts: [
    {
      id: "phone",
      label: "+91 9984488950",
      href: "tel:+919984488950",
    },
    {
      id: "email",
      label: "mayank642work@gmail.com",
      href: "mailto:mayank642work@gmail.com",
    },
    {
      id: "linkedin",
      label: "in/mayank-mishra",
      href: "https://www.linkedin.com/in/mayank-mishra-475570328/",
    },
    {
      id: "twitter",
      label: "@Samhara_Murti",
      href: "https://x.com/Samhara_Murti",
    },
    {
      id: "portfolio",
      label: "new-portfolio-zeta-self.vercel.app",
      href: "https://new-portfolio-zeta-self.vercel.app/",
    },
  ],
  artwork: {
    backgroundSrc: "/background.svg?v=4",
    backgroundAlt: "Illustrated hand holding a cream business card",
    leftIllustrationSrc: "/dp.svg",
    leftIllustrationAlt: "Illustrated character working on a laptop",
    backIllustrationSrc: "/back.png",
  },
};
