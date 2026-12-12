/**
 * The assistant's local directory of people.
 *
 * The ElevenLabs agent reaches this data through the `search_profiles`
 * client tool: the agent decides to call it, the app filters this list,
 * renders profile cards in the chat, and returns a summary the agent
 * speaks. Images are public demo portraits (randomuser.me).
 */

export type Profile = {
  id: string;
  name: string;
  role: string;
  headline: string;
  skills: string[];
  location: string;
  yearsOfExperience: number;
  image: string;
};

export const PROFILES: Profile[] = [
  {
    id: "marko",
    name: "Marko Petrovic",
    role: "Senior Frontend Engineer",
    headline: "React and TypeScript specialist who ships polished UIs fast.",
    skills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
    location: "Belgrade, Serbia",
    yearsOfExperience: 8,
    image: "https://randomuser.me/api/portraits/men/32.jpg",
  },
  {
    id: "luca",
    name: "Luca Moretti",
    role: "Staff Backend Engineer",
    headline: "Distributed systems and APIs at scale; on-call whisperer.",
    skills: ["Go", "Kubernetes", "PostgreSQL", "gRPC"],
    location: "Milan, Italy",
    yearsOfExperience: 12,
    image: "https://randomuser.me/api/portraits/men/45.jpg",
  },
  {
    id: "tom",
    name: "Tom Becker",
    role: "Full-Stack Engineer",
    headline: "Product-minded engineer; prototypes to production end to end.",
    skills: ["TypeScript", "Node.js", "React", "AWS"],
    location: "Berlin, Germany",
    yearsOfExperience: 6,
    image: "https://randomuser.me/api/portraits/men/67.jpg",
  },
  {
    id: "sofia",
    name: "Sofia Lindqvist",
    role: "Product Designer",
    headline: "Turns fuzzy ideas into clean interfaces users actually enjoy.",
    skills: ["Figma", "Design systems", "User research", "Prototyping"],
    location: "Stockholm, Sweden",
    yearsOfExperience: 9,
    image: "https://randomuser.me/api/portraits/women/44.jpg",
  },
  {
    id: "amara",
    name: "Amara Okafor",
    role: "Data Scientist",
    headline: "Machine learning and analytics; makes numbers tell stories.",
    skills: ["Python", "PyTorch", "SQL", "Statistics"],
    location: "London, UK",
    yearsOfExperience: 7,
    image: "https://randomuser.me/api/portraits/women/68.jpg",
  },
  {
    id: "diego",
    name: "Diego Fernandez",
    role: "Product Manager",
    headline: "Ships the right thing; roadmap, discovery, and delivery.",
    skills: ["Strategy", "Discovery", "Agile", "Analytics"],
    location: "Madrid, Spain",
    yearsOfExperience: 10,
    image: "https://randomuser.me/api/portraits/men/78.jpg",
  },
];

/**
 * Case-insensitive search across role, name, headline and skills.
 * No query (or an empty one) returns the whole directory.
 */
export function searchProfiles(query?: string): Profile[] {
  const needle = query?.trim().toLowerCase();
  if (!needle) return PROFILES;
  return PROFILES.filter((profile) =>
    [profile.name, profile.role, profile.headline, ...profile.skills]
      .join(" ")
      .toLowerCase()
      .includes(needle),
  );
}
