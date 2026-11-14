import { permanentRedirect } from "next/navigation";

// Career tracks live on the learning-paths page; a permanent (308) redirect
// tells search engines to index that page instead of this URL.
export default function CareerTracksRedirect() {
  permanentRedirect("/learning-paths?kind=career-track");
}
