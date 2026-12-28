import { z } from "zod";

// null means the CV does not say.
const text = z.string().nullable();

export const CvSchema = z.strictObject({
  contact: z.strictObject({
    name: text,
    email: text,
    phone: text,
    location: text,
    links: z.array(z.string()),
  }),
  summary: text,
  experience: z.array(
    z.strictObject({
      company: text,
      title: text,
      start: text,
      end: text,
      details: z.array(z.string()),
    }),
  ),
  education: z.array(
    z.strictObject({
      school: text,
      degree: text,
      start: text,
      end: text,
      details: z.array(z.string()),
    }),
  ),
  skills: z.array(z.string()),
  projects: z.array(
    z.strictObject({
      name: text,
      link: text,
      details: z.array(z.string()),
    }),
  ),
});

export type Cv = z.infer<typeof CvSchema>;
