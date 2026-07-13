import { redirect } from "next/navigation";

export default function CareerTracksRedirect() {
  redirect("/learning-paths?kind=career-track");
}
