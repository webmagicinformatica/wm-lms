import { permanentRedirect } from "next/navigation";

/** The sample Docker lab moved into courses (a course lab with the
 * "docker-first-container" simulator), where only enrolled students can
 * open it. Old links land on the Docker course. */
export default function DockerFirstContainerPage() {
  permanentRedirect("/courses/docker-for-beginners");
}
