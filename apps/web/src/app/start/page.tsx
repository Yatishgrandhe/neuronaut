import type { Metadata } from "next";
import { first, units } from "@/components/home-sky/content";
import { Onboarding } from "@/components/onboarding/onboarding";
import "../start.css";

export const metadata: Metadata = {
  title: "Set up your path",
  description: "Say what you want from the course, pick a daily pace, and start lesson 1.1.",
};

const firstLesson = { id: first.id, n: units[0].lessons[0].n, title: first.title, minutes: first.minutes };

export default function StartPage() {
  return (
    <Onboarding first={firstLesson} />
  );
}
